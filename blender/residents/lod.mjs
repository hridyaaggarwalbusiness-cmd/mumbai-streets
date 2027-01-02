// Bake three reduced index lists against the exact quantized vertices shipped by
// gltfpack. All distances share the skeleton, vertex attributes and material.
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
  if (pos.count >= 65536 || !g.morphAttributes.position?.length)
    throw Error(path);
  const levels = [21100, 8030, 2620].map((target) => {
    const [far, error] = MeshoptSimplifier.simplify(
      full,
      vertices,
      3,
      3 * target,
      0.18,
      ["Prune", "Permissive", "PreserveFolds"],
    );
    if (far.length > target * 3.12)
      throw Error(path + " insufficient reduction: " + far.length / 3);
    const encoded = MeshoptEncoder.encodeIndexBuffer(
      new Uint8Array(far.buffer, far.byteOffset, far.byteLength),
      far.length,
      4,
    );
    return {
      count: far.length,
      error,
      indices: Buffer.from(encoded).toString("base64"),
    };
  });
  json.extras = { ...json.extras, levels };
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
  console.log(
    path,
    full.length / 3,
    levels.map((v) => v.count / 3),
  );
}
