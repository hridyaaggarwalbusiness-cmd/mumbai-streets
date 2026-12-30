import * as T from 'three';
import {offset} from './alignment.js';

const colors=new Map();
const colorOf=hex=>{
  if(!colors.has(hex))colors.set(hex,new T.Color(hex));
  return colors.get(hex);
};

// A tile owns only its buffers. Textures and materials are shared by all
// tiles including the simple distant bridge silhouettes.
class Batch{
  pos=[]; uv=[]; tint=[]; index=[];
  constructor(id){this.id=id;}
  add(p,c,u,v){
    const n=this.pos.length/3;
    this.pos.push(p.x,p.y,p.z);
    this.tint.push(c.r,c.g,c.b);
    if(this.id===0)this.uv.push((p.x+.27*p.z)/11,(p.z-.27*p.x)/22);
    else if(this.id===1||this.id===9||this.id===10)this.uv.push(u,v);
    return n;
  }
  triangle(a,b,c,col){
    const shade=colorOf(col);
    const n=this.add(a,shade);
    this.add(b,shade);
    this.add(c,shade);
    this.index.push(n,n+1,n+2);
  }
  quad(a,b,c,d,col,u=0,v=0,w=1,h=1){
    const shade=colorOf(col),n=this.add(a,shade,u,v);
    this.add(b,shade,u+w,v);
    this.add(c,shade,u+w,v+h);
    this.add(d,shade,u,v+h);
    this.index.push(n,n+1,n+2,n,n+2,n+3);
  }
  // Raised line following the transported normal at the two stations.
  strip(a,b,x1,h1,x2,h2,col){
    this.quad(offset(a,x1,h1),offset(a,x2,h2),offset(b,x2,h2),offset(b,x1,h1),col);
  }
  mesh(material,casts){
    const g=new T.BufferGeometry();
    for (const [attr,values,size] of [['position',this.pos,3],['color',this.tint,3],['uv',this.uv,2]]){
      if(values.length)g.setAttribute(attr,new T.Float32BufferAttribute(values,size));
    }
    g.setIndex(this.index);
    g.computeVertexNormals();
    // Each batch face owns its vertices. Project onto its largest plane
    // so vertical parapets, kerbs and bridge soffits keep a metric scale.
    if(this.id===2&&material.normalMap){
      const {position:p,normal:n}=g.attributes;
      const uv=new T.BufferAttribute(new Float32Array(p.count*2),2);
      for(let i=0;i<p.count;i++){
        const x=Math.abs(n.getX(i)),y=Math.abs(n.getY(i)),z=Math.abs(n.getZ(i));
        const u=x>y&&x>z?p.getZ(i):p.getX(i);
        const v=y>=x&&y>=z?p.getZ(i):p.getY(i);
        uv.setXY(i,u/1.23,v/1.23);
      }
      g.setAttribute('uv',uv);
    }
    g.computeBoundingSphere();
    const mesh=new T.Mesh(g,material);
    mesh.receiveShadow=this.id<4;
    mesh.castShadow=casts&&this.id===2;
    return mesh;
  }
}
export class Tile {
  batches=[];
  get(id){return this.batches[id]??=new Batch(id);}
  finish(mats,casts=true) {
    const group=new T.Group();
    this.batches.forEach((batch,i)=>{
      if(batch.pos.length)group.add(batch.mesh(mats[i],casts));
    });
    this.batches=[];
    return group;
  }
}

export function free(group){
  if(!group)return;
  group.removeFromParent();
  for(const o of group.children)o.geometry.dispose();
}

// Tube between free endpoints with a variable cross-section. Use one shared
// triangular prism for thin distant cables and more sides on street hardware.
export function tube(batch,a,b,r,color,n=6,r2=r) {
  const dir=new T.Vector3().subVectors(b,a).normalize();
  const u=new T.Vector3().crossVectors(dir,Math.abs(dir.y)<.92?new T.Vector3(0,1,0):new T.Vector3(1,0,0)).normalize();
  const v=new T.Vector3().crossVectors(dir,u);
  let last1,last2;
  for(let i=0;i<=n;i++){
    const angle=2*Math.PI*i/n;
    const vec=u.clone().multiplyScalar(Math.cos(angle)).addScaledVector(v,Math.sin(angle));
    const p=new T.Vector3().copy(a).addScaledVector(vec,r),q=new T.Vector3().copy(b).addScaledVector(vec,r2);
    if(i)batch.quad(last1,p,q,last2,color);
    last1=p; last2=q;
  }
}

// Limited to local details such as expansion joints and signal hoods.
export function solid(batch,p,x,y,z,w,h,d,col) {
  const corners=[[-1,-1],[1,-1],[1,1],[-1,1]];
  const face=height=>corners.map(([u,v])=>offset(p,x+u*w/2,y+height*h/2,z+v*d/2));
  const bot=face(-1),top=face(1);
  batch.quad(...top,col);
  batch.quad(...bot.reverse(),col);
  bot.reverse();
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    batch.quad(bot[i],bot[j],top[j],top[i],col);
  }
}
