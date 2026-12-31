import {metres,mix,offset,pathWidth,section} from './alignment.js';
import {solid,tube} from './batch.js';

const up=(p,y)=>({...p,y:p.y+y});
const shade=0xfdfbfa;
const kerb=.15;

function walk(tile,a,b,side,width,distance,raised,drive=false){
  const drop=(p,y)=>drive?y*Math.max(0,Math.min(1,(4.4-Math.abs(p.s-87))/.8)):0;
  const outerA=offset(a,side*width,kerb-drop(a,.04)),outerB=offset(b,side*width,kerb-drop(b,.04));
  const A=up(a,kerb-drop(a,.147)),B=up(b,kerb-drop(b,.147));
  const paver=tile.get(1),stone=tile.get(2),step=metres(a,b);
  const end=a.s==null?distance+step:b.s;
  // Use consistent tile coordinates at the endpoints even on curved paths.
  if(side*(a.nz*(b.x-a.x)-a.nx*(b.z-a.z))>0)paver.quad(A,outerA,outerB,B,0xf5eada,0,distance/2.8,width/2.8,(end-distance)/2.8);
  else paver.quad(outerA,A,B,outerB,0xefe9df,0,distance/2.8,width/2.8,(end-distance)/2.8);
  stone.quad(up(a,-.035),A,B,up(b,-.035),0x6d645b);
  stone.quad(outerA,up(outerA,-.53),up(outerB,-.53),outerB,0x72655c);
  if(raised){
    // Inward-sloping concrete safety parapet, coping and metal upper rail.
    stone.strip(a,b,side*.09,.14,side*.27,.74,0xb09f86);
    stone.strip(a,b,side*.27,.74,side*.54,.74,0xd4c6b0);
    stone.strip(a,b,side*.54,.74,side*.54,.10,0x887d70);
    stone.strip(a,b,side*.34,.92,side*.34,1.03,0x645c57);
    stone.strip(a,b,side*.34,1.03,side*.51,1.03,0xa7a8a3);
  }
}

function under(tile,a,b,c,d,depth=1.55){
  const m=tile.get(2);
  m.quad(a,d,up(d,-depth),up(a,-depth),0xa59482);
  m.quad(b,c,up(c,-depth),up(b,-depth),0xa59482);
  m.quad(up(a,-depth),up(d,-depth),up(c,-depth),up(b,-depth),0x867969);
}

export function ribbon(tile,edge,a,b) {
  const w=edge.width/2,path=pathWidth(edge);
  const corners=[offset(a,-w),offset(a,w),offset(b,w),offset(b,-w)];
  tile.get(0).quad(...corners,edge.width<6?0xe7d9c8:shade);
  for(const s of [-1,1]){
    walk(tile,{...a,...offset(a,s*w)},{...b,...offset(b,s*w)},s,path,a.s,edge.elevated,edge.id===168&&s<0);
  }
  if(edge.elevated){
    const u=w+path-.08;
    under(tile,offset(a,-u),offset(a,u),offset(b,u),offset(b,-u));
    for(const side of [-1,1]){
      const m=tile.get(2);
      m.strip(a,b,side*(u-.36),-.58,side*(u-.36),-1.84,0x9a8878);
      m.strip(a,b,side*(u-.36),-1.84,side*(u-1.32),-1.84,0xb39f84);
    }
  }
}

function at(a,s=a.trim){
  const p=a.outward(s);
  return {...p,s};
}
function shoulder(a,side,s=a.trim){
  const p=at(a,s);
  return {...p,...offset(p,side*a.w)};
}

// A wide branching segment follows the two measured outer edges. No
// interior curbs, columns or duplicated coplanar surfaces in the merge.
function merge(tile,fork){
  const {left:l,right:r,start}=fork;
  const n=Math.max(1,Math.ceil((l.trim-start)/5));
  function outer(side,s) {
    const p=shoulder(l,side,s),q=shoulder(r,side,s);
    return ((p.x-q.x)*p.nx+(p.z-q.z)*p.nz)*side>0?p:q;
  }
  let a=outer(-1,start),b=outer(1,start);
  const gate={a,b};
  for(let i=1;i<=n;i++){
    const s=mix(start,l.trim,i/n),c=outer(1,s),d=outer(-1,s);
    if(i===n){
      const innerL=shoulder(l,1),innerR=shoulder(r,-1);
      const centre=section(a,b,.5);
      for(const [u,v] of [[b,c],[c,innerR],[innerR,innerL],[innerL,d],[d,a]]){
        tile.get(0).triangle(centre,u,v,shade);
      }
      const median=section(innerL,innerR,.5);
      if(metres(innerL,innerR)>1.5){
        tube(tile.get(2),offset(median,0,.02),offset(median,0,.75),.122,0x282724,8);
        tube(tile.get(2),offset(median,0,.36),offset(median,0,.63),.128,0xffb821,8);
      }
    }else tile.get(0).quad(a,b,c,d,shade);
    const raised=l.edge.elevated&&r.edge.elevated;
    walk(tile,a,d,-1,pathWidth(l.edge),a.s,raised);
    walk(tile,b,c,1,pathWidth(r.edge),b.s,raised);
    if(raised)under(tile,a,b,c,d);
    if(n>4){
      const paint=tile.get(3);
      paint.strip(a,d,.43,.009,.54,.009,0xbfbba9);
      paint.strip(b,c,-.54,.009,-.43,.009,0xbfbba9);
      const trunk=l.w>r.w?l:r;
      const u=at(trunk,mix(start,l.trim,(i-1)/n)),v=at(trunk,s);
      if(trunk.w>=7.5) for(const side of [-1,1]){
        paint.strip(u,v,side*.08,.009,side*.19,.009,0xd7b46b);
        if(i%2===0)paint.strip(u,v,side*(trunk.w*.5),.009,side*(trunk.w*.5+.12),.009,0xc6c5bb);
      }
    }
    a=d;b=c;
  }
  return gate;
}

