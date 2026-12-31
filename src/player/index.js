import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {KTX2Loader} from 'three/examples/jsm/loaders/KTX2Loader.js'
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import {controller} from './controller'
import {motion} from './motion'
import {boarding,pose} from './boarding'
import {pocket} from './pocket'
import {interactions} from './interactions'
import {effects} from './effects'

export function protagonist(options){
  const {scene,renderer,site,plan,gps,money,toast,parked,legacy,camera}=options
  const control=controller(options),cab=boarding(control),ui=pocket(options),audio=effects(options)
  const objects=interactions({...options,buy:ui.buy,control,audio})
  const root=new T.Group(),driver=pose(0,0,0,0)
  root.name='Player';root.visible=false;scene.add(root)
  const ktx=new KTX2Loader().setTranscoderPath('./society/textures/basis/').setWorkerLimit(1).detectSupport(renderer)
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).setKTX2Loader(ktx)
  let animate,elapsed=0,wet=-1,previous=null,distance=0,shoulder=.43
  const cloth=[]
  const lighter=(navigator.deviceMemory||8)<=4||navigator.hardwareConcurrency<=3
  const ready=loader.loadAsync(lighter?'./player/driver-lod1.glb':'./player/driver.glb').then(model=>{
    root.add(model.scene)
    const known=new Set()
    model.scene.traverse(o=>{
      if(!o.isMesh)return
      o.castShadow=o.receiveShadow=true
      if(o.isSkinnedMesh)o.frustumCulled=false
      for(const m of [o.material].flat()){
        if(known.has(m))continue
        known.add(m)
        if(m.map)m.map.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy())
        if(!/eye|cornea|hair|skin|teeth|head/i.test(m.name))cloth.push([m,m.color.clone(),m.roughness])
      }
    })
    animate=motion(root,model.animations)
    if(legacy)legacy.visible=false
    return root
  }).finally(()=>ktx.dispose())
  const start=new T.Vector3(),rot=new T.Quaternion()
  let blendAge=1,blendFov
  function transition(){
    start.copy(camera.position);rot.copy(camera.quaternion);blendFov=camera.fov;blendAge=0
  }
  function toggle(w,car){
    if(!animate){toast('Getting ready to walk…');return w}
    if(w&&(w.board||w.busy||w.seat>.01||!w.grounded||w.balcony))return w
    const exit=cab.door(car,w)
    if(!exit){toast(w?'Stand beside the driver opening':'No clear exit · park with more space');return w}
    const target=cab.start(car,w,exit)
    transition()
    target.first=false;target.vx=target.vz=0
    audio.cue(w?'enter':'exit',target)
    return target
  }
  function balcony(w){
    if(!w||w.board||w.busy||w.seat>.01||!site.overlaps(w.x,w.z))return
    const a=site.local(w.x,w.z)
    if(!w.balcony)w.landing={x:w.x,y:w.y,z:w.z,angle:w.angle,yaw:w.yaw}
    const list=site.layout.balconies,b=list[w.balcony?list.indexOf(w.balcony)+1:0]
    if(b){
      const [x,h,z]=b.stand,angle=Math.atan2(b.view[0],-b.view[2])-site.yaw
      Object.assign(w,site.world(x,z,h),{angle,yaw:angle,tilt:-.15,balcony:b})
      toast(b.group+' · '+(list.indexOf(b)+1)+' / '+list.length)
    }else{Object.assign(w,w.landing);w.balcony=null;toast('Back downstairs')}
    w.vx=w.vz=w.vy=w.speed=0;w.floor=w.y;w.grounded=true
  }
  function tick(w,car,keys,dt){
    elapsed+=dt
    if(!w)return null
    if(w.board){
      if(cab.advance(w,car,dt)){transition();return null}
      if(!w.board)transition()
    }else if(!objects.tick(w,dt,car)){
      control.move(w,keys,dt,car)
    }
    return w
  }
  const state={},body=new T.Object3D()
  const ground=(x,z)=>control.ground(x,z,previous)??previous.floor??previous.y
  function draw(w,car,mode,quality,hidden,hideUI){
    const dt=elapsed;elapsed=0
    const subject=w||driver
    previous=subject
    if(!w)cab.ride(driver,car)
    if(w){
      camera.fov=w.first?73:58;camera.updateProjectionMatrix()
      if(!w.board){
        const side=(w.x-car.x)*Math.cos(w.yaw)+(w.z-car.z)*Math.sin(w.yaw)
        const nearCab=Math.hypot(w.x-car.x,w.z-car.z)<2.8
        const boom=control.camera(camera,w,dt,w.first,[3.42,4.7,2.28][distance],
          nearCab&&Math.abs(side)>.6?Math.sign(side)*Math.abs(shoulder):shoulder)
        state.first=boom<.24
        if(w.first){
          camera.position.x+=Math.sin(w.yaw)*.082
          camera.position.z-=Math.cos(w.yaw)*.082
          camera.position.y+=Math.sin(w.speed*1.8+performance.now()*.002)*.006
        }
      }else{
        const a=car.heading+w.board.sign*1.21
        camera.position.set(car.x+Math.sin(a)*3.44,car.y+1.43,car.z-Math.cos(a)*3.44)
        camera.lookAt((w.x+car.x)*.5,car.y+.93,(w.z+car.z)*.5)
        state.first=false
      }
    }else state.first=false
    if(blendAge<1){
      blendAge=Math.min(1,blendAge+dt*2.45)
      const t=1-blendAge*blendAge*(3-2*blendAge)
      camera.position.lerp(start,t);camera.quaternion.slerp(rot,t)
      camera.fov=T.MathUtils.lerp(camera.fov,blendFov,t);camera.updateProjectionMatrix()
    }
    const label=w&&!w.board?objects.prompt(w,car):''
    const near=w&&!w.board&&!w.busy&&!w.balcony&&w.seat<.01&&Math.abs(w.y-car.y)<.48&&Math.hypot(w.x-car.x,w.z-car.z)<2.3
    ui.update(w,label||(near?'Enter auto':''),label?'e':'f',hideUI)
    if(!animate)return
    root.visible=!hidden
    root.position.set(subject.x,subject.y,subject.z)
    root.rotation.set(0,Math.PI-subject.angle,0)
    root.updateMatrixWorld()
    const rain=mode===9
    if(rain!==wet){
      wet=rain
      for(const [m,c,r] of cloth){m.color.copy(c).multiplyScalar(rain?.76:1);m.roughness=rain?r*.63:r}
    }
    const {speed,turn,seat,drive,crouch,vy,grounded,handL,handR,footL,footR,reach}=subject
    Object.assign(state,{speed,turn,seat,drive,crouch,vy,grounded,handL,handR,footL,footR,reach,quality,ground,
      forward:(subject.forward||0)*speed,right:(subject.right||0)*speed,
      lookYaw:Math.atan2(Math.sin(subject.yaw-subject.angle),Math.cos(subject.yaw-subject.angle)),lookPitch:subject.tilt})
    if(!w){state.lookYaw=car.turn*.28;state.lookPitch=0}
    const contacts=animate(Math.min(dt,.2),state)
    audio.update(dt,w,contacts||[],mode,ui.quiet||hidden,camera)
  }
  return {root,control,ready,ui,toggle,tick,draw,balcony,objects,
    spawn:pose,zoom(){distance=(distance+1)%3},swap(){shoulder=-shoulder},
    use(w,car){if(!w.board)objects.use(w,car)}}
}
