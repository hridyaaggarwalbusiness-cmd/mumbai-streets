// Run from project root with node tests/player_contact.mjs
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { Vector3 } from "three";
import { motion } from "../src/player/motion.js";
const bytes = readFileSync(process.argv[2] || "public/player/driver.glb");
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
// This test needs the skeleton and geometry only. Skip GPU textures.
loader.register((parser) => ({
  name: "skipTextures",
  loadMaterial() {
    return Promise.resolve(null);
  },
  beforeRoot() {
    for (const mesh of parser.json.meshes)
      for (const primitive of mesh.primitives) delete primitive.material;
  },
}));
const { scene } = await loader.parseAsync(
  bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
  "",
);
const bone = (name) => scene.getObjectByName("Bip01_" + name);
assert(bone("Pelvis"));
const update = motion(scene, []);
const vec = (b) => bone(b).getWorldPosition(new Vector3());
import { boarding, pose } from "../src/player/boarding.js";
import { Quaternion } from "three";
const legs = ["L", "R"].map((side) => {
  const ankle = bone(side + "_Foot");
  return { ankle, bind: ankle.getWorldQuaternion(new Quaternion()).invert() };
});
const car = { x: 0, y: 0, z: 0, heading: Math.PI, turn: 0 },
  w = pose(),
  cab = boarding();
for (const turn of [-1, 0, 1]) {
  car.turn = turn;
  cab.ride(w, car);
  scene.position.set(w.x, w.y, w.z);
  for (let i = 0; i < 60; i++) update(1 / 60, w);
  for (const side of ["L", "R"]) {
    const knuckle = vec(side + "_Finger2"),
      tip = vec(side + "_Finger22"),
      bar = w["hand" + side];
    assert(
      knuckle.distanceTo(bar) < 0.047 && knuckle.y > bar.y + 0.018,
      "knuckle off bar",
    );
    assert(tip.y < bar.y - 0.014, "hand did not close around grip");
  }
}
scene.updateMatrixWorld(true);
let shoe;
scene.traverse((o) => {
  if (!o.isSkinnedMesh) return;
  o.skeleton.update();
  let top = -Infinity;
  for (let j = 0; j < o.geometry.attributes.position.count; j++) {
    top = Math.max(
      top,
      o.getVertexPosition(j, new Vector3()).applyMatrix4(o.matrixWorld).y,
    );
  }
  if (top < 0.61) shoe = o;
});
assert(shoe, "footwear mesh missing");
for (const [kind, forward, right] of [
  ["walk", 1.5, 0],
  ["sprint", 5.45, 0],
  ["back", -1.5, 0],
  ["right", 0, 1.5],
  ["left", 0, -1.5],
]) {
  let worst = 0,
    low = 1,
    n = 0;
  scene.position.set(0, 0, 0);
  for (const f of legs) f.last = null;
  for (let i = 0; i < 180; i++) {
    scene.position.z += forward / 60;
    scene.position.x -= right / 60;
    update(1 / 60, {
      forward,
      right,
      speed: Math.hypot(forward, right),
      ground: () => 0,
    });
    if (i < 30) continue;
    scene.updateMatrixWorld(true);
    shoe.skeleton.update();
    const v = new Vector3();
    for (let j = 0; j < shoe.geometry.attributes.position.count; j++) {
      shoe.getVertexPosition(j, v).applyMatrix4(shoe.matrixWorld);
      low = Math.min(low, v.y);
    }
    for (let j = 0; j < 2; j++) {
      const f = legs[j],
        at = update.feet[j];
      if (at.weight !== 1) {
        f.last = null;
        continue;
      }
      const q = f.ankle.getWorldQuaternion(new Quaternion()).multiply(f.bind);
      const pivot = new Vector3(0, -0.1, q.x * q.w > 0 ? 0.205 : -0.067);
      const contact = f.ankle
        .getWorldPosition(v)
        .add(pivot.clone().applyQuaternion(q))
        .sub(pivot);
      if (f.last && f.last.distanceTo(at) < 0.001) {
        worst = Math.max(worst, contact.distanceTo(at.clone().setY(0.102)));
        n++;
      }
      f.last = at.clone();
    }
  }
  console.log(kind, { n, low, worst });
  assert(low > -0.004 && low < 0.005, "sole height");
  assert(n > 20 && worst < 0.01, "contact drift");
}
update.dispose();
