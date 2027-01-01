import {
  AnimationClip,
  AnimationMixer,
  QuaternionKeyframeTrack,
  Matrix4,
  AdditiveAnimationBlendMode,
  Quaternion,
  Vector3,
  MathUtils,
} from "three";
import data from "../../blender/player/motion/clips.json" with { type: "json" };

// IK and quaternion products have synchronous lifetimes. Keep scratch
// vectors across frames. Bind pose and contact locks have dedicated storage.
const scratchV=[], scratchQ=[], basis=new Matrix4();
let vi=0, qi=0, solving=false;
const V = (x=0,y=0,z=0) => solving ?
  (scratchV[vi++]??=new Vector3()).set(x,y,z) : new Vector3(x,y,z),
  Q = () => solving ? (scratchQ[qi++]??=new Quaternion()).identity() : new Quaternion(),
  { clamp, lerp, smoothstep } = MathUtils;
const X = V(1, 0, 0),
  Y = V(0, 1, 0),
  Z = V(0, 0, 1),
  tau = Math.PI * 2;
let library;
function cycles() {
  if (library) return library;
  library = {};
  for (const [name, rows] of Object.entries(data.clips)) {
    const n = rows.length,
      times = Array.from({ length: n + 1 }, (_, i) => i / n);
    let k = 0;
    let tracks = data.joints.map((joint, i) => {
      const fixed = joint.includes("Finger"),
        offset = fixed ? i * 4 : k++ * 4;
      const values = (fixed ? [0] : times).flatMap((t, j) =>
        Q()
          .fromArray(rows[j % n], j % n === 0 ? i * 4 : offset)
          .normalize()
          .toArray(),
      );
      return new QuaternionKeyframeTrack(
        "Bip01_" + joint + ".quaternion",
        fixed ? [0] : times,
        values,
      );
    });
    library[name] = new AnimationClip(name, 1, tracks);
  }
  // Breathing and secondary motion continue independently of locomotion phase.
  const t = Array.from({ length: 17 }, (_, i) => i / 16);
  library.breath = new AnimationClip(
    "breath",
    1,
    [
      new QuaternionKeyframeTrack(
        "Bip01_Spine2.quaternion",
        t,
        t.flatMap((x) =>
          Q()
            .setFromAxisAngle(Z, 0.015 * Math.sin(x * tau))
            .toArray(),
        ),
      ),
    ],
    AdditiveAnimationBlendMode,
  );
  return library;
}
const point = (b) => V().setFromMatrixPosition(b.matrixWorld);
const rot = (b) =>
  Q().setFromRotationMatrix(
    basis.extractRotation(b.matrixWorld),
  );
