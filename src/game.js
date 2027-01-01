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
let dirty=true,quality=1,automatic=true,travelling=0,touched=false,impactSpeed=0;
const startBay=plan.sample(168,177,1,-1.65);
const site=plan.society;
let contact,walker=null,inspection=null;
function enterSite(px=330,pz=1640,angle=0){
  const pt=site.world(px,pz)
  const h=angle-site.yaw
  const next=site.project(pt.x,pt.z,h,{inside:true})
  if(!next)return false
  walker=inspection=orbit=drag=null
  x=pt.x;z=-pt.z;heading=h;contact=next;v=turn=0
  population.reset();population.step(contact,pt,0,time);shift.sync()
  dirty=true;return true
}
gps.visit=()=>{
  // The starting bay is 18 m from a hailer. A wave alone is not a
  // booked ride. Keep active negotiations and trips protected.
  if(shift.ride||shift.locked())return shift.toast("Finish your passenger stop first.")
  if(enterSite()){
    shift.people.tick(0)
    shift.toast("T to explore on foot · O to move the gate",5)
  }
}
function exitCab(){
  if(walker){walker=drag=null;shift.toast("Back in the auto");return}
  if(!contact.inside||Math.abs(v)>.3||shift.ride||shift.candidate)return shift.toast("Park inside Gokuldham without passengers first.")
  for(const side of [-1,1]){
    const xy=api.offset({x,z:-z,heading},1.04*side)
    const q=site.local(xy.x,xy.z),h=api.societyFloor(q.x,q.z,1)
    if(h<0||h>11||q.z>1690)continue
    walker={...q,h,angle:heading+site.yaw,tilt:-.06}
    turn=v=0;orbit=drag=null
    shift.toast("W S walk · A D turn · Drag to look · Y balconies · T return",7)
    return
  }
  shift.toast("Park further inside with space beside the auto")
}
function locate(pt){
  inspection=walker=null;
  x=pt.x;z=-pt.z;heading=pt.heading;v=turn=0;
  contact=plan.project(x,-z,pt.y,pt.edge);
  population.reset();
}
locate(startBay);
function arrivalDir(dest){
  const h=plan.sample(dest.edge,dest.s).heading;
  if(contact.edge===dest.edge)return Math.cos(heading-h)>=0?1:-1;
  return plan.route(contact,dest).legs.at(-1)?.dir||1;
}
function kerb(stop,i){
  const half=plan.edges[stop.edge].width/2;
  const p=plan.sample(stop.edge,stop.s,arrivalDir(stop),-half-(i?.75:.49));
  return api.offset(p,0,-[0,1.04,2.08][i]);
}
function atLeft(){return !contact.inside&&contact.lateral*(Math.cos(heading-contact.heading)>=0?1:-1)<-Math.min(.55,contact.width*.35)}
function bayGap(stop){if(contact.inside)return 999;return (stop.s-contact.s)*arrivalDir(stop)}
function routeRemaining(stop){
  if(contact.inside)return plan.route(contact,stop).length+api.distance({x,z:-z},site.poi[0]);
  if(contact.edge===stop.edge){
    const gap=bayGap(stop);
    return gap< -30?Math.abs(gap):gap;
  }
  return plan.route(contact,stop).length;
}
const perf=document.createElement('pre');perf.id='perf';perf.hidden=true;document.body.append(perf);
const history=[];let stats={};
const shift = makeShift();
const weather = makeWeather();
const estate=api.society(scene,renderer,site,weather.puddles);
const curtains = fitCurtains(shift);
function resize() {
  const w = innerWidth,
    h = innerHeight;
  camera.aspect = w / h;
  let mult = cinema ? Math.min(2, devicePixelRatio) : Math.min(1, [960,1366,1920][quality] / w) * scale;
  let width = Math.max(2, Math.round((w * mult) / 2) * 2),
    height = Math.max(2, Math.round((h * mult) / 2) * 2);
  renderer.setSize(width, height, false);
  if (rt.samples !== (cinema ? 4 : 0)) {
    rt.samples = cinema ? 4 : 0;
    rt.dispose();
  }
  rt.setSize(width, height);
  uniforms.stepUV.value.set(1 / width, 1 / height);
  uniforms.hi.value = +cinema;uniforms.preset.value=quality;
  el("mode").innerText = cinema ? "CINEMA" : ["PLAY · LOW","PLAY","PLAY · HIGH"][quality];
  let size = cinema ? 3072 : [512,1024,2048][quality];
  if (sun.shadow.mapSize.x !== size) {
    sun.shadow.mapSize.set(size, size);
    sun.shadow.map?.dispose();
    sun.shadow.map = null;
  }
}
addEventListener("resize", resize);
function update(dt) {
  if (paused || shift.panel || gps.open) return;
  const ox=x, oz=z, ov=v, oh=heading;
  time += dt;
  if(walker)site.walk(walker,keys,dt)
  site.animate(dt,{x,z:-z},walker)
  if (!shift.locked()&&!walker) {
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
  heading+=turn*v*dt*(.36/(1+Math.abs(v)*.24));
  const dx=v*Math.sin(heading)*dt,dz=-v*Math.cos(heading)*dt;
  let next=plan.project(x+dx,-z+dz,contact.y,contact.edge)||site.project(x+dx,-z+dz,heading,contact);
  touched=false;impactSpeed=0;
  if(!next&&contact.inside){
    impactSpeed=v;touched=true;v=0;heading=oh;
  }else if(!next){
    // Glide along a kerb unless meeting it head on.
    const h=contact.heading,amount=dx*Math.sin(h)-dz*Math.cos(h);
    const p=plan.sample(contact.edge,contact.s+amount,1,clamp(contact.lateral,-contact.width+.05,contact.width-.05));
    next=plan.project(p.x,p.z,p.y,p.edge);
    impactSpeed=v;touched=Math.abs(amount)<Math.abs(v*dt)*.76;
    v*=touched?.24:.945;
    if(next){x=p.x;z=-p.z;contact=next}
  }else if(population.proximity(x+dx,-z+dz,next.y,heading).hit&&!population.proximity(x,-z,contact.y,heading).hit){
    impactSpeed=v;touched=true;v=0;
  }else{x+=dx;z-=dz;contact=next}
  travelling+=Math.sign(v)*Math.hypot(x-ox,z-oz);
  } else v=0;
  population.step(contact,{x,z:-z,y:contact.y},dt,time);
  shift.tick(dt,ox,oz,ov,oh);
  curtains(dt);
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
// Drag the chase view to look down a side street or up at a landmark.
let orbit=null,drag=null;
const glass=renderer.domElement;
glass.addEventListener('pointerdown',e=>{
  if((view!==1&&!walker)||gps.open||shift.panel||e.button!==0)return;
  glass.setPointerCapture(e.pointerId);
  if(walker){drag={x:e.clientX,y:e.clientY,walk:true,angle:walker.angle,tilt:walker.tilt};return}
  drag={x:e.clientX,y:e.clientY,angle:orbit?.angle||0,tilt:orbit?.tilt||0};
});
glass.addEventListener('pointermove',e=>{
  if(!drag)return;
  if(drag.walk&&walker){
    walker.angle=drag.angle-(e.clientX-drag.x)*.005;
    walker.tilt=clamp(drag.tilt+(e.clientY-drag.y)*.005,-1.26,1.23);dirty=true;return
  }
  orbit={radius:orbit?.radius,angle:drag.angle+(e.clientX-drag.x)*.008,tilt:clamp(drag.tilt+(e.clientY-drag.y)*.006,-.09,.68)};
  dirty=true;
});
glass.addEventListener('lostpointercapture',()=>{drag=null});
// Dolly around the parked auto. Driving and double-click both restore chase.
glass.addEventListener('wheel',e=>{
  if(view!==1||gps.open||shift.panel||Math.abs(v)>1)return;
  e.preventDefault();
  const amount=clamp(e.deltaY*(e.deltaMode?14:1),-160,160);
  const radius=clamp((orbit?.radius??5.4)*Math.exp(.0016*amount),2.48,5.4);
  orbit={angle:orbit?.angle??-.08,tilt:orbit?.tilt??0,radius};
  dirty=true;
},{passive:false});
glass.addEventListener('dblclick',()=>{orbit=null;dirty=true});
let shadowTime=-1,shadowMode,shadowView;
function draw() {
  const pos={...contact,x,z:-z,heading};
  const foot=walker?{...site.world(walker.x,walker.z,walker.h),heading:walker.angle-site.yaw}:inspection;
  const focus=foot?{...pos,...foot,inside:true}:pos
  const trip=gps.draw(focus,shift,()=>dirty=true);
  shift.render();curtains(0);
  uniforms.lens.value=view;
  const side=!foot&&view===3,driver=!foot&&view===2,mode=sky.material.uniforms.mode.value;
  sideSign=shift.ride||shift.candidate?-1:atLeft()?1:-1;
  population.draw(contact,pos,time,mode,quality,side?sideSign:0);
  lighting.update(focus,mode);
  estate.update(focus,mode,time,quality);
  uniforms.siteFilm.value=clamp((79-api.distance(focus,site.center))/31,0,1);
  const within=uniforms.siteFilm.value
  // Cover both sides of the court to prevent the shadow-map border
  // bisecting the mosaic. Keep texel density on the city roads.
  const span=17+within*15;
  if(Math.abs(sun.shadow.camera.right-span)>.07){
    Object.assign(sun.shadow.camera,{left:-span,right:span,top:16+within*10,bottom:-10-within*13});
    sun.shadow.camera.updateProjectionMatrix();shadowTime=-1
  }
  sun.shadow.normalBias=.018-.008*within
  sun.shadow.bias=-.000095+.000042*within
  sun.intensity=mode===8?.48*(1-within):mode===9?.24*(1-within):2.9
  hemi.intensity=mode===8?1.25+.20*within:mode===9?.59+.57*within:1.15
  if(driver)cockpitRoot.userData.grip(mode!==7||contact.inside)
  road.update(x,-z,mode,time,quality);
  town.update(focus,mode,time,quality);
  plazas.update(pos,mode,time,quality);
  terrainView.update(pos,mode,time,quality);rail.update(pos,mode,time,quality);
  let bob = Math.sin(z * 2.4) * 0.008 + Math.sin(z * 0.93) * 0.008;
  for (let wheel of wheels) wheel.rotation.x = -travelling / 0.23;
  wheels[0].rotation.order = "YXZ";
  wheels[0].rotation.y = -turn * 0.29;
  hero.position.set(x, contact.y+bob * 0.32, -z);
  const grade=contact.grade*Math.cos(contact.heading-heading);
  hero.rotation.set(Math.atan(grade),-heading,-turn*v*.002,"YXZ");
  function follow(right,up,ahead){
    const p=api.offset(pos,right,ahead);return new V(p.x,contact.y+up+ahead*grade,p.z)
  }
  hero.visible = !driver;
  cockpitRoot.visible = driver;
  camera.fov = driver ? 71 : side ? 39 : 52;
  camera.fov =
    (2 * Math.atan(Math.tan((camera.fov * PI) / 360) * Math.max(1, 1.46 / camera.aspect)) * 180) /
    PI;
  camera.updateProjectionMatrix();
  if (side) {
    const arm=Math.min(4.19,plan.edges[contact.edge].width/2+2.4);
    camera.position.copy(follow(sideSign*arm,1.18,1.62));
    camera.lookAt(follow(0,.94,.25));
  } else if(driver){
    cockpitRoot.position.copy(follow(0,1.403+bob,.26));
    cockpitRoot.rotation.copy(hero.rotation);
    camera.position.copy(cockpitRoot.position);
    camera.quaternion.copy(cockpitRoot.quaternion);
    camera.rotateX(-0.122);
    instrument(Math.abs(v) * 3.6, turn, time);
  } else {
    if(!drag&&Math.abs(v)>1)orbit=null;
    camera.position.copy(follow(.4,2.45+bob*.4,-5.6));
    camera.lookAt(follow(0,1.23,3.2));
    if(orbit){
      const {angle,tilt,radius=5.4}=orbit;
      const arm=Math.min(radius,(plan.edges[contact.edge].width/2+1)/Math.max(.1,Math.abs(Math.sin(angle))));
      const centre=1.58-.212*(5.4-radius)+tilt*arm;
      camera.position.copy(follow(-arm*Math.sin(angle),Math.max(.32,centre+.115*radius),-arm*Math.cos(angle)));
      camera.lookAt(follow(0,centre,0));
    }
  }
  if(foot){
    hero.visible=!inspection
    camera.position.set(foot.x,foot.y+(walker?1.59:0),foot.z)
    camera.rotation.set(walker?.tilt??foot.pitch,-foot.heading,0,'YXZ')
    camera.fov=foot.fov||66
    camera.updateProjectionMatrix()
  }else if(contact.inside&&!driver){
    const target=follow(0,1.47,0)
    const end=camera.position.clone()
    for(let i=1;i<=22;i++){
      const test=target.clone().lerp(end,i/22)
      const q=site.local(test.x,test.z)
      if(q.z<1700&&site.blocked(q.x,q.z,4)){
        camera.position.copy(target).lerp(end,Math.max(.22,(i-1)/22))
        camera.lookAt(side?target:follow(0,1.23,2))
        break
      }
    }
  }
  const aim=foot?new V(foot.x,Math.min(9,foot.y+2),foot.z):follow(0,3,7);
  const refresh=cinema||shadowTime<0||!sun.shadow.map||shadowMode!==mode||shadowView!==view||
    time-shadowTime>=1/[15,24,45][quality]-.0001||sun.target.position.distanceToSquared(aim)>.13;
  if(refresh){
    sun.target.position.copy(aim);
    shadowTime=time;shadowMode=mode;shadowView=view;
  }
  sun.position.copy(sun.target.position).addScaledVector(sunDir, 56);
  sky.position.copy(camera.position);
  camera.updateMatrixWorld();
  const a = sunDir.clone().multiplyScalar(85).add(camera.position).project(camera);
  uniforms.flare.value.set(a.x * 0.5 + 0.5, a.y * 0.5 + 0.5, a.z < 1 && !side ? 1 : 0);
  renderer.shadowMap.autoUpdate = refresh;
  weather.draw(driver);
  if (driver && (cinema || mirrorTick++ % 5 === 0)) {
    cockpitRoot.visible = false;
    rear.position.copy(follow(0,1.64,-.84));
    rear.lookAt(follow(0,1.2,-6));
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
  terrainView.reflect(renderer,camera,cockpitRoot,mode,quality,time,still||cinema);
  weather.reflect();
  renderer.setRenderTarget(rt);
  renderer.render(scene, camera);
  stats={...renderer.info.render,...renderer.info.memory,...town.stats,roads:road.stats,heap:performance.memory?.usedJSHeapSize};
  if(!perf.hidden){
    const a=history.slice().sort((a,b)=>a-b);
    perf.textContent=[
      'City / '+(automatic?'auto':'fixed')+' '+Math.round(scale*100)+'%',
      'Median '+(a[a.length>>1]||0).toFixed(1)+' ms  ·  p99 '+(a[Math.floor(a.length*.99)]||0).toFixed(1)+' ms',
      stats.calls+' calls  ·  '+stats.triangles.toLocaleString()+' triangles',
      stats.chunks+' cells  ·  '+stats.models+' GLBs  ·  '+stats.textures+' textures',
      Math.round((stats.heap||0)/1048576)+' MB JS  ·  Edge '+contact.edge,
      'L quality   U adaptive   F2 close'
    ].join('\n');
  }
  lab.update(time,mode,view,quality,still);
  renderer.setRenderTarget(null);
  renderer.render(flat, quadCam);
  if (rec?.state === "recording" && filmCtx)
    filmCtx.drawImage(renderer.domElement, 0, 0, filmCanvas.width, filmCanvas.height);
  el("speed").textContent = Math.round(v * 3.6);
  el("borough").textContent=contact.inside?"Gokuldham Society":plan.district(x,-z).name;
  el("dist").textContent=trip&&!shift.ride?gps.instruction:contact.inside?(walker?"Y balconies · T return":"T walk · O gate"):plan.edges[contact.edge].name;
  el("cam").textContent = walker?"Walking":["", "Chase", "Driver", "Side"][view];
}
function reset() {
  drag=orbit=null;
  sideSign = 1;
  time=travelling=0;locate(startBay);
  paused = false;
  keys = {};
  el("msg").textContent = "";
  population.step(contact,{x,z:-z,y:contact.y},0,0);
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
  const oldQuality=quality;quality=3;cinema = true;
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
    quality=oldQuality;cinema = old;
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
  if(!still&&el("load").style.display!=="none")return;
  let k = e.key.toLowerCase();
  if(!e.repeat&&((k==="g"&&!shift.panel)||(k==="escape"&&gps.open))){
    keys={};gps.toggle();dirty=true;return
  }
  if(gps.open)return;
  if(k==="f2"){
    e.preventDefault();
    if(capture&&e.shiftKey){if(!e.repeat)capture.save();return}
    perf.hidden=!perf.hidden;dirty=true;return
  }
  if(!e.repeat&&!rec&&k==="l"){quality=(quality+1)%4;cinema=quality===3;scale=1;resize();dirty=true;}
  if(!e.repeat&&k==="u"){automatic=!automatic;scale=1;resize();shift.toast(automatic?"Adaptive resolution":"Fixed resolution")}
  if (k.startsWith("arrow")||k==="tab")e.preventDefault();
  if (!e.repeat && ["tab","e","q","n","j","k","b","i","m","x","escape"].includes(k)){
    shift.action(k==="x"?"cancel":k==="escape"?"tab":k);
    return;
  }
  if(shift.panel)return;
  keys[k] = true;
  if (e.repeat) return;
  if(k==="t"){exitCab();dirty=true;return}
  if(k==="o"&&contact.inside)shift.toast(site.toggle({x,z:-z},walker))
  if(k==="y"&&walker)shift.toast(site.balcony(walker))
  if (["7","8","9"].includes(k)) weather.set(+k);
  if (["1", "2", "3"].includes(k)) {
    orbit=null;drag=null;view = Number(k);
    mirrorTick = 0;
  }
  if (k === "p") {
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
    cinema = !cinema;quality=cinema?3:1;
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
// Opt in with ?diagnostics. Shift+F2 saves a local capture, including the
// previous draw when a GPU stall appears in the next animation interval.
function captureFrames(){
  const frames=[],tasks=[];
  const columns=['start','interval','update','draw','edge','s','x','z','heading','inside','speed',
    'view','weather','quality','scale',
    'calls','triangles','geometries','textures','programs','models','pending','heapBytes','hidden'];
  if(window.PerformanceObserver?.supportedEntryTypes?.includes('longtask')){
    new PerformanceObserver(list=>{
      for(const e of list.getEntries())tasks.push([e.startTime,e.duration]);
      if(tasks.length>500)tasks.splice(0,tasks.length-500);
    }).observe({type:'longtask',buffered:true});
  }
  const gl=renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info');
  function save(){
    const data={three:T.REVISION,renderer:debug&&gl.getParameter(debug.UNMASKED_RENDERER_WEBGL),
      width:gl.drawingBufferWidth,height:gl.drawingBufferHeight,columns,frames,tasks};
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));
    link.download='gulmohar-frames.json';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),1000);
  }
  function recordFrame(start,interval,updated){
    frames.push([start,interval,updated-start,performance.now()-updated,contact.edge,contact.s,x,-z,heading,
      !!contact.inside,v,view,sky.material.uniforms.mode.value,quality,scale,stats.calls,stats.triangles,stats.geometries,stats.textures,
      renderer.info.programs.length,stats.models,stats.pending,stats.heap,document.hidden]);
    if(frames.length>12000)frames.splice(0,1000);
  }
  return {save,recordFrame};
}
const capture=new URLSearchParams(location.search).has('diagnostics')?captureFrames():null;
function frame(now) {
  let delta = (now - last) * 0.001;
  last = now;
  if (dirty || (!paused && !shift.panel && !gps.open)) {
    if(last&&delta>0&&delta<20){history.push(delta*1000);if(history.length>240)history.shift()}
    const start=capture&&performance.now();
    let dt=clamp(delta,.001,.16);
    while(dt>0){update(Math.min(dt,1/45));dt-=1/45}
    const updated=capture&&performance.now();
    draw();
    capture?.recordFrame(start,delta*1000,updated);
    dirty = false;
    ticks++;
    total += delta;
    if (total > 1.25) {
      let rate = ticks / total;
      el("fps").textContent = Math.round(rate) + " FPS";
      if (!cinema && !paused && !shift.panel && automatic && ticks > 0 && delta>0 && delta<6) {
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
const initial={...contact,x,z:-z,heading};
population.step(contact,initial,0,0);
road.update(x,-z,7,time,quality);
estate.update(initial,7,0,quality);
// Keep the first real frame covered through decoding, shadow and environment
// setup, post-processing and GPU completion. Never block on a readback.
async function prepare(){
  lighting.update(initial,7);
  await Promise.all([town.settle(initial,quality),road.ready,estate.ready,rail.ready,terrainView.ready,plazas.ready]);
  await lighting.ready();
  el("task").textContent="Preparing the first frame";
  el("line").style.width="96%";
  await new Promise(requestAnimationFrame);
  shift.people.tick(0);
  if(renderer.compileAsync){
    renderer.setRenderTarget(rt);
    try{await renderer.compileAsync(scene,camera)}finally{renderer.setRenderTarget(null)}
  }
  // Three r152 has no compileAsync. The covered draw also primes variants
  // missed by compile, including shadows and the film passes.
  draw();
  estate.prime(rt);
  const gl=renderer.getContext();
  if(gl.fenceSync){
    const fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
    if(!fence)throw Error("Could not prepare the first frame. Reload to retry.");
    gl.flush();
    try{
      let status;
      while((status=gl.clientWaitSync(fence,0,0))===gl.TIMEOUT_EXPIRED)await new Promise(requestAnimationFrame);
      if(status===gl.WAIT_FAILED)throw Error("Could not finish the first frame. Reload to retry.");
    }finally{gl.deleteSync(fence)}
  }
  if(gl.isContextLost())throw Error("WebGL context lost. Reload to retry.");
  await new Promise(requestAnimationFrame);
}
if(still){
  // The test harness can inspect partially loaded models before settling.
  await town.start(initial);
  window.G={prepare,site,estate,camera,get walker(){return walker},enterSite,
   survey(id,mode=7){
     const c=typeof id==='object'?id:site.layout.cameras.find(c=>c.id===id)
     const [px,h,pz]=c.eye
     inspection={...site.world(px,pz,h),pitch:c.pitch,heading:c.yaw-site.yaw,fov:360/Math.PI*Math.atan(1/c.zoom)}
     weather.set(mode);draw();inspection=null
     return renderer.domElement.toDataURL('image/jpeg',.95)
   },update,draw,shift,lab,hero,renderer,plan,scene,town,road,rail,terrainView,population,gps,lighting,plazas,weather,
   get stats(){return stats},
   get state(){return {x,z:-z,inside:!!contact.inside,y:contact.y,edge:contact.edge,s:contact.s,v,heading,view,cinema,paused,time,quality}},
   get controls(){return keys},
   setQuality(n){quality=n;cinema=n===3;scale=1;resize()},
   place(p){drag=orbit=null;locate(p);population.step(contact,p,0,time);shift.sync()},
   async ready(){estate.update({x,z:-z,y:contact.y},7,time,quality);await Promise.all([estate.ready,town.settle({...contact,x,z:-z,heading},quality),road.ready,rail.ready,terrainView.ready,plazas.ready]);lighting.update({x,z:-z},sky.material.uniforms.mode.value);await lighting.ready();shadowTime=-1;},
   look(angle,tilt,radius){orbit={angle,tilt,radius}},
   shot(i=1,w=7){shadowTime=-1;view=i;weather.set(w);draw();return renderer.domElement.toDataURL('image/jpeg',.94)},
   async top(px,pz,size){
     const eye=new T.OrthographicCamera(-size/2,size/2,size/2,-size/2,.1,6000);
     eye.position.set(px,3500,pz);eye.up.set(0,0,-1);eye.lookAt(px,0,pz);
     weather.set(7);weather.draw(false);const fog=scene.fog.density;scene.fog.density=0;sky.visible=false;
     // Before a street frame, the default sun is directly overhead and turns the sea into a mirror.
     const light=sun.intensity,ambient=hemi.intensity;
     const previousSun=sun.position.clone();
     sun.position.copy(sun.target.position).addScaledVector(sunDir,56);
     sun.intensity=1.7;hemi.intensity=.78;
     const env=scene.environment;scene.environment=null;
     const cab=cockpitRoot.visible;cockpitRoot.visible=false;
     rail.update({x:px,z:pz},7,time,quality,true);
     const before=renderer.shadowMap.enabled;renderer.shadowMap.enabled=false;
     plazas.update({x:px,z:pz},7,time,quality);
     terrainView.update({x:px,z:pz},7,time,quality,true);
     road.overview(true);await town.overview(px,pz,size);
     renderer.setRenderTarget(null);renderer.render(scene,eye);
     const shot=renderer.domElement.toDataURL('image/png');
     renderer.shadowMap.enabled=before;scene.fog.density=fog;sun.position.copy(previousSun);sun.intensity=light;hemi.intensity=ambient;scene.environment=env;sky.visible=true;cockpitRoot.visible=cab;road.overview(false);town.restore();
     return shot;
   }
  }
}else{
  await prepare();
  last=performance.now();
  requestAnimationFrame(frame);
}
el("load").style.display="none";
