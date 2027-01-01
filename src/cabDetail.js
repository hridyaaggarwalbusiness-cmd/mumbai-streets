import {BufferAttribute,BufferGeometry} from 'three'
import {MeshoptSimplifier as simplify} from 'meshoptimizer'

// Share positions, UVs and normals. Bound collapse error in metres to
// protect thin bars and seams. Only exterior views use the reduced indices.
export function cabDetail(hero){
  const pairs=[]
  let reduced=false
  const ready=simplify.supported?simplify.ready.then(async()=>{
    const meshes=[]
    hero.traverse(o=>{
      const g=o.geometry
      if(o.isMesh&&g.index?.count>2400&&!g.groups.length&&!o.material.transparent)meshes.push(o)
    })
    for(const o of meshes){
      const g=o.geometry,p=g.attributes.position
      const [indices]=simplify.simplify(new Uint32Array(g.index.array),p.array,3,
        3*Math.floor(g.index.count*.13),.006,['ErrorAbsolute'])
      if(indices.length<.9*g.index.count){
        const low=new BufferGeometry()
        low.boundingSphere=g.boundingSphere
        low.boundingBox=g.boundingBox
        low.attributes=g.attributes
        low.setIndex(new BufferAttribute(new g.index.array.constructor(indices),1))
        pairs.push({o,g,low})
        if(reduced)o.geometry=low
      }
      await new Promise(resolve=>setTimeout(resolve,0))
    }
  }):Promise.resolve()
  return {ready,select(next){
    if(next===reduced)return
    reduced=next
    for(const {o,g,low} of pairs)o.geometry=next?low:g
  }}
}
