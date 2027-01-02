// A small joint palette shared across the walking, entry and seated animations.
// The crowd atlas stores four posed meshes. Recover the neutral stance and
// weight the limbs once per model, using stride variance to separate hands
// from adjacent clothing even where their bounding boxes overlap.
function makeRiders(S) {
  const mix = (a,b,t)=>a+(b-a)*t, sat = t=>clamp(t,0,1),
    smooth = (t,a=0,b=1)=>{t=sat((t-a)/(b-a)); return t*t*(3-2*t)},
    angle = (a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t,
    vec = (x=0,y=0,z=0)=>new V(x,y,z),
    Q = T.Quaternion, X=vec(1), Y=vec(0,1), Z=vec(0,0,1),
    rot = (axis,a)=>new Q().setFromAxisAngle(axis,a),
    palette=[], actors=[], cast=[];
  let current=null, plan=null;
  function skeleton(id) {
    if(palette[id]) return palette[id];
    const {base,frames:f}=rocketModels[id], g=base.clone(), pos=g.attributes.position,
      p=Float32Array.from(pos.array,(_,i)=>(f[0][i]+f[1][i]+f[2][i]+f[3][i])*.25),
      female=[0,2,5].includes(id), h=female?.91:.946, sh=female?1.38:1.44,
      weight=new Float32Array(pos.count*5);
    for(let i=0,j=0;i<p.length;i+=3,j+=5) {
      const x=Math.abs(p[i]), y=p[i+1], z=p[i+2],
        variance=Math.sqrt(f.reduce((a,key)=>a+(key[i+2]-z)**2,0)*.25);
      const arm=y>.70 && y<1.52 && x>.104 &&
        (variance>(y<.86?.074:.041) || (y>1.165 && x>(female?.147:.162)));
      weight[j]=arm ? 1-smooth(y,sh-.095,sh+.052) : 0;
      weight[j+1]=1-smooth(y,female?1.043:1.069,female?1.15:1.19);
      weight[j+2]=smooth(y,sh+.032,sh+.112);
      weight[j+3]=1-smooth(y,h-.117,h+.047);
      weight[j+4]=1-smooth(y,.37,.53);
    }
    pos.setUsage(T.DynamicDrawUsage);
    g.boundingSphere=new T.Sphere(vec(0,1),1.37);
    return palette[id]={g,f,p,weight,h,sh,female};
  }
  // Transform a bone from rest pivot to a new pivot, with optional wrist
  // extension. All deformation is performed in the passenger's own space.
  function bone(p,o,q,scale=1) {
    return new T.Matrix4().compose(o,q,vec(scale,scale,scale))
      .multiply(new T.Matrix4().makeTranslation(-p.x,-p.y,-p.z));
  }
  function aim(a,b,c,d) {
    const u=b.clone().sub(a),v=d.clone().sub(c),k=v.length()/u.length();
    return bone(a,c,new Q().setFromUnitVectors(u.normalize(),v.normalize()),k);
  }
  function props(i) {
    const root=group(scene), shadow=footprint(root,1.05,.98,[[0,0,.49,.44,.78,.23]]),
      cloth=[0x8b3540,0x235261,0xb57126][i], dark=0x24222c, tan=0xbe9064,
      scarf=group(root), umbrella=group(root), ribs=group(umbrella), stick=group(umbrella);
    root.name="Passenger "+(i+1);
    for(let k=0;k<3;k++) {
      const ring=torus(scarf,k===1?tan:cloth,0,-.026*k,.008*k,.102+.008*k,.022);
      ring.rotation.x=1.47-.09*k;
    }
    round(scarf,cloth,.059,-.157,.127,.065,.231,.024,.01).rotation.z=.14;
    for(let k=0;k<3;k++)box(scarf,tan,.074,-.241+.009*k,.14,.064,.003,.003);
    bake(scarf);
    cyl(stick,dark,0,.4,0,.007,.88);
    cyl(stick,tan,0,0,0,.014,.151);
    ball(stick,dark,0,.854,0,.014,.028,.014);
    bake(stick);
    // Curved gores with contrasting edge piping and ribs.
    for(let k=0;k<10;k++) {
      const panel=new T.SphereGeometry(.5,4,6,k*TAU/10,TAU/10,0,1.38);
      let gore=mesh(ribs,panel,mat(k%2?cloth:[0xaa4b53,0x417286,0xd19339][i],.73,0,{side:T.DoubleSide}));
      gore.scale.y=.51;
      const a=k*TAU/10;
      rod(ribs,dark,[0,.13,0],[-.49*Math.cos(a),.045,.49*Math.sin(a)],.003);
      rod(ribs,tan,[-.49*Math.cos(a),.045,.49*Math.sin(a)],
        [-.49*Math.cos(a+TAU/10),.045,.49*Math.sin(a+TAU/10)],.004);
    }
    bake(ribs);
    const bag=group(root), suitcase=group(root);
    for(const b of [bag,suitcase]) {
      const hard=b===suitcase, color=hard?0x90402b:0x6e4a32;
      round(b,color,0,-.227,0,.178,.33,.288,.036);
      for(const s of [-1,1]) {
        round(b,hard?dark:tan,0,-.227,s*.106,.183,.331,.016,.006);
        rod(b,dark,[0,0,s*.058],[0,-.08,s*.058],.011);
        if(hard)for(const x of [-.063,.063])
          cyl(b,dark,x,-.396,s*.108,.021,.023).rotation.z=PI/2;
        else round(b,color,s*.086,-.265,0,.042,.152,.183,.019);
        for(let j=-2;j<3;j++)
          round(b,hard?0xa74932:tan,s*.088,-.223,j*.034,.012,.237,.011,.005);
      }
      rod(b,tan,[0,0,-.066],[0,0,.066],.014);
      round(b,tan,.094,-.129,0,.009,.036,.064,.003);
      bake(b);
    }
    const phone=group(root), note=group(root);
    round(phone,dark,0,.043,0,.077,.155,.012,.005);
    ball(phone,0x858b97,.022,.097,.006,.009,.009,.002);
    box(phone,mat(0x285c77,.38,0,{emissive:0x4eb7cf,emissiveIntensity:1.6}),0,.043,-.006,.069,.139,.002);
    for(let k=0;k<3;k++)box(phone,0xb0ded8,0,.088-k*.014,-.008,.043,.006,.002);
    bake(phone);
    box(note,0xadc6a7,0,.018,.04,.127,.002,.071);
    for(const s of [-1,1])box(note,0x447568,.049*s,.018,.04,.009,.003,.068);
    cyl(note,0xcbb279,0,.018,.04,.019,.004);
    bake(note);
    root.visible=false;
    actors.push(root);
    cast.push({root,scarf,umbrella,ribs,stick,shadow,bag,suitcase,phone,note,
      body:mesh(root,rocketModels[0].base,rocketSkin)});
  }
  function assign(R) {
    if(current===R)return;
    current=R; plan=null;
    const n=Math.abs(R.seed|0), female=[0,5,2], male=[3,1,6,7,4];
    for(let i=0;i<3;i++) {
      const a=cast[i], pool=(i===0?R.female:i===1?!R.female:R.female)?female:male;
      a.root.visible=false;
      a.poseTime=-1; a.pending=null;
      a.rig=skeleton(pool[(n+i)%pool.length]);
      a.body.geometry=a.rig.g;
      a.carry=i===R.count-1 && R.luggage!=="none";
      a.bag.visible=a.carry&&R.luggage==="bag";
      a.suitcase.visible=a.carry&&R.luggage==="case";
      a.luggage=a.suitcase.visible?a.suitcase:a.bag;
      a.size=(a.rig.female?.953:.935)-.009*((n+i)%4);
      a.start=null;
    }
  }
  // Rise onto the sill with one foot planted, then fold both legs as the
  // hips move back over the bench. Solve the knee in its sagittal plane.
  function leg(r,s,dx,dy,dz) {
    const hip=vec(.096*s,r.h), knee=vec(.102*s,.457,.018), ankle=vec(.112*s,.085,-.019),
      target=vec(.114*s+dx,dy,dz), axis=target.clone().sub(hip),
      span=axis.length(), len=r.h-.457, lower=.376,
      along=(len*len-lower*lower+span*span)/(2*span),
      lift=Math.sqrt(Math.max(0,len*len-along*along));
    axis.normalize();
    const mid=hip.clone().addScaledVector(axis,along)
      .addScaledVector(vec(0,axis.z,-axis.y).normalize(),lift);
    return {thigh:aim(hip,knee,hip,mid),shin:aim(knee,ankle,mid,target),
      shoe:bone(ankle,target,new Q())};
  }
  function render(a,i,P) {
    const {root,body,rig:r}=a,{h,sh,p,f,weight:w}=r,
      t=S.clock+i*2.43, seated=P.seated||0, duck=P.duck||0,
      inside=P.inside||0, rise=P.rise||0, wave=P.wave||0,
      walk=P.walk||0, stride=P.stride||0, open=smooth(P.umbrella||0,.08,.93),
      rain=S.weather===9,
      paying=!i&&S.phase==="PAYMENT", upi=current.payment==="upi",
      reach=paying?smooth(S.age,.25,1.45)*(1-smooth(S.age,2.36,3.32)):0,
      talking=current.personality==="talkative"||current.personality==="friendly",
      browse=seated*(i===0&&!upi||a.carry?0:.5+.5*Math.sin(t*.73)),
      usePhone=paying?(upi?reach:0):browse,
      look=(P.gaze||0)+seated*(i-1)*.17, breathe=Math.sin(2.7*t),
      height=mix(a.size,r.female?.867:.837,inside),
      width=mix(a.size,r.female?.836:.797,inside),
      hipY=mix(h*a.size,.928,inside)+.03*rise-.077*duck+.009*seated*breathe;
    root.visible=true;
    root.position.set(P.x,P.y+hipY-height*h,P.z);
    root.rotation.set(0,P.yaw,0);
    root.scale.set(width,height,height);
    a.shadow.visible=inside<.66;
    a.shadow.scale.setScalar(1-.68*inside);
    a.shadow.position.y=(h*height-hipY+.012)/height;
    const lean=.58*duck+seated*(.116+.041*breathe+.069*Math.sin(1.5*t)+.026*i
        +Math.min(1,Math.abs(S.v)/10)*(.045*Math.sin(3*t)-.073)
        +clamp((S.accel||0)*-.014,-.078,.128))+.27*reach,
      sway=(.013+.024*seated)*Math.sin(t*2.2)+seated*clamp((S.lateral||0)*.021,-.105,.105),
      tilt=rot(Z,sway).multiply(rot(X,lean)),
      spine=bone(vec(0,h),vec(0,h),tilt),
      neck=vec(0,sh+.077,.007),
      head=bone(neck,neck.clone().applyMatrix4(spine),
        tilt.clone().multiply(rot(Y,look+seated*(.26*Math.sin(.92*t)+.11*Math.cos(1.71*t))))
          .multiply(rot(X,-.45*lean+.36*usePhone+(talking?.06:.016)*Math.sin(6*t))));
    a.scarf.visible=S.weather===8;
    a.scarf.position.copy(neck).applyMatrix4(spine);
    a.scarf.quaternion.copy(tilt);
    const parts=[];
    for(const s of [-1,1]) {
      const step=s<0?(P.first||0):(P.last||0),
        planted=P.plant||0, lift=Math.sin(step*PI),
        // Rest the lead shoe on the fold-out step before lifting to floor height.
        stepY=s<0 ? .261*smooth(step,0,.49)+.139*smooth(step,.78,1) : .4*step,
        ankle=(.081-hipY+stepY+.069*lift)/height+h,
        foot=.46*inside+.012*lift+(s<0?.197:0)*lift*(1-inside);
      const joints=leg(r,s,(s<0?-.098:.088)*lift,ankle,foot-.018);
      const shoulder=vec((r.female?.163:.19)*s,sh,r.female?-.055:0),
        elbow=vec((r.female?.23:.255)*s,r.female?1.10:1.135,r.female?-.045:0),
        palm=vec((r.female?.172:.21)*s,r.female?.842:.852,r.female?.133:.19),
        A=shoulder.clone().applyMatrix4(spine), B=elbow.clone().applyMatrix4(spine),
        C=palm.clone().applyMatrix4(spine);
      let action=0;
      function gesture(value,b,c) {
        if(value<=0)return;
        B.lerp(b,value); C.lerp(c,value); action=Math.max(action,value);
      }
      if(s<0) {
        const pulse=Math.sin(t*7.7);
        gesture(smooth(wave,0,.74),vec(-.441,sh+.042+.03*pulse,.143),
          vec(-.484+.138*pulse,sh+.392+.03*Math.cos(t*5),.242));
      }
      if(s>0&&rain)gesture(open,vec(.279,sh-.294,.024),vec(.19,1.195,.302));
      if(s>0 && duck>.01)gesture(duck*(1-inside*.38),vec(.19,sh-.13,.14),vec(.26,sh-.155,.377));
      if(s<0&&a.carry)gesture(1-wave,vec(-.279,sh-.296,-.01),vec(-.366,.814,.095+.051*Math.sin(stride)*walk));
      gesture(inside,vec(s*.155,h+.102,.116),vec(s*(.088+.032*(i-1)),h+.105+.008*i,.302));
      if(s<0&&a.carry)gesture(inside,vec(-.195,h+.28,.147),vec(-.046,h+.315,.493));
      if(s>0&&P.grip){
        // Palm follows the actual upright while the trailing foot lifts.
        const hold=vec(P.grip.x,P.grip.y-hipY,P.grip.z)
          .applyAxisAngle(Y,-P.yaw).divide(root.scale);
        hold.y+=h;
        gesture(P.grip.amount,vec(.22,sh-.14,.17),hold);
      }
      if(s>0) {
        gesture(usePhone,vec(.189,h+.237,.141),vec(.122,h+.39,.388));
        gesture(reach,vec(.147,h+.328,.34),vec(((P.seat||0)-(upi?-.14:.29))/width,h+(upi?.335:.265),upi?.49:.63));
      }
      if(s<0&&talking&&!a.carry)
        gesture(seated*(i===0?.48+.36*Math.sin(t*3.3):0),vec(-.21,h+.186,.135),vec(-.146,h+.387,.384));
      if(s<0&&a.carry) {
        a.luggage.position.copy(C);
        a.luggage.rotation.set(1.53*inside,0,.067*walk*Math.sin(stride));
      }
      if(s>0) {
        a.phone.visible=usePhone>.15 || (paying&&upi&&reach>.014);
        a.note.visible=paying&&!upi&&S.age<1.96&&reach>.051;
        a.phone.position.copy(C); a.note.position.copy(C);
        a.phone.rotation.set(.53-.69*reach,reach*(1.02+((P.seat||0)-.27)*1.2),0);
        a.phone.scale.setScalar(1+.16*reach);
        a.umbrella.visible=rain && inside<.16 && open>.015;
        if(rain) {
          a.umbrella.position.copy(C);
          a.umbrella.position.x+=.075*(1-open);
          a.umbrella.rotation.set(-.21*open,0,.17*open-.62*(1-open));
          const length=.41+.79*open;
          a.stick.scale.y=length;
          a.ribs.position.y=.844*length-(.26+.12*(1-open));
          a.ribs.scale.set(.06+.94*open,1.01+.21*(1-open),.06+.94*open);
        }
      }
      // Constrain the elbow and wrist independently, including the
      // reversed rail reach while climbing down.
      if(action>0){
        const limit=(end,start,len)=>{
          const delta=end.clone().sub(start);
          if(delta.lengthSq()>len*len)end.copy(start).add(delta.setLength(len));
        };
        limit(B,A,shoulder.distanceTo(elbow)*1.12);
        limit(C,B,elbow.distanceTo(palm)*1.13);
        if(s>0){
          a.note.position.copy(C);a.phone.position.copy(C);
        }else if(a.carry)a.luggage.position.copy(C);
      }
      parts.push({...joints,upper:aim(shoulder,elbow,A,B),lower:aim(elbow,palm,B,C),action,planted});
    }
    const at=body.geometry.attributes.position,out=at.array,
      phase=stride*2/PI,k=Math.floor(phase),u=phase-k,
      u2=u*u,u3=u2*u, a0=1-2.5*u2+1.5*u3,a1=.5*u+2*u2-1.5*u3,
      a2=.5*(u3-u2),a3=u2-.5*(u3+u),
      f0=f[k&3],f1=f[(k+1)&3],f2=f[(k+2)&3],f3=f[(k+3)&3],
      v=vec(),b=vec(),c=vec(),tmp=vec();
    for(let n=0,j=0;n<p.length;n+=3,j+=5) {
      const m=parts[p[n]<0?0:1], arm=w[j], y=p[n+1];
      v.fromArray(p,n);
      b.copy(v).applyMatrix4(spine);
      if(arm) {
        c.copy(v).applyMatrix4(m.upper);
        if(w[j+1])c.lerp(tmp.copy(v).applyMatrix4(m.lower),w[j+1]);
        b.lerp(c,arm);
      } else if(w[j+2])b.lerp(c.copy(v).applyMatrix4(head),w[j+2]);
      else if(w[j+3]) {
        c.copy(v).applyMatrix4(m.thigh);
        if(w[j+4])c.lerp(tmp.copy(v).applyMatrix4(m.shin),w[j+4]);
        if(y<.175)c.lerp(v.applyMatrix4(m.shoe),1-smooth(y,.092,.175));
        b.lerp(c,w[j+3]*m.planted);
      }
      b.toArray(out,n);
      const blend=walk*(1-arm*m.action)*(1-.9*w[j+2]);
      if(blend) for(let d=n;d<n+3;d++)
        out[d]+=blend*(a0*f0[d]+a1*f1[d]+a2*f2[d]+a3*f3[d]-p[d]);
    }
    at.needsUpdate=true;
    body.geometry.computeVertexNormals();
  }
  function pose(R,i,P) {
    assign(R);
    cast[i].start={...P};
    cast[i].pending=cast[i].start;
  }
  function hide() {
    for(const a of cast){a.root.visible=false;a.pending=null;}
    current=plan=null;
  }
  function world(x,z) {
    const c=Math.cos(S.heading),s=Math.sin(S.heading);
    return {x:S.x+x*c-z*s,z:-S.z+x*s+z*c};
  }
  function tick() {
    const R=S.ride, boarding=S.phase==="BOARDING", exiting=S.phase==="EXITING";
    if(!R)return false;
    assign(R);
    let done=true;
    const speed=clamp(R.speed||1.2,1,1.55), t=S.age,
      cabY=.00256*(Math.sin(S.z*2.4)+Math.sin(S.z*.93));
    if(!plan)plan=cast.map((a,i)=>{
      const gate=world(-1.13,.372), start=a.start||{...gate,y:0,yaw:PI/2-S.heading};
      const length=Math.hypot(start.x-gate.x,start.z-gate.z);
      return {start,length,delay:Math.max(0,length/speed-.39)};
    });
    for(let i=0;i<R.count;i++) {
      const a=cast[i],{start,length,delay}=plan[i],
        seat=R.count===1?.113:R.count===2?.274-i*.548:.388-i*.388,
        // Timeline reverses on alighting. The nearest passenger goes first.
        gate=world(-1.13,.372), index=exiting?R.count-1-i:i,
        moment=boarding?t-1.81*index-.34-(i?delay*.25:0):
          exiting?2.42-(t-1.77*index):3,
        enter=smooth(moment,.23,1.49), turn=smooth(moment,.12,1.06),
        shuffle=smooth(moment,1.43,2.42), seatDown=smooth(moment,1.15,1.69),
        inside=smooth(moment,.31,1.2),
        duck=smooth(moment,.03,.87)*(1-smooth(moment,1.16,1.73)),
        shift=shuffle*PI*4, wiggle=(seat+.388)*.026*Math.sin(shift),
        lx=mix(-1.13,-.389,enter)+(seat+.389)*shuffle,
        lz=mix(.372,.537,smooth(moment,0,.82))+.226*seatDown+wiggle,
        P={...world(lx,lz),yaw:mix(exiting?-PI/2:PI/2,exiting?-PI:PI,turn)-S.heading,
          y:cabY*inside,duck,inside,seated:seatDown,seat,
          first:smooth(moment,.1,1.17),last:smooth(moment,.51,1.21),
          plant:smooth(moment,-.12,.11),rise:Math.sin(enter*PI)+Math.abs(wiggle)*14,
          gaze:exiting?-.48*duck:.41*duck,umbrella:0};
      if(duck>0){
        const rail=world(-.612,.196);
        P.grip={x:rail.x-P.x,z:rail.z-P.z,y:1.137,amount:smooth(moment,.32,.69)*(1-smooth(moment,1.025,1.31))};
      }
      if(boarding) {
        if(moment<2.42)done=false;
        const ready=smooth(moment,-Math.max(.32,length/speed),0),
          heading=Math.atan2(gate.x-start.x,gate.z-start.z),
          motion=Math.sin(PI*ready);
        P.x+= (start.x-gate.x)*(1-ready);
        P.z+= (start.z-gate.z)*(1-ready);
        P.y+=start.y*(1-ready);
        P.yaw=angle(angle(start.yaw,heading,smooth(ready,0,.32)),P.yaw,smooth(ready,.62,1));
        P.walk=mix(start.walk||0,Math.min(1,motion*1.7,length*3),smooth(ready,0,.16));
        P.stride=(start.stride||0)+length*5.6*ready;
        P.wave=(start.wave||0)*(1-ready);
        P.gaze+=(start.gaze||0)*(1-ready);
        P.umbrella=(start.umbrella||0)*(1-smooth(moment,-.335,.055));
      } else if(exiting) {
        const elapsed=Math.max(0,-moment), distance=elapsed*speed,
          goal=kerb(R.cancelled?contact:R.to,i),goalX=goal.x,goalZ=goal.z,
          len=Math.hypot(goalX-gate.x,goalZ-gate.z), travel=sat(distance/len);
        if(travel<1)done=false;
        P.x+=travel*(goalX-gate.x); P.z+=travel*(goalZ-gate.z);
        P.y+=.15*smooth(travel,.59,.9);
        P.yaw=angle(P.yaw,Math.atan2(goalX-gate.x,goalZ-gate.z),smooth(elapsed,0,.32));
        P.walk=smooth(elapsed,0,.23)*(1-smooth(travel,.96,1));
        P.stride=distance*5.6;
        P.umbrella=smooth(elapsed,.12,.78);
      }
      a.pending=P;
    }
    return done&&(boarding||exiting);
  }
  for(let i=0;i<3;i++)props(i);
  // Consume only the latest pose after physics. Always follow the moving
  // cab, even if distant gait or seated skinning runs at a lower rate.
  function flush(){
    for(let i=0;i<cast.length;i++){
      const a=cast[i],p=a.pending;
      if(!p)continue;
      a.pending=null;
      p.y+=contact.y;
      // A society booking keeps its own skin. Retain the existing cab pose,
      // boarding timeline, kerb alignment and payment state machine.
      if(i===0&&current.resident&&site.residents?.passengerPose(current.resident,p)){
        a.root.visible=false
        continue
      }
      const far=Math.hypot(p.x-S.x,p.z+S.z)>15, seated=S.phase==="ON_TRIP";
      const interval=far?.1:seated?1/30:0;
      if(a.posePhase!==S.phase || a.sky!==S.weather || S.clock-a.poseTime+1e-6>=interval){
        render(a,i,p);
        a.poseTime=S.clock; a.sky=S.weather; a.posePhase=S.phase;
        a.offset=a.root.position.y-p.y;
      }else{
        a.root.position.set(p.x,p.y+a.offset,p.z);
        a.root.rotation.y=p.yaw;
      }
    }
  }
  return {pose,hide,tick,actors,flush};
}
