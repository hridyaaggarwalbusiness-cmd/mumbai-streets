import * as T from 'three'

// Survey coordinates from Wing.rail in blender/society/a.py. At courtyard
// distances the five-sided tubes are subpixel. Keep their curved profile
// in one line batch, fading in only after the metal tubes leave the buffer.
export function scrollwork(root){
  const vertices=[]
  for(const z of [511,901])for(const y of [100,200])for(let i=0;i<12;i++){
    const u=z+(i-5.5)*146/12
    for(const sign of [-1,1]){
      let a=u,b=y+22.65
      for(const [x,h] of [[3.57,6],[4.12,8],[3,11.88],[0,13],[-3.36,11.55],[-3.76,9.76],[-2.1,6.62],[1,6.6],[1,9.51],[.33,9.51]]){
        vertices.push(2073,b,a,2073,y+22.65+h*sign,u+x*sign)
        a=u+x*sign;b=y+22.65+h*sign
      }
    }
  }
  // Keep both bars legible even if a tube projects below one sample.
  for(const z of [511,901])for(const y of [100,200]){
    for(const h of [8,36])vertices.push(2072,y+h,z-73,2072,y+h,z+73)
    // Return the railing to the wall at both ends of each balcony.
    for(const end of [z-73,z+73]){
      for(let k=0;k<6;k++){
        const x=2108-k*6
        vertices.push(x,y+7,end,x,y+36,end)
      }
    }
    for(let k=-2;k<=2;k++)vertices.push(2072,y+8,z+k*36.5,2072,y+36,z+k*36.5)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.scale(.03,.03,.03)
  const mat=new T.LineBasicMaterial({color:0x332a27,transparent:true,depthWrite:false})
  const mesh=new T.LineSegments(geo,mat)
  mesh.visible=false
  root.add(mesh)
  return (distance,focal,tubes)=>{
    const pixels=focal*.00744/Math.max(1,distance)
    mat.opacity=Math.min(.78,.42+pixels*.85)*(1-T.MathUtils.smoothstep(distance,70,82))
    mesh.visible=!tubes&&distance<82
  }
}
