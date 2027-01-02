import { performanceLayer, footContact } from "./performance.js";
import * as T from "three";
import { KTX2Loader } from "three/examples/jsm/loaders/KTX2Loader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

export function residentMaterial(renderer) {
  let promise;
  return () => {
    if (!promise) {
      const loader = new KTX2Loader()
        .setTranscoderPath("./society/textures/basis/")
        .setWorkerLimit(1)
        .detectSupport(renderer);
      promise = Promise.all(
        ["cottons", "relief", "surface"].map((k) =>
          loader.loadAsync("./life/" + k + ".ktx2"),
        ),
      )
        .then(([map, normalMap, properties]) => {
          map.colorSpace = T.SRGBColorSpace;
          const material = new T.MeshStandardMaterial({
            vertexColors: true,
            map,
            normalMap,
            normalScale: new T.Vector2(0.65, 0.65),
            aoMap: properties,
            roughnessMap: properties,
            metalnessMap: properties,
            metalness: 1,
            alphaTest: 0.38,
            side: T.DoubleSide,
          });
          // Add a small amount of warm, wrapped light only on the two skin rows.
          material.onBeforeCompile = (shader) => {
            shader.fragmentShader = shader.fragmentShader.replace(
              "#include <output_fragment>",
              `
              if(vMapUv.y<.25)outgoingLight+=diffuseColor.rgb*vec3(.089,.036,.023)*pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
              #include <output_fragment>`,
            );
          };
          return material;
        })
        .catch((e) => {
          promise = null;
          throw e;
        })
        .finally(() => loader.dispose());
    }
    return promise;
  };
}

export function residentRanges(mesh, levels, camera, renderer) {
  const g = mesh.geometry,
    base = g.index.array;
  const all = new Uint16Array(
    levels.reduce((n, l) => n + l.count, base.length),
  );
  all.set(base);
  let start = base.length,
    level = 0;
  const ranges = [[0, start]];
  for (const { indices, count } of levels) {
    const packed = Uint8Array.from(atob(indices), (c) => c.charCodeAt(0));
    MeshoptDecoder.decodeIndexBuffer(
      new Uint8Array(all.buffer, start * 2, count * 2),
      count,
      2,
      packed,
    );
    ranges.push([start, count]);
    start += count;
  }
  g.setIndex(new T.BufferAttribute(all, 1));
  g.setDrawRange(...ranges[0]);
  const bounds = [345, 158, 61];
  if (!g.boundingBox) g.computeBoundingBox();
  const halfHeight = (g.boundingBox.max.y - g.boundingBox.min.y) * 0.5;
  return (range, at) => {
    const distance = at
      ? Math.hypot(camera.position.x - at.x, camera.position.z - at.z)
      : range;
    const pixels =
      (renderer.domElement.height *
        camera.projectionMatrix.elements[5] *
        halfHeight) /
      Math.max(0.1, distance);
    while (level < 3 && pixels < bounds[level] * 0.9) level++;
    while (level > 0 && pixels > bounds[level - 1] * 1.1) level--;
    g.setDrawRange(...ranges[level]);
    return level;
  };
}

const { clamp, lerp } = T.MathUtils;
const armNames = {
  arm: "Arm",
  elbow: "ForeArm",
  hand: "Hand",
  thigh: "UpLeg",
  shin: "Leg",
  foot: "Foot",
};
export function retarget(b, mesh, n) {
  Object.assign(b, { hips: b.Hips, spine: b.Spine, head: b.Head });
  const sides = ["Left", "Right"];
  for (const side of sides)
    for (const [local, joint] of Object.entries(armNames)) {
      b[local + side[0]] = b[side + joint];
    }
  const face = mesh.morphTargetInfluences,
    keys = mesh.morphTargetDictionary;
  const blend = (key, value, k) => {
    let i = keys[key];
    face[i] = lerp(face[i], value, k);
  };
  const previous = new Map(
    [...new Set(Object.values(b))].map((bone) => [
      bone,
      bone.quaternion.clone(),
    ]),
  );
  const { i } = n;
  const layer = performanceLayer(b, n);
  const plants = { L: footContact(), R: footContact() };
  const beat = 3.35 + (i % 5) * 0.27;
  function express(t, dt, look, speak, happy, angry) {
    const k = 1 - Math.exp(-dt * 10);
    const u = t + i * 0.347;
    const blink = clamp(1 - Math.abs((u % beat) - 0.16) * 10, 0, 1);
    face[keys.Blink] = blink;
    blend("Smile", happy ? 0.65 : 0, k);
    blend("Frown", angry ? 0.82 : 0, k);
    blend("Lift", speak ? 0.44 + 0.27 * Math.sin(u * 7) : 0, k);
    blend(
      "Speech",
      speak
        ? Math.abs(Math.sin(u * 12 + Math.sin(5 * u))) *
            clamp(0.7 + Math.sin(3 * u), 0, 1)
        : 0,
      k,
    );
    for (const eye of [b.eyeL, b.eyeR]) {
      eye.rotation.y = lerp(
        eye.rotation.y,
        clamp(0.38 * look, -0.28, 0.28) +
          0.026 * Math.sin(Math.floor(u * 2) * 11),
        k,
      );
      eye.rotation.x = 0.025 * Math.cos(Math.floor(u * 1.8) * 3);
    }
  }
  function pose(dt, t, use, walking, phase = 0) {
    layer.apply(t, phase, walking, use);
    const k = 1 - Math.exp(-dt * 21);
    for (const side of sides) {
      const s = side === "Left" ? 1 : -1;
      const arm = b[side + "Arm"],
        elbow = b[side + "ForeArm"];
      arm.rotation.z -=
        s *
        (n.name === "Hathi" || n.name === "Komal"
          ? 0.09
          : n.name === "Goli"
            ? 0.16
            : 0.29);
      elbow.rotation.x += 0.7;
      const bend = b[side + "Leg"].rotation.x;
      face[keys["Bend" + side]] = clamp(bend / 1.5, 0, 1);
      let grip =
        n.state === "doing" && ["cricket", "clean"].includes(n.action) && s < 0;
      for (const [i, finger] of [
        "Index",
        "Middle",
        "Ring",
        "Pinky",
      ].entries()) {
        for (let j = 1; j <= 3; j++) {
          const digit = b[side + "Hand" + finger + j];
          digit.rotation.z =
            -s *
            (grip
              ? 0.86
              : 0.18 +
                0.043 * i +
                0.1 * walking +
                0.096 * use * Math.cos(t * 4 + i * 0.35));
        }
      }
    }
    for (const [joint, q] of previous) {
      if (!joint.name.startsWith("eye")) joint.quaternion.slerp(q, 1 - k);
      q.copy(joint.quaternion);
    }
  }
  return { express, pose, plants, cadence: layer.cadence };
}
