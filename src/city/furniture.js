import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'

// Both libraries contain one mesh per independent item. Only highly local
// instances are submitted. A held or missing kit cannot block road contact.
export function furniture(scene,site){
 const loader=new GLTFLoader(),pools=new Map(),cells=new Map();
 const dummy=new T.Object3D();
 let last,updates=0;
 const key=(x,z)=>Math.floor(x/128)*1000+Math.floor(z/128);
 const zones=new Map();
 const manifest=fetch('./city/furniture.json').then(r=>r.json()).then(rows=>{
   for(const [name,x,,z] of rows){
     const kit=name.split('/')[0],k=key(x,z);
     if(!zones.has(k))zones.set(k,new Set());
     zones.get(k).add(kit);
   }
   updates++;
   return rows.filter(([,x,,z])=>!site.overlaps(x,z,1,1)&&!site.driveway(x,z));
 });
 async function load(kit){
   const [placements,{scene:models}]=await Promise.all([manifest,loader.loadAsync('./models/'+kit+'/'+kit+'.glb')]);
   models.updateMatrixWorld(true);
   const byAsset=new Map();
   for(const [name,x,y,z,angle] of placements){
     if(!name.startsWith(kit+'/'))continue;
     if(!byAsset.has(name))byAsset.set(name,[]);
     byAsset.get(name).push({x,y,z,angle});
   }
   for(const [name,items] of byAsset){
     const asset=models.getObjectByName(name.split('/')[1]);
     if(!asset)throw new Error('Missing fixture '+name);
     const meshes=[];
     asset.traverse(o=>{
       if(!o.isMesh)return;
       const mesh=new T.InstancedMesh(o.geometry,o.material,items.length);
       mesh.name=name;mesh.count=0;mesh.visible=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
       mesh.castShadow=mesh.receiveShadow=true;
       meshes.push({mesh,bind:o.matrixWorld.clone()});scene.add(mesh);
     });
     if(!meshes.length)throw new Error('Empty fixture '+name);
     pools.set(name,meshes);
     for(const item of items){
       const k=key(item.x,item.z);
       if(!cells.has(k))cells.set(k,[]);
       dummy.position.set(item.x,item.y,item.z);dummy.rotation.y=item.angle;dummy.updateMatrix();
       cells.get(k).push({x:item.x,z:item.z,meshes,pose:dummy.matrix.clone()});
     }
   }
   updates++;
 }
 const pending=new Map();
 // Prefetch only libraries used in the next few blocks. The industrial
 // pack needn't compete with Neem's shops for the first requests.
 function prefetch(pos){
   const k=key(pos.x,pos.z);
   for(let x=-2;x<=2;x++)for(let z=-2;z<=2;z++){
     for(const kit of zones.get(k+x*1000+z)||[]){
       if(!pending.has(kit))pending.set(kit,load(kit).catch(err=>{
         pending.delete(kit);
         console.warn('Street furnishing',kit,err);
       }));
     }
   }
 }
 async function ready(pos){
   await manifest;
   prefetch(pos);
   await Promise.all(pending.values());
 }
 const temp=new T.Matrix4();
 function update(pos,mode,q){
   if(last&&q===last.q&&last.updates===updates&&last.mode===mode&&Math.hypot(last.x-pos.x,last.z-pos.z)<4)return;
   prefetch(pos);
   last={x:pos.x,z:pos.z,updates,mode,q};
   const range=mode===8?47:[44,68,91,119][q],centre=key(pos.x,pos.z);
   for(const meshes of pools.values())for(const {mesh} of meshes)mesh.count=0;
   for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){
     for(const site of cells.get(centre+dx*1000+dz)||[]){
       if((site.x-pos.x)**2+(site.z-pos.z)**2>range*range)continue;
       for(const {mesh,bind} of site.meshes)mesh.setMatrixAt(mesh.count++,temp.multiplyMatrices(site.pose,bind));
     }
   }
   for(const meshes of pools.values())for(const {mesh} of meshes){
     mesh.visible=mesh.count>0;
     if(!mesh.visible)continue;
     mesh.computeBoundingSphere();mesh.instanceMatrix.updateRange.count=mesh.count*16;
     mesh.instanceMatrix.needsUpdate=true;mesh.material.envMapIntensity=mode===9?.12:mode===8?.42:.82;
   }
 }
 return {ready,update,get count(){return pools.size}}
}
