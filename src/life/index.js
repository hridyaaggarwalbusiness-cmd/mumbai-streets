import { equipment } from "./props.js";
import { simulation } from "./simulation.js";
import { wardrobe } from "./motion.js";
import { dialogue } from "./dialogue.js";
import { furnish } from "./home.js";
import { raw, metres, distance } from "./places.js";
import { societyFloor } from "../city/societyFloor.js";
const key = "gulmohar.society.v1";
export async function neighbourhood({
  scene,
  site,
  shift,
  gps,
  limit,
  renderer,
  camera,
}) {
  const response = await fetch("./life/society.nav");
  if (!response.ok) throw Error("Society navigation unavailable");
  let memory = {};
  try {
    memory = JSON.parse(localStorage.getItem(key)) || {};
  } catch {}
  const sim = await simulation(
    new Uint8Array(await response.arrayBuffer()),
    site.layout,
    memory,
    limit,
  );
  const props = equipment(scene, site),
    models = wardrobe(scene, site, renderer, camera),
    room = furnish(scene, site);
  const save = () => {
    try {
      localStorage.setItem(key, JSON.stringify(sim.snapshot()));
    } catch {}
  };
  window.addEventListener("pagehide", save);
  const ui = dialogue(sim, shift, gps, memory, save);
  const local = (p) => {
    const q = site.local(p.x, p.z);
    return { x: q.x * 0.03, y: p.y - site.height + 0.03, z: q.z * 0.03 };
  };
  const world = ([x, y, z]) => site.world(x, z, y);
  let clock = 0,
    saveIn = 10,
    observer,
    walk,
    car,
    horn = false,
    inFlight = 0,
    passenger = null,
    pose = null;
  function update(dt, w, vehicle, speed, hide) {
    car = vehicle;
    walk = w;
    observer = local(w || car);
    const booked = shift.booking?.name || shift.ride?.resident;
    if (passenger && passenger.name !== booked) {
      passenger.booked = passenger.ride = false;
      if (passenger.paid) passenger.record.trust++;
      passenger.paid = false;
      sim.choose(passenger);
      passenger = null;
    }
    if (booked && !passenger) {
      passenger = sim.people.find((n) => n.name === booked);
      if (passenger) passenger.booked = true;
    }
    if (passenger) {
      if (shift.phase === "COMPLETED" && !shift.ride?.cancelled)
        passenger.paid = true;
      passenger.ride = !!(shift.ride?.resident || shift.candidate?.resident);
      if (passenger.ride) passenger.hidden = true;
    }
    const auto = local(car);
    auto.heading = car.heading + site.yaw;
    sim.update(dt, observer, auto, site.gate, !!w);
    clock += dt;
    saveIn -= dt;
    if (saveIn < 0) {
      save();
      saveIn = 12;
    }
    ui.update(
      observer,
      !!w && !w.board && !w.busy,
      Math.abs(speed),
      horn,
      hide,
    );
    horn = false;
  }
  function stream(n) {
    if (n.loading || n.retryAt > sim.now) return n.loading;
    inFlight++;
    return (n.loading = models
      .load(n)
      .then((model) => (n.model = model))
      .catch((e) => {
        n.loading = null;
        n.retryAt = sim.now + 15;
        console.warn("Resident unavailable", n.name, e);
      })
      .finally(() => inFlight--));
  }
  function draw(quality) {
    if (!observer) return;
    const viewer = walk || car,
      limit = [23, 30, 38, 44][quality],
      inside = !!walk?.gada;
    room.visible = inside;
    props(null);
    let closest;
    for (const n of sim.people) {
      const [x, h, z] = raw(n.p),
        interior = h > 90 && z < 195 && x > 1175 && x < 1805;
      const visible =
        n.range < limit && !n.hidden && !n.ride && inside === interior;
      if (!n.model) {
        if (
          visible &&
          !n.loading &&
          !(n.retryAt > sim.now) &&
          (!closest || closest.range > n.range)
        )
          closest = n;
        continue;
      }
      if (!visible) {
        n.model.root.visible = false;
        continue;
      }
      const f = societyFloor(x, z, h);
      const at = site.world(
        x,
        z,
        f >= 0 && Math.abs(f - h) < 9 ? f : Math.round(h - 0.66),
      );
      if ((x - 1318) ** 2 + (z - 706) ** 2 < 135 ** 2) at.y += 0.029;
      let target =
        n.partner && !n.partner.hidden
          ? world(raw(n.partner.p))
          : world(sim.points.mosaic);
      if (
        n.talk ||
        (n.greet > 0 &&
          !["clean", "cricket", "carrom", "customer", "store"].includes(
            n.action,
          ))
      )
        target = viewer;
      else if (n.state === "doing") {
        const look = {
          store: "customer",
          clean: "sakharam",
          cricket: "pitch",
          prayer: "temple",
          carrom: "board",
          customer: "store",
        };
        if (look[n.action]) target = world(sim.points[look[n.action]]);
      }
      props(n, sim.now);
      n.model.draw(clock, sim.now, at, target, n.range);
    }
    if (pose) {
      pose.actor.model.ride(pose.p, sim.now);
      pose = null;
    }
    if (closest && inFlight < 2) stream(closest);
    clock = 0;
  }
  function contact(x, z, y, r) {
    if (!observer || Math.hypot(x - site.center.x, z - site.center.z) > 72)
      return;
    const p = local({ x, y, z });
    let hit;
    sim.nearby(p, r + 0.52, (n) => {
      if (
        n.hidden ||
        !n.model ||
        n.ride ||
        !!walk?.gada !== (n.p.z < 5.85 && n.p.y > 2.9)
      )
        return;
      const b = world(raw(n.p)),
        radius = n.name === "Hathi" ? 0.45 : 0.29;
      if (distance(p, n.p) < r + radius)
        hit = { ...b, u: radius, v: radius, c: 1, s: 0 };
    });
    return hit;
  }
  function blocks(car) {
    for (const i of [-0.79, 0, 0.79])
      if (
        contact(
          car.x + i * Math.sin(car.heading),
          car.z - i * Math.cos(car.heading),
          car.y,
          0.76,
        )
      )
        return true;
    return false;
  }
  async function ready() {
    await Promise.all(
      sim.people.filter((n) => n.range < 32 && !n.hidden).map(stream),
    );
  }
  return {
    sim,
    update,
    draw,
    ready,
    contact,
    blocks,
    passengerPose(name, p) {
      const actor = sim.people.find((n) => n.name === name);
      if (!actor?.model) return false;
      pose = { actor, p };
      return true;
    },
    key: ui.key,
    honk() {
      horn = true;
    },
    get talking() {
      return !!ui.current;
    },
    save,
    models,
  };
}
