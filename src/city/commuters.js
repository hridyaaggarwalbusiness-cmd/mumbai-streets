import {distance,offset} from './network.js'
// Pool nearby road users. Their lifetimes depend on proximity, never the active camera.
export function commuters(plan,cars,peds,birds,cow,green){
 let seed=835533;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const size=u=>u.n===0?5.1:u.n===1?3.8:1;
 const width=u=>u.n<2?1.18:.37;
 function pose(u){
    const e=plan.edges[u.edge];
    // Ease out of the lane offset before changing edges. A turn between
    // two orthogonal streets otherwise teleports a bus across the junction.
    const toEnd=u.dir>0?e.length-u.s:u.s;
    const lane=e.width*(e.width>13?.31:.225);
    const lead=Math.max(6,lane*2.5);
    // Keep opposing lanes distinct at the stop line. Collapsing both
    // offsets to zero produced face-to-face queues on curved streets.
    const scale=.78+.22*Math.min(1,Math.min(u.s,e.length-u.s)/lead);
    const point=plan.sample(u.edge,u.s,u.dir,-lane*scale);
    if(u.previous&&e.length-toEnd<lead){
      const turn=point.heading-u.previous.heading;
      point.heading-=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-(e.length-toEnd)/lead);
    }
    return point;
 }
 let current=-1,street=[],near=[];
 function step(p,player,dt,time){
  if(p.edge!==current){
    current=p.edge;
    const thisEdge=plan.edges[p.edge];
    street=[...new Set([p.edge,...plan.nodes[thisEdge.a].edges,...plan.nodes[thisEdge.b].edges])];
    near=street.map(id=>plan.edges[id]);
  }
  for(const [i,u] of cars.entries()){
    if(!u.active||distance(u.g.position,player)>175){
      u.g.visible=u.active=u.inRange=false;
      let e=near[Math.floor(rand()*near.length)];
      if(i<4)e=near[0];
      if(e.width<6&&u.n<2||e.width<8&&u.n===0)continue;
      const s=e.id===p.edge?p.s+(rand()>.35?1:-1)*(25+rand()*124):rand()*e.length;
      if(s<12||s>e.length-12)continue;
      u.previous=null;u.edge=e.id;u.dir=rand()<.5?-1:1;u.s=s;
      const a=pose(u),d=distance(a,player);
      if(d>145||d<(time<1?16:56)||cars.some(v=>v.active&&distance(a,v.g.position)<14))continue;
      u.speed=u.n<2?6:8;u.active=true;
    }
    let e=plan.edges[u.edge];
    const next=plan.nodes[u.dir>0?e.b:e.a],end=u.dir>0?e.length-u.s:u.s;
    const pt=pose(u);
    let gap=100;
    if(next.signal&&!green(pt.heading,time)&&end>size(u)+6)gap=end-size(u)-e.width*.55-3;
    function avoid(q,length,w){
      const dx=q.x-pt.x,dz=q.z-pt.z,c=Math.cos(pt.heading),s=Math.sin(pt.heading),forward=dx*s-dz*c;
      if(Math.abs(pt.y-q.y)<2&&forward>0&&Math.abs(dx*c+dz*s)<width(u)+w+.23)
        gap=Math.min(gap,forward-size(u)-length-1.4);
    }
    avoid(player,1.45,.75);
    for(const v of cars)if(v!==u&&v.active)avoid(v.g.position,size(v),width(v));
    u.speed+=Math.min(dt*2.65,Math.max(-dt*8,Math.min(e.width<6?3.8:u.n<2?8:10,Math.max(0,gap))-u.speed));
    u.s+=u.dir*dt*u.speed;
    if(u.s>e.length||u.s<0){
      const choices=next.edges.filter(j=>j!==e.id&&(u.n>=2||plan.edges[j].width>=8));
      const target=choices.find(j=>plan.edges[j].name===e.name&&rand()<.75)??choices[Math.floor(rand()*choices.length)]??e.id;
      u.previous=pt;e=plan.edges[target];u.edge=e.id;u.dir=e.a===next.id?1:-1;u.s=u.dir>0?0:e.length;
    }
    const a=pose(u);
    u.g.position.set(a.x,a.y,a.z);u.g.rotation.set(Math.atan(a.grade),-a.heading,0,'YXZ');
    u.inRange=distance(a,player)<125;
  }
 }
 function proximity(x,z,y,h){
   const c=Math.cos(h),s=Math.sin(h);
   const status={gap:Infinity,hit:false,blocked:false,danger:false,door:false};
   for(const u of cars){
     const p=u.g.position;
     if(!u.inRange||Math.abs(y-p.y)>1.9)continue;
     const dx=p.x-x,dz=p.z-z,across=dx*c+dz*s,ahead=dx*s-dz*c;
     const dh=h+u.g.rotation.y;
     const long=size(u)*Math.abs(Math.cos(dh))+width(u)*Math.abs(Math.sin(dh));
     const side=width(u)*Math.abs(Math.cos(dh))+size(u)*Math.abs(Math.sin(dh));
     // Test the axes of both oriented bodies so a turning vehicle's
     // empty bounding-box corners do not count as physical impacts.
     if(Math.abs(across)<side+.66&&Math.abs(ahead)<long+1.22){
       const ca=Math.cos(dh),sa=Math.sin(dh);
       if(Math.abs(across*ca+ahead*sa)<width(u)+.66*Math.abs(ca)+1.22*Math.abs(sa)
         &&Math.abs(ahead*ca-across*sa)<size(u)+1.22*Math.abs(ca)+.66*Math.abs(sa))status.hit=true;
     }
     if(ahead>0&&Math.abs(across)<side+.7)status.gap=Math.min(status.gap,ahead-long-1.22);
     if(Math.abs(across)<side+1&&ahead>0&&ahead<long+8)status.blocked=true;
     if(Math.abs(across)<side+1&&Math.abs(ahead)<long+2)status.danger=true;
     if(across<0&&across>-side-2.2&&Math.abs(ahead)<long+1.2)status.door=true;
   }
   return status
 }
 function draw(p,player,time,weather,quality,sideSign){
   for(const u of cars)u.g.visible=u.inRange&&!(sideSign&&distance(u.g.position,player)<4.4);
   for(const [i,u] of peds.entries()){
     if(i>16+quality*6){u.g.visible=false;continue}
     if(!u.active||distance(u.g.position,player)>84){
       u.g.visible=u.active=false;
       const e=near[Math.floor(rand()*Math.min(near.length,2))]||plan.edges[p.edge];
       if(e.elevated||e.kind==='tunnel')continue;
       const at=e.id===p.edge?p.s+rand()*130-65:rand()*e.length;
       if(at<15||at>e.length-15)continue;
       const q=plan.sample(e.id,at);
       if(distance(q,player)>75)continue;
       u.edge=e.id;u.home=at;u.start=time;u.dir=rand()<.5?-1:1;u.side=i%2?1:-1;u.active=true;
     }
     const e=plan.edges[u.edge],phase=(time-u.start)*(i%3?1:.15);
     const at=u.home+u.dir*11*Math.sin(phase/11);
     const q=plan.sample(u.edge,at,1,u.side*(e.width/2+(e.width<5?.52:1.13)));
     u.g.position.set(q.x,2.15,q.z);u.g.rotation.y=-q.heading+(u.dir*Math.cos(phase/11)>0?Math.PI:0);
     u.g.visible=distance(q,player)<48;
     if(u.g.visible&&(u.last==null||time-u.last>.06)){u.g.userData.walk(phase*5+i);u.last=time}
   }
   const home=plan.sample(168,211,1,4.4);
   cow.position.set(home.x,2.15,home.z);cow.visible=weather!==9&&distance(player,home)<60;
   for(const [i,b]of birds.entries()){
     const q=plan.sample(168,187+i*1.06,1,.2+(i*1.62)%2.5),d=distance(q,player);
     b.visible=d<38&&weather!==9;
     if(!b.visible)continue;
     const lift=Math.max(0,8-d);b.scale.setScalar(.69);
     b.position.set(q.x+lift*(.68+.13*i),2.04+lift*(.36+.082*i),q.z+(i%2?1:-1)*lift*.9);
     b.userData.flap(lift?Math.sin(time*31+i):null);
   }
 }
 return {step,draw,proximity,reset(){cars.forEach(u=>u.inRange=u.active=false);peds.forEach(u=>u.active=false);current=-1}};
}
