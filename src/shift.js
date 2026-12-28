// Driver service. The game loop owns the vehicle. This state machine owns its stops.
function makeShift() {
  const S = {
    phase:"AVAILABLE", clock:0, age:0, dt:0, day:1, x,z,v,heading,turn,view,hud,weather:7,
    ride:null, candidate:null, ready:false, canStop:false, remaining:0, summary:null,
    panel:false, showMeter:true, indicator:true, speech:"", notice:"",
    distance:0, accel:0, lateral:0, blocked:false, doorBlocked:false, danger:false, hit:false,
    say(text,seconds=3){ S.speech=text; speechEnd=S.clock+seconds; },
    toast(text,seconds=3){ S.notice=text; noticeEnd=S.clock+seconds; dirty=true; },
    change, action, tick, render, resetRun, sync, traffic, locked
  };
  let speechEnd=0, noticeEnd=0, summaryEnd=0, previousHit=false;
  const receive=makeDriverGesture(S);
  S.money=makeLedger(S);
  S.day=S.money.data.day;
  S.route=makeRoute(S);
  S.fare=makeFare(S);
  S.mood=makeMood(S);
  S.anim=makeRiders(S);
  S.people=makeHailers(S);
  S.ui=makeShiftUI(S);
  const transitions={
    AVAILABLE:["REQUESTED"], REQUESTED:["NEGOTIATING","BOARDING","AVAILABLE"],
    NEGOTIATING:["BOARDING","AVAILABLE"], BOARDING:["ON_TRIP","EXITING"],
    ON_TRIP:["ARRIVED","EXITING"], ARRIVED:["PAYMENT"], PAYMENT:["EXITING"],
    EXITING:["COMPLETED"], COMPLETED:["AVAILABLE"]
  };
  function locked(){
    return !["AVAILABLE","ON_TRIP","COMPLETED"].includes(S.phase);
  }
  function sync(){
    Object.assign(S,{x,z,v,heading,turn,view,hud:hud&&!rec,day:S.money.data.day,
      weather:sky.material.uniforms.mode.value});
  }
  function change(next) {
    if(!transitions[S.phase].includes(next))return;
    const r=S.ride;
    S.phase=next;
    S.age=0;
    if(locked()){ v=S.v=0; keys={}; }
    if(next==="BOARDING"||next==="COMPLETED")S.people.tick(0);
    if(next==="REQUESTED"){
      S.summary=null;
      r.weather=S.weather;
      r.tripDistance=0;
      r.deadline=S.clock+r.patience;
      S.fare.start(r);
      S.mood.start(r);
      S.mood.event("request",r);
    } else if(next==="BOARDING"){
      S.mood.event("board",r);
    } else if(next==="ON_TRIP"){
      r.startZ=z;
      S.remaining=r.to.z-z;
      S.mood.event("ride",r);
    } else if(next==="ARRIVED"){
      S.mood.finish(r);
      S.mood.event("arrive",r);
    } else if(next==="PAYMENT"){
      S.money.prepare(r);
      S.mood.event("payment",r);
    } else if(next==="EXITING" && !r.cancelled){
      S.summary=S.money.pay(r);
      summaryEnd=Infinity;
    } else if(next==="COMPLETED"){
      if(!r.cancelled) S.mood.event("complete",r);
      S.anim.hide();
      summaryEnd=S.clock+6;
    } else if(next==="AVAILABLE"){
      S.ride=S.candidate=null;
      S.ready=S.canStop=false;
    }
    mirrorTick=0;
    dirty=true;
  }
  function reject(){
    S.mood.event("reject",S.ride);
    S.people.dismiss();
    change("AVAILABLE");
  }
  function accept(){
    const r=S.ride;
    if(r.preference!=="meter" && r.fixed==null)r.fixed=r.offer;
    r.accepted=true;
    if(S.ready) change("BOARDING");
    else S.say("One moment, bhaiya…");
  }
  function action(key){
    S.money.unlock();
    dirty=true;
    if(key==="tab"){
      S.panel=!S.panel;
      keys={};
      return;
    }
    if(key==="i"){S.indicator=!S.indicator;return;}
    if(key==="m"){S.showMeter=!S.showMeter;return;}
    if(["start","end","import","export","fuel","next"].includes(key)){
      if(key==="export")return S.money.action(key);
      if(key==="fuel" && S.phase==="ON_TRIP")return S.money.action(key);
      if(S.phase!=="AVAILABLE")return S.toast("Complete or cancel this ride first.");
      if(key==="next" || key==="start" && !S.money.data.active){
        if(key==="start")S.money.action(key);
        reset();
        S.panel=false;
        return;
      }
      S.money.action(key);
      return;
    }
    if(S.panel||paused)return;
    const r=S.ride;
    if(!r)return;
    if(S.phase==="REQUESTED"||S.phase==="NEGOTIATING"){
      if(key==="q"||key==="cancel")return reject();
      if(r.accepted)return;
      if(key==="e")return accept();
      if(key==="n"||S.phase==="NEGOTIATING"&&["b","j","k"].includes(key)){
        if(S.phase==="REQUESTED")change("NEGOTIATING");
        const result=S.fare.negotiate(r,key);
        if(result==="accept")accept();
        if(result==="reject")reject();
      }
    } else if(key==="cancel" && (S.phase==="BOARDING"||S.phase==="ON_TRIP")){
      if(Math.abs(v)>.45||x>-.9||S.doorBlocked)return S.toast("Stop on the left to cancel safely.");
      r.cancelled=true;
      S.money.cancel(r);
      S.mood.event("cancel",r);
      if(S.phase==="ON_TRIP")change("EXITING");
      else S.toast("Passengers will step out after boarding.");
    }
  }
  function resetRun(){
    if(S.ride && !S.ride.cancelled && ["BOARDING","ON_TRIP"].includes(S.phase))S.money.cancel(S.ride);
    S.people.reset();
    S.anim.hide();
    S.route.reset();
    Object.assign(S,{phase:"AVAILABLE",age:0,ride:null,candidate:null,canStop:false,
      ready:false,summary:null,speech:"",notice:"",remaining:0,hit:false,blocked:false});
    previousHit=false;
    sync();
  }
  // Reserve the kerb for passengers. Existing left-lane traffic eases out to pass.
  function traffic(){
    if(!(S.candidate||S.ride||S.leaving))return;
    for(const {g,dir} of vehicles){
      if(!g.visible||dir<0)continue;
      const gap=Math.abs(g.position.z+z);
      if(gap<15)g.position.x+=Math.max(0,x+1.62-g.position.x)*clamp((15-gap)/9,0,1);
    }
  }
  function nearby(){
    let hit=false;
    S.doorBlocked=S.blocked=S.danger=false;
    for(const {g,n,dir} of vehicles){
      if(!g.visible)continue;
      const dx=g.position.x-x, dz=-g.position.z-z, nose=n===0?5.05:n===1?3.66:1;
      const clearance=(n<2?1.15:.31)+.66;
      if(Math.abs(dx)<clearance+.33 && dz>0 && dz<nose+8)S.blocked=true;
      if(Math.abs(dz)<nose+1.25 && Math.abs(dx)<clearance-.08)hit=true;
      if(Math.abs(dz)<nose+1.8 && Math.abs(dx)<clearance+.26 && Math.abs(v)>10)S.danger=true;
      if(dir<0 && Math.abs(dz)<nose+2 && dx<0 && dx>-3.8)S.doorBlocked=true;
    }
    if(marketCow.visible&&Math.abs(marketCow.position.x-x)<1.25&&Math.abs(marketCow.position.z+z)<1.9)hit=true;
    S.hit=hit&&!previousHit&&Math.abs(v)>1;
    previousHit=hit;
  }
  function tick(dt,ox,oz,ov,oh){
    sync();
    S.dt=dt;
    S.clock+=dt; S.age+=dt;
    S.distance=Math.hypot(x-ox,z-oz);
    S.accel=(v-ov)/dt; S.lateral=v*(heading-oh)/dt;
    if(S.clock>speechEnd)S.speech="";
    if(S.clock>noticeEnd)S.notice="";
    if(S.clock>summaryEnd)S.summary=null;
    nearby();
    S.money.tick(dt);
    const r=S.ride;
    switch(S.phase){
      case "AVAILABLE":
        if(!S.money.data.active){S.people.tick(dt);return;}
        S.people.tick(dt);
        if(S.canStop && S.candidate && !S.doorBlocked && Math.abs(v)<2/3.6){
          S.ride=S.candidate; change("REQUESTED");
        }
        break;
      case "REQUESTED":
      case "NEGOTIATING":
        S.people.tick(dt);
        if(r.accepted && S.ready)change("BOARDING");
        else if(S.clock>r.deadline || S.age>55)reject();
        break;
      case "BOARDING":
        if(S.anim.tick(dt)||S.age>26){
          if(r.cancelled)change("EXITING");else change("ON_TRIP");
        }
        break;
      case "ON_TRIP":
        r.tripDistance+=S.distance;
        S.remaining=r.to.z-z;
        S.fare.tick(dt);
        S.anim.tick(dt);
        S.mood.tick(dt);
        if(S.remaining<18&&!r.warned){r.warned=true; S.mood.event("near",r);}
        S.route.tick(dt);
        break;
      case "ARRIVED":
        S.anim.tick(dt);
        S.route.tick(dt);
        if(S.phase==="ARRIVED"&&S.age>4)change("PAYMENT");
        break;
      case "PAYMENT":
        S.anim.tick(dt);
        if(S.age>=3.6)change("EXITING");
        break;
      case "EXITING":
        if(S.anim.tick(dt)||S.age>32)change("COMPLETED");
        break;
      case "COMPLETED":
        if(S.age>.22)change("AVAILABLE");
    }
  }
  function render(){
    sync();
    S.route.render();
    receive();
    S.fare.render();
    S.ui.render();
  }
  return S;
}

