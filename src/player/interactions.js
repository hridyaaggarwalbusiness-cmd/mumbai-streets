import {Raycaster, Sphere, Vector3} from 'three'

const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
const turn=a=>Math.atan2(Math.sin(a),Math.cos(a))
const mix=(a,b,t)=>a+(b-a)*t
const savedPose=w=>({x:w.x,y:w.y,z:w.z,angle:w.angle,yaw:w.yaw})
function stop(w){
  w.vx=w.vy=w.vz=w.speed=w.turn=w.forward=w.right=w.sprint=w.crouch=0
}
export function interactions({site,scene,control,toast,buy,audio}){
  const places=[],cast=new Raycaster(),ray=cast.ray,sphere=new Sphere(),touch=new Vector3()
  const add=(name,label,action,range=1.6,height=1.05)=>{
    const [x,h,z]=Array.isArray(name)?name:site.layout.anchors[name]
    places.push({label,action,range,...site.world(x,z,h),height})
  }
  const message=(name,label,text,range)=>add(name,label,()=>toast(text),range)
  const soda=()=>buy()
  for(const name of ['shop','shop-counter','soda-counter'])add(name,'Buy lime soda · ₹15',soda,1.78,name==='shop'?1:.13)
  for(const z of [1422,1594]){
    add([406,1,z],'Sit on bench','sit',1.52,.54)
  }
  for(const z of [1200,1418]){
    for(const x of [303,346])add([x,1,z],()=>site.gate>.5?'Open society gate':'Close society gate',
      (w,car)=>toast(site.toggle(car,site.local(w.x,w.z))),1.63)
  }
  add('temple','Ring temple bell',w=>audio.cue('bell',w),1.9,1.72)
  message('sakharam','Inspect scooter','Sakharam · Bhide’s scooter is locked',2)
  add('office','Knock on office door',w=>{audio.cue('knock',w);toast('Society office · the door opens as you approach')},1.7)
  message('office-desk','Check office desk','Society office · no pending messages')
  message('club-stairs','Check clubhouse directions','Climb the yellow stairs and turn right at the landing')
  message('gallery','Check gallery directions','The society notices are on the back wall')
  message('rules','Read society rules','Keep the gate clear and park in marked bays')
  message('suvichar','Read thought of the day','Little acts of kindness make good neighbours')
  message('clubhouse','Look around clubhouse','The veranda overlooks the courtyard')
  message('gada-foot','Check staircase','Gada residence · first floor')
  add('gada-door','Knock on door',w=>{audio.cue('knock',w);toast('No answer')})
  for(const id of ['a','b','c','d'])add(id,'Visit '+id.toUpperCase()+' Wing balcony',w=>{
    const b=site.layout.balconies.find(b=>b.group.startsWith(id.toUpperCase()))
    if(!b)return
    w.landing=savedPose(w)
    const [x,h,z]=b.stand,angle=Math.atan2(b.view[0],-b.view[2])-site.yaw
    Object.assign(w,site.world(x,z,h),{angle,yaw:angle,balcony:b})
    w.floor=w.y
    toast(b.group)
  },2)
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
  function target(w){
    if(!w.grounded||w.busy||w.board||w.balcony)return null
    ray.origin.set(w.x,w.y+1.46,w.z)
    ray.direction.set(Math.sin(w.yaw)*Math.cos(w.tilt),Math.sin(w.tilt),-Math.cos(w.yaw)*Math.cos(w.tilt))
    let best=null,score=Infinity
    function test(p){
      if(p.object&&!p.object.parent?.parent)return
      const d=Math.hypot(p.x-w.x,p.z-w.z)
      if(d>p.range||Math.abs(p.y-w.y)>1.4)return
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
  function prompt(w){
    if(w.busy)return w.busy.rest?'Stand up':''
    if(w.balcony)return 'Return downstairs'
    const label=target(w)?.label
    return typeof label==='function'?label():label||''
  }
  function use(w,car){
    if(w.board||w.busy&&!w.busy.rest)return
    if(w.balcony){
      if(w.landing){Object.assign(w,w.landing);w.floor=w.y;stop(w)}
      w.landing=w.balcony=null
      return
    }
    if(w.busy){
      if(w.busy.rest){
        const {before}=w.busy
        if(!control.clear(before.x,before.z,w,car))return toast('Wait for space to stand')
        w.busy.rest=false;w.busy.leaving=true
      }
      return
    }
    const p=target(w)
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
  function tick(w,dt,car){
    refresh-=dt
    if(refresh<=0){parkedNearby(w);control.setParked(parked);refresh=.35}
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
        if(w.balcony){w.handR=null;w.reach=0;w.busy=null;return true}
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
  return {tick,prompt,use}
}
