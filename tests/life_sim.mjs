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
  sim.destroy();
}
