// Offline test of the real GLTFLoader and Three.js instance matrices. No GPU.
// Run from the repo root. Only image decoding and Canvas are stubbed.
import assert from 'node:assert/strict'
import * as T from 'three'
import {readFile} from 'node:fs/promises'
import {plazas} from '../../src/city/plazas.js'
const root='http://localhost/'
globalThis.self=globalThis
globalThis.Request=class extends Request{constructor(path,options){super(new URL(path,root),options)}}
const nativeFetch=globalThis.fetch;
globalThis.ProgressEvent=class {constructor(type,args){Object.assign(this,{type},args)}}
globalThis.createImageBitmap=async()=>({width:1024,height:1024})
globalThis.document={createElement:()=>({getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})})}
globalThis.fetch=async r=>{
 const path=typeof r==='string'?r:r.url
 if(path.startsWith('blob:'))return nativeFetch(path)
 return new Response(await readFile('public'+new URL(path,root).pathname))
}
const scene=new T.Scene()
const district=plazas(scene,null,p=>{const actor=new T.Group();p.add(actor);return actor},[new T.Group(),new T.Group()])
district.update({x:-126,z:-29},7,0,2)
await district.ready
const rows=JSON.parse(await readFile('public/models/plazas/sites.json'))
const types=new Set(rows.map(r=>r[0]));types.delete('person');types.delete('truck');types.delete('bus')
const visible=new Set()
const pose=new T.Matrix4()
assert(scene.children.some(o=>o.name==='Forecourt / florist'&&o.visible))
let peak=0,triangles=0
for(const mode of [7,8,9])for(const q of [0,1,2,3])for(const [,x,z] of rows){
 district.update({x,z},mode,0,q)
 let fixtures=0,shadows=0,cost=0,calls=0
 for(const o of scene.children){
   if(!o.isInstancedMesh||!o.visible)continue
   assert(o.count>0&&o.count<=o.instanceMatrix.count)
   if(o.name==='Forecourt / contact')shadows=o.count
   else {
     const name=o.name.split(' / ')[1]
     visible.add(name)
     fixtures+=o.count
     assert(o.material.isMeshStandardMaterial&&o.material.map&&o.material.vertexColors)
     assert(o.geometry.attributes.uv)
     assert(Number.isFinite(o.boundingSphere.radius))
   }
   for(let i=0;i<o.count;i++){
     o.getMatrixAt(i,pose)
     assert(pose.elements.every(Number.isFinite))
   }
   calls++;cost+=(o.geometry.index?.count??o.geometry.attributes.position.count)*o.count/3
 }
 assert.equal(fixtures,shadows)
 peak=Math.max(peak,calls);triangles=Math.max(triangles,cost)
}
assert.deepEqual(visible,types)
district.update({x:-2250,z:2150},7,0,1)
assert(scene.children.every(o=>!o.visible))
console.log({models:visible.size,peak,triangles,positions:rows.length})
