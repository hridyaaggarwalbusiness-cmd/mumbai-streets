// Run with npm run nav. Bake metres, +Y up, without touching the player floor.
import { readFileSync, writeFileSync } from "node:fs";
import { init, exportNavMesh, NavMeshQuery } from "recast-navigation";
import { generateTiledNavMesh } from "recast-navigation/generators";
import { societyFloor } from "../src/city/societyFloor.js";
import {
  homes,
  gada,
  metres,
  raw,
  places,
  insideHome,
  distance,
} from "../src/life/places.js";
const layout = JSON.parse(readFileSync("public/society/society-layout.json"));
const points = places(layout),
  vertices = [],
  indices = [],
  links = [];
const barriers = layout.barriers.filter((b) =>
  /^(wall-|gate-|blue-door|planter-|bench-|garden-rail-|court-rail-)/.test(
    b.id,
  ),
);
function ground(x, z) {
  if (
    z > 1698 ||
    (z >= 1350 && (x < 258 || x > 630)) ||
    (z < 1350 && x < 230 && z > 942)
  )
    return -1;
  if (
    barriers.some(({ rect: [a, b, c, d] }) => x > a && x < c && z > b && z < d)
  )
    return -1;
  if (x >= 1504 && x < 1546 && z >= 259 && z <= 371)
    return 3 + ((371 - z) * 103) / 112;
  if (x >= 1452 && x < 1504 && z >= 988 && z <= 1087)
    return Math.min(31, 1 + ((z - 988) * 30) / 52);
  if (x >= 1322 && x < 1452 && z >= 1042 && z <= 1087)
    return 31 + ((1452 - x) * 75) / 130;
  if (x > 1446 && x < 1513 && z >= 988 && z < 1096) return -1;
  if (x > 1322 && x < 1452 && z >= 1035 && z < 1098) return -1;
  return societyFloor(x, z);
}
function upper(x, z) {
  if (insideHome(x, z) || (x >= 1480 && x <= 1516 && z >= 170 && z < 211))
    return 106;
  if (x > 1393 && x < 1546 && z >= 204 && z < 259) return 106;
  if (x < 982 || x > 1322 || z < 1036 || z > 1225) return -1;
  if (
    (z > 1110 && z < 1140 && Math.abs(x - 1160) > 48) ||
    (z >= 1140 && (x > 1290 || (x > 1063 && x < 1119 && z < 1186))) ||
    z > 1193
  )
    return -1;
  return 106;
}
function quad(x, z, r, b, y) {
  let i = vertices.length / 3;
  vertices.push(
    x * 0.03,
    y * 0.03,
    z * 0.03,
    x * 0.03,
    y * 0.03,
    b * 0.03,
    r * 0.03,
    y * 0.03,
    b * 0.03,
    r * 0.03,
    y * 0.03,
    z * 0.03,
  );
  indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
}
function scan(l, t, r, b, fn) {
  // Merge runs before voxelisation to keep the chunky triangle tree small.
  for (let z = t; z < b; z += 3) {
    let start = l,
      h = -1;
    for (let x = l; x <= r + 3; x += 3) {
      const y = x >= r ? -1 : fn(x + 1.5, z + 1.5);
      if (y === h) continue;
      if (h >= 0) quad(start, z, x, z + 3, h);
      start = x;
      h = y;
    }
  }
}
scan(-186, 183, 2310, 1700, ground);
scan(980, 30, 1800, 1230, upper);
// Enclosed stairs are not modelled in the survey. Use a bidirectional
// private link behind each lobby. The two exposed flights are real surfaces.
for (const h of homes)
  for (const i of h.balconies) {
    const { lo, hi, stand } = layout.balconies[i];
    quad(lo[0], lo[2], hi[0], hi[2], stand[1]);
    links.push({
      startPosition: metres(h === gada ? points.porch : points[h.entrance]),
      endPosition: metres(stand),
      radius: 0.72,
      bidirectional: true,
      userId: i + 1,
    });
  }
await init();
const result = generateTiledNavMesh(
  new Float32Array(vertices),
  new Uint32Array(indices),
  {
    cs: 0.075,
    ch: 0.025,
    walkableRadius: 4,
    walkableClimb: 10,
    walkableHeight: 69,
    walkableSlopeAngle: 50,
    tileSize: 224,
    maxSimplificationError: 0.75,
    minRegionArea: 6,
    mergeRegionArea: 15,
    offMeshConnections: links,
  },
);
if (!result.success) throw Error(result.error);
const { navMesh } = result,
  query = new NavMeshQuery(navMesh);
const bytes = exportNavMesh(navMesh);
console.log(bytes.length, "bytes");
for (const key of [
  "store",
  "soda",
  "work",
  "inspect",
  "clean",
  "walk",
  "prayer",
  "meeting",
  "carrom",
  "porch",
  "living",
  "kitchen",
  "study",
  "bedroom",
  "hathi",
  "mehta",
  "a",
  "b",
  "c",
  "d",
  ...layout.balconies.map((_, i) => "bay" + i),
]) {
  const end = metres(points[key]);
  const { success, path } = query.computePath(metres(points.pitch), end);
  if (!success || !path.length || distance(path.at(-1), end) > 0.63) {
    console.log("unreachable", key, path?.at(-1) && raw(path.at(-1)));
    process.exitCode = 1;
  }
}
if (!process.exitCode) writeFileSync("public/life/society.nav", bytes);
query.destroy();
navMesh.destroy();
