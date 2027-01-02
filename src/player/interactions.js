import {Raycaster, Sphere, Vector3} from 'three'

const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
const turn=a=>Math.atan2(Math.sin(a),Math.cos(a))
const mix=(a,b,t)=>a+(b-a)*t
const savedPose=w=>({x:w.x,y:w.y,z:w.z,angle:w.angle,yaw:w.yaw,tilt:w.tilt})
function stop(w){
  w.vx=w.vy=w.vz=w.speed=w.turn=w.forward=w.right=w.sprint=w.crouch=0
}
export function interactions({site,scene,control,toast,buy,audio}){
  const places=[],cast=new Raycaster(),ray=cast.ray,sphere=new Sphere(),touch=new Vector3()
  const add=(name,label,action,range=1.6,height=1.05)=>{
    const [x,h,z]=Array.isArray(name)?name:site.layout.anchors[name]
    const place={label,action,range,...site.world(x,z,h),height}
    places.push(place)
    return place
  }
  const message=(name,label,text,range)=>add(name,label,()=>toast(text),range)
  const soda=()=>buy()
  for(const name of ['shop','shop-counter','soda-counter'])add(name,'Buy lime soda · ₹15',soda,1.78,name==='shop'?1:.13)
  for(const z of [1422,1594]){
    add([406,1,z],'Sit on bench','sit',1.52,.54)
  }
  // Keep switch prompts on the safe side of the moving leaves.
  const inSweep=q=>Math.abs(q.z-1313)<96&&Math.abs(q.x-353)<130
  for(const z of [1200,1418]){
    for(const x of [303,346])add([x,1,z],()=>site.gate>.5?'Open society gate':'Close society gate',
      (w,car)=>toast(site.toggle(car,site.local(w.x,w.z))),1.63).gate=true
  }
  add('temple','Ring temple bell',w=>audio.cue('bell',w),1.9,1.72)
  message('sakharam','Inspect scooter','Sakharam · Bhide’s scooter is locked',2)
  add('office','Knock on office door',w=>{audio.cue('knock',w);toast('Society office · the door opens as you approach')},1.7)
  message('office-desk','Check office desk','Society office · no pending messages')
  message('club-stairs','Check clubhouse directions','Climb the yellow stairs and turn right at the landing')
  message([1160,12,1134],'Check gallery directions','The society notices are on the back wall')
  message('rules','Read society rules','Keep the gate clear and park in marked bays')
  message('suvichar','Read thought of the day','Little acts of kindness make good neighbours')
  message('clubhouse','Look around clubhouse','The veranda overlooks the courtyard')
  message('gada-foot','Check staircase','Gada residence · first floor')
  add('gada-door','Visit Gada family · B101–B104',w=>{
    if(!site.residents)return toast('Gada family · please try again in a moment')
    audio.cue('knock',w)
    w.gada={...savedPose(w),first:w.first}
    const angle=-site.yaw
    Object.assign(w,site.world(1498,144,106),{first:true,angle,yaw:angle,tilt:-.12})
    w.floor=w.y
    toast('Gada family · B101–B104')
  })
  // The entrance shortcut stays optional. The two exposed staircases can
  // also be climbed on foot. The Gada landing belongs to B, and the club
  // has a second survey point on the edge of the *same* veranda.
  const routes=new Map()
  function visit(w,b){
    if(!w.balcony)w.landing=savedPose(w)
    const [x,h,z]=b.stand,angle=Math.atan2(b.view[0],-b.view[2])-site.yaw
    stop(w)
    delete w.windup
    Object.assign(w,site.world(x,z,h),{angle,yaw:angle,tilt:-.15,balcony:b,grounded:true})
    w.floor=w.y
    toast(b.group+' · floor '+b.layer+' · Walk to either end to change bays')
  }
  for(const [id,prefix,title] of [
    ['a',/^A /,'A Wing'],['b',/^(B Wing|Gada)/,'B Wing'],
    ['c',/^C Wing/,'C Wing'],['d',/^D Wing/,'D Wing'],['gallery',/^Clubhouse/,'clubhouse']
  ]){
    const bays=site.layout.balconies.filter(b=>prefix.test(b.group))
    if(!bays.length)continue
    bays.forEach((b,i)=>routes.set(b,{
      prev:bays[(i+bays.length-1)%bays.length],next:bays[(i+1)%bays.length]
    }))
    add(id,'Visit '+title+' balcony',w=>visit(w,bays[0]),2)
  }
  // Left and right are relative to the view looking out over the court.
  // Keep the central zone free for a direct return to the original spot.
  function adjoining(w){
    const b=w.balcony,route=routes.get(b)
    if(!route)return null
    const q=site.local(w.x,w.z),[dx,,dz]=b.view
    const along=dx*(q.z-b.stand[2])-dz*(q.x-b.stand[0])
    const threshold=Math.min(.61,Math.max(b.dimensions[0],b.dimensions[2])*.19*.03)
    if(Math.abs(along)*.03<threshold)return null
    return along>0?route.next:route.prev
  }
  const parked=[],streets=scene.children.find(o=>o.children.some(c=>c.name==='Block shadow casters'))
  let refresh=0
  function parkedNearby(w){
    parked.length=0
    if(!streets)return
    for(const lot of streets.children){
      if(!lot.visible||!lot.userData.refs||Math.hypot(w.x-lot.position.x,w.z-lot.position.z)>34)continue
      for(const g of lot.children){
        const type=g.userData.parkedType
        if(!type||!g.visible)continue
        const p=g.getWorldPosition(new Vector3())
        parked.push({...p,height:1,range:type==='bus'?3:type==='auto'?2.1:1.8,object:g,
          label:'Inspect parked '+type,action:()=>toast('This '+type+' is locked')})
      }
    }
  }
  function target(w,car){
    if(!w.grounded||w.busy||w.board||w.balcony)return null
    ray.origin.set(w.x,w.y+1.46,w.z)
    ray.direction.set(Math.sin(w.yaw)*Math.cos(w.tilt),Math.sin(w.tilt),-Math.cos(w.yaw)*Math.cos(w.tilt))
    let best=null,score=Infinity
    function test(p){
      if(p.object&&!p.object.parent?.parent)return
      const d=Math.hypot(p.x-w.x,p.z-w.z)
      if(d>p.range||Math.abs(p.y-w.y)>1.4)return
      if(p.gate&&(inSweep(site.local(w.x,w.z))||car&&inSweep(site.local(car.x,car.z))))return
      sphere.center.set(p.x,p.y+p.height,p.z)
      sphere.radius=.64
      cast.far=p.range+.7
      const aimed=p.object?cast.intersectObject(p.object,true).length>0:ray.intersectsSphere(sphere)
      const s=d-(aimed?.55:0)
      if(s<score){score=s;best=p}
    }
    for(const p of places)test(p)
    for(const p of parked)test(p)
    return best
  }
  function prompt(w,car){
    if(w.gada)return site.local(w.x,w.z).z>124&&Math.abs(site.local(w.x,w.z).x-1498)<33?'Leave Gada home':''
    if(w.busy)return w.busy.rest?'Stand up':''
    if(w.balcony){
      const b=adjoining(w)
      if(!b)return 'Return downstairs'
      const bay=b.view[0]||b.group.startsWith('Gada')?'':b.group.startsWith('Clubhouse')?
        (b.dimensions[2]<20?' · front':' · inner'):(b.stand[0]<site.layout.anchors[b.group[0].toLowerCase()]?.[0]?' · west':' · east')
      return b.group+bay+' · floor '+b.layer
    }
    const label=target(w,car)?.label
    return typeof label==='function'?label():label||''
  }
  function downstairs(saved,car){
    // If a gate closed across the original spot during a Y visit, select
    // the nearest unobstructed landing on the same level. Never move to
    // the opposite storey of a staircase or inside a parked vehicle.
    if(control.clear(saved.x,saved.z,saved,car))return saved
    for(let r=.25;r<=1.5;r+=.25){
      for(let i=0;i<12;i++){
        const a=i*Math.PI/6-site.yaw
        const x=saved.x+r*Math.sin(a),z=saved.z-r*Math.cos(a)
        const y=control.ground(x,z,saved)
        if(y!==null&&Math.abs(y-saved.y)<.32&&control.clear(x,z,saved,car))return {...saved,x,y,z}
      }
    }
    return null
  }
  function use(w,car){
    if(w.board||w.busy&&!w.busy.rest)return
    if(w.gada){
      if(prompt(w,car)){Object.assign(w,w.gada);delete w.gada;stop(w);w.floor=w.y}
      return
    }
    if(w.balcony){
      const b=adjoining(w)
      if(b)return visit(w,b)
      return leaveBalcony(w,car)
    }
    if(w.busy){
      if(w.busy.rest){
        const {before}=w.busy
        if(!control.clear(before.x,before.z,w,car))return toast('Wait for space to stand')
        w.busy.rest=false;w.busy.leaving=true
      }
      return
    }
    const p=target(w,car)
    if(!p)return
    stop(w)
    const before=savedPose(w)
    if(p.action==='sit'){
      const sign=site.local(w.x,w.z).z>=site.local(p.x,p.z).z?1:-1
      w.busy={p,before,soles:[new Vector3(),new Vector3()],angle:(sign>0?Math.PI:0)-site.yaw,age:0}
    }else{
      const angle=Math.atan2(p.x-w.x,w.z-p.z)
      touch.set(p.x,p.y+p.height,p.z)
      w.busy={p,before,angle,age:0,gesture:true}
    }
  }
  function scan(w){
    parkedNearby(w);control.setParked(parked);refresh=.35
  }
  function tick(w,dt,car){
    refresh-=dt
    if(refresh<=0)scan(w)
    const b=w.busy
    if(!b)return false
    if(b.rest)return true
    const {p,before,angle}=b
    b.age+=b.leaving?-dt:dt
    const t=b.age
    if(b.gesture){
      w.angle=before.angle+turn(angle-before.angle)*smooth(t/.28)
      w.reach=smooth(t/.38)*(1-smooth((t-.48)/.33))
      w.handR=touch
      if(t>=.38&&!b.done){
        b.done=true;p.action(w,car)
        if(w.balcony||w.gada){w.handR=null;w.reach=0;w.busy=null;return true}
      }
      if(t>=.82){w.handR=null;w.reach=0;w.busy=null}
    }else{
      const align=smooth(t/.67)
      const x=w.x,z=w.z
      w.angle=before.angle+turn(angle-before.angle)*align
      w.yaw=before.yaw+turn(angle-before.yaw)*align
      w.seat=smooth((t-.68)/.61)
      w.crouch=.38*smooth((t-.45)/.45)*(1-w.seat)
      w.x=mix(before.x,p.x,align)+Math.sin(angle)*.319*align*(1-w.seat)
      w.z=mix(before.z,p.z,align)-Math.cos(angle)*.319*align*(1-w.seat)
      w.y=mix(before.y,p.y-.045,w.seat)
      const dx=w.x-x,dz=w.z-z,d=Math.hypot(dx,dz)
      w.speed=dt>0?d/dt:0
      w.forward=d?(dx*Math.sin(w.angle)-dz*Math.cos(w.angle))/d:0
      w.right=d?(dx*Math.cos(w.angle)+dz*Math.sin(w.angle))/d:0
      // Alternating backward plants. Keep each sole still as the hips lower.
      for(let i=0;i<2;i++){
        const dx=i?.125:-.125,foot=b.soles[i],q=smooth((t-.01-i*.305)/.304)
        const a=before.angle+turn(angle-before.angle)*q
        foot.set(mix(before.x,p.x,q)+dx*Math.cos(a)+q*.335*Math.sin(angle),
          mix(before.y,p.y,q)+Math.sin(q*Math.PI)*.165,
          mix(before.z,p.z,q)+dx*Math.sin(a)-q*.335*Math.cos(angle))
      }
      ;[w.footL,w.footR]=b.soles
      if(t>=1.30){b.rest=true;b.age=1.30;audio.cue('sit',w)}
      if(t<=0&&b.leaving){stop(w);w.footL=w.footR=null;w.busy=null;w.floor=w.y}
    }
    return true
  }
  function leaveBalcony(w,car){
    const landing=w.landing&&downstairs(w.landing,car)
    if(!landing){toast('Wait for space downstairs');return false}
    Object.assign(w,landing);w.floor=w.y;w.grounded=true;stop(w)
    w.landing=w.balcony=null
    return true
  }
  return {tick,prompt,use,leaveBalcony,scan}
}
