import {offset} from './alignment.js';
import {solid,tube} from './batch.js';

// Keep foundations clear of every lower carriageway and the train deck.
// A missing support between two ordinary bays becomes a double span.
export function pierSites(plan){
  const rail=plan.source?.ROADS.railway||[];
  const grid=new Map(),key=(x,z)=>Math.floor(x/64)*1000+Math.floor(z/64);
  function add(a,b,pad,id) {
    for(let i=Math.floor((Math.min(a.x,b.x)-pad)/64);i<=Math.floor((Math.max(a.x,b.x)+pad)/64);i++){
      for(let j=Math.floor((Math.min(a.z,b.z)-pad)/64);j<=Math.floor((Math.max(a.z,b.z)+pad)/64);j++){
        const k=i*1000+j;
        if(!grid.has(k))grid.set(k,[]);
        grid.get(k).push({a,b,pad,id});
      }
    }
  }
  for(let i=1;i<rail.length;i++){
    const [x,z]=rail[i-1],[X,Z]=rail[i];
    add({x,z},{x:X,z:Z},13,-1);
  }
  for(const e of plan.edges)for(let j=1;j<e.points.length;j++){
    add(e.points[j-1],e.points[j],e.width/2+3.7,e.id);
  }
  return (p,edge)=>{
    for(const {a,b,pad,id}of grid.get(key(p.x,p.z))||[]){
      if(id===edge.id)continue;
      const dx=b.x-a.x,dz=b.z-a.z;
      const t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz)));
      if((p.x-a.x-dx*t)**2+(p.z-a.z-dz*t)**2<pad**2)return false;
    }
    return true;
  };
}

// Transport the arch frame along the tunnel. Double-sided rough inner
// lining, shoulder rails, alternating panels and warm illuminated strips.
export function tunnel(tile,edge,a,b){
  const w=edge.width/2+.85;
  const profile=[[w,.1],[w,4.5],[w*.94,5.4],[w*.76,6.35],[w*.48,7], [w*.22,7.28]];
  const shell=profile.concat(profile.slice().reverse().map(([x,y])=>[-x,y]));
  const m=tile.get(2),hatch=((a.s/20)|0)%2;
  for(let j=1;j<shell.length;j++){
    m.strip(a,b,...shell[j-1],...shell[j],j===1||j===shell.length-1?0x9e9587:hatch?0x847e77:0x706a65);
  }
  for(const side of [-1,1]){
    m.strip(a,b,side*(w-.67),.16,side*(w-.35),.16,0x282829);
    if(Math.floor(a.s/42)!==Math.floor(b.s/42)){
      const x=side*(w-.24);
      solid(m,a,x,1.75,0,.23,1.04,.86,0x902f22);
      solid(m,a,x-side*.13,1.76,0,.06,.22,.67,0xf1eadd);
      solid(m,a,x,2.8,0,.28,.49,.84,0x27745c);
    }
    m.strip(a,b,side*(w-.08),.72,side*(w-.08),1.41,0xc69237);
    m.strip(a,b,side*(w-.2),.3,side*(w-.2),.52,0x454445);
    m.strip(a,b,side*(w-.08),4.03,side*(w-.08),4.24,0x324143);
    if(Math.floor(a.s/7)%2===0){
      tile.get(8).strip(a,b,side*(w-.14),4.09,side*(w-.14),4.19,0xffffff);
      tile.get(8).strip(a,b,side*2.1,6.89,side*2.41,6.81,0xffffff);
    }
  }
  if(a.s<=24.01 || b.s>=edge.length-24.02){
    const p=a.s<=24.01?a:b;
    for(let j=1;j<shell.length;j++){
      const [x,y]=shell[j-1],[X,Y]=shell[j];
      m.quad(offset(p,x,y),offset(p,X,Y),offset(p,X*1.24,Y*1.18),offset(p,x*1.24,y*1.18),0xc3b8a3);
    }
  }
}

export function pylons(road,tileAt,prop){
  const {edge,distance,at}=road, w=edge.width/2;
  const centres=[.22,.36,.64,.78].map(t=>distance*t);
  for (const s of centres){
    const base=at(s),tile=tileAt(base,true),m=tile.get(2);
    prop('pier',base,[edge.width/16,(base.y-1.15)/10,1.85],-.36);
    for(const side of [-1,1]){
      const top=offset(base,side*1.2,75);
      const foot=offset(base,side*(w+1.4),-.9);
      // Split the first chord at truck clearance so the legs stay outside the deck.
      const shoulder=offset(base,side*(w+1.32),6.35);
      tube(m,foot,shoulder,1.18,0xbfb096,8,1.05);
      tube(m,shoulder,top,1.05,0xe6d8bd,8,.66);
      tube(m,foot,offset(base,side*4.8,-base.y-1),1.58,0x8a7966,8,1.83);
      tube(tile.get(8),top,offset(base,side*1.2,75.44),.2,0xff6655,6);
      for(const sign of [-1,1]){
        for(let i=0;i<16;i++){
          const u=at(s+sign*(22+i*9.75));
          const bolt=offset(u,side*(w+.47),1.02);
          const height=36+2.48*i,x=w+1.32-(w+.12)*(height-6.35)/68.65;
          tube(m,offset(base,side*x,height),bolt,.068,0xd6c9b5,4);
          tube(m,bolt,offset(u,side*(w+.47),.14),.18,0x938779,5);
        }
      }
    }
    for(const h of [22,58,69]){
      const x=w+1.32-(w+.12)*(h-6.35)/68.65;
      solid(m,base,0,h,0,2*x,1.08,1.22,0xe1ceac);
    }
    solid(m,base,0,-1.74,0,2*w+6,1.97,4.8,0xa69276);
  }
  return centres;
}
