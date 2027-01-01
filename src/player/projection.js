import * as T from 'three'

// Local contact layer under the directional shadow map. Project the actual
// armature, including the airborne pose. Never project across open stairs.
export function projection(root,scene,site) {
  const c=document.createElement('canvas')
  c.width=c.height=192
  const ctx=c.getContext('2d'),tex=new T.CanvasTexture(c)
  tex.generateMipmaps=false;tex.minFilter=T.LinearFilter
  const mat=new T.MeshBasicMaterial({map:tex,color:0x1b1320,transparent:true,depthWrite:false})
  const patch=new T.Mesh(new T.PlaneGeometry(6,6),mat)
  patch.visible=false;patch.rotation.x=-Math.PI/2;scene.add(patch)
  const nodes=new Map(),segments=[]
  function joint(name){
    if(!nodes.has(name))nodes.set(name,{bone:root.getObjectByName('Bip01_'+name),x:0,z:0})
    return nodes.get(name)
  }
  function link(a,b,width){segments.push([joint(a),joint(b),width*32])}
  link('Pelvis','Spine2',.32);link('Spine2','Neck',.26);link('Neck','Head',.19)
  for(const s of ['L_','R_']){
    link('Spine2',s+'UpperArm',.14);link(s+'UpperArm',s+'Forearm',.1)
    link(s+'Forearm',s+'Hand',.078);link(s+'Thigh',s+'Calf',.15)
    link(s+'Calf',s+'Foot',.105);link(s+'Foot',s+'Toe0',.095)
  }
  const fixtures=[[353,1343,91],[353,190,70],[-64,308,56],[353,766,87],[473,1456,82],
    [477,1570,82],[570,1516,75],[2028,533,93],[2077,702,73],[2110,899,62],
    [1290,343,61],[1518,322,87],[726,341,76],[624,1115,69],[1175,1066,68],
    [1470,1031,76],[1810,1075,80],[1711,310,63]].map(([x,z,h])=>site.world(x,z,h))
  const roadLights=[]
  let age=1,search=0
  ctx.lineCap='round';ctx.strokeStyle='black'
  return (w,mode,dt)=>{
    age+=dt;search-=dt
    patch.visible=!!(w&&root.visible&&!w.tread&&!w.board&&!w.balcony)
    if(!patch.visible)return
    const y=w.floor??w.y
    let sx=.82/.52,sz=.56/.52
    mat.opacity=mode===7?.31:.105
    if(mode!==7){
      if(search<=0){
        search=1;roadLights.length=0
        scene.traverseVisible(o=>{
          if(!o.isInstancedMesh||!['lamp','heritage'].includes(o.name))return
          const a=o.instanceMatrix.array
          for(let i=0;i<o.count;i++){
            const j=i*16,x=a[j+12],z=a[j+14]
            if(Math.abs(x-w.x)<24&&Math.abs(z-w.z)<24)
              roadLights.push({x,y:a[j+13]+(o.name==='lamp'?6:4),z})
          }
        })
      }
      let d=Infinity
      for(const list of [fixtures,roadLights])for(const p of list){
        const dx=w.x-p.x,dz=w.z-p.z,r=dx*dx+dz*dz,h=p.y-y
        if(r<d&&h>1.2&&r<4*h*h){
          d=r;sx=dx/h;sz=dz/h
          mat.opacity=(mode===9?.52:.23)/(1+r*.055)
        }
      }
    }
    const length=Math.max(1,Math.hypot(sx,sz)/1.42)
    sx/=length;sz/=length
    patch.position.set(w.x+sx,y+.008,w.z+sz)
    if(age<1/30)return
    age=0
    ctx.clearRect(0,0,192,192)
    for(const p of nodes.values()){
      if(!p.bone)continue
      const a=p.bone.matrixWorld.elements,h=a[13]-y
      p.x=96+32*(a[12]-patch.position.x+sx*h)
      p.z=96+32*(a[14]-patch.position.z+sz*h)
    }
    for(const [a,b,width] of segments){
      if(!a.bone||!b.bone)continue
      ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(a.x,a.z);ctx.lineTo(b.x,b.z);ctx.stroke()
    }
    tex.needsUpdate=true
  }
}
