// The site fits the north footpath of Neem Colony's Local 01.
// Preserve the public graph. A private driveway has no moving traffic lanes.
import {societyFloor} from '../city/societyFloor.js'
const S=.03, edge=168, s=87
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
export function location(plan,layout){
  const p=plan.sample(edge,s,1,-5.1)
  const yaw=Math.PI/2-p.heading,cs=Math.cos(yaw),sn=Math.sin(yaw)
  const height=p.y+.11
  function world(x,z,h=1){
    const u=(x-353)*S,v=(z-1700)*S
    return {x:p.x+cs*u+sn*v,z:p.z-sn*u+cs*v,y:height+(h-1)*S}
  }
  function local(x,z){
    const a=x-p.x,b=z-p.z
    return {x:353+(cs*a-sn*b)/S,z:1700+(sn*a+cs*b)/S}
  }
  function overlaps(x,z,w=0,d=0,a=yaw){
    const r=local(x,z),c=Math.abs(Math.cos(a-yaw)),b=Math.abs(Math.sin(a-yaw))
    const dx=(w*c+d*b)/(.06),dz=(d*c+w*b)/(.06)
    return r.x+dx>-204&&r.x-dx<2320&&r.z+dz>170&&r.z-dz<1701
  }
  function driveway(x,z){
    const r=local(x,z)
    return r.x>200&&r.x<511&&r.z>=1699&&r.z<1800
  }
  const obstacles=layout.barriers.filter(b=>!b.id.startsWith('leaf-')).map(b=>b.rect)
  let gate=0,closing=false,door=0
  function blocked(x,z,r){
    if(x<(z>1700?226:250)+r||x>2105-r||z<185+r)return true
    if(z<1350&&x>466&&z>1085-r)return true
    if(z>=1350&&x>444-r&&z<1685)return true
    if(z>1685&&Math.abs(x-341)>121-r)return true
    for(const [l,t,u,v] of obstacles){
      if(x+r<l||x-r>u||z+r<t||z-r>v)continue
      if((clamp(x,l,u)-x)**2+(clamp(z,t,v)-z)**2<r*r)return true
    }
    return hitsGate(x,z,r)
  }
  function hitsGate(x,z,r){
    if(z>1350+r||z<1258-r)return false
    const a=1.2627963*(1-gate),d=353-Math.abs(x-353)-270,t=1345-z
    const b=clamp(d*Math.cos(a)+t*Math.sin(a),0,82)
    return (d-b*Math.cos(a))**2+(t-b*Math.sin(a))**2<(r+2)**2
  }
  function project(x,z,heading,old){
    if(Math.abs(x-p.x)>75||Math.abs(z-p.z)>65)return null
    const q=local(x,z)
    if(q.z>1782||q.z<170||(!old.inside&&(q.z<1698||Math.abs(q.x-341)>98)))return null
    const a=heading+yaw
    for(const t of [-24,0,24]){
      if(blocked(q.x+t*Math.sin(a),q.z-t*Math.cos(a),22))return null
    }
    const onRamp=clamp((1753.33-q.z)/53.33,0,1)
    return {...p,x,z,y:p.y+.11*onRamp,lateral:-5.1+(q.z-1700)*S,d:5.1,width:2.76,inside:true}
  }
  const center=world(1170,796)
  const poi=[
    ['Gokuldham Society',342,1400],['Abdul’s shop',330,1518],['Temple garden',348,449],
    ['C Wing',721,438],['B Wing',1436,463],['A Wing',1920,692],['D Wing',1820,962],
    ['Society office',680,976],['Clubhouse',1215,945],['Courtyard mosaic',1318,706]
  ].map(([name,x,z],i)=>({...p,...world(x,z),name,site:true,local:[x,z],id:'society-'+i}))
  function guide(pos,dest){
    const [x,z]=dest.local
    const route=[[330,1810],[330,1410],[353,1280],[353,x<460?z:630],[486,613],[x,632],[x,z]]
    const points=(x<460?z>1400?[route[0],[x,z]]:z>1320?[route[0],[x,z]]:route.slice(0,4):route).map(([u,v])=>world(u,v))
    if(!pos.inside)return points
    const a=local(pos.x,pos.z)
    if(a.x>=465&&x>460)return [pos,world(x,clamp(a.z,446,954)),dest]
    if(a.x>=465)return [pos,world(a.x,615),world(465,615),world(352,615),dest]
    if(x<460)return [pos,dest]
    return [pos,...points.slice(a.z>1420?1:a.z>1285?2:3)]
  }
  function animate(dt,car,walker){
    const a=local(car.x,car.z)
    if(gate<1&&(nearGate(a)||walker&&nearGate(walker)))closing=false
    gate=clamp(gate+(closing?dt:-dt)*.72,0,1)
    const near=walker&&Math.hypot(walker.x-673,walker.z-1136)<62
    door=clamp(door+(near?dt:-dt)*2,0,1)
  }
  function nearGate(a){return Math.abs(a.z-1313)<96&&Math.abs(a.x-353)<130}
  function toggle(car,walker){
    if(nearGate(local(car.x,car.z))||walker&&nearGate(walker))return 'Move clear of the gate'
    closing=!closing
    return closing?'Closing gate':'Opening gate'
  }
  function walk(w,keys,dt){
    w.angle+=dt*1.8*(Number(!!(keys.d||keys.arrowright))-Number(!!(keys.a||keys.arrowleft)))
    w.tilt=clamp(w.tilt+dt*((+!!keys.pageup)-(+!!keys.pagedown)),-1.25,1.18)
    const d=dt*(keys.shift?92:48)*(Number(!!(keys.w||keys.arrowup))-Number(!!(keys.s||keys.arrowdown)))
    for(const axis of ['x','z']){
      const n={...w}
      n[axis]+=d*(axis==='x'?Math.sin(w.angle):-Math.cos(w.angle))
      if(w.balcony){
        const {lo,hi}=w.balcony
        if(n.x>lo[0]+6&&n.x<hi[0]-6&&n.z>lo[2]+6&&n.z<hi[2]-6)w[axis]=n[axis]
        continue
      }
      const h=societyFloor(n.x,n.z,w.h)
      if(h<0||Math.abs(h-w.h)>11||n.z>1690||hitsGate(n.x,n.z,8))continue
      if(n.z>1355&&(n.x< -186||n.x>640))continue
      if(n.z>1670&&n.x>640)continue
      w[axis]=n[axis];w.h=h
    }
  }
  function balcony(w){
    if(!w.balcony)w.ground={...w}
    const i=w.balcony?layout.balconies.indexOf(w.balcony)+1:0,b=layout.balconies[i]
    if(!b){Object.assign(w,w.ground);delete w.balcony;delete w.ground;return 'Back downstairs'}
    const [x,h,z]=b.stand
    Object.assign(w,{x,h,z,balcony:b,angle:Math.atan2(b.view[0],-b.view[2]),tilt:-.19})
    return b.group+' · '+(i+1)+' / '+layout.balconies.length
  }
  return {world,local,overlaps,driveway,project,guide,animate,walk,balcony,toggle,layout,poi,center,yaw,height,
    get gate(){return gate},get door(){return door},blocked}
}
