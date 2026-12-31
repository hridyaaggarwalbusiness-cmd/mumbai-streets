import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {materials} from './materials'
import {stock} from './stock'
const units=.03
const pivots={gateWest:[270,1345],gateEast:[436,1345],officeDoor:[656,1136]}
const chunks=['entrance','cd','a','b','court','garden']
function frond(){
  // Dense middle and interrupted outer leaflets. UVs follow the bent
  // ten-sector radial fans in garden.py at every canopy detail level.
  const canvas=document.createElement('canvas'),c=canvas.getContext('2d')
  canvas.width=canvas.height=512;c.fillStyle='black';c.fillRect(0,0,512,512)
  c.translate(256,256)
  let seed=30519
  function rng(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  for(let i=0;i<17;i++){
    c.rotate(Math.PI*2/17)
    const length=165+71*rng()
    c.strokeStyle='#fff';c.lineWidth=5
    c.beginPath();c.moveTo(0,0);c.lineTo(length,0);c.stroke()
    for(let j=0;j<19;j++){
      c.save();c.translate(length*(.06+j*.049),0)
      c.rotate((j%2===0?1:-1)*(.42+.81*rng()))
      c.scale(.67+rng()*.52,.68+rng()*.62)
      c.fillStyle='white';c.beginPath();c.moveTo(0,0)
      c.quadraticCurveTo(17,18,44,1);c.quadraticCurveTo(19,-18,0,0);c.fill();c.restore()
    }
  }
  return new T.CanvasTexture(canvas)
}
function water(lib,reflection){
  const mat=lib.get('paving'),original=mat.onBeforeCompile
  mat.onBeforeCompile=s=>{
    original(s)
    s.uniforms.societyImage={value:reflection.texture}
    s.uniforms.societyVP={value:reflection.vp}
    s.fragmentShader='uniform sampler2D societyImage;uniform mat4 societyVP;\n'+s.fragmentShader.replace(
      '#include <output_fragment>',`
       if(societyRain>.5){
         vec4 projected=societyVP*vec4(societyPoint,1.);
         vec2 st=projected.xy/projected.w*.5+.5+reliefNormal.xy*.052;
         float border=smoothstep(0.,.06,min(min(st.x,st.y),min(1.-st.x,1.-st.y)))*step(.001,projected.w);
         float grazing=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),5.);
         vec3 incident=texture2D(societyImage,st).rgb;
         outgoingLight=mix(outgoingLight,incident,border*societyWet*(.26+.62*grazing));
       }
       #include <output_fragment>`)
  }
  return mat
}

function packMeshes(scene,lib,register){
  const grouped=new Map()
  scene.updateMatrixWorld(true)
  scene.traverse(o=>{
    if(!o.isMesh)return
    const [id,lod,finish]=o.name.split('__')
    const key=[id,lod,o.material.name||finish].join('/')
    if(!grouped.has(key))grouped.set(key,[])
    const g=o.geometry
    g.applyMatrix4(o.matrixWorld)
    grouped.get(key).push(g)
    o.material.dispose()
  })
  for(const [key,list] of grouped){
    const [id,lod,finish]=key.split('/')
    const g=list.length>1?mergeGeometries(list):list[0]
    if(list.length>1)list.forEach(o=>o.dispose())
    register(id,Number(lod),new T.Mesh(g,lib.get(finish)))
  }
}
function drips(root){
  const p=[]
  for(const [x,y,z,width] of [[448,122,1369,274],[558,100,344,340],[1220,105,350,195],[982,108,1034,350],[1618,102,1065,354],[2071,100,407,555]]){
    for(let i=0;i<48;i++){
      const f=width*(.5+.5*Math.cos(i*45.12))
      for(const d of [0,.037])p.push((x+(x<500||x>2000?0:f))*units,y*units+d,(z+(x<500||x>2000?f:0))*units)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  const m=new T.LineBasicMaterial({color:0xdce9ef,transparent:true,opacity:.31,depthWrite:false})
  const clock={value:0}
  m.onBeforeCompile=s=>{
    s.uniforms.tick=clock
    s.vertexShader='uniform float tick;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float stage=fract(.91*tick+dot(position.xz,vec2(1.94,2.99)));
      transformed.y-=stage*stage*3.75;`)
  }
  const lines=new T.LineSegments(g,m);lines.frustumCulled=false;root.add(lines)
  return (t,mode)=>{lines.visible=mode===9;clock.value=t}
}
export function society(scene,renderer,camera,site,reflection){
  const root=new T.Group(),loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const base=site.world(0,0)
  root.name='Gokuldham Society';root.position.set(base.x,base.y,base.z);root.rotation.y=site.yaw
  scene.add(root)
  const rain=drips(root),pools=new Map(),fixtures=new Map()
  let lib,ground,live=false,version=0,ready=Promise.resolve(),errors=[]
  function register(id,lod,mesh){
    const key=id+'/'+lod
    let group=pools.get(key)
    if(!group){
      group=new T.Group();group.name=id;group.userData={lod}
      const pivot=pivots[id]
      if(pivot){
        if(!fixtures.has(id)){
          const hinge=new T.Group()
          hinge.position.set(pivot[0]*units,0,pivot[1]*units)
          fixtures.set(id,hinge);root.add(hinge)
        }
        const hinge=fixtures.get(id)
        group.position.copy(hinge.position).multiplyScalar(-1)
        hinge.add(group)
      }else root.add(group)
      pools.set(key,group)
      group.userData.box=new T.Box3()
    }
    const bounds=group.userData.box
    if(mesh.isInstancedMesh){
      mesh.computeBoundingBox();bounds.union(mesh.boundingBox)
    }else{
      mesh.geometry.computeBoundingBox();bounds.union(mesh.geometry.boundingBox)
    }
    mesh.castShadow=!mesh.material.transparent&&!mesh.material.userData.atlas
    mesh.receiveShadow=true
    group.add(mesh)
  }
  async function load(name,generation){
    const url='./society/'+name
    const [model,extras]=await Promise.all([loader.loadAsync(url+'.glb'),fetch(url+'.json').then(r=>r.json())])
    if(generation!==version){
      model.scene.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}})
      return
    }
    packMeshes(model.scene,lib,register)
    stock(extras,lib,register)
  }
  function open(){
    live=true;errors=[]
    const generation=++version
    root.updateMatrixWorld(true)
    lib=materials(renderer,root.matrixWorld.clone().invert())
    ground=water(lib,reflection)
    for(const family of ['leaf','canopy']){
    const leaves=lib.get(family),previous=leaves.onBeforeCompile
    if(family==='canopy'){leaves.alphaMap=frond();leaves.alphaTest=.46}
    leaves.onBeforeCompile=s=>{
      previous(s)
      s.vertexShader='uniform float societyTime,societyRain;\n'+s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vec4 leafSeed=vec4(position,1.);
        #ifdef USE_INSTANCING
          leafSeed=instanceMatrix*leafSeed;
        #endif
        float bend=sin(societyTime*1.76+dot(leafSeed.xyz,vec3(.56,1.2,.43)));
        transformed.x+=(.016+.024*societyRain)*bend*smoothstep(.15,3.,leafSeed.y);`)
    }
    }
    const queue=chunks.slice()
    async function worker(){
      while(queue.length&&generation===version){
        const chunk=queue.shift()
        try{await load(chunk,generation)}catch(e){errors.push(chunk);console.error(chunk,e)}
        await new Promise(r=>setTimeout(r,2))
      }
    }
    ready=Promise.all([lib.ready,worker(),worker()]).then(()=>{
      if(generation!==version)return
      // Prime one mesh per shader while approaching from the city. Reuse
      // the same light configuration and target as the production renderer.
      const cache=new Set(),warm=new T.Scene()
      warm.environment=scene.environment;warm.fog=scene.fog
      warm.children=scene.children.filter(o=>o.isLight)
      for(const g of pools.values())for(const m of g.children){
        const signature=m.material.name+'-'+!!m.isInstancedMesh
        if(cache.has(signature))continue
        cache.add(signature);warm.children.push(m)
      }
      if(!location.hash.includes('still')&&'requestIdleCallback' in window)
        requestIdleCallback(()=>{if(generation===version)renderer.compile(warm,camera)},{timeout:1800})
    }).catch(e=>{errors.push('textures');console.error(e)})
  }
  function close(){
    version++;live=false
    const collected=new Set()
    for(const group of pools.values()){
      group.removeFromParent()
      for(const o of group.children){
        collected.add(o.geometry)
        if(o.isInstancedMesh)o.dispose()
        if(o.material.userData.atlas){collected.add(o.material);collected.add(o.material.map)}
      }
    }
    for(const o of collected)o.dispose()
    for(const o of fixtures.values())o.removeFromParent()
    pools.clear();fixtures.clear();lib.get('canopy').alphaMap.dispose();lib.dispose();ground=lib=null
  }
  const point=new T.Vector3()
  function update(pos,mode,time,quality){
    const d=Math.hypot(pos.x-site.center.x,pos.z-site.center.z)
    if(!live&&d<240)open()
    if(live&&d>304)close()
    root.visible=live&&d<225
    if(!live)return
    lib.update(mode,time);rain(time,mode)
    const q=site.local(pos.x,pos.z)
    point.set(q.x*units,Math.max(1,pos.y-site.height),q.z*units)
    for(const group of pools.values()){
      const {box,lod}=group.userData
      const limit=[[11,17,22,47],[28,42,55,89],[79,92,115,165],[135,180,210,225]][lod][quality]
      group.visible=box.distanceToPoint(point)<limit+(group.visible?2.8:0)
    }
    for(const [id,hinge] of fixtures){
      hinge.rotation.y=id==='officeDoor'?-site.door*1.55:(id==='gateWest'?-1:1)*1.2627963*site.gate
    }
  }
  return {root,update,get ground(){return ground},get ready(){return ready},get stats(){
    return {live,errors,groups:pools.size,visible:[...pools.values()].filter(g=>g.visible).length}
  }}
}
