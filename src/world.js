const hero = group(scene),
  car = group(hero);
const wheels = [];
auto(car, hero);
bake(car);
const feet = new Map();
function footprint(p, w, d, patches) {
  const key = w + " " + d;
  if (feet.has(key)) {
    let m = feet.get(key).clone();
    p.add(m);
    return m;
  }
  let paint = tex(256, 384, (c) => {
    c.translate(128, 192);
    c.scale(256 / w, 384 / d);
    for (let [x, z, b, h, opacity, blur] of patches) {
      let x1 = x - b / 2,
        z1 = z - h / 2;
      c.fillStyle = "rgba(9,6,9," + opacity + ")";
      for (let j = 0; j < 16; j++) {
        let grow = (blur * (j - 7)) / 8;
        c.globalAlpha = 0.068;
        c.fillRect(x1 - grow, z1 - grow, Math.max(b + grow * 2, 0), Math.max(h + grow * 2, 0));
      }
    }
  });
  let g = plane(
    p,
    new T.MeshBasicMaterial({
      map: paint,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -1,
    }),
    0,
    0.012,
    0,
    w,
    d,
  );
  g.rotation.x = -PI / 2;
  g.castShadow = false;
  g.receiveShadow = false;
  feet.set(key, g);
  return g;
}
footprint(hero, 3.0, 4.3, [
  [0, 0.1, 1.66, 2.96, 0.55, 0.62],
  [0, 0.18, 1.29, 2.35, 0.77, 0.33],
  [0, 0.13, 0.99, 2.37, 0.65, 0.23],
  ...[-0.613, 0.613, 0].flatMap((a) => [
    [a, a ? 0.93 : -1, 0.24, 0.48, 0.97, 0.115],
    [a, a ? 0.93 : -1, 0.144, 0.202, 1, 0.07],
  ]),
]);
const cockpitRoot = group(scene),
  reflection = new T.WebGLRenderTarget(512, 212);
reflection.texture.repeat.x = -1;
reflection.texture.offset.x = 1;
const instrument =
  typeof cockpit === "function" ? cockpit(cockpitRoot, reflection.texture) : () => {};
const shutters = [], kerbside = [], parkedBikes = [];
const blocks = [],
  walkers = [],
  vehicles = [],
  birds = [],
  lots = [],
  architecture = [],
  stores = [],
  stands = [],
  routes = [];
