import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { residentRanges, retarget } from "../src/life/resident.js";
import { residentSurface } from "../src/life/corrections.js";
import { PerspectiveCamera, Vector3, ShaderLib } from "three";
import { homes } from "../src/life/places.js";
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const residents = homes.slice(0, 9).flatMap((h) => h.members);
const selected = process.argv.slice(2);
const names = selected.length ? selected : residents;
const summaries = [];
assert.equal(residents.length, 20);
assert.equal(new Set(residents).size, 20);

for (const name of names) {
  const file = await readFile("public/life/" + name + ".glb");
  const { scene, userData } = await loader.parseAsync(
    file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength),
    "",
  );
  const mesh = scene.getObjectByProperty("isSkinnedMesh", true);
  const g = mesh.geometry;
  const camera = new PerspectiveCamera(55, 1, 0.01, 100);
  const setRange = residentRanges(mesh, userData.levels, camera, {
    domElement: { height: 720 },
  });
  const select = (distance) =>
    setRange((distance * (g.boundingBox.max.y - g.boundingBox.min.y)) / 1.7);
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
  const point = new Vector3();
  // Inspect the deformed vertices, including face and joint correctives.
  const extremes = () => {
    let floor = Infinity,
      height = -Infinity;
    for (let i = 0; i < g.attributes.position.count; i++) {
      mesh.getVertexPosition(i, point).applyMatrix4(mesh.matrixWorld);
      assert.ok(
        Number.isFinite(point.lengthSq()) && point.lengthSq() < 6,
        name + " non-anatomical displacement",
      );
      floor = Math.min(floor, point.y);
      height = Math.max(height, point.y);
    }
    return [floor, height];
  };
  scene.updateMatrixWorld(true);
  const [floor, height] = extremes();
  assert.ok(
    Math.abs(floor) < 0.025 && height > 1.1 && height < 2.17,
    name + " rig scale " + floor + " " + height,
  );

  const a = retarget(b, mesh, { name, i: 1 });
  for (const t of [0, 0.04, 0.24, 0.6, 1.5, 3]) {
    a.express(t, 0.04, 0.15, true, true, false);
    for (const sign of ["Left", "Right"]) {
      b[sign + "Arm"].rotation.set(-0.53, 0, sign === "Left" ? 0.18 : -0.18);
      b[sign + "ForeArm"].rotation.set(-1.1, 0, 0);
      b[sign + "Leg"].rotation.x = 0.88;
      b[sign + "UpLeg"].rotation.x = -0.48;
      b[sign + "Foot"].rotation.x = -0.4;
    }
    a.pose(0.04, t, 0.4, 0.6, t * 5);
    scene.updateMatrixWorld(true);
    for (const bone of mesh.skeleton.bones)
      assert.ok(bone.matrixWorld.elements.every(Number.isFinite));
    assert.ok(mesh.morphTargetInfluences.every(Number.isFinite));
  }
  extremes();
  const w = g.attributes.skinWeight;
  for (let i = 0; i < w.count; i++) {
    const total = w.getX(i) + w.getY(i) + w.getZ(i) + w.getW(i);
    assert.ok(Math.abs(total - 1) < 0.015);
  }
  // Exercise all channels with different weights. Compare every posed vertex
  // including those used only by a reduced range to the original GLB path.
  const dense = new Float64Array(w.count * 3);
  for (let i = 0; i < 7; i++) mesh.morphTargetInfluences[i] = (i + 1) / 8;
  for (let i = 0; i < w.count; i++)
    mesh.getVertexPosition(i, point).toArray(dense, 3 * i);
  const base = mesh.material;
  assert.equal(
    residentSurface(mesh, base, { capabilities: { isWebGL2: false } }),
    base,
  );
  const surface = residentSurface(mesh, base, {
    capabilities: { isWebGL2: true },
  });
  assert.notEqual(surface, base);
  const shader = {
    uniforms: {},
    vertexShader: ShaderLib.standard.vertexShader,
  };
  surface.onBeforeCompile(shader);
  assert.ok(shader.vertexShader.includes("texelFetch(corrections"));
  assert.equal(
    shader.uniforms.correctionWeights.value,
    mesh.morphTargetInfluences,
  );
  const data = shader.uniforms.corrections.value.image.data;
  const packedBytes =
    data.byteLength + g.attributes.correctionRange.array.byteLength;
  const denseBytes = w.count * 7 * (12 + 16); // float3 source and RGBA32F staging, excluding padding
  assert.ok(packedBytes < denseBytes / 8);
  const expected = new Vector3();
  for (let i = 0; i < w.count; i++) {
    mesh.getVertexPosition(i, point);
    assert.ok(
      point.distanceTo(expected.fromArray(dense, i * 3)) < 1e-8,
      name + " correction " + i,
    );
  }
  summaries.push({
    packedBytes,
    denseBytes,
    name,
    sizes,
    bytes: file.length,
    vertices: w.count,
    height,
    floor,
  });
}
console.log(JSON.stringify(summaries));
