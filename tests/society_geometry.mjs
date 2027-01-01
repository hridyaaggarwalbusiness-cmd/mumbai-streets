import assert from 'node:assert/strict'
import * as T from 'three'
import {shellIndex} from '../src/society/sweep.js'
import {perimeter} from '../src/society/cells.js'
import {occludeTraffic,restoreTraffic} from '../src/society/occlusion.js'
import {scrollwork} from '../src/society/rail.js'

const root=new T.Group()
root.rotation.y=.77
root.position.set(152,2,-341)
const index=shellIndex(root)
const geom=new T.BufferGeometry()
geom.setAttribute('position',new T.Float32BufferAttribute([0,3,0,4,3,0,0,3,4,32,3,0,33,3,0,32,3,2],3))
geom.setIndex([0,1,2,3,4,5])
const mesh=new T.Mesh(geom)
mesh.material.name='society/plaster'
mesh.userData.layers=[6,6,3,3]
index.add(mesh)
const test=(x,y,z)=>{
  const w=new T.Vector3(x,y,z).applyMatrix4(root.matrix)
  return index.hit(w.x,w.y,w.z,.19)
}
assert.ok(test(1,2.85,1))
assert.ok(test(1,3.15,1))
assert.ok(!test(1,2.65,1))
assert.ok(!test(3,3,3))
assert.ok(!test(32.1,3,1))
index.clear()
assert.ok(!test(1,3,1))
const cells=perimeter(geom,[3,1].map(lod=>({lod,g:{index:{count:3}}})))
assert.equal(cells.length,2)
assert.deepEqual(cells.map(g=>g.userData.layers),[[3,3,3,3],[3,3,0,0]])
for(const g of cells){
  assert.equal(g.attributes.position,geom.attributes.position)
  for(const i of g.index.array)assert.ok(g.boundingBox.containsPoint(new T.Vector3().fromBufferAttribute(g.attributes.position,i)))
}
const site={height:2,local:(x,z)=>({x,z})}
const cars=[510,706,610].map(z=>({n:2,g:{visible:true,position:{x:2500,z,y:2}}}))
occludeTraffic(site,{x:1500,z:510,y:4},cars)
assert.deepEqual(cars.map(c=>c.g.visible),[false,true,true])
restoreTraffic()
assert.ok(cars.every(c=>c.g.visible))
const rails=scrollwork(root)
rails(51,360,false)
assert.ok(root.children[0].visible)
rails(4,360,true)
assert.ok(!root.children[0].visible)
console.log('Structural camera sweep, spatial cells, coverage and railing proxy passed.')

import {plantingBatch} from '../src/society/cells.js'
const plants=geom.clone()
const batch=plantingBatch(plants,[3,1].map(lod=>({lod,g:{index:{count:3}}})))
const select=d=>d>10?3:0
const eye=new T.Vector3(0,3,0)
assert.deepEqual(batch(eye,1,[],select,0),[3,3,3,3])
const version=plants.index.version
batch(eye,1,[],select,0)
assert.equal(plants.index.version,version,'stationary view uploaded again')
assert.deepEqual(batch(eye,1,null,select,0),[6,6,3,3])
assert.deepEqual(plants.index.array,geom.index.array)
