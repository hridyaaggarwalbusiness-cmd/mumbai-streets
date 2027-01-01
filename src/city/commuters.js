import { distance } from "./network.js";
import { alignRoads } from "../roads/alignment.js";

// All road users share one approach table. The width and trim at the end of
// each spoke are the same as those used to draw the stop line and zebra.
export function commuters(plan, cars, peds, birds, cow, green) {
  let seed = 835533;
  const rand = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const size = (u) => (u.n === 0 ? 5.1 : u.n === 1 ? 3.8 : 1);
  const width = (u) => (u.n < 2 ? 1.18 : 0.37);
  const { roads } = alignRoads(plan);
  const lanes = new Map();
  const junctions = new Map();
  let current = -1,
    near = [],
    lastPlayer,
    playerSpeed = 0,
    stationary = 0;
  const sq = (x, z) => x * x + z * z;
  const angle = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

  function lane(e, dir, s, big) {
    // Buses and lorries occupy the outer lane, with bikes filtering along
    // the kerb. Leave clearance for mirrors and the painted shoulder.
    const lateral = Math.min(e.width * 0.41, e.width / 2 - (big ? 1.42 : 0.6));
    const a = roads[e.id].at(s);
    return {
      x: a.x - dir * lateral * a.nx,
      z: a.z - dir * lateral * a.nz,
      y: a.y,
      h: Math.atan2(a.nz * dir, a.nx * dir),
    };
  }
  function approach(e, dir, big) {
    const key = e.id * 4 + (dir > 0 ? 2 : 0) + Number(big);
    if (lanes.has(key)) return lanes.get(key);
    const node = plan.nodes[dir > 0 ? e.b : e.a];
    const arm = dir > 0 ? roads[e.id].end : roads[e.id].start;
    const marked = node.signal && !arm.fork && e.width >= 6 && node.y < 4;
    const axis = arm.outward(arm.trim + 1.64);
    const entry = Math.atan2(axis.nz, axis.nx);
    const into = lane(e, dir, dir > 0 ? e.length : 0, big).h;
    const exits = [];
    for (const id of node.edges) {
      const out = plan.edges[id];
      if (id === e.id || (big && out.width < 8)) continue;
      const sign = out.a === node.id ? 1 : -1;
      const away = lane(out, sign, sign > 0 ? 0 : out.length, big).h;
      const bend = angle(away, into);
      if (Math.abs(bend) > 2.45) continue;
      exits.push({ out, sign, bend });
    }
    // A closed end has a paved turning bulb in the road mesh.
    if (!exits.length) exits.push({ out: e, sign: -dir, bend: Math.PI });
    const through =
      exits.find((o) => o.out.name === e.name) ??
      exits.find((o) => Math.abs(o.bend) < 0.28);
    const data = {
      node,
      entry,
      marked,
      line: arm.trim + 4.42,
      yieldLine: arm.fork ? 8 : arm.trim + 1.6,
      exits,
      through,
    };
    lanes.set(key, data);
    return data;
  }
  function connector(e, dir, big, a, exit) {
    // Follow a tangent-continuous cubic from the incoming lane into the
    // outgoing lane. Cache arc length for nearly constant speed on bends.
    const { out, sign, bend } = exit;
    const bulb = out === e;
    const run = bulb
      ? 4.5
      : Math.min(
          e.length * 0.33,
          Math.max(5, out.width / 2 + 2.4),
          a.marked ? a.line - 0.55 : Infinity,
        );
    const leave = bulb
      ? 4.5
      : Math.min(out.length * 0.33, Math.max(5, e.width / 2 + 2.4));
    const start = lane(e, dir, dir > 0 ? e.length - run : run, big);
    const s = sign > 0 ? leave : out.length - leave;
    const end = lane(out, sign, s, big);
    const reach = bulb
      ? 9
      : Math.min(distance(start, end) * 0.44, Math.max(run, leave));
    const x1 = start.x + Math.sin(start.h) * reach,
      z1 = start.z - Math.cos(start.h) * reach;
    const x2 = end.x - Math.sin(end.h) * reach,
      z2 = end.z + Math.cos(end.h) * reach;
    const samples = [];
    let length = 0;
    for (let i = 0; i <= 32; i++) {
      const t = i / 32,
        u = 1 - t;
      const position = (a, b, c, d) =>
        u * u * u * a + 3 * u * t * (u * b + t * c) + t * t * t * d;
      const tangent = (a, b, c, d) =>
        u * u * (b - a) + 2 * u * t * (c - b) + t * t * (d - c);
      const x = position(start.x, x1, x2, end.x),
        z = position(start.z, z1, z2, end.z);
      const h = Math.atan2(
        tangent(start.x, x1, x2, end.x),
        -tangent(start.z, z1, z2, end.z),
      );
      if (i) length += distance(samples[i - 1], { x, z });
      samples.push({ x, z, y: start.y + (end.y - start.y) * t, h, length });
    }
    return { node: a.node, out, sign, bend, s, run, length, samples };
  }
  function pose(u) {
    if (u.progress < 0) {
      const e = plan.edges[u.edge];
      const p = lane(e, u.dir, u.s, u.n < 2);
      if (e.elevated) p.grade = plan.sample(e.id, u.s, u.dir).grade;
      return p;
    }
    const { samples } = u.path;
    let i = 1;
    while (i < 32 && samples[i].length < u.progress) i++;
    const p = samples[i - 1],
      q = samples[i],
      d = q.length - p.length;
    const t = (u.progress - p.length) / Math.max(d, 0.0001);
    return {
      x: p.x + t * (q.x - p.x),
      z: p.z + t * (q.z - p.z),
      y: p.y + t * (q.y - p.y),
      h: p.h + t * angle(q.h, p.h),
      grade: (q.y - p.y) / Math.max(0.0001, d),
    };
  }
  function release(u) {
    if (u.path && junctions.get(u.path.node.id) === u)
      junctions.delete(u.path.node.id);
    u.path = null;
    u.progress = -1;
    u.committed = false;
  }
  function spawn(u, i, p, player, time) {
    release(u);
    u.g.visible = u.active = u.inRange = false;
    const e = i < 4 ? near[0] : near[Math.floor(rand() * near.length)];
    const big = u.n < 2;
    if (big && e.width < 8) return false;
    const s =
      e.id === p.edge
        ? p.s + (rand() > 0.35 ? 1 : -1) * (25 + rand() * 124)
        : rand() * e.length;
    const dir = rand() < 0.5 ? -1 : 1;
    const a = approach(e, dir, big);
    const { start, end } = roads[e.id];
    // Traffic enters from beyond a merge or crossing, never at its apex.
    if (s < start.trim + 14 || e.length - s < end.trim + 14) return false;
    if ((dir > 0 ? e.length - s : s) < (a.marked ? a.line : 8) + size(u) + 9)
      return false;
    const point = lane(e, dir, s, big);
    const d = sq(point.x - player.x, point.z - player.z);
    if (d > 145 ** 2 || d < (time < 1 ? 16 : 56) ** 2) return false;
    // Do not feed an already blocked lane beside a parked rickshaw.
    let waiting = 0;
    for (const v of cars) {
      if (!v.active) continue;
      if (
        stationary > 2 &&
        v.edge === e.id &&
        v.dir === dir &&
        v.speed < 0.4 &&
        (s - v.s) * dir < 0 &&
        ++waiting >= 3
      )
        return false;
      if (
        v.edge === e.id &&
        v.dir === dir &&
        Math.abs(v.s - s) < (e.width < 6 ? 60 : 26)
      )
        return false;
      if (sq(point.x - v.g.position.x, point.z - v.g.position.z) < 14 ** 2)
        return false;
    }
    u.edge = e.id;
    u.dir = dir;
    u.s = s;
    u.speed = e.width < 6 ? 3.8 : big ? 6 : 8;
    u.active = true;
    u.g.position.set(point.x, point.y, point.z);
    u.g.rotation.y = -point.h;
    return true;
  }
  function canEnter(u, player, p) {
    const { node, bend } = u.path;
    // Never grant priority to the second vehicle before the first. It
    // would hold the reservation while blocking its own leader.
    for (const other of cars) {
      if (
        other !== u &&
        other.active &&
        other.edge === u.edge &&
        other.dir === u.dir &&
        (other.s - u.s) * u.dir > 0 &&
        other.progress < 0
      )
        return false;
    }
    // On a shared slip-road deck the two inner lanes cross each other.
    // Clear incoming vehicles before releasing the opposite stream.
    const exit = roads[u.path.out.id];
    const out = u.path.sign > 0 ? exit.start : exit.end;
    if (out === out.fork?.right) {
      const incoming = out.fork.left;
      for (const car of cars) {
        if (
          !car.active ||
          car.edge !== incoming.edge.id ||
          car.dir !== (incoming.back ? 1 : -1)
        )
          continue;
        if (
          (incoming.back ? incoming.edge.length - car.s : car.s) < incoming.trim
        )
          return false;
      }
    }
    const holder = junctions.get(node.id);
    if (holder && holder !== u) {
      if (Math.abs(holder.path.bend) > 0.35 || Math.abs(bend) > 0.35)
        return false;
      if (Math.abs(Math.cos(holder.g.rotation.y - u.g.rotation.y)) < 0.9)
        return false;
    }
    if (Math.abs(player.y - node.y) > 2) return true;
    // A parked auto by the junction should block only turns that pass
    // through its footprint. Account for a long vehicle's front overhang.
    if (stationary > 2) {
      for (const point of u.path.samples) {
        const x = point.x - player.x,
          z = point.z - player.z;
        const s = Math.sin(point.h),
          c = Math.cos(point.h);
        if (
          Math.abs(x * s - z * c) < size(u) + 2.75 &&
          Math.abs(x * c + z * s) < width(u) + 1.58
        )
          return false;
      }
      return true;
    }
    // Do not turn across a rickshaw already approaching the crossing.
    // A following vehicle in our own lane must be allowed to follow us.
    const dx = node.x - player.x,
      dz = node.z - player.z;
    if (p.edge !== u.edge || Math.abs(bend) > 0.35) {
      const radius = Math.max(7, plan.edges[p.edge].width * 0.5 + 2);
      const along = dx * Math.sin(player.h) - dz * Math.cos(player.h);
      if (
        p.edge === u.edge &&
        (p.s - u.s) * u.dir < 0 &&
        plan.edges[p.edge].width < 7
      )
        return true;
      if (
        dx * dx + dz * dz < radius * radius ||
        (along > 0 &&
          playerSpeed > 0.8 &&
          along < playerSpeed * 3.3 + radius &&
          Math.abs(dx * Math.cos(player.h) + dz * Math.sin(player.h)) < radius)
      )
        return false;
    }
    return true;
  }
  function step(p, player, dt, time, parked=null) {
    if (p.edge !== current) {
      current = p.edge;
      const e = plan.edges[p.edge];
      near = Array.from(
        new Set([p.edge, ...plan.nodes[e.a].edges, ...plan.nodes[e.b].edges]),
        (id) => plan.edges[id],
      );
    }
    const dx = lastPlayer ? player.x - lastPlayer.x : 0,
      dz = lastPlayer ? player.z - lastPlayer.z : 0;
    playerSpeed = dt > 0 ? Math.min(16, Math.sqrt(dx * dx + dz * dz) / dt) : 0;
    player = {
      x: player.x,
      z: player.z,
      y: player.y,
      h:
        playerSpeed > 0.08 ? Math.atan2(dx, -dz) : (lastPlayer?.h ?? p.heading),
    };
    lastPlayer = player;
    stationary = playerSpeed < 0.08 ? stationary + dt : 0;
    for (let i = 0; i < cars.length; i++) {
      const u = cars[i],
        loc = u.g.position;
      if (!u.active || sq(loc.x - player.x, loc.z - player.z) > 175 ** 2) {
        if (!spawn(u, i, p, player, time)) continue;
      }
      const e = plan.edges[u.edge],
        end = u.dir > 0 ? e.length - u.s : u.s;
      const big = u.n < 2,
        half = size(u),
        w = width(u);
      const pt = pose(u),
        s = Math.sin(pt.h),
        c = Math.cos(pt.h);
      let target = e.width < 6 ? 3.8 : big ? 8 : 10;
      let gap = Infinity;
      const { start, end: finish } = roads[e.id];
      const arm = u.dir > 0 ? finish : start;
      if (arm.fork && end < arm.trim + 34 && end > arm.trim + half) {
        const sibling = arm.fork.left === arm ? arm.fork.right : arm.fork.left;
        if (arm === arm.fork.left) {
          for (const car of cars) {
            if (!car.active) continue;
            const leaving =
              car.edge === sibling.edge.id &&
              car.dir === (sibling.back ? -1 : 1);
            if (
              (leaving &&
                (sibling.back ? sibling.edge.length - car.s : car.s) <
                  sibling.trim + 10) ||
              (car.committed && car.path.out.id === sibling.edge.id)
            ) {
              gap = Math.min(gap, end - arm.trim - half - 0.4);
            }
          }
        }
        const entering = sibling.edge.id === p.edge || p.edge === e.id;
        if (entering && stationary < 2 && Math.abs(pt.y - player.y) < 3) {
          const spoke = p.edge === e.id ? arm : sibling;
          const outward = spoke.back ? spoke.edge.length - p.s : p.s;
          const axis = spoke.outward(outward);
          if (
            outward < arm.trim + 10 &&
            (outward < 15 ||
              axis.nz * Math.sin(player.h) + axis.nx * Math.cos(player.h) >
                0.15)
          )
            gap = Math.min(gap, end - arm.trim - half - 0.4);
        }
      }
      if (end < 48) {
        const a = approach(e, u.dir, big);
        if (!u.path) {
          const exit =
            a.through && rand() < 0.74
              ? a.through
              : a.exits[Math.floor(rand() * a.exits.length)];
          u.path = exit.path ??= connector(e, u.dir, big, a, exit);
        }
        const line = a.marked
          ? a.line
          : Math.max(u.path.run, a.node.edges.length > 1 ? a.yieldLine : 0);
        const room = end - line - half - 0.38;
        if (!u.committed && room < 14) {
          const red = a.marked && !green(a.entry, time);
          const clear = canEnter(u, player, p);
          if (!clear || red) gap = Math.max(0, room);
          else if (room < 0.5 + (u.speed * u.speed) / 10) {
            u.committed = true;
            junctions.set(a.node.id, u);
          }
        }
        if (Math.abs(u.path.bend) > 0.35) {
          const speed = Math.abs(u.path.bend) > 1.9 ? 2.8 : 4.7;
          target = Math.min(
            target,
            Math.sqrt(speed * speed + 6 * Math.max(0, end - u.path.run - 1)),
          );
        }
      }
      function avoid(q, h, length, breadth) {
        const x = q.x - pt.x,
          z = q.z - pt.z,
          forward = x * s - z * c;
        if (forward <= 0 || forward > 35 || Math.abs(pt.y - q.y) > 1.9) return;
        const turn = h - pt.h,
          cos = Math.abs(Math.cos(turn)),
          sin = Math.abs(Math.sin(turn));
        if (Math.abs(x * c + z * s) > w + breadth * cos + length * sin + 0.14)
          return;
        const free = forward - half - length * cos - breadth * sin;
        gap = Math.min(gap, free - 1.25);
      }
      avoid(player, player.h, parked?.36:1.24, parked?.28:.7);
      if(parked)avoid(parked,parked.heading,1.24,.7);
      for (const other of cars) {
        if (other === u || !other.active) continue;
        const q = other.g.position;
        if (Math.abs(q.x - pt.x) > 36 || Math.abs(q.z - pt.z) > 36) continue;
        avoid(q, -other.g.rotation.y, size(other), width(other));
      }
      // Progressive braking with a soft final metre. Do not creep into a
      // stopped queue when the physics rate changes.
      gap = Math.max(0, gap);
      target = Math.min(target, Math.sqrt(9 * gap), gap * 1.65);
      u.speed = Math.min(
        u.speed + dt * 2.65,
        Math.max(u.speed - dt * 8, target),
      );
      const step = Math.min(gap, u.speed * dt);
      if (u.progress >= 0) u.progress += step;
      else if (u.path && end - step <= u.path.run)
        u.progress = u.path.run - end + step;
      else u.s += u.dir * step;
      if (u.progress >= 0 && u.progress >= u.path.length) {
        const { out, sign, s, length } = u.path;
        u.edge = out.id;
        u.dir = sign;
        u.s = s + sign * (u.progress - length);
        release(u);
      }
      const a = pose(u);
      loc.set(a.x, a.y, a.z);
      u.g.rotation.set(Math.atan(a.grade || 0), -a.h, 0, "YXZ");
      u.inRange = sq(loc.x - player.x, loc.z - player.z) < 125 ** 2;
    }
  }
  function proximity(x, z, y, h) {
    const c = Math.cos(h),
      s = Math.sin(h);
    const status = {
      gap: Infinity,
      hit: false,
      blocked: false,
      danger: false,
      door: false,
    };
    for (const u of cars) {
      const p = u.g.position;
      if (!u.inRange || Math.abs(y - p.y) > 1.9) continue;
      const dx = p.x - x,
        dz = p.z - z,
        across = dx * c + dz * s,
        ahead = dx * s - dz * c;
      const dh = h + u.g.rotation.y;
      // A vehicle crossing our path can reach our lane before we would
      // otherwise see an obstacle directly in front. Forecast its occupancy
      // separately from the physical overlap used for the actual impact.
      if (ahead > 0 && ahead < 40 && u.speed > 0.4) {
        const lateral = -u.speed * Math.sin(dh);
        if (Math.abs(lateral) > 0.8 && across * lateral < 0) {
          const crossing = -across / lateral;
          const forward = ahead + u.speed * Math.cos(dh) * crossing;
          const dt = (size(u) + 1.3) / u.speed;
          if (
            crossing < 2.5 &&
            forward > 0 &&
            Math.abs(forward - playerSpeed * crossing) < 3 + playerSpeed * dt
          )
            status.gap = Math.min(status.gap, forward - width(u) - 1.22);
        }
      }
      const long =
        size(u) * Math.abs(Math.cos(dh)) + width(u) * Math.abs(Math.sin(dh));
      const side =
        width(u) * Math.abs(Math.cos(dh)) + size(u) * Math.abs(Math.sin(dh));
      // Test the axes of both oriented bodies so a turning vehicle's
      // empty bounding-box corners do not count as physical impacts.
      if (Math.abs(across) < side + 0.66 && Math.abs(ahead) < long + 1.22) {
        const ca = Math.cos(dh),
          sa = Math.sin(dh);
        if (
          Math.abs(across * ca + ahead * sa) <
            width(u) + 0.66 * Math.abs(ca) + 1.22 * Math.abs(sa) &&
          Math.abs(ahead * ca - across * sa) <
            size(u) + 1.22 * Math.abs(ca) + 0.66 * Math.abs(sa)
        )
          status.hit = true;
      }
      if (ahead > 0 && Math.abs(across) < side + 0.7)
        status.gap = Math.min(status.gap, ahead - long - 1.22);
      if (Math.abs(across) < side + 1 && ahead > 0 && ahead < long + 8)
        status.blocked = true;
      if (Math.abs(across) < side + 1 && Math.abs(ahead) < long + 2)
        status.danger = true;
      if (across < 0 && across > -side - 2.2 && Math.abs(ahead) < long + 1.2)
        status.door = true;
    }
    return status;
  }
  function draw(p, player, time, weather, quality, sideSign) {
    for (const u of cars)
      u.g.visible =
        u.inRange && !(sideSign && distance(u.g.position, player) < 4.4);
    for (const [i, u] of peds.entries()) {
      if (i > 16 + quality * 6) {
        u.g.visible = false;
        continue;
      }
      if (!u.active || distance(u.g.position, player) > 84) {
        u.g.visible = u.active = false;
        const e =
          near[Math.floor(rand() * Math.min(near.length, 2))] ||
          plan.edges[p.edge];
        if (e.elevated || e.kind === "tunnel") continue;
        const at =
          e.id === p.edge ? p.s + rand() * 130 - 65 : rand() * e.length;
        if (at < 15 || at > e.length - 15) continue;
        const q = plan.sample(e.id, at);
        if (distance(q, player) > 75) continue;
        u.edge = e.id;
        u.home = at;
        u.start = time;
        u.hold = null;
        u.dir = rand() < 0.5 ? -1 : 1;
        u.side = i % 2 ? 1 : -1;
        u.active = true;
      }
      const e = plan.edges[u.edge];
      // Pause the walking clock at the driveway while the auto crosses.
      // Resume at the same footfall even after a long stop.
      if (u.hold != null) {
        u.start += time - u.hold;
        u.hold = null;
      }
      const phase = (time - u.start) * (i % 3 ? 1 : 0.15);
      const at = u.home + u.dir * 11 * Math.sin(phase / 11);
      if (e.id === 168 && u.side < 0 && plan.society) {
        const site = plan.society.local(player.x, player.z);
        const approaching = (at - 87) * u.dir * Math.cos(phase / 11) < 0;
        const distance = Math.abs(at - 87);
        if (approaching && distance > 3.8 && distance < 4.8 &&
            Math.abs(site.x - 353) < 132 && Math.abs(site.z - 1725) < 145)
          u.hold = time;
      }
      const q = plan.sample(
        u.edge,
        at,
        1,
        u.side * (e.width / 2 + (e.width < 5 ? 0.52 : 1.13)),
      );
      u.g.position.set(q.x, 2.15, q.z);
      u.g.rotation.y =
        -q.heading + (u.dir * Math.cos(phase / 11) > 0 ? Math.PI : 0);
      u.g.visible = distance(q, player) < 48;
      if (u.g.visible && (u.last == null || time - u.last > 0.06)) {
        u.g.userData.walk(phase * 5 + i);
        u.last = time;
      }
    }
    const home = plan.sample(168, 211, 1, 4.4);
    cow.position.set(home.x, 2.15, home.z);
    cow.visible = weather !== 9 && distance(player, home) < 60;
    for (const [i, b] of birds.entries()) {
      const q = plan.sample(168, 187 + i * 1.06, 1, 0.2 + ((i * 1.62) % 2.5)),
        d = distance(q, player);
      b.visible = d < 38 && weather !== 9;
      if (!b.visible) continue;
      const lift = Math.max(0, 8 - d);
      b.scale.setScalar(0.69);
      b.position.set(
        q.x + lift * (0.68 + 0.13 * i),
        2.04 + lift * (0.36 + 0.082 * i),
        q.z + (i % 2 ? 1 : -1) * lift * 0.9,
      );
      b.userData.flap(lift ? Math.sin(time * 31 + i) : null);
    }
  }
  return {
    vehicles:cars,
    pedestrians:peds,
    step,
    draw,
    proximity,
    reset() {
      lastPlayer = null;
      stationary = playerSpeed = 0;
      junctions.clear();
      cars.forEach((u) => (u.inRange = u.active = false));
      peds.forEach((u) => (u.active = false));
      current = -1;
    },
  };
}
