import { residentSurface } from "./corrections.js";
import { residentMaterial, residentRanges, retarget } from "./resident.js";
import { match } from "./props.js";
import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { stairs } from "../player/treads.js";
const { clamp, lerp } = T.MathUtils;
const turn = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// One shared albedo atlas. Four UV bands for skin, woven cotton, block
// prints and stripes. Skin gets fine grain without the repeating motifs.
function weave() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 1024;
  const c = canvas.getContext("2d");
  c.fillStyle = "white";
  c.fillRect(0, 0, 256, 1024);
  c.fillStyle = "#869eb4";
  for (let y = 15; y < 255; y += 32) c.fillRect(0, y, 256, 6);
  for (let y = 272; y < 510; y += 32)
    for (let x = 8; x < 256; x += 32) {
      c.fillStyle = "#b77a64";
      c.beginPath();
      c.arc(x, y, 7, 0, 7);
      c.fill();
      c.fillStyle = "#fff";
      c.fillRect(x - 2, y - 2, 4, 4);
    }
  c.fillStyle = "#67483418";
  for (let x = 0; x < 256; x += 3) c.fillRect(x, 0, 1, 763);
  for (let y = 0; y < 763; y += 3) c.fillRect(0, y, 256, 1);
  // The bottom band maps to the head and hands. Very low contrast grain
  // keeps close-up lighting diffuse and the fabric pattern off bare skin.
  c.fillStyle = "#572d2010";
  for (let i = 0; i < 8200; i++)
    c.fillRect((i * 37) % 256, 769 + ((i * 127) % 253), 1, 1);
  const texture = new T.CanvasTexture(canvas);
  texture.flipY = false;
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}
// Switch ranges without reallocating GPU buffers or duplicating a skeleton.
function detailRange(mesh, distant) {
  const g = mesh.geometry,
    full = g.index.array;
  if (!distant) return () => {};
  const both = new Uint16Array(full.length + distant.count);
  both.set(full);
  const bytes = new Uint8Array(both.buffer, full.byteLength);
  const packed = Uint8Array.from(atob(distant.indices), (c) => c.charCodeAt(0));
  MeshoptDecoder.decodeIndexBuffer(bytes, distant.count, 2, packed);
  g.setIndex(new T.BufferAttribute(both, 1));
  g.setDrawRange(0, full.length);
  return (far) =>
    g.setDrawRange(far ? full.length : 0, far ? distant.count : full.length);
}
export function wardrobe(scene, site, renderer, camera) {
  const fabric = residentMaterial(renderer);
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const roughness = new T.DataTexture(
    new Uint8Array([
      255, 212, 255, 255, 255, 198, 255, 255, 255, 207, 255, 255, 255, 147, 255,
      255,
    ]),
    1,
    4,
  );
  roughness.needsUpdate = true;
  const surface = new T.MeshStandardMaterial({
    vertexColors: true,
    map: weave(),
    roughness: 1,
    roughnessMap: roughness,
  });
  const ground = stairs(site);
  const shade = new T.MeshBasicMaterial({
    color: 0x35182b,
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
  });
  const disc = new T.CircleGeometry(0.28, 14).rotateX(-Math.PI / 2);
  const pool = new Map();
  // Each identity owns one rig for the session. Reuse it across visits.
  function load(n) {
    if (!pool.has(n.name))
      pool.set(
        n.name,
        loader
          .loadAsync("./life/" + n.name + ".glb")
          .then(async ({ scene: root, userData }) => {
            const modern = !!userData.levels,
              material = modern ? await fabric() : surface;
            let skin, select;
            root.name = n.name;
            root.visible = false;
            const b = {},
              details = [];
            root.updateMatrixWorld(true);
            root.traverse((o) => {
              if (o.isBone) b[o.name] = o;
              if (o.isMesh) {
                if (modern && o.isSkinnedMesh) {
                  skin = o;
                  select = residentRanges(o, userData.levels, camera, renderer);
                } else if (o.isSkinnedMesh)
                  details.push(detailRange(o, userData.distant));
                o.material.dispose();
                o.material =
                  modern && o.isSkinnedMesh
                    ? residentSurface(o, material, renderer)
                    : material;
                o.receiveShadow = true;
                // r152 does not refresh skin bounds while limbs move. Use a
                // conservative local sphere shared by every pose of this rig.
                o.boundingSphere = new T.Sphere(
                  new T.Vector3(0, 0.96, 0),
                  1.48,
                ).applyMatrix4(o.matrixWorld.clone().invert()); // undo gltfpack quantization
                o.frustumCulled = true;
              }
            });
            const shadow = new T.Mesh(disc, shade);
            shadow.position.y = 0.025;
            shadow.scale.set(1.22, 1, 1.53);
            root.add(shadow);
            scene.add(root);
            const adapter = modern ? retarget(b, skin, n) : null;
            const rest = b.hips.position.y,
              lip = b.lip?.position.y;
            let phase = n.i * 1.74,
              blend = 0,
              gesture = 0,
              age = 1;
            let distant = false,
              smile = 0,
              tension = 0,
              mouth = 0;
            const neutral = b.gaze?.position.clone();
            const brows = modern
              ? []
              : [b.browL, b.browR].map((bone) => ({
                  bone,
                  y: bone.position.y,
                }));
            function expression(t, dt, look, speak, friendly, angry) {
              if (adapter)
                return adapter.express(t, dt, look, speak, friendly, angry);
              const ease = 1 - Math.exp(-dt * 9);
              smile = lerp(smile, +!!friendly, ease);
              tension = lerp(tension, +!!angry, ease);
              // Vary articulation across syllable groups with pauses for breath.
              const time = t + n.i * 0.39;
              const syllable = Math.abs(
                Math.sin(time * 13 + 0.74 * Math.sin(time * 8)),
              );
              const jaw = speak
                ? syllable * clamp(0.65 + Math.sin(time * 3.7), 0, 1)
                : 0;
              mouth = lerp(mouth, jaw, 1 - Math.exp(-dt * 24));
              b.lip.position.y = lip - 0.008 * mouth;
              b.lip.scale.x = 1 + 0.12 * smile - 0.19 * tension - 0.16 * mouth;
              b.voice.scale.set(b.lip.scale.x, 0.18 + 0.88 * mouth, 1);
              b.voice.position.y = lip + 0.0016 - 0.0036 * mouth;
              const fixation = Math.floor(time * 1.61);
              b.gaze.position.x = lerp(
                b.gaze.position.x,
                neutral.x +
                  clamp(look * 0.004, -0.002, 0.002) +
                  0.00068 * Math.sin(fixation * 11),
                ease,
              );
              b.gaze.position.y = neutral.y + 0.00048 * Math.sin(fixation * 7);
              for (const { bone, y } of brows) {
                const side = bone === b.browL ? 1 : -1;
                bone.position.y =
                  y +
                  0.002 * smile +
                  0.0026 * mouth -
                  0.002 * tension +
                  0.0011 * side * smile;
                bone.rotation.z = side * (0.24 * tension - 0.079 * smile);
              }
            }
            function detail(far) {
              if (distant === far) return;
              distant = far;
              for (const set of details) set(far);
            }
            function draw(dt, t, at, target, range) {
              root.visible = true;
              root.scale.setScalar(1);
              if (modern) distant = select(range, at) > 1;
              else detail(range > (distant ? 7 : 8.5));
              shadow.visible = range < 19;
              root.position.copy(at);
              const speed = Math.hypot(n.velocity.x, n.velocity.z);
              const yaw = Math.atan2(target.x - at.x, target.z - at.z);
              const desired =
                speed > 0.12
                  ? site.yaw + Math.atan2(n.velocity.x, n.velocity.z)
                  : yaw;
              root.rotation.y +=
                turn(desired - root.rotation.y) * Math.min(1, dt * 6);
              age += dt;
              if (age < (range < 7 ? 1 / 40 : range < 15 ? 1 / 18 : 1 / 8))
                return;
              const step = Math.min(0.2, age);
              age = 0;
              const walk = clamp(speed / n.pace, 0, 1);
              phase +=
                speed *
                step *
                (adapter?.cadence ?? 1) *
                (n.kid ? 6.6 : 4.78 + (n.i % 4) * 0.15);
              blend = lerp(blend, walk, Math.min(1, step * 9));
              const beat = t * (2.13 + (n.i % 5) * 0.09) + n.i,
                breath = Math.sin(beat * 0.76),
                swing = Math.sin(phase) * blend;
              const action = n.state === "doing" && !n.talk ? n.action : "";
              const speaking = n.speaking > 0;
              const chatting = speaking || n.talk || n.greet > 0;
              const dance = action === "garba",
                wash = action === "clean";
              const strike =
                action === "carrom"
                  ? Math.exp(-((((t + n.slot * 2.6) % 5.2) - 1.2) ** 2) * 6)
                  : 0;
              const reach =
                wash ||
                action === "store" ||
                action === "carrom" ||
                action === "cricket";
              gesture = lerp(
                gesture,
                +(chatting || dance || reach || action === "prayer"),
                Math.min(1, step * 6),
              );
              b.hips.position.y =
                rest -
                0.014 * blend * (1 + Math.cos(phase * 2)) +
                0.003 * breath +
                (dance ? 0.03 * Math.sin(t * 7) : 0);
              b.hips.rotation.y = 0.103 * swing;
              b.spine.rotation.set(
                0.027 +
                  0.019 * breath +
                  (wash ? 0.32 : 0) +
                  (action === "carrom" ? 0.4 + 0.32 * strike : 0),
                -0.21 * swing,
                0.025 * Math.sin(beat) + 0.04 * swing,
              );
              b.head.rotation.set(
                (speaking ? 0.073 * Math.sin(beat * 3) : 0.016 * breath) +
                  (wash || action === "carrom" ? 0.21 : 0),
                clamp(turn(yaw - root.rotation.y), -0.72, 0.72) +
                  0.064 * Math.sin(beat),
                n.upset ? 0.12 : 0.026 * breath,
              );
              if (!modern)
                b.blink.scale.y = clamp(
                  Math.abs(
                    ((t + n.i * 0.31) % (3.1 + (n.i % 4) * 0.35)) - 0.12,
                  ) * 12,
                  0.05,
                  1,
                );
              if (modern || !distant)
                expression(
                  t,
                  step,
                  turn(yaw - root.rotation.y),
                  speaking,
                  chatting && !n.upset,
                  n.upset,
                );
              for (const side of ["L", "R"]) {
                const s = side === "L" ? 1 : -1,
                  hip = b["thigh" + side],
                  knee = b["shin" + side],
                  ankle = b["foot" + side];
                // Two-link sagittal IK. Alternate swing and stance, sampling the actual
                // stair treads under the predicted contact, not the smoothed root.
                const a = -knee.position.y,
                  d = -ankle.position.y;
                let forward = s * swing * (n.kid ? 0.173 : 0.237);
                if (adapter)
                  forward = adapter.plants[side](
                    at,
                    root.rotation.y,
                    hip.position.x,
                    forward,
                    range < 13 && blend > 0.4 && s * Math.cos(phase) < 0,
                  );
                const lift = Math.max(0, s * Math.cos(phase)) * blend * 0.115;
                const sn = Math.sin(root.rotation.y),
                  cs = Math.cos(root.rotation.y);
                const floor =
                  range < 13
                    ? ground(
                        at.x + sn * forward + cs * hip.position.x,
                        at.z + cs * forward - sn * hip.position.x,
                        at.y,
                      )
                    : at.y;
                const down =
                  a +
                  d -
                  0.004 -
                  lift -
                  Math.max(0, floor - at.y) +
                  b.hips.position.y -
                  rest;
                const bend = Math.acos(
                  clamp(
                    (down * down + forward * forward - a * a - d * d) /
                      (2 * a * d),
                    -1,
                    1,
                  ),
                );
                hip.rotation.x =
                  -Math.atan2(forward, down) -
                  Math.atan2(d * Math.sin(bend), a + d * Math.cos(bend));
                knee.rotation.x = bend;
                ankle.rotation.x = -hip.rotation.x - bend;
                const use =
                  gesture * (s < 0 || dance || action === "prayer" ? 1 : 0.17);
                const arm = b["arm" + side],
                  elbow = b["elbow" + side];
                const hit =
                  action === "cricket"
                    ? n.slot === 0
                      ? 1.25 * Math.exp(-(((match(t) - 0.45) * 12) ** 2))
                      : n.slot === 1
                        ? 1.6 * Math.cos(match(t) * 6.28)
                        : -0.55
                    : 0;
                arm.rotation.set(
                  0.35 * s * swing -
                    use *
                      (dance
                        ? 1.66
                        : wash
                          ? 0.97
                          : 0.64 + 0.25 * Math.sin(beat * 1.7) + 0.59 * hit),
                  0,
                  s * (0.105 + 0.037 * breath + use * (dance ? 0.8 : 0.19)),
                );
                elbow.rotation.set(
                  -0.21 -
                    use *
                      (wash
                        ? 0.31 + 0.36 * Math.sin(t * 6)
                        : 0.82 + 0.3 * Math.sin(beat * 2)),
                  s * 0.07,
                  -s * use * 0.28,
                );
                const wrist = b["hand" + side];
                wrist.rotation.set(
                  -0.08 + 0.18 * use * Math.sin(beat * 2),
                  s * use * (wash ? 0.47 : 0.31),
                  s * (0.07 * blend + 0.27 * use * Math.sin(beat)),
                );
                if (action === "cricket" && n.slot === 0 && s === -1) {
                  arm.rotation.x = -0.33 - 0.32 * hit;
                  elbow.rotation.x = -0.48 - 0.36 * hit;
                  b.spine.rotation.y += 0.38 * (hit - 0.3);
                }
                if (action === "carrom" && s === -1) {
                  arm.rotation.x = -0.27 - strike * 0.26;
                  elbow.rotation.x = -0.39 + 0.19 * strike;
                }
                if (action === "prayer") {
                  arm.rotation.set(-0.46, 0, -s * 0.37);
                  elbow.rotation.set(-1.79, -s * 0.37, 0);
                }
              }
              adapter?.pose(step, t, gesture, blend, phase);
            }
            function ride(p, t) {
              if (modern) select(1);
              else detail(false);
              expression(t, 1 / 30, p.gaze || 0, false, p.wave, false);
              const inside = p.inside || 0,
                seat = p.seated || 0,
                duck = p.duck || 0;
              const scale = 1 - 0.12 * inside;
              const gait = (p.walk || 0) * Math.sin(p.stride || 0);
              root.visible = true;
              root.scale.setScalar(scale);
              root.position.set(
                p.x,
                p.y + inside * (0.928 - rest * scale) - duck * 0.085,
                p.z,
              );
              root.rotation.y = p.yaw;
              shadow.visible = inside < 0.1;
              b.hips.position.y = rest;
              b.hips.rotation.y = 0;
              b.spine.rotation.set(0.57 * duck + 0.11 * seat, 0, 0.03 * gait);
              b.head.rotation.set(
                -0.26 * duck,
                (p.gaze || 0) + 0.07 * Math.sin(t * 1.3),
                0,
              );
              if (!modern)
                b.blink.scale.y = clamp(
                  Math.abs((t % 3.7) - 0.22) * 12,
                  0.05,
                  1,
                );
              for (const side of ["L", "R"]) {
                const s = side === "L" ? 1 : -1;
                const step = Math.sin(
                  Math.PI * ((s < 0 ? p.first : p.last) || 0),
                );
                const wave = s < 0 ? p.wave || 0 : 0;
                b["hand" + side].rotation.set(
                  -0.14 * seat,
                  s * 0.22 * seat,
                  wave * 0.41 * Math.sin(t * 10),
                );
                const knee =
                  0.14 +
                  1.36 * inside +
                  0.67 * step +
                  0.42 * Math.max(0, gait * s);
                const thigh =
                  -0.34 * gait * s - 0.08 - 1.48 * inside - 0.92 * step;
                b["thigh" + side].rotation.x = thigh;
                b["shin" + side].rotation.x = knee;
                b["foot" + side].rotation.x = -thigh - knee;
                b["arm" + side].rotation.set(
                  0.33 * s * gait - 0.37 * seat - wave * 0.92,
                  0,
                  s * (0.12 + wave * 0.85),
                );
                b["elbow" + side].rotation.set(
                  -0.27 - 0.89 * seat - 1.17 * wave,
                  0,
                  s * wave * 0.19,
                );
              }
              adapter?.pose(1 / 30, t, p.wave || 0, p.walk || 0);
            }
            return { root, draw, ride, b };
          })
          .catch((error) => {
            pool.delete(n.name);
            throw error;
          }),
      );
    return pool.get(n.name);
  }
  return { load, pool };
}