const yieldFrame = () => new Promise((r) => setTimeout(r, 1));
function prefab(fn, i) {
  let g = new T.Group();
  fn(g, i);
  return bake(g);
}
function place(g, p, x, y, z, theta = 0) {
  let m = g.clone();
  p.add(m);
  m.position.set(x, y, z);
  m.rotation.y = theta;
  return m;
}
for (let i = 0; i < 24; i++) {
  if (i < 14 && typeof building === "function") architecture.push(prefab(building, i));
  if (typeof shop === "function") stores.push(prefab(shop, i));
  if (i < 12 && typeof stall === "function") stands.push(prefab(stall, i));
  if (i % 4 === 0) {
    el("line").style.width = 8 + i * 2 + "%";
    await yieldFrame();
  }
}
el("task").textContent = "Stringing the overhead wires";
function wire(g, a, b, sag, r = 0.012) {
  let u = new V(...a),
    v = new V(...b),
    h = u;
  for (let j = 1; j <= 12; j++) {
    let t = j / 12,
      z = u.clone().lerp(v, t);
    z.y -= 4 * t * (1 - t) * sag;
    rod(g, 0x231f21, h.toArray(), z.toArray(), r, 5);
    h = z;
  }
}
for (let i = -3; i < 31; i++) {
  let r = rng(387903 + i * 17431),
    block = group(scene, 0, 0, -i * 24),
    g = group(block),
    detail = group(block),
    lo = group(block);
  blocks.push({ block, detail, lo });
  road(g, i + 4);
  for (let s of [-1, 1]) {
    let theta = (-s * PI) / 2,
      side = s === 1 ? 1 : 0,
      id = 2 * (i + 4) + side;
    for (let j = 0; j < 2; j++) {
      let n = 2 * id + j,
        cz = -6 + 12 * j;
      if (architecture.length)
        place(architecture[(n * 11 + Math.floor(n / 9)) % 14], block, s * 8.4, 0, cz, theta);
      for (let h of [-1, 1]) {
        let k = n * 2 + (h + 1) / 2,
          sz = cz + 3 * h;
        if (stores.length)
          place(stores[(k * 7 + Math.floor(k / 23)) % 24], detail, s * 8.4, 0, sz, theta);
        // Sliding corrugated doors for units closed at dawn or after trading.
        if (k%5===2 || k%7===1) {
          const door=group(detail,s*7.96,2.5,sz);
          door.rotation.y=theta;
          const steel=k%2?0x496568:0x837867;
          box(door,steel,0,-1.11,0,5.39,2.22,.045);
          for(let rib=0;rib<19;rib++)
            box(door,0x454746,0,-.09-rib*.116,.03,5.39,.018,.02);
          box(door,0x252728,0,-2.18,.045,5.41,.062,.075);
          bake(door);
          shutters.push({door,k});
        }
        if (r() < 0.58) {
          let pick = (n * 7 + 5 * h + 21) % 8,
            pos = sz + (r() - 0.5) * 2.7,
            rot = theta + PI + 0.93 - r() * 1.8;
          person(detail, s * (6.7 + r() * 0.65), 0.15, pos, rot, pick);
          if (k % 4 === 2) person(detail, s * 6.8, 0.15, pos + 0.81, PI - 0.3 * s, pick + 2);
        }
      }
      box(lo, 0x766052, s * 8.46, 1.86, cz, 0.24, 3.66, 12);
    }
    let tz = -8.9 + 4.2 * r() + 3.15 * side;
    if (id % 7 !== 2 && id % 5 !== 1) tree(block, s * 6.16, 0.14, tz, id);
    if (id % 4 === 1) tree(block, s * 6.16, 0.14, 2.9, id * 5);
    let count = id % 3 === 1 ? 1 : 2;
    for (let h = 0; h < count; h++) {
      let z = h === 0 ? (id % 4 === 1 ? 6.2 : 1.2 + r() * 2) : 9.6;
      if (stands.length)
        place(stands[(id * 5 + h + 1) % 12], detail, s * 4.8, 0, z, theta + (r() - 0.5) * 0.08);
      person(detail, s * 5.85, 0.15, z + 0.62, theta + r() - 0.5, id * 13 + h + 4);
      if (r() > 0.28)
        person(
          detail,
          s * (3.66 + r() * 0.34),
          0,
          z - 0.52 - r() * 0.45,
          theta + PI + 0.4 - r(),
          id * 9 + 3 + h,
        );
    }
    let h = 6.4;
    cyl(g, 0x6c6254, s * 5.82, h / 2, -11, 0.074, h, 8);
    box(g, 0x383332, s * 5.82, h, -11, 1.2, 0.08, 0.08);
    box(g, 0x716961, s * 5.82, 1.8, -11, 0.35, 0.53, 0.24);
    for (let j = 0; j < 4; j++) {
      let x = s * (5.36 + j * 0.3);
      cyl(g, 0x414042, x, h + 0.08, -11, 0.052, 0.17);
      wire(g, [x, h + 0.18, -11], [x, h + 0.18, 13], 0.32 + 0.63 * r(), j === 0 ? 0.027 : 0.013);
    }
    if (s === 1) {
      wire(g, [-5.82, 6.37, -11], [5.82, 6.37, -11], 0.42, 0.024);
      wire(g, [-8.4, 8.4, 6], [5.82, 6.32, -11], 0.6 + r());
      if (i % 2 === 0) wire(g, [8.4, 6.9, 5], [-5.82, 6.32, -11], 0.9);
    }
    if (id % 3 === 0) {
      for (let j = 0; j < 2; j++) {
        let k = torus(g, 0x302822, s * 5.72, 5.65 - j * 0.03, -10.86, 0.24 + j * 0.035, 0.018);
        k.rotation.y = 0.33 * j;
      }
      wire(g, [s * 5.82, 5.54, -11], [s * 7.95, 4.02, -5], 0.47, 0.021);
    }
    if (id % 3 === 2) {
      rod(g, 0x5d625f, [s * 5.82, 5.1, -11], [s * 4.52, 5.54, -11], 0.035);
      box(g, 0x5e6461, s * 4.4, 5.54, -11, 0.61, 0.114, 0.28);
    }
    if (id % 4 === 2) booth(detail, s, -2.9);
  }
  for (const g of detail.children) {
    if(g.isGroup && Math.abs(g.position.x)<4.1 &&
       g.children.some(o=>o.material===rocketSkin))
      kerbside.push({g, home:g.position.clone(), yaw:g.rotation.y});
  }
  bake(g);
  bake(lo);
  if (i % 4 === 0) {
    el("line").style.width = 56 + i * 1.2 + "%";
    await yieldFrame();
  }
}
function booth(p, s, z) {
  let g = group(p, s * 5.2, 0, z);
  box(g, 0x33645f, 0, 0.61, 0, 0.5, 1.21, 0.65);
  box(g, 0xc7b58e, 0, 1.22, 0, 0.56, 0.08, 0.7);
  box(g, 0x1e1d1d, 0, 1.08, 0.33, 0.31, 0.1, 0.02);
  bake(g);
}
for (let i = 0; i < 32; i++) {
  let dir = i % 3 === 0 ? -1 : 1,
    g = person(scene, 0, 0.15, 0, dir < 0 ? PI : 0, i * 3 + 3, true);
  walkers.push({ g, z: i * 21 - 32 + 3.6 * Math.cos(i * 33), dir });
}
const marketCow = cow(scene, 3.79, 0, -10.8, -0.54);
for (let j = 0; j < 4; j++) cow(scene, (-1) ** j * 3.94, 0, -122 - j * 136, j + 0.7);
for (let i = 0; i < 9; i++) birds.push(pigeon(scene));
const finish = group(scene, 0, 0, -603);
for (let s of [-1, 1]) cyl(finish, 0x373336, 5.15 * s, 2.8, 0, 0.075, 5.6);
box(
  finish,
  txt(
    "फिर मिलेंगे    /    600 M",
    "#144940",
    "#ffdf9c",
    1024,
    128,
    'bold 74px "Noto Sans Devanagari",Arial',
  ),
  0,
  5.36,
  0,
  10.5,
  1.15,
  0.09,
);
if (typeof traffic === "function") {
  for (let type of ["bus", "truck", "bike", "bike", "bike", "scooter"]) {
    let g = new T.Group();
    traffic(g, type, routes.length);
    bake(g);
    let large = routes.length < 2;
    if (large)
      footprint(g, 3.8, 12, [
        [0, 0, 2.5, type === "bus" ? 9.9 : 7.4, 0.85, 0.49],
        [0, 0, 2.2, type === "bus" ? 9.8 : 7.2, 0.69, 0.35],
      ]);
    else
      footprint(g, 1.6, 2.8, [
        [0, 0, 0.68, 1.95, 0.82, 0.27],
        [0, 0, 0.36, 1.6, 0.5, 0.12],
      ]);
    routes.push(g);
  }
  for (let i = 0; i < 27; i++) {
    let n = [0, 2, 1, 3, 4, 5, 1, 4, 2][i % 9],
      dir = i % 3 === 1 || i % 9 === 5 ? 1 : -1,
      g = place(routes[n], scene, 0, 0, 0, dir === 1 ? 0 : PI);
    vehicles.push({
      g,
      dir,
      n,
      z: [33, 18, 77, 100, 130, 157, 180, 211, 239][i % 9] + Math.floor(i / 9) * 251,
    });
  }
  let park = new T.Group();
  traffic(park, "parked", 7);
  bake(park);
  footprint(park, 1.6, 2.8, [[0, 0, 0.74, 1.95, 0.82, 0.27]]);
  for (let i = 0; i < 26; i++)
    if (i % 4 !== 1) parkedBikes.push(place(park, blocks[i + 3].detail, (-1) ** i * 4.66, 0, -3.8, i * 1.4));
}
el("line").style.width = "96%";
el("task").textContent = "Warming up the engine";
await yieldFrame();
