import {Vector3} from 'three'
const blend=(a,b,t)=>a+(b-a)*t
const shortest=a=>Math.atan2(Math.sin(a),Math.cos(a))
function ease(t,a=0,b=1){t=Math.min(1,Math.max(0,(t-a)/(b-a)));return t*t*(3-2*t)}
export const point=(car,right,front,height=0,out={})=>{
  const c=Math.cos(car.heading),s=Math.sin(car.heading)
  out.x=car.x+c*right+s*front
  out.z=car.z+s*right-c*front
  out.y=car.y+height
  return out
}
export function pose(x,y,z,angle){
  return {x,y,z,angle,yaw:angle,tilt:-.12,speed:0,vy:0,turn:0,forward:0,right:0,grounded:true,
    crouch:0,seat:0,drive:0,reach:0,handL:null,handR:null,footL:null,footR:null}
}
export function boarding(control){
  const hands=[new Vector3(),new Vector3()],feet=[new Vector3(),new Vector3()]
  function controls(w,car){
    const a=(car.turn||0)*.29
    for(const [i,k] of [[0,-1],[1,1]]){
      point(car,k*.278*Math.cos(a),.608-k*.28*Math.sin(a),1.016,hands[i])
      point(car,k*.164,.551,.405,feet[i])
    }
    w.handL=hands[0];w.handR=hands[1];w.footL=feet[0];w.footR=feet[1]
  }
  function ride(w,car){
    point(car,0,.145,.189,w)
    w.angle=car.heading;w.seat=w.drive=1;w.crouch=0
    controls(w,car)
  }
  function door(car,w){
    const c=Math.cos(car.heading),s=Math.sin(car.heading)
    const side=w&&((w.x-car.x)*c+(w.z-car.z)*s)>0?1:-1
    for(const sign of [side,-side]){
      const end=point(car,1.14*sign,.376)
      const test=w||pose(end.x,end.y,end.z,car.heading)
      const h=control.ground(end.x,end.z,test)
      if(h==null||Math.abs(car.y-h)>.34||!control.clear(end.x,end.z,test,car))continue
      end.y=h
      if(w){
        if(Math.hypot(w.x-end.x,w.z-end.z)>1.68||Math.abs(w.y-end.y)>.45)continue
        let clear=true
        for(let i=1;i<8;i++){
          if(!control.clear(blend(w.x,end.x,i/8),blend(w.z,end.z,i/8),test,car)){clear=false;break}
        }
        if(!clear)continue
      }
      return {end,sign}
    }
    return null
  }
  function start(car,w,option){
    const {sign,end}=option,enter=!!w
    const target=w||pose(car.x,car.y,car.z,car.heading)
    if(!w)ride(target,car)
    const before={x:target.x,y:target.y,z:target.z,angle:target.angle}
    const approach=enter?Math.hypot(before.x-end.x,before.z-end.z):0
    target.board={before,end,sign,enter,age:0,lead:enter?.22+approach*.84:0,approach}
    target.vx=target.vz=target.vy=target.turn=target.speed=target.crouch=0
    return target
  }
  function advance(w,car,dt){
    const b=w.board,{before,end,enter,lead,approach,sign}=b
    b.age+=dt
    if(b.age<lead){
      const a=ease(b.age/lead),x=w.x,z=w.z
      w.x=blend(before.x,end.x,a);w.y=blend(before.y,end.y,a);w.z=blend(before.z,end.z,a)
      const h=approach>.12?Math.atan2(end.x-before.x,before.z-end.z):car.heading
      w.angle=before.angle+shortest(h-before.angle)*ease(b.age,0,.24)
      w.speed=dt>0?Math.hypot(w.x-x,w.z-z)/dt:0;w.forward=1;w.right=0
      b.aligned=w.angle
      return false
    }
    const t=Math.min(1,(b.age-lead)/1.86),u=enter?t:1-t
    const step=ease(u,.17,.72),lower=ease(u,.53,.93),pivot=ease(u,.05,.37)
    const yaw=b.aligned??before.angle
    const inward=car.heading-sign*1.2
    w.angle=car.heading+shortest(yaw-car.heading)*(1-pivot)+shortest(inward-car.heading)*pivot*(1-ease(u,.36,.84))
    point(car,sign*(1.14-step*.87-.27*lower),.376+.055*Math.sin(Math.PI*u)-.231*lower,0,w)
    w.y=blend(end.y,car.y+.189,step)
    w.crouch=Math.sin(Math.PI*ease(u,.1,.91))*.89
    w.seat=lower;w.drive=ease(u,.33,.94)
    w.speed=w.forward=w.right=0
    controls(w,car)
    const arm=sign<0?'handR':'handL'
    // Transfer the grip from the frame to the handlebar while settling in.
    const brace=1-ease(u,.49,.74)
    if(brace)w[arm].lerp(point(car,sign*.40,.67,1.13),brace)
    w.reach=ease(u,.13,.42)*brace
    if(u<.13)w.handL=w.handR=null
    for(let i=0;i<2;i++){
      const k=i?1:-1,f=feet[i],v=k===sign?ease(u,.44,.88):ease(u,.16,.57)
      point(car,blend(sign*1.14+k*.12,k*.164,v),blend(.376,.551,v),
          blend(end.y-car.y,.405,v)+Math.sin(v*Math.PI)*.14,f)
    }
    if(t<1)return false
    delete w.board
    if(enter)return true
    Object.assign(w,pose(end.x,end.y,end.z,car.heading))
    return false
  }
  return {advance,start,ride,door}
}
