import assert from "node:assert/strict";
import { Group } from "three";
import data from "../CITY_PLAN.json" with { type: "json" };
import { network } from "../src/city/network.js";
import { alignRoads } from "../src/roads/alignment.js";
import { commuters } from "../src/city/commuters.js";

const plan = network(data);
const { roads } = alignRoads(plan);
function agent(edge, n, fromEnd, speed = 7) {
  const s = plan.edges[edge].length - fromEnd;
  const g = new Group();
  g.position.copy(plan.sample(edge, s));
  return { g, active: true, dir: 1, edge, n, s, speed, progress: -1 };
}

function roadTest(edge, cars, dt) {
  const e = plan.edges[edge];
  const origin = plan.sample(edge, e.length - 69);
  let go = false,
    time = 0;
  const traffic = commuters(plan, cars, [], [], null, (heading) => {
    const axis = roads[edge].end.outward(roads[edge].end.trim + 1.64);
    assert(
      Math.abs(Math.sin(heading) - axis.nz) < 1e-6,
      "signal phase axis differs from lamp",
    );
    return go;
  });
  function advance(seconds) {
    for (let i = 0; i < Math.round(seconds / dt); i++) {
      time += dt;
      const poses = cars.map((u) => u.g.position.clone());
      traffic.step(origin, origin, dt, time);
      for (const [index, car] of cars.entries()) {
        const delta = poses[index].distanceTo(car.g.position);
        if (time > dt) assert(delta <= 12 * dt, "vehicle teleported");
      }
    }
  }
  return { advance, green: () => (go = true), traffic };
}

for (const rate of [20, 30, 60]) {
  const bus = agent(1, 0, 40),
    bike = agent(1, 3, 58);
  const test = roadTest(1, [bus, bike], 1 / rate);
  test.advance(10);
  assert(bus.speed < 0.01 && bike.speed < 0.01, "queue did not stop");
  const line = plan.edges[1].length - roads[1].end.trim - 4.42;
  assert(
    bus.s + 5.1 < line && bus.s + 5.1 > line - 0.6,
    "bus nose crossed or missed stop line",
  );
  assert(bus.s - bike.s > 5.1 + 1, "queue overlap");
  test.green();
  test.advance(12);
  assert.notEqual(bus.edge, 1, "bus failed to leave junction");
  assert.notEqual(bike.edge, 1, "following bike starved");
}

// Local 03 used to stall at its eastern merge.
const bike = agent(172, 3, 42, 3.8);
const local = roadTest(172, [bike], 1 / 30);
local.advance(18);
assert.notEqual(bike.edge, 172, "blocked at Local 03");
assert.equal(bike.progress, -1, "junction reservation still active");

// Separate the time-to-conflict forecast from actual body collision tests.
const u = agent(1, 3, 45);
const traffic = commuters(plan, [u], [], [], null, () => true);
const p = plan.sample(1, 210);
traffic.step(p, p, 0, 0);
traffic.step(p, { ...p, z: p.z - 0.3 }, 0.03, 0.03);
u.inRange = true;
u.g.position.set(8, 2, -10);
u.g.rotation.y = Math.PI / 2;
u.speed = 8;
const warning = traffic.proximity(0, 0, 2, 0);
assert(
  warning.gap > 0 && warning.gap < 10 && !warning.hit,
  "approaching cross traffic",
);
u.g.rotation.y = -Math.PI / 2;
assert.equal(
  traffic.proximity(0, 0, 2, 0).gap,
  Infinity,
  "departing cross traffic",
);
u.g.position.set(0, 2, 0);
assert(traffic.proximity(0, 0, 2, 0).hit, "physical collision disabled");
assert(!traffic.proximity(0, 0, 8, 0).hit, "overpass false positive");
traffic.reset();
assert(!traffic.proximity(0, 0, 2, 0).hit, "stale hit after reset");

// The lower end of Station slip and road 57 share 177 m of tarmac.
// One vehicle must wait outside the deck until the other clears it.
const ramp = plan.edges[136];
const incoming = agent(136, 1, 203, 8);
const outgoing = agent(57, 3, plan.edges[57].length - 95, 10);
const fork = commuters(plan, [incoming, outgoing], [], [], null, () => true);
const observer = plan.sample(136, ramp.length - 145, 1, 24);
let yielded = false;
for (let t = 0; t < 450; t++) {
  fork.step(observer, observer, 1 / 30, t / 30);
  if (incoming.speed < 0.1) yielded = true;
  assert(
    incoming.g.position.distanceTo(outgoing.g.position) > 5.2,
    "oncoming traffic met on shared deck",
  );
}
assert(yielded, "opposing merge did not yield");
assert(incoming.speed > 5 && outgoing.speed > 5, "fork remained locked");
console.log("Traffic regression checks passed");
