import {insideHome} from "../life/places.js";
import { societyFloor } from "../city/societyFloor.js";
import { pathWidth } from "../roads/alignment.js";

const clamp = (x, a, b) => Math.max(a, Math.min(x, b));
const key = (x, z) => Math.floor(x / 16) * 1000 + Math.floor(z / 16);
const empty = [];
const scale = 0.03;
const square = (x) => x * x;

// Spatially bin upward faces once. Barycentric tests avoid a scene-wide raycast.
function surfaces() {
  const grid = new Map();
  function add(tris, y) {
    for (const [a, b, c, d, e, f] of tris) {
      const face = { a, b, u: c - a, v: d - b, r: e - a, s: f - b, y };
      face.det = face.u * face.s - face.v * face.r;
      if (!face.det) continue;
      for (
        let i = Math.floor(Math.min(a, c, e) / 128);
        i <= Math.floor(Math.max(a, c, e) / 128);
        i++
      )
        for (
          let j = Math.floor(Math.min(b, d, f) / 128);
          j <= Math.floor(Math.max(b, d, f) / 128);
          j++
        ) {
          const k = i * 1000 + j;
          if (!grid.has(k)) grid.set(k, []);
          grid.get(k).push(face);
        }
    }
  }
  function at(x, z) {
    let top = null;
    for (const t of grid.get(
      Math.floor(x / 128) * 1000 + Math.floor(z / 128),
    ) || empty) {
      if (t.y <= top) continue;
      const dx = x - t.a,
        dz = z - t.b;
      const u = (dx * t.s - dz * t.r) / t.det,
        v = (dz * t.u - dx * t.v) / t.det;
      if (u >= -1e-7 && v >= -1e-7 && u + v <= 1.0000001) top = t.y;
    }
    return top;
  }
  return { add, at };
}