// The original rear bench sits behind closed side curtains. Roll their leading
// edges up for service, using the same cut in both colour and shadow passes.
function fitCurtains(S) {
  const opening={value:0}, panels={value:0};
  const step=group(hero,-.612,.233,.421);
  round(step,0xa4a7a7,0,0,0,.244,.042,.48,.01);
  box(step,0x292827,0,.024,0,.223,.012,.46);
  for(let i=-3;i<=3;i++) box(step,0x494644,0,.032,i*.052,.215,.006,.009);
  bake(step);
  function portal(shader){
    shader.uniforms.serviceWindow=panels;
    shader.uniforms.serviceDoor=opening;
    shader.vertexShader="varying vec3 cabLocal;\n"+shader.vertexShader.replace("#include <begin_vertex>",
      "#include <begin_vertex>\ncabLocal=position;");
    shader.fragmentShader="varying vec3 cabLocal; uniform float serviceWindow,serviceDoor;\n"+
      shader.fragmentShader.replace(/void main\s*\(\s*\)\s*\{/, `void main(){
        if(abs(cabLocal.x)>.576 && cabLocal.z>.191 && cabLocal.z<.993) {
          bool door=cabLocal.x<0. && cabLocal.z<.68;
          if(cabLocal.y<1.58 && (cabLocal.y>1.58-.68*serviceWindow ||
             (door && cabLocal.y>1.58-1.18*serviceDoor))) discard;
        }`);
  }
  const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});
  depth.onBeforeCompile=portal;
  car.traverse(o=>{
    if(!o.isMesh || !o.material.isMeshStandardMaterial)return;
    const original=o.material;
    const copy=original.clone(), program=original.onBeforeCompile;
    copy.onBeforeCompile=shader=>{program.call(original,shader);portal(shader);};
    copy.customProgramCacheKey=()=>original.customProgramCacheKey()+"-service";
    o.material=copy;
    o.customDepthMaterial=depth;
    o.userData.paint=original;
  });
  // Weather manages original material references. Publish their intensities
  // even when the service panels are shut.
  let last=-1;
  return dt=>{
    if(last!==S.weather){
      last=S.weather;
      for(const o of car.children){
        const m=o.userData.paint;
        if(!m)continue;
        o.material.envMapIntensity=m.envMapIntensity;
        o.material.emissiveIntensity=m.emissiveIntensity;
      }
    }
    const service=S.ride&&S.phase!=="COMPLETED";
    const door=service && S.phase!=="ON_TRIP";
    step.visible=opening.value>.01;
    step.scale.x=Math.max(.01,opening.value);
    panels.value=clamp(panels.value+(service?1:-1)*dt*3,0,1);
    opening.value=clamp(opening.value+(door?1:-1)*dt*3,0,1);
  };
}

