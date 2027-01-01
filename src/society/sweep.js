import {Triangle,Vector3,Box3} from 'three'

// Index static structural triangles once per streamed chunk. Holes in
// balconies, windows and stair landings remain open to the camera.
export function shellIndex(root){
  const grid=new Map(),tri=new Triangle(),box=new Box3()
  const point=new Vector3(),nearest=new Vector3()
  function add(mesh){
    if(mesh.isInstancedMesh||!mesh.userData.layers||
       !/^society\/(plaster|tile|stone|wood|fabric)$/.test(mesh.material.name))return
    const g=mesh.geometry,p=g.attributes.position,idx=g.index.array
    for(let i=0;i<mesh.userData.layers[2];i+=3){
      tri.setFromAttributeAndIndices(p,idx[i],idx[i+1],idx[i+2])
      box.setFromPoints([tri.a,tri.b,tri.c])
      if(box.max.y<.4||tri.getArea()<.04)continue
      const item=tri.clone()
      for(let x=Math.floor((box.min.x-.25)/2);x<=Math.floor((box.max.x+.25)/2);x++)
        for(let z=Math.floor((box.min.z-.25)/2);z<=Math.floor((box.max.z+.25)/2);z++){
          const key=x+128*z
          if(!grid.has(key))grid.set(key,[])
          grid.get(key).push(item)
        }
    }
  }
  const inverse=root.matrix.clone()
  function hit(x,y,z,r){
    point.set(x,y,z).applyMatrix4(inverse)
    const list=grid.get(Math.floor(point.x/2)+128*Math.floor(point.z/2))
    if(list)for(const t of list)
      if(t.closestPointToPoint(point,nearest).distanceToSquared(point)<r*r)return true
    return false
  }
  root.updateMatrix()
  inverse.copy(root.matrix).invert()
  return {add,hit,clear:()=>grid.clear()}
}
