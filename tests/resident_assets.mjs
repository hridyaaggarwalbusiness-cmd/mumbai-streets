import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { residentRanges, retarget } from "../src/life/resident.js";
import { PerspectiveCamera } from "three";
import { homes } from "../src/life/places.js";
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const residents = homes.slice(0, 9).flatMap((h) => h.members);
const selected = process.argv.slice(2);
const names = selected.length ? selected : residents;
const summaries = [];
for (const name of names) {
  const file = await readFile("public/life/" + name + ".glb");
  const { scene, userData } = await loader.parseAsync(
    file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength),
    "",
  );
  const mesh = scene.getObjectByProperty("isSkinnedMesh", true);
  const g = mesh.geometry;
  const camera = new PerspectiveCamera(55, 1, 0.01, 100);
  const select = residentRanges(mesh, userData.levels, camera, {
    domElement: { height: 720 },
  });
  const sizes = [];
  for (const range of [1, 5, 13, 40]) {
    select(range);
    sizes.push(g.drawRange.count / 3);
  }
  const limits = [
    [35000, 60000],
    [15000, 25000],
    [5000, 10000],
    [1500, 3000],
  ];
  for (let i = 0; i < 4; i++)
    assert.ok(
      sizes[i] >= limits[i][0] && sizes[i] <= limits[i][1],
      name + " " + sizes,
    );
  assert.equal(select(1), 0);
  assert.equal(select(3.5), 0);
  assert.equal(select(4.1), 1);
  assert.equal(select(3.5), 1);
  assert.equal(select(2.5), 0);
  assert.ok(g.index.array.every((x) => x < g.attributes.position.count));
  assert.equal(mesh.skeleton.bones.length, 54);
  assert.equal(mesh.morphTargetInfluences.length, 7);
  const b = Object.fromEntries(mesh.skeleton.bones.map((j) => [j.name, j]));
  const a = retarget(b, mesh, { name, i: 1 });
  for (const t of [0, 0.04, 0.24, 0.6, 1.5, 3]) {
    a.express(t, 0.04, 0.15, true, true, false);
    a.pose(0.04, t, 0.4, 0.6);
    scene.updateMatrixWorld(true);
    for (const bone of mesh.skeleton.bones)
      assert.ok(bone.matrixWorld.elements.every(Number.isFinite));
    assert.ok(mesh.morphTargetInfluences.every(Number.isFinite));
  }
  const w = g.attributes.skinWeight;
  for (let i = 0; i < w.count; i++) {
    const total = w.getX(i) + w.getY(i) + w.getZ(i) + w.getW(i);
    assert.ok(Math.abs(total - 1) < 0.015);
  }
  summaries.push({ name, sizes, bytes: file.length, vertices: w.count });
}
console.log(JSON.stringify(summaries));