function rotate(b, q) {
  const parent = rot(b.parent);
  b.quaternion.premultiply(
    Q().copy(parent).invert().multiply(q).multiply(parent),
  );
  b.updateWorldMatrix(false, false);
}
function solve([a, b, c], target, pole, amount = 1, orient) {
  if (amount < 0.001) return;
  const A = point(a),
    B = point(b),
    C = point(c);
  const u = V().copy(B).sub(A),
    v = V().copy(C).sub(B),
    l = u.length(),
    m = v.length();
  const dir = V().copy(C).lerp(target, amount).sub(A),
    d = clamp(dir.length(), Math.abs(l - m) + 0.001, l + m - 0.0003);
  dir.normalize();
  const h = (l * l - m * m + d * d) / (2 * d);
  pole.addScaledVector(dir, -pole.dot(dir)).normalize();
  const upper = V().copy(dir)
    .multiplyScalar(h)
    .addScaledVector(pole, Math.sqrt(Math.max(0, l * l - h * h)));
  const qa = Q().setFromUnitVectors(u.normalize(), V().copy(upper).normalize());
  rotate(a, qa);
  b.updateWorldMatrix(false, false);
  rotate(
    b,
    Q().setFromUnitVectors(
      v.applyQuaternion(qa).normalize(),
      dir.multiplyScalar(d).sub(upper).normalize(),
    ),
  );
  c.updateWorldMatrix(false, false);
  if (orient) c.quaternion.copy(rot(b).invert().multiply(orient));
}
export function motion(root, clips = []) {
  const bone = (n) => root.getObjectByName("Bip01_" + n),
    hip = bone("Pelvis"),
    head = bone("Head");
  if (!hip || !head) return Object.assign(() => [], { dispose() {} });
  const mixer = new AnimationMixer(root),
    actions = {};
  for (const [k, c] of Object.entries(cycles()))
    actions[k] = mixer.clipAction(c).play();
  const nodes = data.joints.map(bone).filter(Boolean),
    blinks = [], eyes=["LEye","REye"].map(bone).filter(Boolean).map(b=>[b,b.quaternion.clone()]);
  root.traverse((o) => {
    const i = o.morphTargetDictionary?.AU_45_Blink;
    if (i != null) blinks.push([o, i]);
  });
  root.updateWorldMatrix(true, true);
  const legs = ["L", "R"].map((side, i) => {
    const chain = (...keys) => keys.map((n) => bone(side + "_" + n));
    const leg = chain("Thigh", "Calf", "Foot");
    const fingers = [1,2,3,4].map(n => chain("Finger"+n,"Finger"+n+"1","Finger"+n+"2"));
    return {
      side,
      s: i ? -1 : 1,
      leg, fingers, heading:Q(),
      arm: chain("UpperArm", "Forearm", "Hand"),
      rest: rot(root).invert().multiply(rot(leg[2])),
      anchor:new Vector3(),lock: null,
      planted: false,
    };
  });
  const home = hip.position.clone(),
    headScale = head.scale.clone();
  let landAge = 1,
    time = 0,
    phase = 0.26,
    air = 0,
    fall = 0,
    impact = 0,
    yaw = 0,
    pitch = 0,
    turn = 0,
    speed = 0,
    front = 1,
    sideways = 0,
    low = 0,
    wasGround = true,
    prevSpeed = 0,
    accel = 0,
    blink = 2.4;
  const entries=Object.entries(actions), events=[];
  const update = (dt, s = {}) => {
    vi=qi=events.length=0;solving=true;
    dt = clamp(dt, 0, 0.16);
    time += dt;
    const damp = (a, b, k = 12) => MathUtils.damp(a, b, k, dt);
    const seat = s.seat || 0,
      drive = s.drive || 0,
      reach = s.reach || 0,
      grounded = s.grounded !== false,
      landed = grounded && !wasGround;
    const raw = Math.abs(s.speed || 0),
      norm = Math.hypot(s.forward || 0, s.right || 0);
    speed = damp(speed, raw, 17);
    accel = damp(
      accel,
      clamp((raw - prevSpeed) / Math.max(0.01, dt), -8, 8),
      7,
    );
    prevSpeed = raw;
    if (norm > 0.03) {
      front = damp(front, (s.forward || 0) / norm);
      sideways = damp(sideways, (s.right || 0) / norm);
    }
    turn = damp(turn, clamp(s.turn || 0, -4, 4));
    low = damp(low, Number(s.crouch || 0));
    yaw = damp(yaw, clamp(s.lookYaw || 0, -1.15, 1.15), 8);
    pitch = damp(pitch, clamp(s.lookPitch || 0, -0.7, 0.7), 8);
    air = damp(air, +!grounded, grounded ? 24 : 14);
    if (!grounded) fall = Math.max(fall, -(s.vy || 0));
    landAge = landed ? 0 : landAge + dt;
    if (landed) {
      impact = clamp(fall / 6, 0.2, 1);
      fall = 0;
    }
    wasGround = grounded;
    impact = damp(impact, 0, 4.7);
    const moving = smoothstep(speed, 0.015, 0.55),
      pivot = (1 - moving) * smoothstep(Math.abs(turn), 0.2, 1.3);
    const gait = (moving + pivot) * (1 - seat),
      run = smoothstep(speed, 1.65, 3.2),
      sprint = smoothstep(speed, 3.5, 5.6),
      walk = smoothstep(speed, 0.75, 1.48);
    // On stairs phase follows distance even during acceleration or braking.
    const hz = s.tread ? clamp(raw/(2*s.tread),.01,1.58) :
      lerp(0.62 + speed * 0.26, 1.31 + 0.17 * (speed - 2.8), run) +
      0.33 * Math.abs(sideways);
    const step = dt * hz * (1 - seat) * (s.tread && raw>.015 ? 1 : moving + pivot) * (1 - 0.65 * air);
    phase = (phase + step) % 1;
    const weights = {
      jump: 0,
      idle: 1 - gait,
      slow: gait * (1 - walk),
      walk: gait * walk * (1 - run),
      run: gait * run * (1 - sprint),
      sprint: gait * sprint,
      breath: 0.7,
    };
    // Airborne branch tracks physical vertical velocity, then completes
    // the measured recovery after terrain contact.
    const jumpFrame = grounded
      ? 180 + Math.min(45, landAge * 120)
      : clamp(152 - 5.3 * (s.vy || 0), 119, 179);
    const jumpWeight =
      Math.max(air, 1 - smoothstep(landAge, 0.12, 0.38)) * (1 - seat);
    for (const k of ["idle", "slow", "walk", "run", "sprint"])
      weights[k] *= 1 - jumpWeight;
    weights.jump = jumpWeight;
    update.state =
      seat > 0.99
        ? drive
          ? "seated/driving"
          : "seated"
        : seat > 0
          ? "boarding"
          : !grounded
            ? s.vy > 0
              ? "air/rise"
              : "air/fall"
            : landAge < 0.28
              ? "ground/land"
              : pivot > 0.25
                ? "ground/pivot"
                : gait < 0.05
                  ? "ground/idle"
                  : front < -0.45
                    ? "ground/backward"
                    : Math.abs(sideways) > 0.72
                      ? "ground/strafe"
                      : sprint > 0.5
                        ? "ground/sprint"
                        : run > 0.5
                          ? "ground/run"
                          : "ground/walk";
    let bob = 0,
      sway = 0;
    for (const [name, action] of entries) {
      const t =
        name === "jump"
          ? (jumpFrame - 102) / 128
          : name === "idle"
            ? (time / 3.4) % 1
            : name === "breath"
              ? (time / 4.2) % 1
              : phase;
      action.time = t;
      action.setEffectiveWeight(weights[name]);
      if (name === "breath") continue;
      const rows = data.clips[name],
        f = t * rows.length,
        i = Math.floor(f);
      const sample = (k) =>
        (weights[name] *
          lerp(rows[i].at(k), rows[(i + 1) % rows.length].at(k), f - i)) /
        1000;
      sway += sample(-2);
      bob += sample(-1);
    }
    // Keep the mixer's canonical pose separate from post-mix IK corrections.
    for (const n of nodes)
      if (n.userData.motionBase) n.quaternion.copy(n.userData.motionBase);
    mixer.update(0);
    for (const n of nodes) (n.userData.motionBase ??= new Quaternion()).copy(n.quaternion);
    root.updateWorldMatrix(true, false);
    hip.parent.updateWorldMatrix(true, false);
    const world = rot(root),
      axis = (a) => V().copy(a).applyQuaternion(world),
      toWorld = (p) => p.applyMatrix4(root.matrixWorld);
    const add = (n, a, r) => rotate(n, Q().setFromAxisAngle(axis(a), r));
    const origin = point(root),
      stand = 1 - seat;
    const settling=s.bench?Math.sin(seat*Math.PI):0;
    const hipShift = V(
      sway + .021*gait*Math.sin(phase*tau) + Math.sin(time * 0.94) * 0.016 * (1 - moving) * stand,
      bob - 0.19 * low * stand - 0.158 * impact - 0.315 * seat + (s.tread?.03*Math.sin(phase*tau*2):0),
      -.055 * low * stand + .05*run + .145*settling,
    );
    const place = () => {
      hip.position
        .copy(home)
        .add(
          V().copy(hipShift)
            .applyQuaternion(world)
            .applyQuaternion(rot(hip.parent).invert())
            .divideScalar(hip.parent.getWorldScale(V()).x),
        );
      hip.updateWorldMatrix(false, true);
    };
    place();
    // A side step needs clearance between the shoes. Shorten each stance
    // instead of clipping its trajectory and repeatedly releasing the lock.
    const lateralWeight = smoothstep(Math.abs(sideways), .33, .99);
    const travel = lerp(.605, .30, lateralWeight);
    const duty = Math.min(
        lerp(0.49, 0.26, run),
        (travel * hz) / Math.max(0.1, raw),
      ),
      stride = Math.min(travel, (raw / hz) * duty);
    let correction = 0;
    for (const f of legs) {
      const { s: sign, side } = f,
        p = (phase + (sign < 0 ? 0.5 : 0)) % 1;
      const swing = clamp((p - duty) / (1 - duty), 0, 1),
        lift = Math.sin(swing * Math.PI);
      const reachZ =
        p < duty ? 0.5 - p / duty : smoothstep(swing, 0, 1) - 0.5
          - Math.min(1.8,(1-duty)/duty)*swing*(1-swing)*(1-2*swing);
      const lateral = -sideways * stride * reachZ;
      const target = V(
        sign * Math.max(0.065, 0.119 - 0.042 * moving + .135*lateralWeight + sign * lateral),
        0.102 + lift * gait * (0.095 + 0.208 * run + (s.tread?.182:0)),
        front * stride * reachZ - .135*run + 0.024 * sign * (1 - moving),
      );
      target.z += pivot * sign * turn * reachZ * 0.085;
      const ankle = toWorld(target);
      const planted = grounded && !s["foot"+side] && !s.bench && seat < 0.02 && (p < duty || gait < 0.02);
      if (!planted) f.lock = null;
      const pedal = s["foot" + side];
      if(s.tread&&planted&&!f.planted)s.snapTread?.(ankle);
      const floor = pedal
        ? origin.y
        : (s.ground?.(ankle.x, ankle.z) ?? origin.y);
      ankle.y += clamp(floor - origin.y, -0.25, 0.3) * stand;
      if (planted) {
        // Give the planted leg a reach envelope. Move only the excess
        // distance on sudden reversals instead of resetting the whole foot.
        const radius=s.tread?.32:.24
        if(f.lock){
          const error=f.lock.distanceTo(ankle)
          if(error>radius&&error<.65)f.lock.lerp(ankle,1-radius/error)
        }
        if (!f.lock || f.lock.distanceToSquared(ankle) > (radius+.0001)**2 ||
            f.heading.angleTo(world)>1.08) {
          f.lock = f.anchor.copy(ankle);
          f.heading.copy(world);
        }
        ankle.copy(f.lock);
        if ((!f.planted && gait > 0.15) || landed)
          events.push({
            side,
            x: ankle.x,
            y: floor,
            z: ankle.z,
            landing: landed,
            strength: landed ? impact : clamp(0.28 + speed * 0.14, 0.22, 1),
          });
      }
      f.planted = planted;
      const airborne = point(f.leg[2]);
      airborne.y = Math.max(airborne.y, origin.y + 0.115);
      // Draw the knees up during flight. Retain slight asymmetry from the
      // leading side and extend ahead of touchdown.
      const tuck=air*(1-smoothstep(Math.abs(s.vy||0),1.1,5.1));
      airborne.y+=tuck*(.115+.042*sign);
      airborne.addScaledVector(axis(Z),tuck*(.115*sign-.08));
      ankle.lerp(airborne, air);
      const sit = pedal
        ? V().copy(pedal).addScaledVector(axis(Y), 0.102)
        : toWorld(V(0.14 * sign, 0.102, 0.39));
      const entry = pedal
        ? 1
        : smoothstep(seat, sign > 0 ? 0 : 0.24, sign > 0 ? 0.76 : 1);
      ankle.lerp(sit, entry);
      ankle.y += Math.sin(entry * Math.PI) * 0.15;
      const footprint=update.feet[sign>0?0:1];
      footprint.copy(ankle);
      footprint.y=pedal?pedal.y:planted?f.lock.y-.102:floor;
      footprint.weight=s.bench?1:grounded&&!pedal?clamp(1-(ankle.y-floor-.102)/.18,0,1):0;
      f.goal = ankle;
      const roll = (pedal?0:gait)*(.38*smoothstep(p/duty,.63,1)*(1-smoothstep(swing,0,.24))
        -.16*(1-smoothstep(p/duty,.02,.31))-.16*smoothstep(swing,.82,1));
      // Roll about the measured contact patch of the actual shoe mesh.
      // Rotating around the ankle instead drives the toe through the floor.
      if (!planted) f.heading.slerp(world, pedal || !grounded ? 1 : smoothstep(swing,0,.22));
      const flex = pedal?0:lift*gait*(.26+.63*run)*(1-smoothstep(swing,.42,.88));
      const angle = flex + roll;
      if (angle && grounded) {
        const pivot = angle>0?.205:-.067;
        const sin = Math.sin(angle), bend = 1-Math.cos(angle);
        const hold = angle>0 ? 1-smoothstep(swing,.035,.23) : 1;
        const rise = pivot*sin-.1*bend;
        ankle.addScaledVector(V(0,0,1).applyQuaternion(f.heading),(.1*sin+pivot*bend)*hold);
        ankle.y=Math.max((planted?f.lock.y:floor+.102)+rise,ankle.y+rise*hold);
      }
      f.orientation = Q().copy(f.heading)
        .multiply(Q().setFromAxisAngle(X, angle + .36*air))
        .multiply(f.rest);
      const d = point(f.leg[0]).sub(ankle);
      if (grounded && !pedal)
        correction = Math.min(
          correction,
          Math.sqrt(Math.max(0, 0.774 ** 2 - d.x * d.x - d.z * d.z)) - d.y,
        );
    }
    hipShift.y += Math.max(-0.115, correction) * stand;
    if(s.tread){
      hipShift.x+=.036*Math.sin(tau*phase)*gait;
      hipShift.y-=.039*gait*(.5+.5*Math.cos(tau*phase*2))
    }
    place();
    const spine = bone("Spine2");
    add(
      spine,
      X,
      0.46 * low + .19*run + .14*Number(!!s.tread) + .27*settling +
        0.45 * impact +
        0.019 * accel +
        0.105 * seat +
        0.32 * Math.sin(Math.PI * seat),
    );
    add(spine,X,air*.14);
    if(s.tread){
      add(spine,Z,.069*Math.sin(tau*phase)*gait);
      add(spine,Y,.074*Math.cos(tau*phase)*gait);
    }
    add(spine, Z, turn * (0.023 + 0.036 * run));
    add(spine, Y, -0.2 * yaw - 0.075 * turn);
    spine.updateWorldMatrix(false, true);
    for (const f of legs) {
      solve(f.leg, f.goal, axis(V(0.12 * f.s, 0, 1)), 1, f.orientation);
      if(s.first && !seat && s.lookPitch<-.35){
        const reach=smoothstep(-s.lookPitch,.35,1.14)*(1-run)
        add(f.arm[0],X,-.19*reach)
        add(f.arm[1],X,-.14*reach)
      }
      if(run>.01||s.tread){
        const driveArm=(run+(s.tread?.42:0))*Math.cos(phase*tau)*f.s;
        add(f.arm[0],X,-.32*driveArm);
        add(f.arm[0],Z,.115*run*f.s);
        add(f.arm[1],X,-.175*run);
      }
      if(air>.01) {
        add(f.arm[0],X,-air*(.83+.24*f.s));
        add(f.arm[0],Z,air*.41*f.s);
        add(f.arm[1],X,-air*.55);
      }
      const hand = s["hand" + f.side];
      const trailing = s.board?.sign === -f.s;
      const amount = hand ? Math.max(trailing ? 0 : reach, drive, seat) : seat;
      if (amount < .001) continue;
      // The bars angle back at the ends. Build a frame from both anchors
      // so palms rotate with steering while the elbow stays free to bend.
      const bar = s.handL && s.handR ? V().copy(s.handL).sub(s.handR) : null;
      const holding = drive && bar && Math.abs(bar.length()-.556)<.026 &&
        Math.abs(bar.dot(axis(Y)))<.02 && bar.dot(axis(X))>.45;
      const grip = holding ? smoothstep(drive, .12, .94) : 0;
      const rest = s.bench ? smoothstep(seat, .2, .98) : 0;
      const wrist = hand ? V().copy(hand).addScaledVector(axis(Z),-.069)
        : toWorld(V(.169*f.s,.681,.224));
      let palm;
      if (grip || rest) {
        const across = grip ? bar.normalize() : axis(X);
        const up=axis(Y),aim = V().crossVectors(across,up).normalize();
        const cant = grip ? .35*f.s : .11*f.s;
        across.applyAxisAngle(up,cant);
        aim.applyAxisAngle(up,cant);
        if (grip) wrist.lerp(V().copy(hand).addScaledVector(aim,-.062).addScaledVector(up,.027), grip);
        // Rocketbox hand +X follows the middle finger, +Y faces the palm.
        palm = Q().setFromRotationMatrix(basis.makeBasis(aim,V().crossVectors(across,aim),across));
        if(rest)palm.multiply(Q().setFromAxisAngle(Z,.31));
      }
      solve(f.arm,wrist,axis(V(f.s * .56,-1,-.35)),amount);
      if (palm) {
        const blend=grip||rest;
        f.arm[2].quaternion.slerp(rot(f.arm[1]).invert().multiply(palm),blend);
        const curl = grip ? [.96,1.13,.82] : [.1,.17,.1];
        for(const finger of f.fingers){
          for(let j=0;j<3;j++)finger[j]?.quaternion.slerp(Q().setFromAxisAngle(Z,curl[j]),blend);
        }
      }
    }
    add(
      head,
      Y,
      -0.72 * yaw - 0.06 * turn + 0.12 * Math.sin(0.8 * time) * (1 - moving),
    );
    add(
      head,
      X,
      -pitch - 0.33 * low - 0.01 * accel + 0.025 * Math.sin(2 * time),
    );
    head.scale.copy(headScale).multiplyScalar(s.first ? 0.001 : 1);
    if (time > blink + 0.2) blink = time + 2.6 + 1.25 * Math.sin(time * 2.68);
    // Tiny saccades share a distant fixation target with minimal convergence.
    for (const [eye,rest] of eyes) {
      eye.quaternion.copy(rest);
      rotate(eye, Q().setFromAxisAngle(axis(Y), .035*Math.tanh(5*Math.sin(1.87*time))-.14*yaw+(eye===eyes[0][0]?-.003:.003)));
      rotate(eye, Q().setFromAxisAngle(axis(X), .017*Math.sin(time*3.41)-.07*pitch));
    }
    for (const [mesh, i] of blinks) {
      const keys=mesh.morphTargetDictionary;
      mesh.morphTargetInfluences[keys.AU_01_InnerBrowRaiser]=.065+.055*Math.sin(time*1.34)+.14*air;
      mesh.morphTargetInfluences[keys.HB_07_MouthSmile]=(.09+.08*Math.sin(.82*time))*(1-run);
      mesh.morphTargetInfluences[keys.AA_VI_10_aa]=.026+.016*Math.sin(time*2.1)+.095*run;
      mesh.morphTargetInfluences[i] =
        Math.max(.084+.043*Math.sin(time*1.7),Math.sin(Math.PI * clamp((time - blink) / 0.19, 0, 1)) ** 2);
    }
    solving=false;return events;
  };
  update.feet=[V(),V()];
  update.dispose = () => {
    mixer.stopAllAction();
    mixer.uncacheRoot(root);
    for (const n of nodes) delete n.userData.motionBase;
    head.scale.copy(headScale);
    hip.position.copy(home);
  };
  return update;
}
