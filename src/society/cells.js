import * as T from 'three'

// Split the perimeter into independently culled cells. Assign entire
// triangles by centroid and compute conservative bounds from all corners.
// Cells share attribute buffers and are always disposed together.
export function perimeter(g,list){
  const limits=[0,0,0,0]
  for(const {lod,g:layer} of list)
    for(let i=0;i<=lod;i++)limits[i]+=layer.index.count
  const cells=new Map(),p=g.attributes.position,idx=g.index.array
  const point=new T.Vector3()
  for(let i=0;i<idx.length;i+=3){
    const a=idx[i],b=idx[i+1],c=idx[i+2]
    const key=Math.floor((p.getX(a)+p.getX(b)+p.getX(c))/84)+
      16*Math.floor((p.getZ(a)+p.getZ(b)+p.getZ(c))/84)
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