// Joint pivots are in cab coordinates on the existing seated driver.
function makeDriverGesture(S){
  const driver=car.children.find(o=>o.geometry.attributes.position.count===auto.driver.attributes.position.count);
  if(!driver)return ()=>{};
  const pos=driver.geometry.attributes.position, rest=pos.array.slice(), up=new V(0,1,0);
  const note=box(hero,0x95b492,.29,1.16,.18,.127,.003,.07);
  note.visible=false;
  const smooth=(a,b,t)=>T.MathUtils.smoothstep(t,a,b);
  let previous=0;
  const vtx=new V(),dest=new V(),elbow=new V(.267,1.024,-.277),neck=new V(0,1.31,-.188);
  const target=new V(), q=new T.Quaternion(), hand=new V(.026,.007,-.3).normalize();
  return ()=>{
    const t=S.phase==="PAYMENT"?S.age:0, cash=S.ride?.payment==="cash";
    const reach=smooth(.21,1.52,t)*(1-smooth(2.05,3.39,t));
    if(!reach&&!previous)return;
    previous=reach;
    // Sweep the forearm out to the side before bringing the palm behind the driver.
    const pivot=target.set(.267+.125*Math.sin(reach*PI),1.024+.092*reach,-.277+.164*reach);
    const angle=reach*3.09;
    const forward=new V(.024+.278*Math.sin(angle),.023+.032*reach,-.3*Math.cos(angle));
    q.setFromUnitVectors(hand,forward.clone().normalize());
    note.visible=cash&&t>=1.96&&t<3.28;
    note.position.copy(pivot).add(forward);
    note.rotation.y=-angle;
    for(let i=0;i<pos.count;i++){
      vtx.fromArray(rest,3*i);
      if(vtx.y>1.25){
        dest.copy(vtx).sub(neck).applyAxisAngle(up,-reach*1.04).add(neck);
        vtx.lerp(dest,smooth(1.25,1.38,vtx.y));
      }else if(cash&&vtx.x>.148&&vtx.y>.84){
        const arm=smooth(.148,.218,vtx.x)*smooth(.85,.97,vtx.y);
        dest.copy(vtx).sub(elbow).applyQuaternion(q).add(pivot);
        vtx.lerp(dest,arm*(1-smooth(1.06,1.25,vtx.y)));
      }
      vtx.toArray(pos.array,i*3);
    }
    pos.needsUpdate=true;
    driver.geometry.computeVertexNormals();
  };
}
