import * as T from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {Tile,solid,tube} from '../roads/batch.js';
import {offset} from '../roads/alignment.js';

const halfSpacing=2.34;
const contactHeight=5.5;
const silver=0xa49f94,grey=0x78756d,steel=0x4c5054,blue=0x426488,cream=0xefe6ce;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

// The centre line stays on the supplied survey. Normals are averaged at joints
// so sleepers and deck webs have identical edges on the two meeting spans.
function alignment(plan){
  const path=[];
  for(const [x,z] of plan.source.ROADS.railway){
    const prev=path.at(-1),step=prev?Math.hypot(x-prev.x,z-prev.z):0;
    if(prev&&step<.001)continue;
    const p={x,z,s:(prev?.s||0)+step,y:10};
    if(prev){
      p.nx=(z-prev.z)/step;p.nz=(prev.x-x)/step;
      const dx=(prev.nx||0)+p.nx,dz=(prev.nz||0)+p.nz,n=Math.hypot(dx,dz);
      prev.nx=dx/n;prev.nz=dz/n;
    }
    path.push(p)
  }
  const length=path.at(-1).s;
  const at=s=>{
    let i=0,j=path.length-1;
    while(j>i+1){const k=(i+j)>>1;if(path[k].s<s)i=k;else j=k}
    const a=path[i],b=path[j],t=(s-a.s)/(b.s-a.s);
    const mix=k=>a[k]+t*(b[k]-a[k]);
    return {x:mix('x'),z:mix('z'),nx:mix('nx'),nz:mix('nz'),y:10,s}
  };
  const i=path.findIndex(p=>p.z>=-49);
  const a=path[i-1],b=path[i];
  const center=a.s+(b.s-a.s)*(-49-a.z)/(b.z-a.z);
  return {at,length,path,center}
}

