let sideSign = 1;
let filmCanvas, filmCtx;
let x = -1.22,
  z = 0,
  v = 0,
  turn = 0,
  heading = 0,
  time = 0,
  view = 1,
  cinema = false,
  paused = false,
  hud = true,
  scale = 1,
  keys = {},
  mirrorTick = 0,
  rec = null;
const mod = (a, b) => ((a % b) + b) % b;
let dirty = true;
const shift = makeShift();
const weather = makeWeather();
const curtains = fitCurtains(shift);
function resize() {
  const w = innerWidth,
    h = innerHeight;
  camera.aspect = w / h;
  let mult = cinema ? Math.min(2, devicePixelRatio) : Math.min(1, 1366 / w) * scale;
  let width = Math.max(2, Math.round((w * mult) / 2) * 2),
    height = Math.max(2, Math.round((h * mult) / 2) * 2);
  renderer.setSize(width, height, false);
  if (rt.samples !== (cinema ? 4 : 0)) {
    rt.samples = cinema ? 4 : 0;
    rt.dispose();
  }
  rt.setSize(width, height);
  uniforms.stepUV.value.set(1 / width, 1 / height);
  uniforms.hi.value = +cinema;
  el("mode").innerText = cinema ? "CINEMA" : "PLAY";
  let size = cinema ? 3072 : 1280;
  if (sun.shadow.mapSize.x !== size) {
    sun.shadow.mapSize.set(size, size);
    sun.shadow.map?.dispose();
    sun.shadow.map = null;
  }
}
addEventListener("resize", resize);
function update(dt) {
  if (paused || shift.panel || (z >= 600 && !shift.ride)) return;
  const ox=x, oz=z, ov=v, oh=heading;
  time += dt;
  if (!shift.locked()) {
  let steer = +!!(keys.d || keys.arrowright) - +!!(keys.a || keys.arrowleft);
  turn += (steer - turn) * (1 - Math.exp(-dt * 9));
  const up = (keys.w || keys.arrowup) && shift.money.data.fuel>0,
    down = keys.s || keys.arrowdown;
  let acc = down
    ? v > 0
      ? -10
      : shift.money.data.fuel>0 ? -3 : 0
    : up
      ? v < 0
        ? 9
        : 5.25 - 0.3 * v
      : -Math.sign(v) * Math.min(Math.abs(v) / dt, 1.41 + 0.044 * Math.abs(v));
  v = clamp(v + dt * acc, -4.1, 15.75);
  heading += (turn * 0.42 - heading) * (1 - Math.exp(-dt * 5));
  x = clamp(x + v * Math.sin(heading) * dt, -2.83, 2.86);
  z = clamp(z + v * Math.cos(heading) * dt, 0, 600);
  if (z === 600 || (z === 0 && v < 0)) v = 0;
  } else v=0;
  moveTraffic(dt);
  shift.tick(dt,ox,oz,ov,oh);
  curtains(dt);
  if (z === 600 && !shift.ride) el("msg").innerText = "600 m  ·  Market complete\nR to restart";
}
// The exterior has one-sided canvas panels. A lined interior frames the rear
// window from inside, with a gap for a view of following traffic.
const lining=group(hero);
box(lining,0x30282b,0,1.014,1.142,1.29,.343,.039);
box(lining,0x1d1c24,0,1.553,1.142,1.29,.235,.039);
for(const side of [-1,1]){
  box(lining,0x282327,.487*side,1.31,1.142,.324,.258,.039);
  box(lining,0x232227,.617*side,1.33,.792,.032,.62,.72);
}
bake(lining);
lining.visible=false;
// Follow the original lane schedule. Traffic approaching the service door
// brakes behind the stopped auto. Queue behind a slower vehicle in that lane.
function moveTraffic(dt){
  const length=u=>u.n===0?5.05:u.n===1?3.66:1;
  for(const u of vehicles){
    if(!dt){u.offset=0;u.speed=u.dir===1?9:6.5;}
    if(u.dir===1 && dt){
      const here=-u.g.position.z;
      let gap=z>here && x<-.1 ? z-here-length(u)-2.75 : Infinity;
      for(const other of vehicles){
        if(other.dir<0)continue;
        const d=-other.g.position.z-here;
        if(d>0&&d<23)gap=Math.min(gap,d-length(u)-length(other)-1.8);
      }
      const target=Math.min(9,Math.max(0,gap*1.06));
      u.speed+=clamp(target-u.speed,-6.7*dt,2.65*dt);
      u.offset+=(9-u.speed)*dt;
    }
  }
  for(const u of vehicles){
    const {g,n,dir,z:start}=u;
    const dz=mod(start+time*dir*(dir===1?9:6.5)-u.offset+55,753)-55-z;
    u.inRange=dz>-44&&dz<100;
    const lane=dir===1?-2.65:1.84;
    g.position.set(lane+.14*Math.sin(start+time*.4),0,-dz-z);
    // Keep a clear passing line for oncoming traffic and vehicles being overtaken.
    if(Math.abs(dz)<9 && (dir<0 || dz>=0 && v>u.speed)){
      const delta=lane-x;
      g.position.x+=Math.sign(delta||1)*Math.max(0,(n<2?2.15:1.37)-Math.abs(delta))*
        clamp((9-Math.abs(dz))/5,0,1);
    }
  }
}
moveTraffic(0);
function draw() {
  shift.render();
  curtains(0);
  uniforms.lens.value = view;
  let side = view === 3,
    driver = view === 2;
  // The original side camera already supports either flank. Show the
  // boarding side at stops so the shell cannot conceal the footwork.
  if (shift.ride || shift.candidate && shift.candidate.from.z-z<7) sideSign=-1;
  else if (x < -0.36) sideSign = 1;
  else if (x > 0.36) sideSign = -1;
  for (let { block, detail, lo } of blocks) {
    let d = -block.position.z - z;
    block.visible = d > -(driver ? 55 : 30) && d < (side ? 38 : cinema ? 133 : 83);
    detail.visible = d < (cinema ? 67 : 33) && d > -28;
    lo.visible = !detail.visible;
  }
  const look = sky.material.uniforms.mode.value;
  const morning = look === 8, night = look === 9;
  marketCow.visible = !night;
  marketCow.position.z = morning ? -16.9 : -10.8;
  marketCow.rotation.y = morning ? .28 : -.54;
  for (let { g, z: start, dir } of walkers) {
    g.position.z = 60 - mod(start + 60 + (morning ? 5 : night ? -3 : 0) + time * dir * -0.96, 732);
    g.visible = Math.abs(g.position.z + z) < (cinema ? 42 : 24);
    if (g.visible) {
      g.position.x = (dir === 1 ? 1 : -1) * 6.38;
      g.userData.walk(time * 5.35 + start);
    }
  }
  // Culling belongs only to this render pass, never to collision detection.
  for(const {g,inRange} of vehicles)
    g.visible=inRange && !(side && Math.abs(g.position.z+z)<4.8 && (g.position.x-x)*sideSign>0);
  birds.forEach((b, i) => {
    let gap = mod((morning ? 14 : 8.6) + i * 0.27 - z + 15, 69) - 15,
      lift = Math.max(0, 7 - gap),
      dir = i % 2 ? 1 : -1;
    b.visible = !night && (!morning || i % 3 === 0) && gap < 38 && gap > -12;
    if (!b.visible) return;
    b.position.set(
      Math.sin(i * 37) * 1.58 - 0.6 + lift * 0.31 * dir,
      0.026 + lift * (0.35 + i * 0.022),
      -gap - z - lift * 0.74,
    );
    b.rotation.y = lift ? PI - dir * 0.42 : i * 3.8 + 0.15 * Math.sin(time * 5 + i);
    b.userData.flap(lift ? Math.sin(time * 31 + i * 3) * 1.02 : null);
  });
  let bob = Math.sin(z * 2.4) * 0.008 + Math.sin(z * 0.93) * 0.008;
  for (let wheel of wheels) wheel.rotation.x = -z / 0.23;
  wheels[0].rotation.order = "YXZ";
  wheels[0].rotation.y = -turn * 0.29;
  hero.position.set(x, bob * 0.32, -z);
  hero.rotation.set(0, -heading, -turn * v * 0.002);
  hero.visible = !driver;
  cockpitRoot.visible = driver;
  camera.fov = driver ? 71 : side ? 39 : 52;
  camera.fov =
    (2 * Math.atan(Math.tan((camera.fov * PI) / 360) * Math.max(1, 1.46 / camera.aspect)) * 180) /
    PI;
  camera.updateProjectionMatrix();
  if (side) {
    let dx = sideSign * 4.19;
    camera.position.set(x + dx, 1.18, -z - 1.62);
    camera.lookAt(x, 0.94, -z - 0.25);
  } else if (driver) {
    cockpitRoot.position.set(x, 1.403 + bob, -z - 0.26);
    cockpitRoot.rotation.copy(hero.rotation);
    camera.position.copy(cockpitRoot.position);
    camera.quaternion.copy(cockpitRoot.quaternion);
    camera.rotateX(-0.122);
    instrument(Math.abs(v) * 3.6, turn, time);
  } else {
    camera.position.set(x - 0.72 * Math.sin(heading) + 0.41, 2.21 + bob * 0.4, -z + 5.14);
    camera.lookAt(x + heading * 2, 1.26, -z - 2.6);
  }
  sun.target.position.set(0, 3, -z - 7);
  sun.position.copy(sun.target.position).addScaledVector(sunDir, 56);
  sky.position.copy(camera.position);
  const a = sunDir.clone().multiplyScalar(85).add(camera.position).project(camera);
  uniforms.flare.value.set(a.x * 0.5 + 0.5, a.y * 0.5 + 0.5, a.z < 1 && !side ? 1 : 0);
  renderer.shadowMap.autoUpdate = true;
  weather.draw(driver);
  if (driver && (cinema || mirrorTick++ % 5 === 0)) {
    cockpitRoot.visible = false;
    rear.position.set(x, 1.64, -z + 0.84);
    rear.lookAt(x - heading * 4, 1.2, -z + 6);
    // A loaded auto sees its passengers in the existing rear-view mirror.
    const loaded=shift.ride && !["REQUESTED","NEGOTIATING","COMPLETED"].includes(shift.phase);
    rear.aspect=loaded?2.44:2.68;
    rear.near=loaded?.83:.1;
    rear.updateProjectionMatrix();
    if(loaded){
      hero.visible=lining.visible=true;
      hero.updateMatrixWorld();
      rear.position.set(0,1.52,-.54).applyMatrix4(hero.matrixWorld);
      rear.lookAt(new V(0,1.34,.7).applyMatrix4(hero.matrixWorld));
    }
    renderer.setRenderTarget(reflection);
    renderer.render(scene, rear);
    hero.visible=lining.visible=false;
    cockpitRoot.visible = true;
    renderer.shadowMap.autoUpdate = false;
  }
  weather.reflect(driver);
  renderer.setRenderTarget(rt);
  renderer.render(scene, camera);
  if (still) console.log(JSON.stringify(renderer.info.render));
  renderer.setRenderTarget(null);
  renderer.render(flat, quadCam);
  if (rec?.state === "recording" && filmCtx)
    filmCtx.drawImage(renderer.domElement, 0, 0, filmCanvas.width, filmCanvas.height);
  el("speed").textContent = Math.round(v * 3.6);
  el("dist").textContent = Math.floor(z) + " / 600 m";
  el("progress").style.width = z / 6 + "%";
  el("cam").textContent = ["", "Chase", "Driver", "Side"][view];
}
function reset() {
  sideSign = 1;
  time = v = heading = turn = z = 0;
  x = -1.22;
  paused = false;
  keys = {};
  el("msg").textContent = "";
  moveTraffic(0);
  shift.resetRun();
  mirrorTick=0;
}
async function record() {
  if (rec) {
    if (rec.state === "recording") rec.stop();
    return;
  }
  if (!window.MediaRecorder || !renderer.domElement.captureStream) {
    el("msg").textContent = "Recording unavailable in this browser";
    setTimeout(() => (el("msg").textContent = ""), 3000);
    return;
  }
  let old = cinema;
  cinema = true;
  resize();
  draw();
  filmCanvas = document.createElement("canvas");
  filmCanvas.width = renderer.domElement.width;
  filmCanvas.height = renderer.domElement.height;
  filmCtx = filmCanvas.getContext("2d", { alpha: false });
  let stream = filmCanvas.captureStream(30),
    pieces = [];
  rec = new MediaRecorder(stream, { videoBitsPerSecond: 16000000 });
  rec.ondataavailable = (e) => {
    if (e.data.size) pieces.push(e.data);
  };
  rec.onstop = () => {
    let a = document.createElement("a"),
      blob = new Blob(pieces, { type: rec.mimeType });
    a.href = URL.createObjectURL(blob);
    a.download = "Gulmohar-Gully." + (rec.mimeType.includes("mp4") ? "mp4" : "webm");
    if (blob.size) a.click();
    else {
      el("msg").textContent = "No frames recorded. Try a longer take.";
      setTimeout(() => (el("msg").textContent = ""), 3500);
    }
    filmCtx = filmCanvas = null;
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    stream.getTracks().forEach((t) => t.stop());
    rec = null;
    cinema = old;
    resize();
    dirty = true;
    el("hud").hidden = !hud;
    document.title = "Gulmohar Gully";
  };
  rec.start(750);
  filmCtx.drawImage(renderer.domElement, 0, 0);
  el("hud").hidden = true;
  document.title = "Recording • V to save";
}
addEventListener("keydown", (e) => {
  let k = e.key.toLowerCase();
  if (k.startsWith("arrow")||k==="tab")e.preventDefault();
  if (!e.repeat && ["tab","e","q","n","j","k","b","i","m","x","escape"].includes(k)){
    shift.action(k==="x"?"cancel":k==="escape"?"tab":k);
    return;
  }
  if(shift.panel)return;
  keys[k] = true;
  if (e.repeat) return;
  if (["7","8","9"].includes(k)) weather.set(+k);
  if (["1", "2", "3"].includes(k)) {
    view = Number(k);
    mirrorTick = 0;
  }
  if (k === "p" && z < 600) {
    paused = !paused;
    el("msg").textContent = paused ? "Paused  ·  P to resume" : "";
  }
  if (k === "r") {
    if(shift.locked())shift.toast("Finish the stop before restarting.");
    else reset();
  }
  if (k === "v") record().catch(fail);
  if (k === "f") el("fps").hidden = !el("fps").hidden;
  if (k === "h" && !rec) {
    hud = !hud;
    el("hud").hidden = !hud;
  }
  if (k === "c" && !rec) {
    cinema = !cinema;
    resize();
  }
  dirty = true;
});
addEventListener("blur", () => (keys = {}));
addEventListener("keyup", (e) => delete keys[e.key.toLowerCase()]);
let last = 0,
  total = 0,
  ticks = 0;