function gap(tile,node,arm,next,p,q,angle){
  const d=metres(p,q);
  if(d<.015)return;
  const elevated=node.y>4;
  const radius=angle>Math.PI*.90?0:Math.min(.27,2.6/d);
  const m={x:mix((p.x+q.x)/2,node.x,radius),z:mix((p.z+q.z)/2,node.z,radius)};
  // The outer normals at the two curbs meet at the tangent points.
  const last={...q,nx:-q.nx,nz:-q.nz};
  const steps=Math.max(2,Math.ceil(d/2));
  let prev={...p,s:undefined},len=0;
  for(let i=1;i<=steps;i++){
    const t=i/steps,nt=1-t;
    const endpoint={...section(p,last,t),s:undefined,
      x:nt*nt*p.x+2*t*nt*m.x+t*t*q.x,z:nt*nt*p.z+2*t*nt*m.z+t*t*q.z};
    tile.get(0).triangle(node,endpoint,prev,shade);
    const width=mix(pathWidth(arm.edge),pathWidth(next.edge),t);
    walk(tile,prev,endpoint,1,width,len,elevated);
    if(elevated){
      tile.get(2).triangle(up(node,-1.55),up(endpoint,-1.55),up(prev,-1.55),0x756c63);
      tile.get(2).quad(prev,endpoint,up(endpoint,-1.55),up(prev,-1.55),0xa49179);
    }
    len+=metres(prev,endpoint);prev=endpoint;
  }
}

function turnaround(tile,node,a,r){
  const n=a.outward(0),angle=Math.atan2(a.w,a.trim);
  let p=shoulder(a,1),len=0;
  for(let i=0;i<=30;i++){
    const t=angle+(2*Math.PI-2*angle)*i/30;
    const nx=n.nz*Math.cos(t)+n.nx*Math.sin(t),nz=-n.nx*Math.cos(t)+n.nz*Math.sin(t);
    const q={x:node.x+nx*r,y:node.y,z:node.z+nz*r,nx,nz};
    if(i){
      tile.get(0).triangle(node,q,p,shade);
      walk(tile,p,q,1,1.25,len,false);
      if(i%2===0){
        tube(tile.get(2),offset(q,.33,.15),offset(q,.33,.9),.1,0x302e2d);
        tube(tile.get(2),offset(q,.33,.68),offset(q,.33,.79),.106,0xf8c951);
      }
      len+=metres(p,q);
    }
    p=q;
  }
  tile.get(0).triangle(node,shoulder(a,1),shoulder(a,-1),shade);
  const c=offset(n,0,0,-r-.28),face={...n,...c};
  for(let j=-3;j<=3;j++){
    solid(tile.get(2),face,j*.78,.68,0,.74,.71,.13,j%2?0xf8af31:0x292a2b);
  }
  for (const j of [-2,2])solid(tile.get(2),face,j,.22,0,.08,.54,.08,0x33302e);
}

export function junction(tile,{arms,node,r}){
  if(r)return turnaround(tile,node,arms[0],r);
  const gates=[];
  for(const a of arms){
    if(a.fork?.right===a)continue;
    const gate=a.fork?merge(tile,a.fork):{a:shoulder(a,-1),b:shoulder(a,1)};
    gates.push({...gate,left:a,right:a.fork?.right||a});
  }
  for(let i=0;i<gates.length;i++){
    const g=gates[i],next=gates[(i+1)%gates.length];
    tile.get(0).triangle(node,g.b,g.a,shade);
    if(node.y>4)tile.get(2).triangle(up(node,-1.55),up(g.b,-1.55),up(g.a,-1.55),0x756c63);
    const angle=(next.left.angle-g.right.angle+Math.PI*2)%(Math.PI*2);
    gap(tile,node,g.right,next.left,g.b,next.a,angle);
  }
}