export function railway(scene,api){
  const {plan}=api;
  const {at,length,path,center}=alignment(plan);
  const root=new T.Group();root.name='Central • suburban railway';scene.add(root);
  const concrete=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
  const chunks=new Map();
  function chunk(p){
    const k=Math.floor(p.s/132);
    if(!chunks.has(k))chunks.set(k,{p:at(Math.min(length,k*132+66)),base:new Tile(),near:new Tile()});
    return chunks.get(k)
  }
  function beam(m,a,b,x,w,base,h,c,shade){
    const l=x-w*.5,r=x+w*.5;
    m.strip(a,b,l,base+h,r,base+h,c);
    m.strip(a,b,r,base+h,r,base,shade);
    m.strip(a,b,l,base,l,base+h,shade);
    m.strip(a,b,r,base,l,base,shade)
  }
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i],cell=chunk(a);
    const m=cell.base.get(2),f=cell.near.get(2);
    beam(m,a,b,0,10.55,-.79,.54,0x574d42,grey);
    for(const side of [-1,1]){
      beam(m,a,b,side*2.55,3.24,-1.77,.99,grey,0x918d84);
      beam(m,a,b,side*5.18,.21,-.36,.65,silver,silver);
      const track=side*halfSpacing;
      for(const sign of [-1,1]){
        beam(f,a,b,track+sign*.838,.121,-.161,.161,0xc0b9ad,steel);
        f.strip(a,b,track+sign*.838-.126,-.15,track+sign*.838+.126,-.15,steel)
      }
      tube(f,offset(a,track,contactHeight),offset(b,track,contactHeight),.024,0x403a35,4);
      tube(f,offset(a,track,5.84),offset(b,track,5.84),.016,0x4b403d,4);
      tube(f,offset(a,side*5.18,1.02),offset(b,side*5.18,1.02),.044,steel,4)
    }
  }
  for(let s=1;s<length;s+=.81){
    const p=at(s),f=chunk(p).near.get(2);
    for(const side of [-1,1]){
      // Only the upper sleeper faces can be seen from the road.
      f.quad(offset(p,side*halfSpacing-1.42,-.156,-.13),offset(p,side*halfSpacing+1.42,-.156,-.13),
        offset(p,side*halfSpacing+1.42,-.156,.13),offset(p,side*halfSpacing-1.42,-.156,.13),0x887b6a)
    }
  }
  for(let s=1,i=0;s<length;s+=4.75,i++){
    const p=at(s),f=chunk(p).near.get(2);
    for(const side of [-1,1]){
      solid(f,p,side*5.18,.65,0,.064,.84,.07,steel);
      const x=halfSpacing*side;
      tube(f,offset(p,x,5.50),offset(p,x,5.84),.014,steel,4);
      if(i%6===3&&Math.abs(center-s)>5){
        solid(f,p,side*4.79,3.15,0,.16,6.59,.19,steel);
        solid(f,p,side*4.79,.131,0,.47,.66,.47,grey);
        solid(f,p,side*2.44,6.30,0,4.90,.18,.17,grey);
        tube(f,offset(p,side*4.79,4.14),offset(p,side*3.13,6.25),.064,steel);
        tube(f,offset(p,x,6.30),offset(p,x,5.82),.084,0x6a4e38)
      }
    }
  }
  // Never build a column in any ground lane, its footpaths or the creek bridges.
  for(let s=11;s<length;s+=24){
    let p;
    for(const ds of [0,-4,4,-8,8]){
      const q=at(s+ds);
      if(!plan.project(q.x,q.z,2,undefined,6)&&!plan.project(q.x,q.z,5,undefined,6)){
        p=q;break
      }
    }
    if(!p)continue;
    const m=chunk(p).base.get(2);
    solid(m,p,0,-5.47,0,2.15,10.05,2.3,0x92897e);
    solid(m,p,0,-2.24,0,8.66,.89,2.89,silver);
    solid(m,p,0,-2.77,0,5.43,.31,2.47,grey);
    solid(m,p,0,-8.07,0,3.06,1.48,3.03,grey);
  }
  for(const cell of chunks.values())for(const k of ['base','near']){
    cell[k]=cell[k].finish([null,null,concrete]);
    cell[k].visible=false;root.add(cell[k])
  }

  const station=at(center);
  const hub=new T.Group();hub.name='Central • west booking court';root.add(hub);
  const civil=new Tile(),m=civil.get(2);
  const origin={x:0,y:0,z:0,nx:1,nz:0};
  const box=(x,y,z,w,h,d,col)=>solid(m,origin,x,y,-z,w,h,d,col);
  const supports=(x,y,z)=>{
    for(const dz of [-1.65,1.65]){
      box(x,y/2,z+dz,.39,y,.39,steel);
      box(x,2.31,z+dz,.92,.89,.92,grey);
      box(x,y-1.27,z+dz,3.25,.31,.44,steel);
      for(const s of [-1,1])tube(m,{x,y:y-3.46,z:z+dz},{x:x+s*1.44,y:y-1.31,z:z+dz},.16,steel,4);
    }
    box(x,y-.73,z,.43,.49,4.54,steel);
  };
  const instances={platform:[],walkway:[],stairs:[],motor:[],saloon:[]};
  const matrix=(x,y,z,yaw=0,sx=1,sy=1,sz=1)=>new T.Matrix4().makeRotationY(yaw)
    .scale(new T.Vector3(sx,sy,sz)).setPosition(x,y,z);
  const onRail=(p,side)=>matrix(p.x,p.y,p.z,Math.atan2(-p.nz,p.nx)+(side<0?Math.PI:0));
  // The two blue-roofed platforms have an open central staircase bay.
  for(const side of [-1,1]){
    const x=side*8.46;
    for(let i=-5;i<=5;i++){
      const a=at(center+i*20-10),b=at(center+i*20+10),p=at(center+i*20);
      const q=offset(p,x);
      const plat=onRail({...p,...q},side);
      if(i)instances.platform.push(plat);
      else beam(m,a,b,x,7.61,-.49,1.59,silver,grey);
      solid(m,p,x,-4.87,0,.97,8.87,1.11,silver);
      solid(m,p,x,-.97,0,6.94,.86,1.24,grey);
      if(!i){
        const start=at(center-6.46),o=offset(start,x);
        instances.stairs.push(matrix(o.x,11.1,o.z,Math.atan2(-start.nz,start.nx)+Math.PI,1,6.1/5.76,1));
      }
    }
  }
  // Low span leaves the station's north gallery, walks above Station Yard,
  // then rises on twin stairs to clear the traction wires across both tracks.
  function spans(x0,x1,y,n){
    const w=(x1-x0)/n;
    for(let i=0;i<n;i++)instances.walkway.push(matrix(x0+(i+.5)*w,y,-49,0,w/12,1,1));
  }
  spans(619.4,676,11.44,5);
  for(const x of [626,637.5,656,675])supports(x,11.44,-49);
  for(const s of [-1,1])instances.stairs.push(matrix(680.8,11.44,-49+1.35*s,-Math.PI/2));
  const end=station.x+10.9;
  spans(685.59,end,17.2,7);
  for(const x of [686,709,729,742,end-1.2])supports(x,17.2,-49);
  // Ticket windows under the west landing. Radius and setback are outside
  // the 7 m wide two-way lane and its 1.6 m pavement.
  for(const x of [626.5,666.5]){
    box(x,2.005,-30,23,.24,38,0xa39780);
    for(let i=0;i<6;i++)box(x+(i-2.5)*3.6,2.136,-30,.05,.012,37.9,cream);
    const s=x<640?1:-1;
    box(x,4.01,-42,3.61,3.78,9.06,cream);
    box(x,6.11,-42,6.45,.31,10.3,blue);
    for(let i=0;i<4;i++){
      const z=-45+i*2;
      box(x+s*1.85,3.87,z,.14,1.66,1.66,0x273438);
      for(let j=-2;j<=2;j++)box(x+s*1.942,4.06,z+j*.25,.052,1.18,.052,steel);
      box(x+s*2.07,3.21,z,.64,.086,1.8,grey);
      box(x+s*1.87,5.23,z,.17,.68,1.72,blue)
    }
  }
  function sign(text,x,y,z,w,h,rot=0){
    const sheet=document.createElement('canvas');sheet.width=1024;sheet.height=128;
    const c=sheet.getContext('2d');
    c.fillStyle='#1a365a';c.fillRect(0,0,1024,128);c.lineWidth=5;c.strokeStyle='#f6e4bd';c.strokeRect(7,7,1010,114);
    c.fillStyle='#fff3d8';c.font='bold 73px Arial';c.textAlign='center';c.fillText(text,512,90,965);
    const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;
    const label=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}));
    label.position.set(x,y,z);label.rotation.y=rot;hub.add(label)
  }
  sign('CENTRAL   •   SUBURBAN',646.2,12.55,-46.84,12.8,1.62);
  sign('PLATFORMS    1   &   2',646.2,12.55,-51.16,12.8,1.62,Math.PI);
  sign('TICKETS   •   WEST',628.55,5.24,-42,7.62,.82,Math.PI/2);
  sign('TICKETS   •   EAST',664.45,5.24,-42,7.62,.82,-Math.PI/2);
  hub.add(civil.finish([null,null,concrete]));

  const batches=[],loader=new GLTFLoader();
  let last={pos:{x:0,z:0},mode:7,time:0,q:1,over:false};
  const ready=Promise.all(Object.keys(instances).map(async id=>{
    const {scene:asset}=await loader.loadAsync('./models/rail/'+id+'.glb');
    asset.updateMatrixWorld();
    const rolling=id==='motor'||id==='saloon';
    asset.traverse(o=>{
      if(!o.isMesh)return;
      const mesh=new T.InstancedMesh(o.geometry,o.material,rolling?48:instances[id].length);
      mesh.name=id;
      mesh.count=0;mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;
      if(rolling)mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      else{
        for(const t of instances[id])mesh.setMatrixAt(mesh.count++,new T.Matrix4().multiplyMatrices(t,o.matrixWorld));
        mesh.computeBoundingSphere();mesh.frustumCulled=true
      }
      (rolling?root:hub).add(mesh);batches.push({id,mesh,rolling,bind:o.matrixWorld})
    });
  })).then(()=>update(last.pos,last.mode,last.time,last.q,last.over))
     .catch(e=>console.warn('Railway model load',e));
  // A stop lasts 10 seconds. 28 s approach/departure under constant braking
  // gives a smooth transition to 17 m/s. Alternate lines arrive 49 s apart.
  const speed=17,transition=28;
  function along(t){
    const r=Math.abs(t)-5;
    return Math.sign(t)*(r<=0?0:r<transition?speed*r*r/(2*transition):speed*(r-transition/2))
  }
  const transform=new T.Matrix4();
  function update(pos,mode,time,q,over=false){
    last={pos,mode,time,q,over};
    const limit=mode===8?240:[520,740,1050,1420][q];
    for(const cell of chunks.values()){
      const d=dist(pos,cell.p);
      cell.base.visible=over||d<limit+96;
      cell.near.visible=!over&&d<Math.min(320,limit*.41)+90;
    }
    hub.visible=over||dist(pos,station)<limit+150;
    instances.motor.length=instances.saloon.length=0;
    for(const side of [-1,1]){
      const cycle=(time+72+(side>0?0:49))%144-72;
      for(let i=-1;i<=1;i++){
        const s=center+along(cycle+i*144)*side;
        for(let j=0;j<6;j++){
          const u=s+(2.5-j)*20.99*side;
          if(u<0||u>length)continue;
          const p=at(u);
          if(!over&&dist(p,pos)>limit*.72)continue;
          const point=offset(p,side*halfSpacing);
          instances[j===0||j===5?'motor':'saloon'].push(onRail({...p,...point},j===5?-side:side))
        }
      }
    }
    for(const {id,mesh,rolling,bind}of batches){
      const material=mesh.material;
      material.envMapIntensity=mode===9?.18:mode===8?.49:.9;
      material.emissiveIntensity=mode===9?3.81:mode===8?1.64:.54;
      if(!rolling)continue;
      mesh.count=0;
      for(const t of instances[id])mesh.setMatrixAt(mesh.count++,transform.multiplyMatrices(t,bind));
      mesh.instanceMatrix.needsUpdate=true;
      mesh.visible=mesh.count>0;
    }
  }
  return {update,ready,root,length,center};
}
