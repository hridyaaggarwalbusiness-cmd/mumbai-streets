import {tangent} from './network.js';
export function atlas(plan){
 const css=document.createElement('style');
 css.textContent=`
 #mini{position:absolute;bottom:calc(4vh + 76px);left:2vw;width:160px;height:160px;border:2px solid #e8dfc89c;border-radius:50%;background:#15292b;box-shadow:0 4px 22px #0715147a;pointer-events:auto;cursor:pointer}
 #navigation{position:fixed;inset:0;z-index:6;background:#091b20e8;display:flex;align-items:center;justify-content:center;gap:2vw;backdrop-filter:blur(9px)}
 #navigation[hidden],#mini[hidden]{display:none}
 #chart{height:min(89vh,65vw);width:min(89vh,65vw);border:1px solid #68807a;border-radius:16px;cursor:crosshair}
 #navigation main{width:26vw;max-width:335px;max-height:91vh;overflow:auto}
 #navigation h1{font:italic bold 32px Georgia;margin:6px 0 14px}
 #navigation button{color:#f4efdb;background:#304445;border:1px solid #57716a;padding:9px;text-align:left;border-radius:6px;font:bold 13px Arial;cursor:pointer;margin-bottom:4px;width:100%}
 #navigation button b{color:#ffbd62;margin-right:9px}
 #navigation button:hover,#navigation button.active{background:#216c65}
 #navigation p{color:#ccdbcf;font:13px/1.4 Arial}
 #hud .brand small{color:#f3c376}
 #hud .drive{min-width:185px}
 #hud #track{display:none}
 #hud .drive #dist{letter-spacing:.05em}
 #perf{position:absolute;left:2vw;top:37vh;color:#c0ffd8;background:#061719df;padding:11px;z-index:5;font:12px/1.45 monospace}
 @media (max-height:660px),(max-width:900px){#mini{width:112px;height:112px}#navigation button{padding:6px}}
 body:has(#shiftUI[data-view="2"]) #mini{bottom:10vh;width:108px;height:108px}
 `;document.head.append(css);
 const mini=document.createElement('canvas');mini.id='mini'; mini.width=mini.height=400;
 document.querySelector('#hud').append(mini);
 const dialog=document.createElement('section');dialog.id='navigation';dialog.hidden=true;document.body.append(dialog);
 dialog.innerHTML='<canvas id="chart" width="1600" height="1600"></canvas><main><small>GULMOHAR GULLY &nbsp; / &nbsp; 5 × 5 KM</small><h1>City map</h1><p id="navtip"></p><button id="visitSite"><b>↗</b> Visit Gokuldham Society</button><details><summary style="cursor:pointer;margin:8px 0 12px">Route to a society landmark</summary><div id="gokulStops"></div></details><article></article><button id="clear">Clear waypoint</button><button id="exitMap">G &nbsp; Return to road</button></main>';
 const chart=dialog.querySelector('canvas'),tip=dialog.querySelector('#navtip');
 const base=document.createElement('canvas');base.width=base.height=2800;
 const c=base.getContext('2d');c.scale(.56,.56);c.translate(2500,2500);c.fillStyle='#2d4140';c.fillRect(-2500,-2500,5000,5000);
 function path(c,points){
   c.beginPath();for(const pt of points)c.lineTo(pt.x??pt[0],pt.z??pt[1]);
 }
 for(const [key,color]of [['parks','#395b43'],['water','#153340']]){
   c.fillStyle=color;for(const b of plan.source.TERRAIN[key]){path(c,b.outer);c.fill()}
 }
 c.lineJoin=c.lineCap='round';c.strokeStyle='#141e22';c.lineWidth=12;path(c,plan.source.ROADS.railway);c.stroke();
 for(const e of plan.edges){
   path(c,e.points);c.strokeStyle=e.elevated?'#d6ab72':e.width<10?'#728783':'#a5b2a6';c.lineWidth=Math.max(6,e.width*.64);c.stroke();
 }
 let target=null,last,ride,trip,update;
 const api={get open(){return !dialog.hidden},get target(){return target},instruction:'Follow the gold route',toggle,draw,select};
 mini.onclick=()=>toggle();
 function toggle(){dialog.hidden=!dialog.hidden;if(!dialog.hidden)paint(true);update?.()}
 function select(stop){
   if(ride)return;
   target=stop;paint(true);update?.();
 }
 const site=plan.society;
 const destinations=site.poi;
 for(const place of destinations){
   const btn=document.createElement('button');btn.textContent=place.name;
   btn.onclick=()=>{select(place);toggle()};
   dialog.querySelector('#gokulStops').append(btn);
 }
 dialog.querySelector('#visitSite').onclick=()=>{toggle();api.visit?.()};
 for(const [a,b] of [[[353,1800],[353,178]],[[353,600],[2030,600]],[[2030,600],[2030,1030]]]){
   path(c,[site.world(...a),site.world(...b)]);c.strokeStyle='#c9ae76';c.lineWidth=5;c.stroke()
 }
 for(const t of plan.stops.filter(t=>t.landmark)){
   const b=document.createElement('button');b.innerHTML='<b>'+String(t.landmark).padStart(2,'0')+'</b> '+t.name;
   b.onclick=()=>select(t);dialog.querySelector('article').append(b)
 }
 dialog.querySelector('#clear').onclick=()=>select(null);dialog.querySelector('#exitMap').onclick=toggle;
 chart.onclick=e=>{
   const x=e.offsetX/chart.clientWidth*5000-2500,z=e.offsetY/chart.clientHeight*5000-2500;
   const d=t=>Math.hypot(t.x-x,t.z-z);
   select([...plan.stops,...destinations].reduce((a,b)=>d(a)<d(b)?a:b))
 };
 function paint(full){
   if(!last)return;
   const dest=ride||target;
   trip=dest?plan.route(last,dest):null;
   const ctx=(full?chart:mini).getContext('2d'),scale=full?.32:1.06,w=full?1600:400;
   ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#153340';ctx.fillRect(0,0,w,w);
   ctx.translate(w/2,w/2);ctx.scale(scale,scale);
   if(!full){ctx.rotate(-last.heading);ctx.translate(-last.x,-last.z)}
   ctx.drawImage(base,-2500,-2500,5000,5000);
   ctx.lineJoin=ctx.lineCap='round';
   if(trip){
     for(const l of trip.legs){
       const mid=plan.edges[l.edge].points.filter(p=>(p.s-l.s)*(p.s-l.t)<0);
       if(l.dir<0)mid.reverse();path(ctx,[plan.sample(l.edge,l.s),...mid,plan.sample(l.edge,l.t)]);
       ctx.strokeStyle='#ffc65a';ctx.lineWidth=full?22:9;ctx.stroke();
     }
     const [a,b]=trip.legs;
     if(a){
       const begin=plan.sample(a.edge,a.s,a.dir);
       let text='Keep straight';
       if(Math.cos(begin.heading-last.heading)<-.2)text='Turn around';
       else if(b){
         const now=plan.sample(a.edge,a.t,a.dir),next=plan.sample(b.edge,b.s,b.dir),dif=next.heading-now.heading;
         text=(Math.cos(dif)>.86?'Continue':Math.sin(dif)>0?'Turn right':'Turn left')+' in '+Math.ceil(Math.abs(a.s-a.t))+' m';
       }else text='Stop on the left';
       api.instruction=text;
     }
   }
   if(dest?.site){
     const steps=site.guide(last,dest)
     if(!last.inside)steps.unshift(plan.sample(dest.edge,dest.s))
     path(ctx,steps);ctx.strokeStyle='#ffc65a';ctx.lineWidth=full?22:6;ctx.stroke()
     if(last.inside)trip.length=0
     for(let j=1;j<steps.length;j++)trip.length+=Math.hypot(steps[j].x-steps[j-1].x,steps[j].z-steps[j-1].z)
     if(Math.hypot(last.x-dest.x,last.z-dest.z)<4)trip.length=0
     api.instruction=last.inside?dest.name+' · '+Math.ceil(trip.length)+' m':trip.length<75?'Enter the society gate':api.instruction
   }
   if(dest?.parked){
     const gap=Math.hypot(last.x-dest.x,last.z-dest.z)
     if(last.inside||gap<65){
       path(ctx,[last,dest]);ctx.strokeStyle='#ffce7f';ctx.lineWidth=full?15:4;ctx.stroke()
       api.instruction='Parked auto · '+Math.ceil(gap)+' m';trip.length=gap
     }
     ctx.beginPath();ctx.arc(dest.x,dest.z,full?24:10,0,2*Math.PI);ctx.fillStyle='#ffbf49';ctx.fill()
   }
   const main=destinations[0]
   ctx.beginPath();ctx.arc(main.x,main.z,full?19:7,0,Math.PI*2);ctx.fillStyle='#ffd896';ctx.fill()
   if(full){ctx.font='bold 39px Arial';ctx.textAlign='right';ctx.strokeStyle='#172526';ctx.lineWidth=11;ctx.strokeText('Gokuldham',main.x-28,main.z-24);ctx.fillText('Gokuldham',main.x-28,main.z-24)}
   for(const t of dest?.site?[...plan.stops,dest]:plan.stops){
     if(!full&&t!==dest&&t.category!=='fuel')continue;
     ctx.beginPath();ctx.arc(t.x,t.z,t===dest?(full?32:13):t.landmark?17:full?5:7,0,Math.PI*2);ctx.fillStyle=t===dest?'#ffb244':t.category==='fuel'?'#61ecc6':'#e4e9d8';ctx.fill();
     if(full&&t.landmark){ctx.font='bold 47px Arial';ctx.textAlign='center';ctx.strokeStyle='#172526';ctx.lineWidth=10;ctx.strokeText(t.name,t.x,t.z-45);ctx.fillText(t.name,t.x,t.z-45)}
   }
   ctx.translate(last.x,last.z);ctx.rotate(last.heading);if(full)ctx.scale(3.6,3.6);
   path(ctx,[[0,-21],[14,16],[0,10],[-14,16],[0,-21]]);ctx.strokeStyle='#143137';ctx.lineWidth=6;ctx.stroke();ctx.fillStyle='#90ffe1';ctx.fill();
   if(full){
     tip.textContent=dest?dest.name+' · '+Math.round(trip.length)+' m'+(ride?' · Passenger aboard':''):'Choose a district or click a stop. Green dots mark CNG stations.';
     dialog.querySelectorAll('article button').forEach((b,i)=>b.classList.toggle('active',dest?.landmark===i+1))
   }
 }
 function draw(p,S,refresh){
   last=p;ride=S.ride&&!S.ride.cancelled?S.ride.to:null;update=refresh;
   mini.hidden=!S.hud||S.panel||S.view===3&&!!S.ride;paint(false);
   if(!dialog.hidden)paint(true);
   if(!ride&&target&&trip?.length<(target.parked?1.72:5)){S.toast('Reached '+target.name);target=null}
   return trip
 }
 return api
}
