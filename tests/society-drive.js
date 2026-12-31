// Exercise live steering and road contact at the normal fixed substep.
window.roadTest=()=>{
  const trace=[],keys=G.controls,site=G.site
  function position(){
    const p=G.state
    return {...site.local(p.x,p.z),a:p.heading+site.yaw,v:p.v}
  }
  function move(points,reverse=false,speed=1.8){
    const pts=[position(),...points.map(([x,z])=>({x,z}))]
    let i=1,stuck=0
    for(let n=0;n<6400;n++){
      const p=position(),end=pts.at(-1)
      const dist=Math.hypot(end.x-p.x,end.z-p.z)*.03
      if(dist<.44)break
      const reach=40
      while(i<pts.length-1&&Math.hypot(pts[i].x-p.x,pts[i].z-p.z)<reach)i++
      const aim=pts[i],yaw=Math.atan2(aim.x-p.x,p.z-aim.z)+(reverse?Math.PI:0)
      const error=Math.atan2(Math.sin(yaw-p.a),Math.cos(yaw-p.a))*(reverse?-1:1)
      const desired=Math.min(speed,Math.max(.27,(dist-.12)*2))
      keys.a=error<-.022;keys.d=error>.022
      keys.w=!reverse?p.v<desired:-p.v>desired+.08
      keys.s=reverse?-p.v<desired:p.v>desired+.08
      G.update(1/45)
      if(n%45===0)trace.push([Math.round(p.x),Math.round(p.z),Math.round(p.a*57.3),p.v.toFixed(2)])
      if(Math.abs(p.v)<.1)stuck++;else stuck=0
      if(stuck>24||n===6399){throw new Error(JSON.stringify({aim,p,trace:trace.slice(72,86)}))}
    }
    keys.w=keys.a=keys.s=keys.d=false
    for(let i=0;i<42;i++)G.update(1/45)
    return position()
  }
  const entry=[[100,1827],[155,1827],[197,1822],[240,1806],[286,1776],[316,1732],[330,1682],[330,1590],[330,1500],[330,1410],[348,1320],[353,1220],[353,1070],[353,925],[353,810],[353,752],[362,694],[389,647],[430,608],[482,586],[537,582],[617,582],[725,582],[960,582],[1160,582],[1320,582]]
  G.place(G.plan.sample(168,75,1,-1.3))
  const entered=move(entry)
  const exit=move([...entry].reverse().concat([[20,1827],[-123,1827]]),true,1.38)
  return {entered,exit,trace}
}

// Park by a doorway. Steer the walker using real inputs and the surveyed
// floor queries. A discontinuity in a tread or jamb stalls the walk.
window.onFoot=(x,z,points)=>{
  if(!G.enterSite(x,z))throw Error('Parking bay blocked')
  key('t')
  const w=G.walker,k=G.controls
  if(!w)throw Error('No space to dismount')
  const trace=[]
  for(const [u,v] of points){
    for(let i=0;i<680;i++){
      if(Math.hypot(w.x-u,w.z-v)<1.6)break
      if(i===679)throw Error(JSON.stringify({u,v,w}))
      const a=Math.atan2(u-w.x,w.z-v)-w.angle
      const turn=Math.atan2(Math.sin(a),Math.cos(a))
      k.a=turn<-.023;k.d=turn>.023;k.w=!k.a&&!k.d
      tick(1)
    }
    k.a=k.d=k.w=false
    trace.push({x:w.x,z:w.z,h:w.h})
  }
  key('t')
  return trace
}
