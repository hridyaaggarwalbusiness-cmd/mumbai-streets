// Local-space secondary motion. The activity controller owns the hand and
// leg targets. These shared curves only animate the upper chest and clavicles.
import {
  AnimationClip,
  QuaternionKeyframeTrack,
  Quaternion,
  Euler,
  MathUtils,
} from "three";

function clip(name, poses) {
  const times = [0, 0.21, 0.46, 0.71, 1];
  const tracks = Object.entries(poses).map(
    ([bone, angles]) =>
      new QuaternionKeyframeTrack(
        bone + ".quaternion",
        times,
        angles.flatMap((xyz) =>
          new Quaternion().setFromEuler(new Euler(...xyz)).toArray(),
        ),
      ),
  );
  return new AnimationClip(name, 1, tracks);
}
const neutral = [0, 0, 0];
const idle = clip("rest", {
  Spine1: [
    neutral,
    [-0.014, 0.012, 0.012],
    [-0.019, 0.015, 0.005],
    [0.009, -0.005, -0.012],
    neutral,
  ],
  LeftShoulder: [
    neutral,
    [0, 0, 0.012],
    [0, 0, 0.014],
    [0, 0, -0.004],
    neutral,
  ],
  RightShoulder: [
    neutral,
    [0, 0, -0.016],
    [0, 0, -0.017],
    [0, 0, 0.003],
    neutral,
  ],
});
const stride = clip("stride", {
  Spine1: [
    neutral,
    [0.025, -0.065, -0.012],
    neutral,
    [0.025, 0.065, 0.012],
    neutral,
  ],
  LeftShoulder: [
    neutral,
    [0, 0.06, 0.034],
    neutral,
    [0, -0.04, -0.028],
    neutral,
  ],
  RightShoulder: [
    neutral,
    [0, 0.04, 0.028],
    neutral,
    [0, -0.06, -0.034],
    neutral,
  ],
});
const address = clip("address", {
  Spine1: [
    neutral,
    [-0.04, 0.078, 0.035],
    [0.017, -0.052, -0.029],
    [0.043, 0.073, 0.015],
    neutral,
  ],
  LeftShoulder: [
    neutral,
    [0, -0.041, 0.05],
    [0, 0.013, 0.022],
    [0, -0.03, 0.08],
    neutral,
  ],
  RightShoulder: [
    neutral,
    [-0.082, 0.13, -0.1],
    [-0.067, 0.13, -0.12],
    [0.006, 0.02, -0.014],
    neutral,
  ],
});
const clips = [idle, stride, address];
const styles = {
  Jethalal: [0.96, 1.18, 0.032],
  Bhide: [1.04, 0.83, -0.016],
  Hathi: [0.91, 0.72, 0.041],
  Champaklal: [0.87, 0.74, 0.12],
  Popatlal: [1.16, 1.12, 0.043],
  Daya: [1.12, 1.21, -0.02],
  Sodhi: [1.06, 1.37, -0.029],
  Goli: [0.96, 0.92, 0.023],
  Tapu: [1.17, 1.26, 0.011],
  Taarak: [1.02, 0.72, 0.01],
  Madhavi: [0.95, 0.77, 0.012],
  Iyer: [0.98, 0.79, -0.02],
};
export function performanceLayer(b, n) {
  const [cadence, gain, lean] = styles[n.name] || [
    1 + ((n.i % 5) - 2) * 0.035,
    0.87 + (n.i % 6) * 0.056,
    0.01,
  ];
  const scratch = new Quaternion();
  const samples = idle.tracks.map((track, i) => ({
    bone: b[track.name.split(".")[0]],
    curves: clips.map((c) => c.tracks[i].createInterpolant()),
  }));
  function apply(t, phase, weight, gesture) {
    const loop = (phase / (2 * Math.PI)) % 1;
    for (const { bone, curves } of samples) {
      bone.quaternion.fromArray(
        curves[0].evaluate((t * 0.27 + n.i * 0.22) % 1),
      );
      if (weight > 0.001)
        bone.quaternion.slerp(
          scratch.fromArray(curves[1].evaluate(loop)),
          weight,
        );
      if (gesture > 0.001)
        bone.quaternion.slerp(
          scratch.fromArray(curves[2].evaluate((t * cadence * 0.64) % 1)),
          Math.min(1, gain * gesture),
        );
    }
    b.Spine1.rotation.x += lean;
  }
  return { apply, cadence, gain };
}

// Anchor the ankle in world space during stance. Drop the anchor on a turn,
// teleport, activity change or lift. Feed the projected contact into the
// existing two-link solve so stair sampling stays in survey coordinates.
export function footContact() {
  let anchor = null;
  return function contact(at, yaw, lateral, forward, planted) {
    const sn = Math.sin(yaw),
      cs = Math.cos(yaw);
    if (!planted) {
      anchor = null;
      return forward;
    }
    if (anchor) {
      const dx = anchor.x - at.x,
        dz = anchor.z - at.z;
      const slide = dx * cs - dz * sn - lateral;
      const z = dx * sn + dz * cs;
      if (Math.abs(slide) < 0.082 && Math.abs(z - forward) < 0.105)
        return MathUtils.clamp(z, -0.29, 0.29);
    }
    anchor = {
      x: at.x + sn * forward + cs * lateral,
      z: at.z + cs * forward - sn * lateral,
    };
    return forward;
  };
}
