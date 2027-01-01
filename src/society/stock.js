import * as T from 'three'
const S=.03
const colour=c=>new T.Color(typeof c==='string'?parseInt(c.replace('#',''),16):c)
const css=c=>'#'+colour(c).getHexString()
function geometry(kind){
  let g
  if(['bottle','jar','pot','can'].includes(kind)){
    const profiles={
      bottle:[[0,0],[.43,0],[.49,.05],[.49,.59],[.44,.66],[.22,.74],[.19,.91],[.23,.95],[.21,1],[0,1]],
      jar:[[0,0],[.44,0],[.5,.07],[.5,.8],[.44,.87],[.42,1],[0,1]],
      pot:[[0,0],[.31,0],[.45,.8],[.5,.83],[.5,.97],[.44,1],[.4,.82],[0,.81]],
      can:[[0,0],[.49,0],[.5,.95],[.47,1],[0,1]]}
    g=new T.LatheGeometry(profiles[kind].map(p=>new T.Vector2(...p)),kind==='pot'?12:8)
  }else if(['bulb','rock','flower'].includes(kind)){
    g=new T.IcosahedronGeometry(.5,kind==='bulb'?1:0).translate(0,.5,0)
  }else if(kind==='grass'){
    g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute([-.45,0,0,.45,0,0,-.28,.52,.13,.32,.52,.13,.06,1,.5],3))
    g.setIndex([0,1,2,2,1,3,2,3,4]);g.computeVertexNormals()
  }else if(kind==='leaf'){
    g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute([0,0,-.5,-.48,.44,-.05,0,.57,.05,.46,.37,-.05,.15,1,.5],3))
    g.setIndex([0,2,1,0,3,2,2,4,1,3,4,2]);g.computeVertexNormals()
  }else{
    const bag=kind==='packet'||kind==='pouch'
    g=new T.BoxGeometry(1,1,1,bag?3:1,bag?7:1,1).translate(0,.5,0)
    if(bag){
      const p=g.attributes.position
      for(let i=0;i<p.count;i++){
        const y=p.getY(i)
        const gusset=kind==='pouch'
        p.setX(i,p.getX(i)*(gusset?1.02-.19*y:.91+.115*Math.cos(y*13))+(gusset?-.11:.12)*y*y)
        p.setZ(i,p.getZ(i)*(gusset?.96-.9*y:.04+.67*Math.sin(y*Math.PI)**.69)+.11*y+.085*Math.cos(y*29+p.getX(i)*3))
      }
      g.computeVertexNormals()
    }
  }
  g.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count*3).fill(1),3))
  return g
}
export function stock({instances,signs},lib,register){
  const groups=new Map(),dummy=new T.Object3D(),shapes=new Map()
  for(const row of instances){
    // Slats and cartons share the exact same unit box and transform.
    const [id,lod,kind,,,,,,,,mat]=row,key=[id,lod,kind==='slat'?'box':kind,mat].join('/')
    if(!groups.has(key))groups.set(key,[])
    groups.get(key).push(row)
  }
  for(const rows of groups.values()){
    const [id,lod,kind,,,,,,,,mat]=rows[0]
    if(!shapes.has(kind))shapes.set(kind,geometry(kind))
    const mesh=new T.InstancedMesh(shapes.get(kind),lib.get(mat),rows.length)
    rows.forEach(([,,,x,y,z,w,h,d,c,,r],i)=>{
      dummy.position.set(x*S,(y-1)*S,z*S)
      dummy.rotation.y=-r
      dummy.scale.set(w*S,h*S,d*S)
      dummy.updateMatrix()
      mesh.setMatrixAt(i,dummy.matrix)
      mesh.setColorAt(i,colour(c))
    })
    mesh.computeBoundingSphere()
    register(id,lod,mesh)
  }
  if(!signs.length)return
  // One shared, mipmapped text atlas per sector. The panels are actual
  // surfaces with baked normals, not screen-space UI.
  const sorted=signs.slice().sort((a,b)=>b[7]-a[7])
  const canvas=document.createElement('canvas'),c=canvas.getContext('2d')
  const spots=new Map()
  let u=2,v=2,line=0
  for(const [,,label,,,,w,h,bg,fg] of sorted){
    const key=[label,bg,fg].join('/')
    if(spots.has(key))continue
    const height=Math.round(Math.min(170,Math.max(26,h*8))),width=Math.round(Math.min(1350,height*w/h))
    if(u+width+4>2048){u=2;v+=line+5;line=0}
    spots.set(key,{u,v,width,height})
    u+=width+5;line=Math.max(line,height)
  }
  canvas.width=2048;canvas.height=v+line+2
  const batches=new Map()
  for(const [id,lod,label,x,y,z,w,h,bg,fg,r] of sorted){
    const spot=spots.get([label,bg,fg].join('/'))
    const {u,v,width,height}=spot
    if(!spot.drawn){
      c.fillStyle=css(bg);c.fillRect(u-2,v-2,width+4,height+4)
      c.fillStyle=css(fg)
      c.font='bold '+(height*.86)+'px "Noto Sans Devanagari", "DejaVu Sans", sans-serif'
      c.textAlign='center';c.textBaseline='middle'
      c.save();c.translate(u+width/2,v+height*.54)
      c.scale(width*.93/Math.max(1,c.measureText(label).width),1)
      if(id==='store'&&h>15){c.strokeStyle='#e3d996';c.lineWidth=height*.064;c.strokeText(label,0,0)}
      c.fillText(label,0,0);c.restore()
      spot.drawn=true
    }
    const key=id+'/'+lod
    if(!batches.has(key))batches.set(key,{id,lod,verts:[],uv:[]})
    const b=batches.get(key)
    for(const [i,j] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
      const a=(i-.5)*w
      b.verts.push((x+Math.cos(r)*a)*S,(y-1+(j-.5)*h)*S,(z+Math.sin(r)*a)*S)
      b.uv.push((u+i*width)/2048,1-(v+(1-j)*height)/canvas.height)
    }
  }
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
  const material=new T.MeshStandardMaterial({map:tex,roughness:.62,side:T.DoubleSide,emissiveMap:tex,emissive:0x463926})
  material.userData.atlas=true
  for(const {id,lod,verts,uv} of batches.values()){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(verts,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.computeVertexNormals()
    register(id,lod,new T.Mesh(g,material))
  }
}
