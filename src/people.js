// Grounded pedestrians, four baked stride keys, and a grazing cow. All share one atlas.
let rocketModels, rocketSkin;
function loadRocketModels(){
 const data=BIN.crowd, b=new DataView(data.buffer,data.byteOffset,data.byteLength);
 let cursor=0;
 const read=()=>{cursor+=2;return b.getUint16(cursor-2,true)},s16=()=>{cursor+=2;return b.getInt16(cursor-2,true)},attr=(d,n)=>new T.BufferAttribute(d,n);
 const mask=img('crowdMask');mask.colorSpace=T.NoColorSpace;
 rocketSkin=mat(0xffffff,.87,0,{map:img('crowd'),alphaTest:.41,alphaMap:mask,side:T.DoubleSide});
 rocketModels=Array.from({length:9},(_,i)=>{
  const nv=read(),nt=read(),base=new T.BufferGeometry();
  const pos=new Float32Array(nv*3),norm=new Float32Array(nv*3),uv=new Float32Array(nv*2);
  for(let j=0;j<nv;j++){
   for(let k=0;k<3;k++)pos[j*3+k]=s16()/10000;
   uv[j*2]=read()/65536; uv[j*2+1]=1-read()/65536;
   for(let k=0;k<3;k++)norm[j*3+k]=b.getInt8(cursor++)/127;
  }
  base.setAttribute('position',attr(pos,3));base.setAttribute('normal',attr(norm,3));base.setAttribute('uv',attr(uv,2));
  base.setIndex(attr(Uint16Array.from({length:nt},read),1));
  if(i===8)return {base};
  const count=read(),keys=Array.from({length:4},()=>Float32Array.from({length:count*3},()=>s16()/10000));
  const ids=Uint16Array.from({length:nv},read);
  return {base,frames:keys.map(key=>Float32Array.from(pos,(_,j)=>key[ids[(j/3)|0]*3+j%3]))};
 });
}
function person(p,x,y,z,yaw=0,i=0,walk=false){
 if(!rocketModels)loadRocketModels();
 const id=Math.abs(i|0),{base,frames}=rocketModels[id%8],g=group(p,x,y,z);
 g.rotation.y=yaw;
 const r=rng((id*3479+1543)>>>0),a=.93+r()*.105,b=.95+r()*.16;
 g.scale.set(b,a,b);
 footprint(g,1.1,1.1,[[0,0,.56,.5,.72,.25],[-.11,0,.18,.32,.81,.084],[.11,0,.18,.32,.81,.084]]);
 const geo=walk?base.clone():base;
 mesh(g,geo,rocketSkin);
 if(walk){
  const pos=geo.attributes.position;
  pos.setUsage(T.DynamicDrawUsage);
  geo.boundingSphere=new T.Sphere(new V(0,.9,0),1.2);
  g.userData.walk=phase=>{
   let tick=phase*2/Math.PI,i=Math.floor(tick),f=tick-i;
   const p=frames[i&3],q=frames[(i+1)&3],t=frames[(i+2)&3],s=frames[(i+3)&3];
   // Periodic cubic interpolation avoids the knee snapping at contact.
   let f2=f*f,f3=f2*f,A=1-2.5*f2+1.5*f3,B=.5*f+2*f2-1.5*f3,C=.5*(f3-f2),D=f2-.5*(f3+f);
   for(let j=0;j<pos.array.length;j++)pos.array[j]=A*p[j]+B*q[j]+C*t[j]+D*s[j];
   pos.needsUpdate=true;geo.computeVertexNormals();
  };
  g.userData.walk(0);
 }
 return g;
}
function cow(p,x,y,z,yaw=0){
 if(!rocketModels)loadRocketModels();
 const g=group(p,x,y,z); g.rotation.y=yaw;
 mesh(g,rocketModels[8].base,rocketSkin);
 footprint(g,1.9,3.7,[[0,0,1.12,2.41,.74,.4],[0,0,.57,1.9,.55,.33],...[-1,1].flatMap(s=>[-1,1].map(l=>[s*.19,l*.63,.22,.3,.8,.115]))])
 return g;
}
let pigeonTemplate;
function pigeon(p){
 if(!pigeonTemplate){
  const core=new T.Group(),wings=[];
  function plumage(m,x,y,z,w,h,d,angle=0){
   const a=mesh(core,geom('birdEllipsoid',()=>new T.SphereGeometry(1,8,6)),m,x,y,z);
   a.scale.set(w,h,d);a.rotation.x=angle;
  }
  plumage(0x84919f,0,.102,-.017,.054,.062,.109,-.34);
  plumage(0x314c52,0,.16,.05,.039,.058,.036,.26);
  plumage(0x44475c,0,.207,.066,.033,.034,.04);
  plumage(0x343948,0,.068,-.135,.042,.011,.075,-.18);
  plumage(0x34363d,0,.202,.114,.009,.007,.024,.16);
  plumage(0xd9d2bd,0,.207,.103,.011,.008,.009);
  for(const sign of [-1,1]){
   plumage(0xec9424,.029*sign,.212,.077,.005,.005,.005);
   plumage(0x161415,.032*sign,.212,.078,.003,.003,.003);
   const foot=[.021*sign,.005,-.012];
   rod(core,0xad645a,foot,[sign*.021,.067,-.024],.004,5);
   for(let j=-1;j<=1;j++)rod(core,0xa2564d,foot,[foot[0]+.014*j,.003,.014],.0023,4);
   const w=new T.Group();
   w.position.set(.035*sign,.131,.014);
   const tip=geom('pigeonWing',()=>new T.SphereGeometry(1,7,4));
   for(let j=0;j<7;j++){
    const f=j/6,a=mesh(w,tip,[0x515663,0x737d8f,0x404553,0x949daa,0x434552,0x757d8e,0x454955][j],sign*(.121-.046*f),-.003*j,-.006-.114*f);
    a.rotation.y=sign*(.09+.83*f);a.scale.set(.131-.042*f,.009,.024);
   }
   const shoulder=mesh(w,tip,0x959cab,sign*.066,.002,-.026);
   shoulder.scale.set(.103,.016,.055);
   wings.push(bake(w));
  }
  pigeonTemplate={core:bake(core),wings};
 }
 const g=group(p),c=pigeonTemplate.core.clone(),pair=pigeonTemplate.wings.map(w=>w.clone());g.add(c,...pair);
 g.userData.flap=angle=>{
  const fold=angle==null?1:0;
  pair.forEach((wing,index)=>{
   const sign=index?1:-1;
   wing.rotation.set(-.27*fold,sign*1.52*fold,fold?-.38*sign:sign*angle,'YXZ');
   wing.scale.set(1-fold*.34,1,1-fold*.64);
  });
  c.rotation.x=fold?0:.17;
 };
 g.userData.flap(null);
 return g;
}
