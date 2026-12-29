import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'

// Both libraries contain one mesh per independent item. Only highly local
// instances are submitted. A held or missing kit cannot block road contact.
export function furniture(scene){
 const loader=new GLTFLoader(),pools=new Map(),cells=new Map();
 const dummy=new T.Object3D();
 let last,updates=0;
 const key=(x,z)=>Math.floor(x/128)*1000+Math.floor(z/128);
 const manifest=fetch('./city/furniture.json').then(r=>r.json());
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
       mesh.name=name;mesh.count=0;mesh.visible=false;mesh.frustumCulled=false;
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
 let pending=null;
 const ready=()=>pending??=Promise.all(['curb','workshop'].map(kit=>load(kit).catch(e=>console.warn('Street furnishing',kit,e))));
 const temp=new T.Matrix4();
 function update(pos,mode,q){
   ready();
   if(last&&q===last.q&&last.updates===updates&&last.mode===mode&&Math.hypot(last.x-pos.x,last.z-pos.z)<4)return;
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
     mesh.instanceMatrix.needsUpdate=true;mesh.material.envMapIntensity=mode===9?.12:mode===8?.42:.82;
   }
 }
 return {ready,update,get count(){return pools.size}}
}
