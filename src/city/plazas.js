import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'

// Geometry and checked positions are compiled by blender/plazas. The
// pedestrian route through each apron and its bollards stay clear.
export function plazas(scene,api,person,routes){
 const fleet=[];
 const path='./models/plazas/',batches=[],fixtures=[],queue=[],crowd=[];
 let here,last,loaded=false;
 const addBatch=(label,geometry,material,size)=>{
   const mesh=new T.InstancedMesh(geometry,material,size);
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
   mesh.visible=false;mesh.name='Forecourt / '+label;
   mesh.count=0;
   scene.add(mesh);batches.push(mesh);
   return mesh;
 };
 let shade;
 function init(rows,library){
   const grouped=new Map();
   for(const [name,x,z,angle] of rows){
     if(name==='bus'||name==='truck'){
       const vehicle=routes[name==='bus'?0:1].clone();
       vehicle.position.set(x,1.993,z);vehicle.rotation.y=angle;vehicle.visible=false;
       fleet.push(vehicle);scene.add(vehicle);continue;
     }
     if(name==='person'){queue.push({x,z,angle,slot:queue.length%10});continue}
     if(!grouped.has(name))grouped.set(name,[]);
     grouped.get(name).push({x,z,angle});
   }
   library.updateMatrixWorld(true);
   for(const [name,items] of grouped){
     const node=library.getObjectByName(name);
     if(!node?.isMesh)throw new Error('Missing plaza mesh '+name);
     const batch=addBatch(name,node.geometry,node.material,items.length);
     batch.castShadow=batch.receiveShadow=true;
     const {x:w,z:d,y:h}=new T.Box3().setFromObject(node).getSize(new T.Vector3());
     const factor=h>10?2.4:h>4?1.3:h<1.8?.72:1;
     for(const {x,z,angle} of items){
       const pose=new T.Matrix4().makeRotationY(angle).setPosition(x,1.99,z);
       const contact=pose.clone().setPosition(x,1.998,z)
         .scale(new T.Vector3(w*1.43,1,Math.max(.5,d)*1.43));
       fixtures.push({batch,pose:pose.multiply(node.matrixWorld),contact,x,z,factor});
     }
   }
   // One shared transparent, soft contact decal for all nearby objects.
   const surface=document.createElement('canvas');
   surface.width=surface.height=64;
   const ctx=surface.getContext('2d'),g=ctx.createRadialGradient(32,32,4,32,32,32);
   g.addColorStop(0,'#100b07a0');g.addColorStop(.64,'#100b075f');g.addColorStop(1,'#100b0700');
   ctx.fillStyle=g;ctx.fillRect(0,0,64,64);
   const floor=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
   const mat=new T.MeshBasicMaterial({map:new T.CanvasTexture(surface),transparent:true,
     depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
   shade=addBatch('contact',floor,mat,fixtures.length);
   loaded=true;
 }
 function update(pos,mode,time,q=1){
   if(!loaded){here=[pos,mode,time,q];return}
   if(last&&q===last.q&&mode===last.mode&&Math.hypot(pos.x-last.x,pos.z-last.z)<3)return;
   last={x:pos.x,z:pos.z,mode,q};
   const range=mode===8?50:[57,83,107,143][q];
   for(const vehicle of fleet){
     const {x,z}=vehicle.position;
     vehicle.visible=(x-pos.x)**2+(z-pos.z)**2<(range*1.55)**2;
   }
   for(const batch of batches)batch.count=0;
   for(const item of fixtures){
     const {batch,x,z,pose,factor,contact}=item;
     if((x-pos.x)**2+(z-pos.z)**2>(range*factor)**2)continue;
     batch.setMatrixAt(batch.count++,pose);
     shade.setMatrixAt(shade.count++,contact);
   }
   for(const batch of batches){
     batch.visible=batch.count>0;
     if(!batch.visible)continue;
     batch.instanceMatrix.needsUpdate=true;
     batch.computeBoundingSphere();
   }
   // Reuse the same few pedestrians across the city; no distant rigs.
   const near=Math.min(57,.67*range);
   let n=0;
   for(const actor of crowd)if(actor)actor.visible=false;
   for(const {x,z,angle,slot} of queue){
     if((x-pos.x)**2+(z-pos.z)**2>near*near)continue;
     const actor=crowd[slot]??=person(scene,x,1.99,z,angle,112+slot);
     actor.position.set(x,1.99,z);actor.rotation.y=angle;actor.visible=true;
     if(++n===(q===0?4:10))break;
   }

 }
 const ready=Promise.all([fetch(path+'sites.json').then(r=>r.json()),new GLTFLoader().loadAsync(path+'plazas.glb')])
   .then(([rows,{scene:library}])=>{
     init(rows,library);
     if(here)update(...here);
     here=null;
   });
 return {ready,update};
}
