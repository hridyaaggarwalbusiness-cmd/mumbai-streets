import { simulation } from "../src/life/simulation.js";
import { distance, metres } from "../src/life/places.js";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const layout = JSON.parse(readFileSync("public/society/society-layout.json"));
const bytes = new Uint8Array(readFileSync("public/life/society.nav"));
let seed = 42;
const random = () =>
  ((seed = Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
for (const count of [2, 7, 20, 30]) {
  const sim = await simulation(bytes, layout, {}, count, random);
  const car = { ...metres([329, 1, 1640]), heading: 0 };
  const start = performance.now();
  let min = Infinity;
  for (let i = 0; i < 45 * 160; i++) {
    const view =
      i < 1800 ? "pitch" : i < 3600 ? "soda" : i < 4700 ? "work" : "pitch";
    sim.update(1 / 45, metres(sim.points[view]), car, 0, true);
    if (i % 45 === 0) {
      for (const n of sim.people) {
        assert(Number.isFinite(n.p.y), n.name);
        if (n.agent && !n.hidden)
          sim.nearby(n.p, 0.7, (m) => {
            if (m !== n && !m.hidden) min = Math.min(min, distance(m.p, n.p));
          });
      }
    }
  }
  console.log(
    count,
    "residents",
    ((performance.now() - start) / 7200).toFixed(3),
    "ms/tick, minimum sampled separation",
    min,
  );
  assert.equal(sim.people.length, count);
  assert(min > 0.49);
  for (let i = 0; i < 1100; i++)
    sim.update(2, { x: 600, y: 0, z: 600 }, car, 0, false);
  assert(sim.people.every((n) => !n.agent || n.link));
  assert(sim.snapshot().time > 2300);
  sim.destroy();
}

// A full local day with the default parking bay occupied. Check actual
// arrivals, including anyone who must get past the parked cab after work.
seed = 158;
const full = await simulation(bytes, layout, {}, 30, random);
const car = { ...metres([330, 1, 1640]), heading: 0 };
const observer = metres([1130, 1, 800]);
const rooms = new Map(),
  tasks = new Set();
let overnight = 0;
for (let i = 0; i < 2160 * 25; i++) {
  full.update(0.04, observer, car, 0, true);
  if (i % 25) continue;
  let home = 0;
  for (const n of full.people) {
    assert(Number.isFinite(n.p.y) && n.p.y >= 0 && n.p.y < 6.6, n.name);
    if (n.state !== "doing") continue;
    tasks.add(n.action);
    if (n.action === "home" && n.home.rooms && distance(n.p, n.to) < 1.2) {
      rooms.set(n.name, n.place);
      home++;
    }
  }
  overnight = Math.max(overnight, home);
}
console.log("Gada family", Object.fromEntries(rooms), overnight, "together");
assert.equal(overnight, 4);
for (const action of [
  "clean",
  "cricket",
  "work",
  "prayer",
  "store",
  "carrom",
  "balcony",
  "walk",
  "customer",
  "inspect",
])
  assert(tasks.has(action), action);
full.destroy();
