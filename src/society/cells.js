import * as T from 'three'

// Split the perimeter into independently culled cells. Assign entire
// triangles by centroid and compute conservative bounds from all corners.
// Cells share attribute buffers and are always disposed together.
export function perimeter(g,list,size=28){
  const limits=[0,0,0,0]
  for(const {lod,g:layer} of list)
    for(let i=0;i<=lod;i++)limits[i]+=layer.index.count
  const cells=new Map(),p=g.attributes.position,idx=g.index.array
  const point=new T.Vector3()
  for(let i=0;i<idx.length;i+=3){
    const a=idx[i],b=idx[i+1],c=idx[i+2]
    const key=Math.floor((p.getX(a)+p.getX(b)+p.getX(c))/(3*size))+
      16*Math.floor((p.getZ(a)+p.getZ(b)+p.getZ(c))/(3*size))
    let cell=cells.get(key)
    if(!cell){
      cell={layers:[0,0,0,0],indices:[],bounds:new T.Box3()}
      cells.set(key,cell)
    }
    for(let j=0;j<4;j++)if(i<limits[j])cell.layers[j]+=3
    cell.indices.push(a,b,c)
    for(let j=i;j<i+3;j++)cell.bounds.expandByPoint(point.fromBufferAttribute(p,idx[j]))
  }
  const result=[]
  for(const {indices,bounds,layers} of cells.values()){
    const part=new T.BufferGeometry()
    part.attributes=g.attributes
    part.userData.layers=layers
    part.setIndex(indices)
    part.boundingBox=bounds
    part.boundingSphere=bounds.getBoundingSphere(new T.Sphere())
    result.push(part)
  }
  return result
}

// One draw per finish, with only the local planting cells at full detail.
// Keep coarse layers first so the reflection pass can still trim the prefix.
export function plantingBatch(g,list){
  const cells=perimeter(g,list,9)
  const levels=new Uint8Array(cells.length).fill(255)
  const counts=[0,0,0,0]
  const buffer=g.index
  buffer.setUsage(T.DynamicDrawUsage)
  return (point,density,limits,select,base)=>{
    let dirty=false
    for(let i=0;i<cells.length;i++){
      const distance=cells[i].boundingBox.distanceToPoint(point)/density
      const next=limits?select(distance,limits,levels[i],1.25):base
      if(next!==levels[i])dirty=true
      levels[i]=next
    }
    if(dirty){
      let offset=0
      for(let layer=3;layer>=0;layer--){
        for(let i=0;i<cells.length;i++){
          if(levels[i]>layer)continue
          const part=cells[i],layers=part.userData.layers
          const start=layers[layer+1]||0,end=layers[layer]
          if(end===start)continue
          buffer.array.set(part.index.array.subarray(start,end),offset)
          offset+=end-start
        }
        counts[layer]=offset
      }
      if(offset){
        buffer.updateRange.count=offset
        buffer.needsUpdate=true
      }
    }
    return counts
  }
}
