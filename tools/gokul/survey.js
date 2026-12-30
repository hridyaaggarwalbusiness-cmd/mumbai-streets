// Instrumentation injected in memory into the reviewed blueprint. The native pt()
// applies all frame, offset, piecewise frontage and forecourt transformations.
// Capture architectural dimensions only. Never export the original mesh or UVs.
const openings=[], balconies=[], treads=[], planting=[], structures=[];
function surveyBounds(points){
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(const p of points)for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],p[i]);hi[i]=Math.max(hi[i],p[i])}
 return {lo,hi,dimensions:hi.map((v,i)=>v-lo[i])}
}
function surveyRect(title,x,y,z,w,h,d){
 const points=[];
 for(const u of [-w/2,w/2])for(const v of [0,h])for(const t of [-d/2,d/2])points.push(pt(x+u,y+v,z+t));
 return {title,group,layer,centre:pt(x,y,z),rotation:a,...surveyBounds(points)}
}
function surveyBox(x,y,z,w,h,d,c){
 if(group==='Gada • black steel staircase'&&w===32&&h===1.8||
    group==='Clubhouse • yellow stair and ironwork'&&h===1.25||
    group==='Clubhouse • stone steps and landing'&&w===41.5||
    group==='Temple'&&w===76||
    group==='Society office • single storey'&&w===34&&y===0||
    group.endsWith('Wing • entrance')&&w===93&&h===1)
  treads.push(surveyRect('tread',x,y,z,w,h,d));
 if(group==='B Wing • peach balconies'&&w===140&&h===6||
    group==='Gada • recessed entrance'&&w===122&&d===84||
    group==='Clubhouse • veranda'&&h===6&&w>120)
  balconies.push(surveyRect('landing',x,y,z,w,h,d));
 if(h>0&&(
    (w*d>=3800&&y<22&&h<=21&&layer===0)||
    group==='Perimeter'&&h===46||
    group==='Abdul • blue display counters'&&h===32||
    group==='Abdul • steps and benches'&&h===1.83&&x%86===0||
    group==='Entrance • arch and lettering'&&w===26||
    group==='Main gate • open white leaves'&&w===2&&x===0||
    group==='Clubhouse • stone steps and landing'&&h===210||
    group==='Gallery • Suvichar'&&h>40||
    group==='Gallery • society rules'&&h===47||
    group==='Courtyard • planted setbacks'&&w===89||
    group==='Courtyard • east garden returns'&&w===130||
    group==='Garden'&&w===65&&h===4))
  structures.push({...surveyRect('footprint',x,y,z,w,h,d),colour:c});
}
function surveyMesh(){
 const grouped={};
 for(const t of mesh){
   const [p,q,r,c,level,name]=t;
   const g=grouped[name]??={};
   const record=g[level]??={lo:[Infinity,Infinity,Infinity],hi:[-Infinity,-Infinity,-Infinity],triangles:0,paint:{}};
   for(const v of [p,q,r])for(let i=0;i<3;i++){
     record.lo[i]=Math.min(v[i],record.lo[i]);record.hi[i]=Math.max(v[i],record.hi[i]);
   }
   record.triangles++;
   record.paint[c]=(record.paint[c]||0)+1;
 }
 for(const levels of Object.values(grouped))for(const r of Object.values(levels)){
   r.dimensions=r.hi.map((v,i)=>v-r.lo[i]);
   r.paint=Object.keys(r.paint).sort((a,b)=>r.paint[b]-r.paint[a]).slice(0,6);
 }
 return {groupBounds:grouped,triangles:mesh.length,openings,balconies,treads,planting,structures,
         gateProfile:archProfile};
}
