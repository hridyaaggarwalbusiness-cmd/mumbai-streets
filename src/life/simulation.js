import { Crowd, init, importNavMesh } from "recast-navigation";
import { cast, routine, event, destination } from "./routines.js";
import { metres, places, distance, gada } from "./places.js";
const still = { x: 0, y: 0, z: 0 };
export async function simulation(
  bytes,
  layout,
  memory = {},
  limit = cast.length,
  random = Math.random,
) {
  await init();
  const { navMesh } = importNavMesh(bytes),
    crowd = new Crowd(navMesh, { maxAgents: 48, maxAgentRadius: 0.87 });
  const points = places(layout);
  const nearest = (p) => {
    const hit = crowd.navMeshQuery.findClosestPoint(p, {
      halfExtents: { x: 0.85, y: 0.78, z: 0.85 },
    });
    return hit.success && hit.polyRef ? hit.point : null;
  };
  const people = [],
    bins = new Map();
  let now = memory.time || 0,
    next = now + 32,
    occasion = null,
    elapsed = 0,
    active = false;
  const hour = () => (17 + now / 90) % 24;
  const book = (memory.people ??= {});
  function choose(n, first = false) {
    if (n.booked) return;
    const task = routine(n, hour(), occasion, random);
    if (first && hour() >= 16 && hour() < 19) {
      const setup = {
        Taarak: "soda",
        Madhavi: "customer",
        Anjali: "walk",
        Daya: "prayer",
        Popatlal: "soda",
        Roshan: "meeting",
        Babita: "meeting",
        Iyer: "carrom",
      };
      if (setup[n.name]) task.place = task.action = setup[n.name];
      if (!setup[n.name] && task.place === "soda" && n.name !== "Sodhi") {
        task.action = task.place = n.i % 2 ? "meeting" : "walk";
      }
    }
    const center = metres(destination(n, task, points));
    let to = nearest(center) || nearest(metres(points[task.place]));
    if (!to)
      throw Error("Invalid location for " + n.name + " at " + task.place);
    // Reserve standing room around shared tables, entrances and balconies.
    const free = (q) =>
      q &&
      !people.some(
        (m) =>
          m !== n &&
          distance(m.to, q) <
            (n.name === "Hathi" || m.name === "Hathi" ? 0.85 : 0.7),
      );
    if (!free(to) && !["home", "work"].includes(task.action)) {
      for (let j = 0; j < 36; j++) {
        const r = 0.81 + Math.floor(j / 12) * 0.74,
          angle = j * 2.4;
        const q = nearest({
          x: center.x + Math.sin(angle) * r,
          y: center.y,
          z: center.z + Math.cos(angle) * r,
        });
        if (free(q)) {
          to = q;
          break;
        }
      }
    }
    Object.assign(n, task, {
      to,
      bypass: null,
      stuck: 0,
      progress: Infinity,
      until: now + 22 + random() * 43,
    });
    if (!n.p || (!active && !n.agent)) n.p = to;
    n.state = distance(n.p, to) < 0.39 ? "doing" : "travel";
    if (n.agent) {
      if (n.state === "travel") n.agent.requestMoveTarget(to);
      else n.agent.resetMoveTarget();
    }
  }
  for (const profile of cast.slice(0, limit)) {
    const record = (book[profile.name] ??= {
      visits: 0,
      trust: 0,
      friends: {},
    });
    const n = {
      ...profile,
      record,
      velocity: still,
      think: now + profile.i * 0.036,
      greet: 0,
      speaking: 0,
      cooldown: 0,
    };
    choose(n, true);
    const last = record.at;
    if (last && [last.x, last.y, last.z].every(Number.isFinite)) {
      const valid = nearest(last);
      if (valid) {
        n.p = valid;
        n.state = distance(n.p, n.to) < 0.4 ? "doing" : "travel";
      }
    }
    people.push(n);
  }
  function add(n) {
    // At an enclosed doorway let the previous occupant clear the threshold.
    if (people.some((m) => m.agent && distance(m.p, n.p) < 0.6)) {
      n.hidden = true;
      return;
    }
    n.agent = crowd.addAgent(n.p, {
      radius: n.name === "Hathi" ? 0.46 : n.kid ? 0.275 : 0.325,
      height: n.kid ? 1.38 : 1.78,
      maxAcceleration: 4.7,
      maxSpeed: n.pace,
      collisionQueryRange: 3.7,
      pathOptimizationRange: 10,
      separationWeight: 1.7,
      updateFlags: 31,
    });
    if (n.state === "travel") n.agent.requestMoveTarget(n.to);
  }
  function remove(n) {
    if (n.agent) crowd.removeAgent(n.agent);
    n.agent = null;
    n.velocity = still;
  }
  const cell = (x, z) => Math.floor(x / 4) * 1024 + Math.floor(z / 4);
  function nearby(p, r, visit) {
    for (let x = p.x - r; x <= p.x + r + 4; x += 4)
      for (let z = p.z - r; z <= p.z + r + 4; z += 4) {
        const group = bins.get(cell(x, z));
        if (group) for (const n of group) if (distance(p, n.p) < r) visit(n);
      }
  }
  function think(n) {
    n.think = now + (n.range < 18 ? 0.32 : 1.6) + random() * 0.16;
    if (n.talk || n.link || n.ride) return;
    if (n.state === "travel") {
      if (n.bypass && n.agent) {
        if (distance(n.p, n.bypass) < 0.46 || now > n.resume) {
          n.bypass = null;
          n.progress = Infinity;
          n.agent.requestMoveTarget(n.to);
        }
        return;
      }
      const d = distance(n.p, n.to);
      if (d < 0.42) {
        n.agent?.resetMoveTarget();
        n.state = "doing";
        n.until = now + 18 + random() * 34;
      } else if (n.agent) {
        if (d < n.progress - 0.13) {
          n.progress = d;
          n.stuck = now;
        } else if (now - n.stuck > 6) {
          // Replan from the current polygon. Never snap to the goal.
          n.progress = Infinity;
          if (d < 1.15) {
            n.state = "doing";
            n.agent.resetMoveTarget();
            n.until = now + 13;
          } else if (n.p.z > 42 && !n.retry) {
            // The parked auto can leave a blind pocket between the shop
            // benches and its front wheel. Lead the walker around its flank.
            const left = obstacles[2]?.position().x ?? 10;
            const x = left < 9.6 ? 11.25 : 8.46;
            n.bypass = nearest({
              x,
              y: 0.03,
              z:
                n.to.z < n.p.z
                  ? Math.max(42, n.p.z - 2.6)
                  : Math.min(50, n.p.z + 2.6),
            });
            n.retry = true;
            n.resume = now + 5;
            if (n.bypass) n.agent.requestMoveTarget(n.bypass);
          } else if (n.retry) {
            n.retry = false;
            choose(n);
          } else {
            n.retry = true;
            n.agent.requestMoveTarget(n.to);
          }
        }
      }
    } else if (now > n.until) choose(n);
    if (n.range > 19 || n.state !== "doing") return;
    n.partner = null;
    let score = 0;
    nearby(n.p, n.action === "cricket" ? 6 : 4.2, (m) => {
      if (m === n || m.hidden || m.state !== "doing" || m.talk) return;
      const weight =
        (m.home === n.home || (n.kid && m.kid) ? 3 : 1) +
        (n.record.friends[m.name] || 0) * 0.04 -
        distance(m.p, n.p) * 0.21;
      if (weight > score) {
        score = weight;
        n.partner = m;
        n.friendPlace = m.place;
      }
    });
    if (
      n.partner &&
      now >= (n.nextChat || 0) &&
      !n.partner.speaking &&
      !n.speaking
    ) {
      const m = n.partner;
      n.nextChat = m.nextChat = now + 12 + random() * 14;
      n.speaking = 2.4;
      m.answerAt = now + 2.6;
      const delta = n.action === "argument" ? -1 : 1;
      for (const [a, b] of [
        [n, m],
        [m, n],
      ])
        a.record.friends[b.name] = Math.min(
          30,
          Math.max(-6, (a.record.friends[b.name] || 0) + delta),
        );
    }
  }
  function privateTask(n) {
    return (
      n.state === "doing" &&
      (n.action === "work" ||
        n.action === "pickup" ||
        (n.action === "home" && n.home !== gada))
    );
  }
  // Stationary Detour agents give the crowd a local velocity obstacle for
  // each moving capsule. Only the proxy, never a resident, is repositioned.
  const obstacles = [];
  function obstacle(i, p, radius) {
    let o = obstacles[i];
    if (!p) {
      if (o) crowd.removeAgent(o);
      obstacles[i] = null;
      return;
    }
    if (o && distance(o.position(), p) < 0.075) return;
    const q = nearest(p);
    if (!q || distance(p, q) > 0.75) return obstacle(i, null);
    if (!o)
      o = obstacles[i] = crowd.addAgent(q, {
        radius,
        height: 1.8,
        maxSpeed: 0,
        maxAcceleration: 0,
        updateFlags: 0,
      });
    else o.teleport(q);
  }
  function update(dt, observer, car, gate, walk) {
    now += dt;
    elapsed += dt;
    active = distance(observer, metres(points.pitch)) < 94;
    if (elapsed < (active ? 1 / 31 : 2)) return;
    const step = elapsed;
    elapsed = 0;
    if (now >= next) {
      occasion =
        hour() > 14 && hour() < 21 ? event(occasion?.id, random) : null;
      next = now + 69 + random() * 55;
      for (const n of people) if (!n.talk && !n.link && !n.ride) choose(n);
    }
    if (active) {
      obstacle(0, walk ? observer : null, 0.34);
      for (let i = -1; i <= 1; i++)
        obstacle(
          i + 2,
          {
            x: car.x + i * 0.81 * Math.sin(car.heading),
            y: car.y,
            z: car.z - i * 0.81 * Math.cos(car.heading),
          },
          0.78,
        );
      for (let i = -1; i <= 1; i++)
        obstacle(
          i + 5,
          gate > 0.15 ? metres([353 + i * 46, 1, 1345]) : null,
          0.82,
        );
    }
    for (const bin of bins.values()) bin.length = 0;
    for (const n of people) {
      n.range = distance(observer, n.p);
      if (n.answerAt && now >= n.answerAt) {
        n.speaking = 2.2;
        n.answerAt = 0;
      }
      if (privateTask(n) && !n.link) {
        if (n.agent) remove(n);
        n.hidden = true;
        if (now >= n.think) think(n);
        continue;
      }
      const approaching = n.state === "travel" && distance(n.to, observer) < 42;
      if (active && (n.range < 44 || approaching) && !n.agent && !n.ride)
        add(n);
      if (
        n.agent &&
        (!active || (n.range > 49 && !approaching) || n.ride) &&
        !n.link
      )
        remove(n);
      if (n.agent) {
        const k = cell(n.p.x, n.p.z);
        if (!bins.has(k)) bins.set(k, []);
        bins.get(k).push(n);
      } else if (active && n.hidden && (n.range < 44 || approaching)) {
        continue;
      } else if (!n.agent && !n.ride) {
        n.state = "doing";
        n.p = n.to;
      }
      if (now >= n.think) think(n);
      n.greet = Math.max(0, n.greet - step);
      n.speaking = Math.max(0, n.speaking - step);
      if (n.greet === 0) n.upset = false;
    }
    if (active) {
      crowd.update(Math.min(step, 0.08));
      for (const n of people)
        if (n.agent) {
          n.p = n.agent.position();
          n.velocity = n.agent.velocity();
          n.link = n.agent.overOffMeshConnection();
          n.hidden = n.link || privateTask(n);
        }
    }
  }
  function snapshot() {
    memory.time = now;
    for (const n of people) if (!n.link) n.record.at = n.p;
    return memory;
  }
  return {
    people,
    nearby,
    update,
    points,
    snapshot,
    hour,
    choose,
    get now() {
      return now;
    },
    get occasion() {
      return occasion;
    },
    destroy() {
      crowd.destroy();
      navMesh.destroy();
    },
  };
}
