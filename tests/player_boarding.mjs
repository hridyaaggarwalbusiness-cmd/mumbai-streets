// Sample the skinned character against the lowest roof seam during boarding.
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
import { boarding, pose } from "../src/player/boarding.js";
const car = { x: 0, z: 0, y: 0, heading: Math.PI, turn: 0 };
const cab = boarding();
const meshes = [];
scene.traverse((o) => {
  if (o.isSkinnedMesh) meshes.push(o);
});
const v = new Vector3();
for (const sign of [-1, 1]) {
  const end = { x: -sign * 1.14, z: 0.376, y: 0 };
  for (const enter of [true, false]) {
    const w = cab.start(car, enter ? pose(end.x, 0, end.z, Math.PI) : null, {
      end,
      sign,
    });
    let peak = 0,
      gap = 2;
    for (let i = 0; i < 164; i++) {
      if (w.board) cab.advance(w, car, 1 / 60);
      else if (enter) cab.ride(w, car);
      scene.position.set(w.x, w.y, w.z);
      scene.rotation.y = Math.PI - w.angle;
      scene.updateMatrixWorld(true);
      update(1 / 60, w);
      if (w.footL) gap = Math.min(gap, w.footL.distanceTo(w.footR));
      if (i % 3) continue;
      scene.updateMatrixWorld(true);
      let top = 0;
      for (const mesh of meshes) {
        mesh.skeleton.update();
        for (let j = 0; j < mesh.geometry.attributes.position.count; j++) {
          mesh.getVertexPosition(j, v).applyMatrix4(mesh.matrixWorld);
          if (Math.abs(v.x) < 0.675) top = Math.max(top, v.y);
        }
      }
      peak = Math.max(peak, top);
    }
    console.log({ sign, enter, peak, gap });
    assert(peak > 1.5 && peak < 1.68, "roof contact");
    assert(gap > 0.2, "overlapping foot targets");
  }
}
update.dispose();
