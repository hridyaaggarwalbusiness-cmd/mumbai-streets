import { simulation } from "../src/life/simulation.js";
import { metres } from "../src/life/places.js";
import { Raw } from "recast-navigation";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const layout = JSON.parse(readFileSync("public/society/society-layout.json"));
const bytes = new Uint8Array(readFileSync("public/life/society.nav"));
let seed = 390;
const random = () =>
  (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
const sim = await simulation(bytes, layout, {}, 30, random);
const car = { ...metres([330, 1, 1640]), heading: 0 };
const stops = ["pitch", "soda", "work", "pitch", "board"].map((k) =>
  metres(sim.points[k]),
);
stops.push({ x: 600, y: 0, z: 600 });
const samples = [];
const start = performance.now();
for (let day = 1; day <= 6; day++) {
  for (let i = 0; i < 54000; i++) {
    const view = stops[Math.floor(i / 450) % stops.length];
    sim.update(0.04, view, car, 0, true);
    if (i % 25 === 0)
      for (const n of sim.people)
        assert(Number.isFinite(n.p.x + n.p.y + n.p.z), n.name);
  }
  const saved = JSON.stringify(sim.snapshot());
  assert.equal(Object.keys(JSON.parse(saved).people).length, 30);
  global.gc();
  const row = {
    day,
    seconds: sim.now,
    jsHeap: process.memoryUsage().heapUsed,
    wasm: Raw.Module.HEAPU8.byteLength,
    saveBytes: Buffer.byteLength(saved),
  };
  console.log(JSON.stringify(row));
  samples.push(row);
}
console.log("ms per tick", (performance.now() - start) / 324000);
sim.destroy();
assert(samples.at(-1).jsHeap - samples[1].jsHeap < 2 * 1024 * 1024);
assert.equal(samples.at(-1).wasm, samples[1].wasm);
