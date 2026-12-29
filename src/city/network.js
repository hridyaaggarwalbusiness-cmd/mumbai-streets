// Projection, contact and navigation all sample the same road deck.
const clip = (v,l,h)=>Math.max(l,Math.min(v,h));
const ease = n => (n=clip(n,0,1), n*n*(3-2*n));
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const tangent=(a,b)=>Math.atan2(b.x-a.x,a.z-b.z);
export function offset(p,right=0,forward=0){
  const s=Math.sin(p.heading),c=Math.cos(p.heading);
  return {...p,x:p.x+c*right+s*forward,z:p.z+s*right-c*forward};
}
function height(e,s){
  const a=s,b=e.length-s,d=Math.min(a,b);
  switch(e.kind){
    case 'flyover':return 2+17*ease((e.id===129?a-55:e.id===133?b:700)/375);
    case 'ramp':return 2+17*ease((b-(e.id===137?10:e.id===136?180:70))/(e.id===137?295:e.id===136?285:360));
    case 'sea':return 2+19*ease(d/560);
    case 'bridge':return 2+3*ease(d/140);
    default:return 2;
  }
}
const tile=(x,z)=>Math.floor(x/32)*1000+Math.floor(z/32);
export function network(source,stops=[]){
 const nodes=source.ROADS.nodes.map(n=>({...n,y:n.id>=104&&n.id<=107?19:2,edges:[]}));
 const grid=new Map();
 const edges=source.ROADS.edges.map(r=>{
   let kind=({'sea bridge':'sea',alley:'gully',express:'highway',collector:'market'})[r.type]||r.type;
   if(r.over_water&&kind!=='sea')kind='bridge';
   if(r.name==='Crescent Drive'&&!r.over_water)kind='coast';
   const e={id:r.id,a:r.start,b:r.end,name:r.name,width:r.width_m,kind,
     elevated:['flyover','bridge','sea','ramp'].includes(kind),oneway:false,
     access:r.width_m<6?['auto','bike']:['auto','bike','truck','bus'],points:[],length:0};
   for(const id of [e.a,e.b])nodes[id].edges.push(e.id);
   for(const [x,z] of r.points){
     const a=e.points.at(-1);
     if(!a){e.points.push({x,z,s:0});continue}
     const length=distance(a,{x,z}); if(length<.001)continue;
     const count=Math.ceil(length/8);
     for(let i=1;i<=count;i++)e.points.push({x:a.x+(x-a.x)*i/count,z:a.z+(z-a.z)*i/count,s:a.s+length*i/count});
     e.length+=length;
   }
   for(const [i,p] of e.points.entries()){
     p.y=height(e,p.s); if(!i) continue;
     const a=e.points[i-1], pad=e.width/2+15;
     const seg={e,a,b:p,dx:p.x-a.x,dz:p.z-a.z,len:p.s-a.s,h:tangent(a,p)};
     for(let x=Math.floor((Math.min(a.x,p.x)-pad)/32);x<=Math.floor((Math.max(a.x,p.x)+pad)/32);x++)
       for(let z=Math.floor((Math.min(a.z,p.z)-pad)/32);z<=Math.floor((Math.max(a.z,p.z)+pad)/32);z++){
         const k=x*1000+z;if(!grid.has(k))grid.set(k,[]);grid.get(k).push(seg);
       }
   }
   return e;
 });
 for(const n of nodes)n.signal=n.id===2||n.id===12||n.edges.length>=3&&n.edges.filter(i=>edges[i].width>=12&&!edges[i].elevated).length>=3;
 // Floyd-Warshall on just 117 junctions. A reroute needs at most four table reads.
 const dist=nodes.map(a=>nodes.map(b=>a===b?0:Infinity)),via=nodes.map(()=>nodes.map(()=>-1));
 for(const e of edges)for(const [a,b] of [[e.a,e.b],[e.b,e.a]])if(e.length<dist[a][b]){dist[a][b]=e.length;via[a][b]=e.id}
 for(let k=0;k<nodes.length;k++)for(let a=0;a<nodes.length;a++)for(let b=0;b<nodes.length;b++){
   const d=dist[a][k]+dist[k][b];if(d<dist[a][b]){dist[a][b]=d;via[a][b]=via[a][k]}
 }
 function sample(edge,s,dir=1,lane=0){
   const e=edges[edge],ps=e.points;s=clip(s,0,e.length);
   let i=0,j=ps.length-1;while(j-i>1){let m=(i+j)>>1;if(ps[m].s<s)i=m;else j=m}
   const a=ps[i],b=ps[j],t=(s-a.s)/(b.s-a.s),heading=tangent(a,b)+(dir<0?Math.PI:0);
   return offset({edge,s,dir,heading,x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,y:a.y+(b.y-a.y)*t,grade:dir*(b.y-a.y)/(b.s-a.s)},lane);
 }
 function project(x,z,y,prev,extra=0){
   let best=Infinity,hit;
   for(const seg of grid.get(tile(x,z))||[]){
     const {e,a,b,dx,dz,len,h}=seg;
     const t=clip(((x-a.x)*dx+(z-a.z)*dz)/(len*len),0,1);
     const X=a.x+t*dx,Z=a.z+t*dz,Y=a.y+t*(b.y-a.y);
     if(Math.abs(y-Y)>1.3)continue;
     const d=Math.hypot(X-x,Z-z),s=a.s+len*t;
     let width=e.width/2-.74;
     if((s<.01&&nodes[e.a].edges.length===1)||(s>e.length-.01&&nodes[e.b].edges.length===1))width=Math.max(width+2,9.2);
     if(d>width+extra)continue;
     const cost=d+Math.abs(y-Y)*2+(prev!=null&&prev!==e.id?.22:0);
     if(cost<best){
       best=cost;hit={edge:e.id,s,x:X,z:Z,y:Y,heading:h,grade:(b.y-a.y)/len,
         lateral:((z-Z)*dx-(x-X)*dz)/len,d,width};
     }
   }
   return hit;
 }
 function route(from,to){
   const e=edges[from.edge],f=edges[to.edge];
   let length=e===f?Math.abs(from.s-to.s):Infinity,start,end;
   for(const a of [e.a,e.b])for(const b of [f.a,f.b]){
     const n=(a===e.a?from.s:e.length-from.s)+dist[a][b]+(b===f.a?to.s:f.length-to.s);
     if(n<length){length=n;start=a;end=b}
   }
   const legs=[];
   function leg(edge,s,t){if(Math.abs(s-t)>.0001)legs.push({edge,s,t,dir:t>s?1:-1})}
   if(start===undefined)leg(e.id,from.s,to.s);
   else{
     leg(e.id,from.s,start===e.a?0:e.length);
     while(start!==end){
       const g=edges[via[start][end]],d=start===g.a;
       leg(g.id,d?0:g.length,d?g.length:0);start=d?g.b:g.a;
     }
     leg(f.id,end===f.a?0:f.length,to.s)
   }
   return {length,legs};
 }
 function covered(p){
   if(p.edge===138&&p.s>24&&p.s<edges[138].length-24)return true;
   for(const {e,a,b,len,dx,dz} of grid.get(tile(p.x,p.z))||[]){
     if(!e.elevated||a.y<p.y+3)continue;
     const t=clip(((p.x-a.x)*dx+(p.z-a.z)*dz)/(len*len),0,1);
     if(Math.hypot(a.x+dx*t-p.x,a.z+dz*t-p.z)<e.width/2)return true;
   }
   return false;
 }
 const districts=source.CITY_PLAN.districts;
 function district(x,z){
   for(const d of districts)for(const {outer}of d.polygons){
     let inside=false;
     for(let j=1;j<outer.length;j++){
       const [a,b]=outer[j-1],[c,f]=outer[j];if((b>z)!==(f>z)&&x<(c-a)*(z-b)/(f-b)+a)inside=!inside;
     }
     if(inside)return d;
   }
   return x<0?districts[4]:districts[11]
 }
 return {nodes,edges,stops,districts,district,source,dist,sample,project,route,covered};
}