function box(x, z, a, w, d, bottom, height) {
  return {
    x,
    z,
    c: Math.cos(a),
    s: Math.sin(a),
    u: w / 2,
    v: d / 2,
    bottom,
    top: bottom + height,
  };
}
// Capsule segment against a yawed box, including both rounded caps.
function touch(b, x, z, y, r, height) {
  const dx = x - b.x,
    dz = z - b.z;
  const dy = Math.max(0, b.bottom - y - height + r, y + r - b.top);
  if (dy >= r) return false;
  return (
    square(Math.max(0, Math.abs(dx * b.c - dz * b.s) - b.u)) +
      square(Math.max(0, Math.abs(dx * b.s + dz * b.c) - b.v)) +
      dy * dy <
    r * r
  );
}
export function collisions({
  plan,
  site = plan.society,
  terrain,
  tiles = [],
  vehicles = [],
}) {
  const land = surfaces(),
    buildings = new Map(),
    loaded = new Set(),
    available = new Set(tiles.map((t) => t.join("_")));
  let hills = [],
    moving = [];
  land.add(terrain?.land || [], 1.87);
  land.add(terrain?.green || [], 1.91);
  function request(url, accept, fail = () => {}) {
    fetch(url)
      .then((res) => res.json())
      .then(accept)
      .catch(fail);
  }
  if (typeof window !== "undefined") {
    request("./models/coast/terrain.json", (field) => {
      hills = field.hills;
      land.add(field.land, 1.87);
    });
    request("./city/frontage.json", (rows) => {
      for (const row of rows) {
        land.add(row.path, 2.005);
        land.add(row.outer, 1.99);
      }
    });
  }
  function index(b) {
    const w = Math.abs(b.c) * b.u + Math.abs(b.s) * b.v + 0.6,
      d = Math.abs(b.s) * b.u + Math.abs(b.c) * b.v + 0.6;
    for (
      let i = Math.floor((b.x - w) / 16);
      i <= Math.floor((b.x + w) / 16);
      i++
    )
      for (
        let j = Math.floor((b.z - d) / 16);
        j <= Math.floor((b.z + d) / 16);
        j++
      ) {
        const k = i * 1000 + j;
        if (!buildings.has(k)) buildings.set(k, []);
        buildings.get(k).push(b);
      }
  }
  function prepare(w, car) {
    // Preload before crossing the renderer's 512 metre lot boundaries.
    for (
      let i = Math.floor((w.x - 88) / 512);
      i <= Math.floor((w.x + 88) / 512);
      i++
    )
      for (
        let j = Math.floor((w.z - 88) / 512);
        j <= Math.floor((w.z + 88) / 512);
        j++
      ) {
        const id = i + "_" + j;
        if (!available.has(id) || loaded.has(id)) continue;
        loaded.add(id);
        request(
          "./city/" + id + ".json",
          (rows) => {
            for (const [x, z, a, width, depth, h] of rows)
              if (!site?.overlaps(x, z, width, depth, a))
                index(box(x, z, a, width, depth, 1.78, h));
          },
          () => loaded.delete(id),
        );
      }
    moving.length = 0;
    if (car)
      moving.push(box(car.x, car.z, -car.heading, 1.48, 2.85, car.y, 1.87));
    for (const { g, n } of vehicles) {
      if (!g.visible) continue;
      const { x, z, y } = g.position;
      if (Math.abs(w.x - x) > 22 || Math.abs(w.z - z) > 22) continue;
      moving.push(
        box(
          x,
          z,
          g.rotation.y,
          n < 2 ? 2.36 : 0.68,
          n === 0 ? 10.2 : n === 1 ? 7.6 : 2,
          y,
          n < 2 ? 3.4 : 1.58,
        ),
      );
    }
    if (!site || Math.abs(w.x-site.center.x)>80 || Math.abs(w.z-site.center.z)>80) return;
    // Follow the same hinge as the animated office door, including while
    // it is opening. This also stops the camera from clipping the panel.
    const door = -1.55 * site.door;
    const panel = site.world(656 + 17*Math.cos(door), 1136 - 17*Math.sin(door), 20);
    moving.push(box(panel.x, panel.z, site.yaw + door, 1.017, .0654, panel.y, 2));
    const theta = 1.2627963 * (1 - site.gate);
    for (const sign of [-1, 1]) {
      const p = site.world(
        353 - sign * (83 - 41 * Math.cos(theta)),
        1345 - 41 * Math.sin(theta),
      );
      moving.push(
        box(p.x, p.z, site.yaw + sign * theta, 2.46, 0.105, p.y, 2.46),
      );
    }
  }
  if (site)
    for (const {
      id,
      rect: [l, t, r, b],
    } of site.layout.barriers) {
      if (
        !/^(wall-|gate-|blue-door|planter-|bench-|garden-rail-|court-rail-)/.test(
          id,
        )
      )
        continue;
      const p = site.world((l + r) / 2, (t + b) / 2);
      const h = id.startsWith("wall")
        ? 1.38
        : id.startsWith("bench")
          ? 0.64
          : id.startsWith("gate")
            ? 3
            : 1.1;
      index(
        box(
          p.x,
          p.z,
          site.yaw,
          (r - l) * scale,
          (b - t) * scale,
          p.y - 0.1,
          h + 0.1,
        ),
      );
    }
  if (site) {
    // Survey dimensions from blender/society/{b,court}.py. Segment the
    // inclined handrails so walkers can still pass beneath the upper run.
    const obstacle = (x, z, h, width, depth, height) => {
      const p = site.world(x, z, h);
      index(box(p.x, p.z, site.yaw, width * scale, depth * scale, p.y, height * scale));
    };
    for (const side of [-1, 1]) {
      for (let i = 0; i < 8; i++) {
        obstacle(1524.88 + side * 20.48, 364 - i * 14, 3 + i * 103 / 8, 2, 14, 43);
      }
    }
    obstacle(1450.06, 258, 106, 112, 2, 27);
    obstacle(1508.48, 1045.125, 1, 7.92, 117.75, 210);
    obstacle(1421.36, 1091, 1, 166.32, 6, 183);
    for (let i = 0; i < 5; i++) {
      obstacle(1450.4, 993.25 + i * 10.5, 1 + i * 6, 2, 10.5, 40);
    }
    for (let i = 0; i < 6; i++) {
      obstacle(1439.84 - i * 21.12, 1039.7, 31 + i * 12.5, 21.12, 2, 46);
    }
    // Keep the games room's carrom board, cabinets and chair rows solid.
    obstacle(1091.36, 1159, 106, 44, 41, 27);
    obstacle(1313, 1170, 106, 33, 54, 72);
    for (const side of [-1, 1]) {
      obstacle(1160 + side * 84, 1208, 106, 120, 18, 29);
      obstacle(1160 + side * 102.5, 1124, 106, 101, 18, 29);
    }
  }
  const parked=[];
  function setParked(nearby) {
    parked.length=0;
    for(const {x,y,z,object} of nearby){
      const [width,length,height]=({
        motorbike:[.61,1.84,1.24],auto:[1.43,2.78,1.81],bus:[2.31,10.1,3.14]
      })[object.userData.parkedType];
      const a=object.matrixWorld.elements;
      parked.push(box(x,z,Math.atan2(a[8],a[10]),width,length,y,height));
    }
  }
  function blocked(x, z, y, r, h) {
    const resident=site?.residents?.contact(x,z,y,r)
    if(resident)return resident
    for (const b of parked) if (touch(b, x, z, y, r, h)) return b;
    for (const b of buildings.get(key(x, z)) || empty)
      if (touch(b, x, z, y, r, h)) return b;
    for (const b of moving) if (touch(b, x, z, y, r, h)) return b;
    return false;
  }
  function inside(x, z) {
    return (
      x >= -198 &&
      x <= 2315 &&
      z >= 175 &&
      (z <= 1355 || (z < 1700 && x <= 640))
    );
  }
  function floor(x, z, w = {}, radius = 0) {
    const prev = w.floor ?? w.y ?? 2;
    if (
      site &&
      Math.abs(x - site.center.x) < 85 &&
      Math.abs(z - site.center.z) < 85
    ) {
      const p = site.local(x, z),
        u = p.x,
        v = p.z;
      if(w.gada)return insideHome(u,v,radius/scale)?site.height+105*scale:null
      if (w.balcony) {
        const { lo, hi, stand } = w.balcony;
        const y = site.height + scale * (stand[1] - 1);
        // The narrow clubhouse lip is continuous with the main slab.
        // Do not trap the capsule on its 45 cm wide trim. Both survey
        // viewpoints share a navigable floor and a central open doorway.
        const club = w.balcony.group.startsWith('Clubhouse');
        const gada = w.balcony.group.startsWith('Gada');
        const pad = radius ? radius / scale + 2 : 0;
        if (club) {
          const side = Math.abs(u - 1160);
          if (!radius && v < 1035.5) return site.height;
          if (side > 178 - pad || v < 1035.5 + Math.min(7, pad) || v > 1234 - pad) return null;
          if (Math.abs(v - 1106) < 3 + pad && side > 43 - pad) return null;
          if (Math.abs(v - 1048) < 10 + pad &&
            (Math.abs(side - 44) < 8 + pad || Math.abs(side - 165) < 6 + pad)) return null;
          return y;
        }
        // The camera can orbit beyond the railing, but not through the facade.
        const [dx, , dz] = w.balcony.view;
        if (!radius && (u - stand[0]) * dx + (v - stand[2]) * dz > 0) return site.height;
        const back = gada ? 193 : lo[2];
        return u < lo[0] + pad || u > hi[0] - pad ||
          v < back + pad || v > hi[2] - pad ? null : y;
      }
      if (inside(u, v)) {
        const old = (prev - site.height) / scale + 1;
        const h = societyFloor(u, v, old);
        if (h < 0) return null;
        // The survey already insets stair and doorway centres on narrow runs.
        const onSteps =
          (u > 1430 && u < 1560 && v < 390) ||
          (u > 1150 && u < 1520 && v > 974) ||
          (u > 420 && u < 588 && v > 1485);
        const inset = onSteps ? 0 : Math.min(radius / scale, old > 12 ? 3 : 4);
        if (
          inset &&
          (societyFloor(u + inset, v, h) < 0 ||
            societyFloor(u - inset, v, h) < 0 ||
            societyFloor(u, v + inset, h) < 0 ||
            societyFloor(u, v - inset, h) < 0)
        )
          return null;
        const mosaic = h===1&&square(u-1318)+square(v-706)<square(135)
        return site.height + scale * (h - 1)+(mosaic?.029:0);
      }
      if (site.driveway(x, z))
        return 2 + 0.11 * clamp((1753.33 - v) / 53.33, 0, 1);
    }
    const road = plan.project(x, z, prev, undefined, 3.85);
    if (road) {
      const edge = plan.edges[road.edge];
      if (
        edge.kind === "tunnel" &&
        road.s > 24 &&
        edge.length - road.s > 24 &&
        road.d > road.width + 1.59 - radius
      )
        return null;
      if (edge.elevated && road.d > road.width + 0.81 - radius && road.y > 2.24)
        return null;
      if (road.d <= road.width + 0.74 + pathWidth(edge))
        return road.y + (road.d > road.width + 0.74 ? 0.15 : 0);
    }
    let y = land.at(x, z);
    for (const [cx, cz, r, n, heights] of hills) {
      if (Math.abs(x - cx) >= r || Math.abs(z - cz) >= r) continue;
      const k = (n - 1) / (2 * r),
        u = (x - cx + r) * k,
        v = (z - cz + r) * k;
      const i = Math.floor(u) + Math.floor(v) * n,
        a = u % 1,
        b = v % 1;
      const h = heights[i],
        j = heights[i + 1],
        l = heights[i + n],
        m = heights[i + n + 1];
      const top =
        a + b <= 1
          ? h + (j - h) * a + (l - h) * b
          : m + (l - m) * (1 - a) + (j - m) * (1 - b);
      if (top > 0.08) {
        const grade =
          a + b <= 1 ? Math.hypot(j - h, l - h) : Math.hypot(m - j, m - l);
        if (radius && grade * k > 1.05 && top + 1.79 > prev) return null;
        y = Math.max(y, top + 1.79);
      }
    }
    return y;
  }
  // Project the horizontal displacement onto the contact tangent. This
  // also separates the walker if a moving bus or newly loaded lot overlaps.
  function slide(w, b, x, z, r) {
    const dx = x - b.x,
      dz = z - b.z;
    const u = dx * b.c - dz * b.s,
      v = dx * b.s + dz * b.c;
    let a = u - clamp(u, -b.u, b.u),
      d = v - clamp(v, -b.v, b.v);
    let distance = Math.hypot(a, d);
    if (distance > 0) {
      a /= distance;
      d /= distance;
    } else if (Math.abs(u) - b.u > Math.abs(v) - b.v) {
      a = Math.sign(u) || 1;
      distance = Math.abs(u) - b.u;
    } else {
      d = Math.sign(v) || 1;
      distance = Math.abs(v) - b.v;
    }
    const nx = a * b.c + d * b.s,
      nz = d * b.c - a * b.s;
    const speed = Math.min(0, w.vx * nx + w.vz * nz);
    w.vx -= speed * nx;
    w.vz -= speed * nz;
    const push = r - distance + 0.0001;
    return [x + nx * push, z + nz * push];
  }
  return { floor, blocked, prepare, slide, setParked };
}
