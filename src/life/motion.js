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
  const texture = new T.CanvasTexture(canvas);
  texture.flipY = false;
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}
export function wardrobe(scene, site) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const surface = new T.MeshStandardMaterial({
    vertexColors: true,
    map: weave(),
    roughness: 0.68,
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
          .then(({ scene: root }) => {
            root.name = n.name;
            root.visible = false;
            const b = {};
            root.traverse((o) => {
              if (o.isBone) b[o.name] = o;
              if (o.isMesh) {
                o.material.dispose();
                o.material = surface;
                o.receiveShadow = true;
                o.frustumCulled = false;
              }
            });
            const shadow = new T.Mesh(disc, shade);
            shadow.position.y = 0.025;
            shadow.scale.set(1.22, 1, 1.53);
            root.add(shadow);
            scene.add(root);
            const rest = b.hips.position.y,
              lip = b.lip.position.y;
            let phase = n.i * 1.74,
              blend = 0,
              gesture = 0,
              age = 1;
            function draw(dt, t, at, target, range) {
              root.visible = true;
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
              phase += speed * step * (n.kid ? 6.6 : 4.78 + (n.i % 4) * 0.15);
              blend = lerp(blend, walk, Math.min(1, step * 9));
              const beat = t * 2.34 + n.i,
                breath = Math.sin(beat * 0.76),
                swing = Math.sin(phase) * blend;
              const action = n.state === "doing" ? n.action : "";
              const speaking = n.speaking > 0;
              const chatting = speaking || n.talk || n.greet > 0;
              const dance = action === "garba",
                wash = action === "clean";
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
                  (action === "carrom" ? 0.4 : 0),
                -0.21 * swing,
                0.025 * Math.sin(beat) + 0.04 * swing,
              );
              b.head.rotation.set(
                (speaking ? 0.073 * Math.sin(beat * 3) : 0.016 * breath) +
                  (wash ? 0.21 : 0),
                clamp(turn(yaw - root.rotation.y), -0.72, 0.72) +
                  0.064 * Math.sin(beat),
                n.upset ? 0.12 : 0.026 * breath,
              );
              b.blink.scale.y = clamp(
                Math.abs(((t + n.i * 0.31) % (3.1 + (n.i % 4) * 0.35)) - 0.12) *
                  12,
                0.05,
                1,
              );
              b.lip.position.y =
                lip - (speaking ? 0.007 * Math.abs(Math.sin(beat * 4)) : 0);
              b.lip.scale.x = n.upset ? 0.79 : chatting ? 1.16 : 1;
              for (const side of ["L", "R"]) {
                const s = side === "L" ? 1 : -1,
                  hip = b["thigh" + side],
                  knee = b["shin" + side],
                  ankle = b["foot" + side];
                // Two-link sagittal IK. Alternate swing and stance, sampling the actual
                // stair treads under the predicted contact, not the smoothed root.
                const a = -knee.position.y,
                  d = -ankle.position.y;
                const forward = s * swing * (n.kid ? 0.173 : 0.237);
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
              }
            }
            return { root, draw, b };
          }),
      );
    return pool.get(n.name);
  }
  return { load, pool };
}