addEventListener("resize", () => (dirty = true));
function frame(now) {
  let delta = (now - last) * 0.001;
  last = now;
  if (dirty || (!paused && !shift.panel && (z < 600 || shift.ride))) {
    update(clamp(delta, 0.001, 0.09));
    draw();
    dirty = false;
    ticks++;
    total += delta;
    if (total > 1.25) {
      let rate = ticks / total;
      el("fps").textContent = Math.round(rate) + " FPS";
      if (!cinema && !paused && !shift.panel && z < 600 && ticks > 0 && delta>0 && delta<6) {
        let s = clamp(scale + (rate < 32 ? -0.1 : rate > 47 ? 0.05 : 0), 0.56, 1);
        if (Math.abs(s - scale) > 0.01) {
          scale = s;
          resize();
          dirty = true;
        }
      }
      ticks = total = 0;
    }
  }
  requestAnimationFrame(frame);
}
resize();
el("load").style.display = "none";
if (still)
  window.G = {
    shot(mode, dist = 0, hi = true) {
      view = mode;
      z = dist;
      cinema = hi;
      resize();
      draw();
      return renderer.domElement.toDataURL("image/png");
    },
    update, draw, shift, renderer,
    get controls(){return keys;},
    get state() {
      return { x, z, v, view, cinema, paused, time, flight: birds[0].position.y };
    },
  };
else requestAnimationFrame(frame);
