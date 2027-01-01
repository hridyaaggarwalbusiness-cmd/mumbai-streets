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
let dirty=true,quality=1,automatic=true,manualPreset=false,slowWindows=0,travelling=0,touched=false,impactSpeed=0;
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
  if(walker)return shift.toast("Return to your auto first")
  // The starting bay is 18 m from a hailer. A wave alone is not a
  // booked ride. Keep active negotiations and trips protected.
  if(shift.ride||shift.locked())return shift.toast("Finish your passenger stop first.")
  if(enterSite()){
    shift.people.tick(0)
    shift.toast("F to explore on foot · O to move the gate",5)
  }
}
function cabPose(){return {x,z:-z,y:contact.y,heading,turn}}
function footRoad(){return plan.project(walker.x,walker.z,walker.y,null,24)||contact}
let queuedExit=null
function exitCab(){
  if(queuedExit){queuedExit=null;return shift.toast('Exit cancelled')}
  if(shift.ride||shift.locked())return shift.toast("Finish your passenger stop first")
  if(Math.abs(v)>.3||paused)return shift.toast("Stop the auto to get out")
  // On a cold visit, the gate can finish streaming before the rig.
  // Honor one request only while the same auto remains stopped.
  if(!player.rigReady){
    queuedExit={x,z}
    return shift.toast('Getting ready to walk…')
  }
  walker=player.toggle(walker,cabPose())
  if(walker){turn=v=0;orbit=drag=null;keys={};player.ui.release()}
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
function bayGap(stop){if(walker||contact.inside)return 999;return (stop.s-contact.s)*arrivalDir(stop)}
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
const estate=api.society(scene,renderer,camera,site,weather.puddles);
const cabMeshes=api.cabDetail(hero)
const player=api.protagonist({
  shellHit:estate.hit,
  scene,renderer,plan,site,camera,gps,shift,vehicle:hero,money:shift.money,toast:shift.toast,
  parked:()=>({...contact,x,z:-z,heading,parked:true,name:'Parked auto'}),
  legacy:car.children.find(o=>o.geometry?.attributes.position.count===auto.driver.attributes.position.count),
  terrain:api.terrain,tiles:api.tiles,vehicles:population.vehicles
})
player.ready.then(()=>{
  dirty=true
  const request=queuedExit
  queuedExit=null
  if(request&&!walker&&!gps.open&&!shift.panel&&!player.ui.page&&
      request.x===x&&request.z===z&&!paused)exitCab()
}).catch(e=>{queuedExit=null;console.error(e);shift.toast("Driver model failed to load")})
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
  if (paused || shift.panel || gps.open || player.ui.page) return;
  const ox=x, oz=z, ov=v, oh=heading;
  time += dt;
  const wasWalking=!!walker
  walker=player.tick(walker,cabPose(),keys,dt)
  if(wasWalking&&!walker&&gps.target?.parked)gps.select(null)
  site.animate(dt,{x,z:-z},walker?site.local(walker.x,walker.z):null)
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
  // Reserve the outer landing through the exposed part of an exit.
  const person=walker?.board&&!walker.board.enter?walker.board.end:walker
  population.step(walker?footRoad():contact,person||cabPose(),dt,time,walker?cabPose():null);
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
  if(walker?.board||player.ui.page)return;
  if(walker){drag={x:e.clientX,y:e.clientY,walk:true,angle:walker.yaw,tilt:walker.tilt};return}
  drag={x:e.clientX,y:e.clientY,angle:orbit?.angle||0,tilt:orbit?.tilt||0};
});
glass.addEventListener('pointermove',e=>{
  if(!drag&&walker&&!walker.board&&e.pointerType==='mouse'&&!gps.open&&!player.ui.page){
    walker.yaw+=e.movementX*.003
    walker.tilt=clamp(walker.tilt-e.movementY*.003,-1.26,1.23)
    dirty=true
  }
  if(!drag||walker?.board||player.ui.page)return;
  if(drag.walk&&walker){
    walker.yaw=drag.angle+(e.clientX-drag.x)*.005;
    walker.tilt=clamp(drag.tilt-(e.clientY-drag.y)*.005,-1.26,1.23);dirty=true;return
  }
  orbit={radius:orbit?.radius,angle:drag.angle+(e.clientX-drag.x)*.008,tilt:clamp(drag.tilt+(e.clientY-drag.y)*.006,-.09,.68)};
  dirty=true;
});
glass.addEventListener('lostpointercapture',()=>{drag=null});
// Dolly around the parked auto. Driving and double-click both restore chase.
glass.addEventListener('wheel',e=>{
  if(walker||view!==1||gps.open||shift.panel||Math.abs(v)>1)return;
  e.preventDefault();
  const amount=clamp(e.deltaY*(e.deltaMode?14:1),-160,160);
  const radius=clamp((orbit?.radius??5.4)*Math.exp(.0016*amount),2.48,5.4);
  orbit={angle:orbit?.angle??-.08,tilt:orbit?.tilt??0,radius};
  dirty=true;
},{passive:false});
glass.addEventListener('dblclick',()=>{orbit=null;dirty=true});
let shadowTime=-1,shadowMode,shadowView,shadowGate,shadowDoor,shadowGroups,shadowCourt
const dynamicCasters=[]
function deferCaster(o){
  if(o.castShadow&&!o.isLight){dynamicCasters.push(o);o.castShadow=false}
}
// In the walled courtyard, cache just the building shadows in Play Low.
// The moving character has a live bone projection and the cab has a contact
// patch. Neither should leave a stale silhouette in the cached depth map.
function drawWorld(keepStatic,eye=camera){
  if(!keepStatic)return renderer.render(scene,eye)
  for(const child of scene.children){
    if(child!==estate.root&&!child.isLight)child.traverseVisible(deferCaster)
  }
  try{renderer.render(scene,eye)}
  finally{
    for(const o of dynamicCasters)o.castShadow=true
    dynamicCasters.length=0
  }
}
let armFraction=1,armClock=0,armView=-1
const flarePoint=new V(),armEnd=new V(),armSample=new V()
function draw() {
  const armDt=clamp(time-armClock,0,.16)
  armClock=time
  const pos={...contact,x,z:-z,heading};
  const foot=walker?{x:walker.x,y:walker.y,z:walker.z,heading:walker.yaw}:inspection;
  const focus=foot?{...pos,...(walker?footRoad():{}),...foot,inside:site.overlaps(foot.x,foot.z)}:pos
  const trip=gps.draw(focus,shift,()=>dirty=true);
  shift.render();curtains(0);
  uniforms.lens.value=view;
  const side=!foot&&view===3,driver=!foot&&view===2,mode=sky.material.uniforms.mode.value;
  sideSign=shift.ride||shift.candidate?-1:atLeft()?1:-1;
  population.draw(walker?footRoad():contact,focus,time,mode,quality,side?sideSign:0);
  lighting.update(focus,mode);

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
  road.update(focus.x,focus.z,mode,time,quality);
  town.update(focus,mode,time,quality);
  plazas.update(focus,mode,time,quality);
  terrainView.update(focus,mode,time,quality);rail.update(focus,mode,time,quality);
  let bob = Math.sin(z * 2.4) * 0.008 + Math.sin(z * 0.93) * 0.008;
  for (let wheel of wheels) wheel.rotation.x = -travelling / 0.23;
  wheels[0].rotation.order = "YXZ";
  wheels[0].rotation.y = -turn * 0.29;
  handlebar.rotation.y=wheels[0].rotation.y;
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
    let returning=0;
    if(!drag&&Math.abs(v)>1&&orbit){
      const decay=Math.exp(-6*armDt)
      orbit.angle=-.071+Math.atan2(Math.sin(orbit.angle+.071),Math.cos(orbit.angle+.071))*decay
      orbit.tilt*=decay
      orbit.radius=5.4+((orbit.radius??5.4)-5.4)*decay
      const error=Math.abs(orbit.angle+.071)+Math.abs(orbit.tilt)+Math.abs(orbit.radius-5.4)
      returning=1-T.MathUtils.smoothstep(error,.015,.42)
      if(error<.015)orbit=null
    }
    camera.position.copy(follow(.4,2.45+bob*.4,-5.6));
    camera.lookAt(follow(0,1.23,3.2));
    if(orbit){
      const {angle,tilt,radius=5.4}=orbit;
      const arm=Math.min(radius,(plan.edges[contact.edge].width/2+1)/Math.max(.1,Math.abs(Math.sin(angle))));
      const centre=1.58-.212*(5.4-radius)+tilt*arm;
      camera.position.copy(follow(-arm*Math.sin(angle),Math.max(.32,centre+.115*radius),-arm*Math.cos(angle)));
      // Converge on both the chase eye and its aim before releasing orbit.
      camera.position.lerp(follow(.4,2.45+bob*.4,-5.6),returning);
      camera.lookAt(follow(0,centre,0).lerp(follow(0,1.23,3.2),returning));
    }
  }
  if(inspection){
    hero.visible=!inspection
    camera.position.set(foot.x,foot.y+(walker?1.59:0),foot.z)
    camera.rotation.set(walker?.tilt??foot.pitch,-foot.heading,0,'YXZ')
    camera.fov=foot.fov||66
    camera.updateProjectionMatrix()
  }else if(!walker&&!driver){
    const target=follow(0,1.47,0)
    armEnd.copy(camera.position)
    const steps=Math.ceil(armEnd.distanceTo(target)/.11)
    let limit=1
    player.control.prepare(target,null)
    for(let i=1;i<=steps;i++){
      const p=armSample.copy(target).lerp(armEnd,i/steps)
      if((estate.root.visible&&estate.hit(p.x,p.y,p.z,.19))||
          player.control.blocked(p.x,p.z,p.y-.19,.19,.38)){
        limit=Math.max(0,(i-1)/steps)
        break
      }
    }
    armFraction=armView!==view?limit:Math.min(limit,1-(1-armFraction)*Math.exp(-6*armDt))
    if(armFraction<.999){
      camera.position.copy(target).lerp(armEnd,armFraction)
      if(armFraction<.24)hero.visible=false
    }
  }
  armView=walker||inspection||driver?-1:view
  if(walker){
    const q=focus.inside&&site.local(walker.x,walker.z)
    const roadBelow=plan.project(walker.x,walker.z,walker.floor??walker.y,null,2)
    walker.sheltered=plan.covered({...focus,edge:roadBelow?.edge,s:roadBelow?.s})||!!(q&&(
      (q.x>536&&q.x<866&&q.z>1136&&q.z<1230)||
      (q.x>478&&q.x<581&&q.z>1390&&q.z<1628)))
  }
  player.draw(walker,cabPose(),mode,quality,!!inspection||driver||!walker&&!hero.visible,!hud||gps.open||shift.panel||!!inspection,still&&!!window.G?.lens)
  if(still&&window.G?.lens)window.G.lens(camera,player.root)
  estate.update(camera.position,mode,time,quality)
  cabMeshes.select(quality===0&&!driver&&camera.position.distanceToSquared(hero.position)>8)
  const aim=foot?new V(foot.x,Math.min(9,foot.y+2),foot.z):follow(0,3,7);
  const court=quality===0&&focus.inside&&within>.99&&!inspection&&!walker?.tread&&!walker?.balcony
  const expired=court
    ? time-shadowTime>2.4||shadowGroups!==estate.root.children.length||
      Math.abs(shadowGate-site.gate)>.09||Math.abs(shadowDoor-site.door)>.15
    : time-shadowTime>=1/[15,24,45][quality]-.0001
  const refresh=cinema||shadowTime<0||!sun.shadow.map||shadowMode!==mode||shadowView!==view||
    shadowCourt!==court||expired||sun.target.position.distanceToSquared(aim)>(court?16:.13);
  if(refresh){
    sun.target.position.copy(aim);
    shadowTime=time;shadowMode=mode;shadowView=view;
    shadowCourt=court;shadowGroups=estate.root.children.length
    shadowGate=site.gate;shadowDoor=site.door
  }
  sun.position.copy(sun.target.position).addScaledVector(sunDir, 56);
  sky.position.copy(camera.position);
  camera.updateMatrixWorld();
  const a = flarePoint.copy(sunDir).multiplyScalar(85).add(camera.position).project(camera);
  uniforms.flare.value.set(a.x * 0.5 + 0.5, a.y * 0.5 + 0.5, a.z < 1 && !side ? 1 : 0);
  renderer.shadowMap.autoUpdate = refresh;
  weather.draw(driver,focus);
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
    drawWorld(court&&refresh,rear);
    hero.visible=lining.visible=false;
    cockpitRoot.visible = true;
    renderer.shadowMap.autoUpdate = false;
  }
  terrainView.reflect(renderer,camera,cockpitRoot,mode,quality,time,still||cinema);
  weather.reflect(focus);
  renderer.setRenderTarget(rt);
  try{
    if(court)api.occludeTraffic(site,camera.position,population.vehicles,population.pedestrians)
    estate.preparePass(camera,false,renderer.shadowMap.autoUpdate)
    drawWorld(court&&renderer.shadowMap.autoUpdate)
  }finally{
    estate.restorePass()
    if(court)api.restoreTraffic()
  }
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
  el("speed").textContent = Math.round((walker?walker.speed:v)*3.6);
  el("borough").textContent=focus.inside?"Gokuldham Society":plan.district(focus.x,focus.z).name;
  el("dist").textContent=trip&&!shift.ride?gps.instruction:walker?Math.round(Math.hypot(walker.x-x,walker.z+z))+" m to auto":contact.inside?"F walk · O gate":plan.edges[contact.edge].name;
  el("cam").textContent = walker?(walker.first?"First person":"On foot"):["", "Chase", "Driver", "Side"][view];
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
  let k = e.key.toLowerCase();
  if(player.ui.page){
    if(!e.repeat&&["escape","p","i"].includes(k)){player.ui.show("");dirty=true}
    return
  }
  if(!e.repeat&&((k==="g"&&!shift.panel)||(k==="escape"&&gps.open))){
    keys={};gps.toggle();dirty=true;return
  }
  if(gps.open)return;
  if(k==="f3")e.preventDefault()
  if(k==="f2"){e.preventDefault();perf.hidden=!perf.hidden;dirty=true;return}
  if(!e.repeat&&!rec&&k==="l"){manualPreset=true;quality=(quality+1)%4;cinema=quality===3;scale=1;resize();dirty=true;}
  if(!e.repeat&&k==="u"){automatic=!automatic;manualPreset=!automatic;slowWindows=0;scale=1;resize();shift.toast(automatic?"Adaptive resolution":"Fixed resolution")}
  if (k.startsWith("arrow")||k==="tab")e.preventDefault();
  if(!shift.panel&&(k==="f"||k==="t")){
    if(!e.repeat){exitCab();dirty=true}
    return
  }
  if(walker&&!["7","8","9","h","l","u","f3"].includes(k)&&!(k==="c"&&e.shiftKey)){
    if(k===" "||k==="alt")e.preventDefault()
    keys[k]=true
    if(e.repeat)return
    if(!walker.board){
      if(k===" "&&!walker.busy)walker.jumpQueued=true
      if(k==="v")walker.first=!walker.first
      if(k==="c")player.zoom()
      if(k==="q")player.swap()
      if(k==="e")player.use(walker,cabPose())
      if(k==="p"||k==="i"){keys={};player.ui.show(k==="p"?"phone":"items")}
      if(k==="y")player.balcony(walker)
      if(k==="o")shift.toast(site.toggle({x,z:-z},site.local(walker.x,walker.z)))
    }
    dirty=true;return
  }
  if (!e.repeat && ["tab","e","q","n","j","k","b","i","m","x","escape"].includes(k)){
    shift.action(k==="x"?"cancel":k==="escape"?"tab":k);
    return;
  }
  if(shift.panel)return;
  keys[k] = true;
  if (e.repeat) return;
  if(k==="o"&&contact.inside)shift.toast(site.toggle({x,z:-z},walker))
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
  if (k === "f3") el("fps").hidden = !el("fps").hidden;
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
function frame(now) {
  let delta = last ? (now - last) * 0.001 : 1/60;
  last = now;
  if (dirty || (!paused && !shift.panel && !gps.open && !player.ui.page)) {
    if(last&&delta>0&&delta<20){history.push(delta*1000);if(history.length>240)history.shift()}
    let dt=clamp(delta,.001,.16);
    while(dt>0){update(Math.min(dt,1/45));dt-=1/45}
    draw();
    dirty = false;
    ticks++;
    total += delta;
    if (total > 1.25) {
      let rate = ticks / total;
      el("fps").textContent = Math.round(rate) + " FPS";
      if (!cinema && !paused && !shift.panel && automatic && ticks > 0 && delta>0 && delta<6) {
        // Require repeated sustained misses. Never override a preset selected
        // with L or a cinematic recording. Ignore one-off loading stalls.
        slowWindows=rate<27&&quality===1&&!manualPreset?slowWindows+1:0
        if(slowWindows>=3){
          quality=0;slowWindows=0;resize();dirty=true
        }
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
await town.start(initial);
el("load").style.display="none";
if(still){
  window.G={site,estate,camera,player,
   walkAt(px,pz,angle=0,h=1){const p=site.world(px,pz,h);walker=player.spawn(p.x,p.y,p.z,angle-site.yaw)},
   get walker(){return walker},enterSite,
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
   async ready(){estate.update({x,z:-z,y:contact.y},7,time,quality);await Promise.all([cabMeshes.ready,player.ready,estate.ready,town.settle({...contact,x,z:-z,heading},quality),road.ready,rail.ready,terrainView.ready,plazas.ready]);lighting.update({x,z:-z},sky.material.uniforms.mode.value);await lighting.ready();shadowTime=-1;},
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
}else requestAnimationFrame(frame);
