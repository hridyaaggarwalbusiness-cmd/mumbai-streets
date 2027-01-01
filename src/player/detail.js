// Reuse a single animated rig and material set, including all six facial
// weights. Only the vertex/index streams change. The two gltfpack exports
// use the same joints and differ by <1 mm in their position quantisation.
export async function detail(loader, root) {
  const {scene} = await loader.loadAsync('./player/driver-mesh.glb')
  const lower = new Map(), pairs = []
  scene.traverse(o=>{
    if(!o.isSkinnedMesh)return
    lower.set(o.material.name,o)
    o.material.dispose()
  })
  root.traverse(o=>{
    if(!o.isSkinnedMesh)return
    const other=lower.get(o.material.name)
    if(!other || other.skeleton.bones.some((b,i)=>b.name!==o.skeleton.bones[i]?.name) ||
       JSON.stringify(other.morphTargetDictionary)!==JSON.stringify(o.morphTargetDictionary))
      throw Error('Incompatible character LOD for '+o.material.name)
    pairs.push([o,o.geometry,other.geometry])
  })
  let reduced=false
  return (quality,distanceSquared,first)=>{
    const useLow=!first&&(quality===0 || (quality===1&&distanceSquared>(reduced?24:32)))
    if(useLow===reduced)return
    reduced=useLow
    for(const [o,fine,coarse] of pairs)o.geometry=reduced?coarse:fine
  }
}
