// The path is parameterised by plan distance, not height. This keeps the
// asphalt, driving and advertisements aligned through changes of gradient.
export const mix = (a,b,t) => a + (b-a)*t;
export const metres = (a,b) => Math.hypot(a.x-b.x, a.z-b.z);
export function pathWidth(edge) {
  if (edge.elevated) return 0.68;
  if (edge.kind === "coast") return 3;
  if (edge.kind === "tunnel") return 1.05;
  if (edge.width <= 5) return 0.78;
  return edge.width <= 8 ? 1.6 : 2.2;
}

export function offset(p, across=0, up=0, along=0) {
  return { x:p.x+p.nx*across+p.nz*along, y:p.y+up, z:p.z+p.nz*across-p.nx*along };
}
export function section(p, q, t) {
  const nx=mix(p.nx,q.nx,t), nz=mix(p.nz,q.nz,t), n=Math.hypot(nx,nz)||1;
  return { x:mix(p.x,q.x,t), y:mix(p.y,q.y,t), z:mix(p.z,q.z,t),
    nx:nx/n, nz:nz/n, s:mix(p.s,q.s,t) };
}

function align(edge) {
  const vertices=[];
  let distance=0, ux, uz;
  for (const {x,z,y} of edge.points) {
    const prev=vertices.at(-1);
    if(prev){
      const ds=Math.hypot(x-prev.x,z-prev.z);
      if(ds<0.001) continue;  // the reference includes repeated bridge endpoints
      distance+=ds;
      ux=-(z-prev.z)/ds;
      uz=(x-prev.x)/ds;
      const nx=prev.nx+ux,nz=prev.nz+uz,n=Math.hypot(nx,nz)||1;
      prev.nx=nx/n;
      prev.nz=nz/n;
    } else { ux=0; uz=0; }
    vertices.push({x,y,z,nx:ux,nz:uz,s:distance});
  }
  if(vertices.length<2) throw new Error("Degenerate road "+edge.id);
  const at=s=>{
    if(s<=0)return vertices[0];
    if(s>=distance)return vertices.at(-1);
    let i=0,j=vertices.length-1;
    while(j-i>1){
      const m=(i+j)>>1;
      if(vertices[m].s<=s)i=m; else j=m;
    }
    return section(vertices[i],vertices[j],(s-vertices[i].s)/(vertices[j].s-vertices[i].s));
  };
  function mouth(back){
    const outward = s=>{
      if(!back)return at(s);
      const p=at(distance-s);
      return {...p,nx:-p.nx,nz:-p.nz};
    };
    const a=outward(0), b=outward(6);
    const angle=Math.atan2(b.z-a.z,b.x-a.x);
    return {edge,outward,back,angle,w:edge.width/2,max:distance*.435,trim:1.5};
  }
  return {edge,vertices,distance,at,start:mouth(false),end:mouth(true)};
}

const TAU = Math.PI*2;
export function turningRadius(width){return Math.max(10,width/2+2);}

// Trim each spoke up to its first clear cross section. At slip roads whose
// centrelines diverge slowly, the two merging strips share one wide deck.
function join(node,arms){
  if(arms.length===1){
    const a=arms[0], r=turningRadius(a.edge.width);
    a.trim=Math.sqrt(r*r-a.w*a.w);
    return {node,arms,r};
  }
  arms.sort((a,b)=>a.angle-b.angle);
  for(let i=0;i<arms.length;i++){
    const a=arms[i], b=arms[(i+1)%arms.length];
    const gap=(b.angle-a.angle+TAU)%TAU;
    if (gap>=Math.PI-.05)continue;
    if(gap<.78 && arms.length>=3 && !a.fork && !b.fork){
      a.fork={left:a,right:b};
      b.fork=a.fork;
      continue;
    }
    const d=Math.sin(gap), c=Math.cos(gap);
    const clearance=2+Math.min(a.w,b.w)*.28;
    a.trim=Math.max(a.trim,(b.w+a.w*c)/d+clearance);
    b.trim=Math.max(b.trim,(a.w+b.w*c)/d+clearance);
  }
  for(const a of arms){
    a.trim=Math.min(a.max,a.trim);
    if(a.fork?.left!==a || a.fork.reversed)continue;
    const b=a.fork.right,limit=Math.min(a.max,b.max);
    let s=a.fork.start=Math.min(limit,Math.max(a.trim,b.trim));
    while(s<limit && metres(a.outward(s),b.outward(s))<a.w+b.w+3)s++;
    a.trim=b.trim=Math.min(limit,s);
    // A slip can overlap the trunk before curving to the opposite side.
    // Order the branches where they separate, not at a coincident tangent.
    const p=a.outward(a.trim), q=b.outward(a.trim);
    if((q.x-p.x)*p.nx+(q.z-p.z)*p.nz<0){
      a.fork.left=b;
      a.fork.right=a;
      a.fork.reversed=true;
    }
  }
  return {node,arms};
}

export function alignRoads(plan) {
  const roads=plan.edges.map(align);
  const ends=new Map(plan.nodes.map(n=>[n.id,[]]));
  for(const {edge,start,end} of roads){
    ends.get(edge.a).push(start);
    ends.get(edge.b).push(end);
  }
  const junctions=plan.nodes.map(n=>join(n,ends.get(n.id))).filter(j=>j.arms.length);
  for(const road of roads){
    const {vertices,distance,at,start,end}=road;
    road.sections=[at(start.trim),...vertices.filter(p=>p.s>start.trim+.01&&p.s<distance-end.trim-.01),at(distance-end.trim)];
  }
  return {roads,junctions};
}
