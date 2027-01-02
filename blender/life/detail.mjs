// Bake a second index list against the exact quantized vertices shipped by
// gltfpack. Both distances share the skeleton, vertex attributes and material.
import { readFile, writeFile } from "node:fs/promises";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { MeshoptSimplifier, MeshoptEncoder } from "meshoptimizer";
await Promise.all([MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
for (const path of process.argv.slice(2)) {
  const file = await readFile(path);
  const end = 20 + file.readUInt32LE(12);
  const json = JSON.parse(file.toString("utf8", 20, end));
  const { scene } = await loader.parseAsync(
    file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength),
    "",
  );
  const g = scene.getObjectByProperty("isSkinnedMesh", true).geometry;
  const pos = g.attributes.position;
  const vertices = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++)
    vertices.set([pos.getX(i), pos.getY(i), pos.getZ(i)], 3 * i);
  const full = Uint32Array.from(g.index.array);
  const [far, error] = MeshoptSimplifier.simplify(
    full,
    vertices,
    3,
    3 * Math.floor((full.length * 0.28) / 3),
    0.006,
    ["Prune", "Permissive", "PreserveFolds"],
  );
  if (far.length < full.length * 0.2 || far.length > full.length * 0.65)
    throw Error(path + " invalid reduction");
  const compressed = MeshoptEncoder.encodeIndexBuffer(
    new Uint8Array(far.buffer, far.byteOffset, far.byteLength),
    far.length,
    4,
  );
  json.extras = {
    ...json.extras,
    distant: {
      count: far.length,
      indices: Buffer.from(compressed).toString("base64"),
    },
  };
  const data = Buffer.from(JSON.stringify(json));
  const chunk = Buffer.alloc((data.length + 3) & ~3, 32);
  data.copy(chunk);
  const output = Buffer.concat([
    file.subarray(0, 20),
    chunk,
    file.subarray(end),
  ]);
  output.writeUInt32LE(chunk.length, 12);
  output.writeUInt32LE(output.length, 8);
  await writeFile(path, output);
  console.log(path, full.length / 3, far.length / 3, error);
}
