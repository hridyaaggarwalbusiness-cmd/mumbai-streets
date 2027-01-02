import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { init, importNavMesh, Crowd } from "recast-navigation";
import {
  places,
  metres,
  distance,
  family,
  gada,
  byFlat,
} from "../src/life/places.js";
const points = places(
  JSON.parse(readFileSync("public/society/society-layout.json")),
);
for (const id of gada.ids) assert.equal(byFlat.get(id), gada);
for (const id of gada.members) assert.equal(family.get(id), gada);
await init();
const { navMesh } = importNavMesh(
  new Uint8Array(readFileSync("public/life/society.nav")),
);
const crowd = new Crowd(navMesh, { maxAgents: 40, maxAgentRadius: 0.85 });
function run(pairs) {
  const agents = pairs.map(([start, end]) => {
    const a = crowd.addAgent(metres(points[start]), {
      radius: 0.31,
      height: 1.72,
      maxSpeed: 1.5,
      maxAcceleration: 4,
      collisionQueryRange: 3,
      separationWeight: 2,
      updateFlags: 31,
    });
    assert(a.requestMoveTarget(metres(points[end])));
    return { a, end, prev: a.position() };
  });
  let closest = 100;
  for (let i = 0; i < 45 * 82; i++) {
    crowd.update(1 / 45);
    for (const row of agents) {
      const p = row.a.position();
      if (!row.link && !row.a.overOffMeshConnection())
        assert(
          distance(p, row.prev) < 0.28,
          JSON.stringify([row.end, row.prev, p]),
        );
      row.prev = p;
      row.link = row.a.overOffMeshConnection();
    }
    if (agents.length === 2)
      closest = Math.min(closest, distance(agents[0].prev, agents[1].prev));
  }
  for (const { a, end, prev } of agents) {
    assert(
      distance(prev, metres(points[end])) < 0.54,
      JSON.stringify([end, prev]),
    );
    crowd.removeAgent(a);
  }
  assert(closest > 0.54, closest + " clearance");
  console.log(pairs, closest);
}
run([
  ["clean", "store"],
  ["store", "clean"],
]);
run(
  [
    ["pitch", "living"],
    ["pitch", "carrom"],
  ].map((v, i) => (i ? ["inspect", v[1]] : v)),
);
for (const pair of [
  ["living", "bedroom"],
  ["bedroom", "kitchen"],
  ["kitchen", "walk"],
  ["walk", "prayer"],
  ["carrom", "store"],
  ["pitch", "bay10"],
  ["bay2", "pitch"],
])
  run([pair]);
crowd.destroy();
navMesh.destroy();
