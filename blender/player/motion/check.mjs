// Run from project root with node blender/player/motion/check.mjs
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { Vector3 } from "three";
import { motion } from "../../../src/player/motion.js";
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
const states = new Set();
let steps = 0,
  landings = 0;
for (const speed of [0, 0.8, 1.5, 3, 5.6, -1.5, 0]) {
  for (let j = 0; j < 120; j++) {
    scene.position.z += speed / 60;
    const airborne = speed === 3 && j > 40 && j < 80;
    const seat =
      speed < 0 ? 0 : speed === 0 && steps > 10 ? Math.min(j / 60, 1) : 0;
    const events = update(1 / 60, {
      forward: speed,
      right: 0,
      speed: Math.abs(speed),
      seat,
      grounded: !airborne,
      vy: airborne ? (60 - j) / 4 : 0,
      ground: () => 0,
    });
    steps += events.length;
    if (events.some((e) => e.landing)) landings++;
    states.add(update.state);
    scene.updateMatrixWorld(true);
    scene.traverse((b) => {
      if (b.isBone) assert(b.matrixWorld.elements.every(Number.isFinite));
    });
    if (speed === 0 && steps === 0 && j === 100) {
      const v = bone("L_Foot").getWorldPosition(new Vector3());
      assert(Math.abs(v.y - 0.102) < 0.005);
    }
  }
}
console.log({ steps, landings, states });
assert(steps > 10);
assert(landings === 1);
update.dispose();
