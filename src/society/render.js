import {shellIndex} from './sweep'
import {perimeter,plantingBatch} from './cells'
import {scrollwork} from './rail'
import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {materials} from './materials'
import {stock} from './stock'
const units=.03
const pivots={gateWest:[270,1345],gateEast:[436,1345],officeDoor:[656,1136]}
const chunks=['entrance','a','cd','b','court','garden']
// Each level is additive. Keep the surveyed shells and balcony rails across
// the courtyard, but avoid submitting individual jars, flowers and fittings
// from the opposite wing in Play Low. Distances are in metres.
const detailRanges=[[4.5,9,43,135],[17,42,92,180],[22,55,115,210],[47,89,165,225]]
// Retain the recessed window frames, lamps, shade and planter boxes
// across the entrance view. The much denser iron scrolls have a line proxy.
const wingRanges=[5,18,43,135]
const plantingRanges=[3.5,7,15,135]
const vergeRanges=[4,12,27,135]
const hardwareRanges=[4.5,9,21,135]
function rangesFor(id){
  if(id==='aWing')return wingRanges
  if(id==='verges')return vergeRanges
  if(id==='garden'||id==='setbacks')return plantingRanges
  if(id==='entrance'||id==='store')return hardwareRanges
  return detailRanges[0]
}
function detail(distance,limits,previous,margin){
  let n=0
  while(n<4&&distance>limits[n]+(n>=previous?margin:0))n++
  return n
}
function frond(){
  // Dense middle and interrupted outer leaflets. UVs follow the bent
  // ten-sector radial fans in garden.py at every canopy detail level.
  const canvas=document.createElement('canvas'),c=canvas.getContext('2d')
  canvas.width=canvas.height=512;c.fillStyle='black';c.fillRect(0,0,512,512)
  c.translate(256,256)
  let seed=30519
  function rng(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  for(let i=0;i<14;i++){
    c.rotate(Math.PI*2/14)
    const length=165+71*rng()
    c.strokeStyle='#fff';c.lineWidth=3.5
    c.beginPath();c.moveTo(0,0);c.lineTo(length,0);c.stroke()
    for(let j=0;j<19;j++){
      c.save();c.translate(length*(.06+j*.049),0)
      c.rotate((j%2===0?1:-1)*(.42+.81*rng()))
      c.scale(.61+rng()*.52,.41+rng()*.60)
      c.fillStyle='white';c.beginPath();c.moveTo(0,0)
      c.quadraticCurveTo(17,14,39,1);c.quadraticCurveTo(19,-13,0,0);c.fill();c.restore()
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
         vec2 st=projected.xy/projected.w*.5+.5+reliefNormal.xy*.046;
         float border=smoothstep(0.,.06,min(min(st.x,st.y),min(1.-st.x,1.-st.y)))*step(.001,projected.w);
         float grazing=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),5.);
         vec3 incident=texture2D(societyImage,st).rgb;
         float skim=border*societyWet*(.18+.54*sqrt(grazing))*(.54+.46*bed);
         outgoingLight=outgoingLight*(1.-.63*skim)+incident*skim*1.38;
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
    const key=[id,o.material.name||finish].join('/')
    if(!grouped.has(key))grouped.set(key,[])
    const g=o.geometry
    g.applyMatrix4(o.matrixWorld)
    grouped.get(key).push({g,lod:Number(lod)})
    o.material.dispose()
  })
  for(const [key,list] of grouped){
    // Append each finer layer to the same index buffer. A draw range
    // switch never uploads a second copy of the structure to the GPU.
    const [id,finish]=key.split('/')
    list.sort((a,b)=>b.lod-a.lod)
    const g=list.length>1?mergeGeometries(list.map(e=>e.g)):list[0].g
    // After applying the GLB transform normals are unit vectors. Keep
    // positions and survey UVs full precision, halve the normal stream.
    const normal=g.attributes.normal
    if(normal?.array instanceof Float32Array&&!normal.isInterleavedBufferAttribute){
      const packed=new Int16Array(normal.array.length)
      for(let i=0;i<packed.length;i++)packed[i]=Math.round(T.MathUtils.clamp(normal.array[i],-1,1)*32767)
      g.setAttribute('normal',new T.BufferAttribute(packed,3,true))
    }
    if(id==='setbacks'&&g.index.count>3600){
      for(const part of perimeter(g,list)){
        const mesh=new T.Mesh(part,lib.get(finish))
        const counts=part.userData.layers
        mesh.userData.layers=counts
        register(id,counts.findLastIndex(n=>n>0),mesh)
      }
      g.dispose()
      continue
    }
    const mesh=new T.Mesh(g,lib.get(finish))
    const counts=[0,0,0,0]
    for(const item of list){
      for(let i=0;i<=item.lod;i++)counts[i]+=item.g.index.count
      if(list.length>1)item.g.dispose()
    }
    mesh.userData.layers=counts
    register(id,list[0].lod,mesh)
    if((id==='garden'||id==='verges')&&['canopy','wood','leaf'].includes(finish)&&g.index.count>9000){
      // Shell queries keep the original wood indices while the GPU prefix changes.
      if(finish==='wood')g.setIndex(g.index.clone())
      mesh.userData.plants=plantingBatch(g,list)
    }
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
  const shell=shellIndex(root)
  const rain=drips(root),pools=new Map(),fixtures=new Map()
  let lib,ground,live=false,version=0,ready=Promise.resolve(),errors=[]
  function register(id,lod,mesh){
    const key=id+'/'+lod
    let group=pools.get(key)
    if(!group){
      group=new T.Group();group.name=id;group.userData={lod,low:rangesFor(id)}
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
      if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();bounds.union(mesh.geometry.boundingBox)
    }
    mesh.castShadow=!mesh.material.transparent&&!mesh.material.userData.atlas
    const data=mesh.userData
    data.cast=mesh.castShadow
    data.bounds=mesh.isInstancedMesh?mesh.boundingBox:mesh.geometry.boundingBox
    // A single planting batch wraps the whole plot. Its aggregate box
    // encloses the courtyard even though the trees grow on the perimeter.
    // Use the authored distant crowns and trunks as the Play Low silhouette.
    data.minimum=id==='setbacks'&&['society/canopy','society/wood'].includes(mesh.material.name)?3:0
    if(mesh.isInstancedMesh){
      data.instances=mesh.count
      // The garden exporter distributes grass clumps in seeded random order.
      // A prefix preserves their distribution without rewriting instance data.
      data.grass=id==='garden'&&mesh.geometry.index?.count===9
    }
    mesh.updateMatrix();mesh.matrixAutoUpdate=false
    mesh.receiveShadow=true
    if(!pivots[id])shell.add(mesh)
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
    if(family==='canopy'){leaves.alphaMap=frond();leaves.alphaTest=.47;leaves.shadowSide=T.DoubleSide}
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
        try{await load(chunk,generation)}catch(e){if(generation===version){errors.push(chunk);console.error(chunk,e)}}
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
    }).catch(e=>{if(generation===version){errors.push('textures');console.error(e)}})
  }
  function close(){
    version++;live=false;shell.clear()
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
  const point=new T.Vector3(),rails=scrollwork(root)
  const at=new T.Vector3(2110*units,4.5,706*units)
  let lastDistance=Infinity,lastTime=0,closing=0
  function update(pos,mode,time,quality){
    const d=Math.hypot(pos.x-site.center.x,pos.z-site.center.z)
    if(time>lastTime&&time-lastTime<.5)
      closing=T.MathUtils.clamp((lastDistance-d)/(time-lastTime),0,24)
    lastDistance=d;lastTime=time
    if(!live&&d<240+closing*2)open()
    if(live&&d>304)close()
    root.visible=live&&d<225
    if(!live||!root.visible)return
    lib.update(mode,time);rain(time,mode)
    const q=site.local(pos.x,pos.z)
    point.set(q.x*units,Math.max(1,pos.y-site.height),q.z*units)
    const low=quality===0
    // Project each authored feature threshold to pixels. Bound the scale
    // so mobile keeps the silhouette and 4K does not force every tiny prop.
    const focal=renderer.domElement.height*.5*camera.projectionMatrix.elements[5]
    const density=quality===3?1:T.MathUtils.clamp(focal/(low?430:740),.72,1.4)
    let tubes=false
    for(const group of pools.values()){
      const data=group.userData
      const limits=low?data.low:detailRanges[quality]
      const wing=group.name==='aWing'
      // Protect the balcony silhouette in metres, independent of the
      // dynamic resolution. Keep fine hardware on screen-space LOD.
      const distance=data.box.distanceToPoint(point)/(wing?Math.max(.95,density):density)
      let level=detail(distance,limits,data.quality===quality?data.level:4,low?1.25:2.8)
      if(wing){
        data.keep=distance<(data.keep?122:115)
        if(data.keep)level=Math.min(level,distance<65?1:2)
      }
      group.visible=level<=data.lod
      // Re-evaluate every child when switching presets, even when the
      // previous group's level matches. A hidden group may reopen later.
      if(!wing&&!low&&data.quality===quality&&level===data.level)continue
      data.level=level
      data.quality=quality
      if(!group.visible)continue
      for(const mesh of group.children){
        const m=mesh.userData
        // Store stock and flower pots have much tighter bounds than the
        // facade. Keep moving gate and office-door batches on their hinge.
        const d=low&&!pivots[group.name]?m.bounds.distanceToPoint(point)/(wing?Math.max(.95,density):density):distance
        let wanted=low?Math.max(m.minimum,detail(d,limits,m.level??4,1.25)):level
        if(wing&&data.keep){
          // These finishes carry the balcony furniture and window reveals.
          const trim=['society/wood','society/fabric','society/lightWarm'].includes(mesh.material.name)
          wanted=Math.min(wanted,trim&&distance<(m.trim?65:60)?1:2)
          m.trim=trim&&wanted<=1
          if(mesh.material.name==='society/metal'&&wanted<=1)tubes=true
        }
        m.level=low?wanted:undefined
        mesh.visible=wanted<=data.lod
        if(!mesh.visible)continue
        // The court-light sheet supplies baked contact occlusion for distant
        // details. Never spend a second pass on blades of grass or groceries.
        mesh.castShadow=m.cast&&(!low||(!mesh.isInstancedMesh&&(d<24||data.lod===3&&(wing||limits===detailRanges[0]))))
        if(m.grass)mesh.count=low?Math.ceil(m.instances*.25):m.instances
        if(m.plants){
          m.layers=m.plants(point,density,low?limits:null,detail,wanted)
          mesh.visible=m.layers[0]>0
          mesh.geometry.setDrawRange(0,m.layers[0])
        }else if(m.layers)mesh.geometry.setDrawRange(0,m.layers[wanted])
      }
    }
    rails(point.distanceTo(at),focal,tubes)
    for(const [id,hinge] of fixtures){
      hinge.rotation.y=id==='officeDoor'?-site.door*1.55:(id==='gateWest'?-1:1)*1.2627963*site.gate
    }
  }
  // Three tests spheres by default. Long thin facades and planting bands
  // need a second, tighter local box test. Restrict this to one pass at a
  // time so a culled batch can still cast shadows or appear in a mirror.
  const planes=new T.Frustum(),clip=new T.Matrix4(),omitted=[],trimmed=[]
  function preparePass(eye,reflected,shadow){
    if(!root.visible)return
    clip.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse).multiply(root.matrix)
    planes.setFromProjectionMatrix(clip)
    for(const group of pools.values()){
      if(!group.visible||pivots[group.name])continue
      for(const o of group.children){
        if(!o.visible||shadow&&o.castShadow)continue
        const data=o.userData
        if(!planes.intersectsBox(data.bounds)){
          omitted.push(o)
          o.visible=false
        }else if(reflected&&data.layers){
          // Wet paving blurs subpixel details. Keep the actual shell and
          // balcony layer and leave the close fixtures to the direct view.
          const count=data.layers[2]
          if(!count){
            omitted.push(o)
            o.visible=false
          }else if(count<o.geometry.drawRange.count){
            data.savedCount=o.geometry.drawRange.count
            trimmed.push(o)
            o.geometry.setDrawRange(0,count)
          }
        }
      }
    }
  }
  function restorePass(){
    for(const o of omitted)o.visible=true
    for(const o of trimmed)o.geometry.setDrawRange(0,o.userData.savedCount)
    omitted.length=trimmed.length=0
  }
  return {root,update,preparePass,restorePass,hit:shell.hit,get ground(){return ground},get ready(){return ready},get stats(){
    return {live,errors,groups:pools.size,visible:[...pools.values()].filter(g=>g.visible).length}
  }}
}
