import { collisions } from "./collision.js";

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const radius = 0.265;
const approach = (x, target, k, dt) =>
  target + (x - target) * Math.exp(-k * dt);
const wrap = (x) => Math.atan2(Math.sin(x), Math.cos(x));

export function controller(options) {
  const { floor, blocked, prepare, slide, setParked } = collisions(options);
  const ground = (x, z, w) => floor(x, z, w, radius);
  function clear(x, z, w, car) {
    prepare({ x, z }, car);
    const y = ground(x, z, w);
    return y !== null && !blocked(x, z, y, radius, 1.79);
  }
  function move(w, keys, dt, car) {
    if (!(dt > 0)) return;
    dt = Math.min(0.1, dt);
    prepare(w, car);
    w.tilt = clamp(
      w.tilt + dt * (Number(!!keys.pageup) - Number(!!keys.pagedown)),
      -1.27,
      1.18,
    );
    let f =
      Number(!!(keys.w || keys.arrowup)) - Number(!!(keys.s || keys.arrowdown));
    let r =
      Number(!!(keys.d || keys.arrowright)) -
      Number(!!(keys.a || keys.arrowleft));
    const length = Math.hypot(f, r);
    if (length) {
      f /= length;
      r /= length;
    }
    w.forward = f;
    w.right = r;
    const crouch = !!(keys.ctrl || keys.control);
    w.crouch = approach(w.crouch || 0, Number(crouch), 14, dt);
    const jump = !!(w.jumpQueued || keys.space || keys[" "]);
    w.jumpQueued=false;
    if (jump && !w.jumpHeld && w.grounded && !crouch && !w.balcony) {
      w.windup=.14;
    }
    if(w.windup>0){
      w.windup-=dt;
      w.crouch=.91*Math.sin(Math.PI*(1-Math.max(0,w.windup)/.14));
    }
    if(w.windup!==undefined&&w.windup<=0){
      delete w.windup;
      w.vy = 4.12;
      w.grounded = false;
    }
    w.jumpHeld = jump;
    const running = keys.shift && length && !crouch && !keys.alt;
    w.sprint = running ? Math.min(1, (w.sprint || 0) + dt) : 0;
    // Measured nosing spacing in the two public stairwells.
    w.tread=0;
    if(options.site?.overlaps(w.x,w.z)){
      const q=options.site.local(w.x,w.z);
      if(q.x>1500&&q.x<1547&&q.z>248&&q.z<388)w.tread=.21;
      if(q.x>1447&&q.x<1507&&q.z>978&&q.z<1044)w.tread=.315;
      if(q.x>1315&&q.x<1457&&q.z>1038&&q.z<1089)w.tread=.3168;
    }
    const speed = w.tread ? w.tread*(running?3.12:2.08) :
      crouch || keys.alt ? 0.8 : running ? 3 + 2.45 * w.sprint : 1.5;
    const sin = Math.sin(w.yaw),
      cos = Math.cos(w.yaw);
    const dx = f * sin + r * cos,
      dz = -f * cos + r * sin;
    const heading = w.yaw + (!w.first && f > 0 ? r * 0.46 : 0);
    const delta=wrap(heading-w.angle);
    if (!length && !w.first && Math.abs(delta)>1.27) w.pivot=true;
    if (Math.abs(delta)<.085) w.pivot=false;
    const turn = w.first || length || w.pivot ? delta : 0;
    w.turn = clamp(turn * 13, -10, 10);
    w.angle = w.first ? w.yaw : w.angle + w.turn * dt;
    const step=1/90;
    w.remainder=(w.remainder||0)+dt;
    const count=Math.floor((w.remainder+1e-9)/step);
    w.remainder-=count*step;
    if(!count)return;
    const startX = w.x,
      startZ = w.z;
    w.floor ??= ground(w.x, w.z, w) ?? w.y;
    w.vy ??= 0;
    const height = 1.79 - w.crouch * 0.48;
    function tryStep(x, z, project = true) {
      const y = ground(x, z, w);
      if (y === null) return false;
      const rise = y - w.floor;
      // Allow surveyed treads and kerbs. Hills use the terrain gradient.
      const maxStep = options.site?.overlaps(x, z) ? 0.32 : 0.29;
      if (rise > maxStep || rise < -0.55 || (!w.grounded && y > w.y + maxStep))
        return false;
      const hit = blocked(x, z, Math.max(y, w.y), radius, height);
      if (hit) return project && tryStep(...slide(w, hit, x, z, radius), false);
      w.x = x;
      w.z = z;
      w.floor = y;
      return true;
    }
    for (let i = 0; i < count; i++) {
      const response = w.grounded ? (length ? 10 : 17) : 3;
      w.vx = approach(w.vx || 0, dx * speed, response, step);
      w.vz = approach(w.vz || 0, dz * speed, response, step);
      const x = w.x + w.vx * step,
        z = w.z + w.vz * step;
      if (!tryStep(x, z)) {
        if (!tryStep(x, w.z)) w.vx = 0;
        if (!tryStep(w.x, z)) w.vz = 0;
      }
      if (w.grounded && w.y - w.floor < 0.33) w.y = w.floor;
      else {
        w.vy -= 15.2 * step;
        w.y += w.vy * step;
        w.grounded = w.y <= w.floor;
        if (w.grounded) {
          w.y = w.floor;
          w.vy = 0;
        }
      }
    }
    w.speed = Math.hypot(w.x - startX, w.z - startZ) / (count*step);
  }
  let boom = 0,
    boomSpeed = 0,
    eyeY,
    side,
    previous;
  function camera(cam, w, dt, first = false, distance = 3.9, shoulder = 0.46) {
    const a = Math.sin(w.yaw),
      b = Math.cos(w.yaw),
      c = Math.cos(w.tilt),
      d = Math.sin(w.tilt);
    const target =
      w.y +
      (first ? 1.63 : 1.36) -
      0.47 * (w.crouch || 0) -
      0.44 * (w.seat || 0);
    const reset = w !== previous || Math.abs(eyeY - target) > 1;
    eyeY = reset ? target : approach(eyeY, target, w.grounded ? 19 : 38, dt);
    previous = w;
    side = reset ? shoulder : approach(side, shoulder, 12, dt);
    if (first || distance <= 0) {
      cam.position.set(w.x, eyeY, w.z);
      cam.lookAt(w.x + a * c, eyeY + d, w.z - b * c);
      boom = boomSpeed = 0;
      return 0;
    }
    const ux = -a * c + (b * side) / distance,
      uz = b * c + (a * side) / distance;
    // Sweep a near-plane sphere along the arm. Clamp immediately on impact,
    // then use a critically damped spring for zoom and occlusion recovery.
    let limit = distance;
    const size = 0.19;
    for (let t = 0.09; t < distance + 0.09; t += 0.12) {
      const x = w.x + ux * t,
        z = w.z + uz * t,
        y = eyeY - d * t;
      // The navigation surface excludes bench seats and switches levels at
      // stair landings. Sweep above these with the actual rail / wall boxes.
      const h = floor(x, z, w, 0);
      let wall = h === null && options.site?.overlaps(x, z);
      if (wall) {
        const q = options.site.local(x,z);
        if ((q.x>374&&q.x<439&&Math.abs(Math.abs(q.z-1508)-86)<14) ||
            (q.x>1499&&q.x<1551&&q.z>235&&q.z<530) ||
            (q.x>1451&&q.x<1502&&q.z>835&&q.z<1087)) wall=false;
      }
      if (
        blocked(x, z, y - size, size, 2 * size) ||
        (h !== null && h + size > y) ||
        wall
      ) {
        limit = Math.max(0.025, t - 0.14);
        break;
      }
    }
    if (reset || !boom || boom >= limit) {
      boom = limit;
      boomSpeed = 0;
    } else {
      const k = 12,
        p = boom - limit,
        q = boomSpeed + k * p,
        decay = Math.exp(-k * dt);
      boom = Math.min(limit, limit + (p + q * dt) * decay);
      boomSpeed = (boomSpeed - k * q * dt) * decay;
    }
    if (boom < .30) {
      const eye = eyeY + .27;
      cam.position.set(w.x+a*.09,eye,w.z-b*.09);
      cam.lookAt(w.x+a*(c+.09),eye+d,w.z-b*(c+.09));
      return 0;
    }
    cam.position.set(w.x + ux * boom, eyeY - d * boom, w.z + uz * boom);
    cam.lookAt(
      cam.position.x + a * c,
      cam.position.y + d,
      cam.position.z - b * c,
    );
    return boom;
  }
  return { move, ground, clear, camera, setParked };
}
