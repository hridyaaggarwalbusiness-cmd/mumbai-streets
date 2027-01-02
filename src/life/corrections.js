// Three r152 expands every WebGL2 morph into a full RGBA32F layer, even
// for clothing and hair with no active deltas. Store only nonzero XYZ
// displacements, in the same target order, with the target index in W.
import { BufferAttribute, DataTexture, FloatType, RGBAFormat } from "three";

export function packCorrections(geometry) {
  const targets = geometry.morphAttributes.position;
  if (
    !geometry.morphTargetsRelative ||
    targets?.length !== 7 ||
    geometry.morphAttributes.normal ||
    geometry.morphAttributes.color
  )
    return null;
  const count = geometry.attributes.position.count;
  const ranges = new Uint16Array(2 * count);
  const entries = [];
  for (let i = 0; i < count; i++) {
    const start = entries.length / 4;
    ranges[2 * i] = start;
    for (let j = 0; j < targets.length; j++) {
      const a = targets[j];
      const x = a.getX(i),
        y = a.getY(i),
        z = a.getZ(i);
      if (x || y || z) entries.push(x, y, z, j);
    }
    ranges[2 * i + 1] = entries.length / 4 - start;
    if (entries.length / 4 > 65535) return null;
  }
  const width = 256,
    height = Math.max(1, Math.ceil(entries.length / (4 * width)));
  const data = new Float32Array(4 * width * height);
  data.set(entries);
  const texture = new DataTexture(data, width, height, RGBAFormat, FloatType);
  texture.needsUpdate = true;
  return { ranges, texture };
}

export function residentSurface(mesh, base, renderer) {
  if (!renderer.capabilities.isWebGL2) return base;
  const g = mesh.geometry;
  const packed = packCorrections(g);
  if (!packed) return base;
  const { ranges, texture } = packed;
  g.setAttribute("correctionRange", new BufferAttribute(ranges, 2));
  g.morphAttributes = {};
  g.addEventListener("dispose", () => texture.dispose());

  // Keep CPU ray tests and vertex inspection consistent with the shader.
  mesh.getVertexPosition = function (i, point) {
    point.fromBufferAttribute(g.attributes.position, i);
    const data = texture.image.data;
    for (let j = ranges[2 * i], end = j + ranges[2 * i + 1]; j < end; j++) {
      const k = j * 4,
        w = this.morphTargetInfluences[data[k + 3]];
      point.x += w * data[k];
      point.y += w * data[k + 1];
      point.z += w * data[k + 2];
    }
    return this.applyBoneTransform(i, point);
  };

  // One shared program and atlas. Each rig needs its own uniform bindings
  // because Three caches uniforms between draws of the same material.
  const material = base.clone();
  material.onBeforeCompile = (shader, renderer) => {
    base.onBeforeCompile(shader, renderer);
    shader.uniforms.corrections = { value: texture };
    shader.uniforms.correctionWeights = { value: mesh.morphTargetInfluences };
    shader.vertexShader =
      `
      attribute vec2 correctionRange;
      uniform highp sampler2D corrections;
      uniform float correctionWeights[7];
    ` +
      shader.vertexShader.replace(
        "#include <morphtarget_vertex>",
        `
      int firstDelta = int(correctionRange.x);
      int endDelta = firstDelta + int(correctionRange.y);
      for (int j=firstDelta; j<endDelta; ++j) {
        vec4 delta = texelFetch(corrections,ivec2(j % 256,j / 256),0);
        transformed += delta.xyz * correctionWeights[int(delta.w)];
      }
    `,
      );
  };
  return material;
}
