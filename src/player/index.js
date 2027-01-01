import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {KTX2Loader} from 'three/examples/jsm/loaders/KTX2Loader.js'
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import {detail} from './detail'
import {controller} from './controller'
import {motion} from './motion'
import {boarding,pose,point} from './boarding'
import {pocket} from './pocket'
import {interactions} from './interactions'
import {projection} from './projection'
import {stairs} from './treads'
import {effects} from './effects'

export function protagonist(options){
  const {scene,renderer,site,toast,legacy,camera}=options
  const control=controller(options),cab=boarding(control),ui=pocket(options),audio=effects(options)
  const objects=interactions({...options,buy:ui.buy,control,audio})
  const root=new T.Group(),driver=pose(0,0,0,0)
  root.name='Player';root.visible=false;scene.add(root)
  const ktx=new KTX2Loader().setTranscoderPath('./society/textures/basis/').setWorkerLimit(1).detectSupport(renderer)
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).setKTX2Loader(ktx)
  let selectDetail,animate,shade,elapsed=0,wet=-1,previous=null,distance=0,shoulder=.43
  const cloth=[],empty=[]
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
        // Thin wardrobe edges fold back during flexion. Preserve a shaded
        // reverse side and soften the self-shadow offset on small features.
        if(/shirt|jeans|skin_head/i.test(m.name)){
          m.side=T.DoubleSide
          m.shadowSide=T.BackSide
        }
        if(m.normalMap){
          m.normalScale.setScalar(/shirt|jeans/i.test(m.name)?.48:.36)
          m.onBeforeCompile=shader=>{
            // Basis transcodes can drop the positive Z channel. Reconstruct
            // it from XY and fall back to the geometric normal at UV seams.
            const normals=T.ShaderChunk.normal_fragment_maps.replace(
              'normal = normalize( tbn * mapN );',
              `mapN.z=sqrt(max(.04,1.-dot(mapN.xy,mapN.xy)));
               vec3 surfaceN = normalize(tbn * mapN);
               if (dot(surfaceN,geometryNormal)>.42) normal=surfaceN;`)
            shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',normals)
            const shadow=T.ShaderChunk.shadowmap_vertex.replace(
              'directionalLightShadows[ i ].shadowNormalBias',
              '(directionalLightShadows[ i ].shadowNormalBias + .018)')
            shader.vertexShader=shader.vertexShader.replace('#include <shadowmap_vertex>',shadow)
          }
        }
        if(/eyes/i.test(m.name)){
          m.color.multiplyScalar(.68);m.roughness=.45;m.clearcoat=.55;m.clearcoatRoughness=.21
        }
        if(/hair/i.test(m.name)){
          m.alphaTest=.21;m.alphaToCoverage=true;m.roughness=.79;m.side=T.DoubleSide
        }
        if(m.map)m.map.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy())
        if(!/eye|cornea|hair|skin|teeth|head/i.test(m.name))cloth.push([m,m.color.clone(),m.roughness])
      }
    })
    animate=motion(root,model.animations)
    shade=projection(root,scene,site)
    if(legacy)legacy.visible=false
    if(!lighter) {
      // This stream contains no texture images. Failure leaves the hero intact.
      return detail(loader,root).then(select=>{selectDetail=select},err=>console.warn(err)).then(()=>root)
    }
    return root
  }).finally(()=>ktx.dispose())
  const cashGrip=new T.Vector3()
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
  const state={}
  let animationAge=0,previousWalker
  const tread=stairs(site)
  const ground=(x,z)=>tread(x,z,control.ground(x,z,previous)??previous.floor??previous.y)
  function draw(w,car,mode,quality,hidden,hideUI,external=false){
    const dt=elapsed;elapsed=0
    const subject=w||driver
    previous=subject
    if(!w)cab.ride(driver,car)
    if(w){
      camera.fov=w.first?79:58;camera.updateProjectionMatrix()
      if(!w.board){
        const side=(w.x-car.x)*Math.cos(w.yaw)+(w.z-car.z)*Math.sin(w.yaw)
        const nearCab=Math.hypot(w.x-car.x,w.z-car.z)<2.8
        const boom=control.camera(camera,w,dt,w.first,[3.42,4.7,2.28][distance],
          nearCab&&Math.abs(side)>.6?Math.sign(side)*Math.abs(shoulder):shoulder)
        state.first=!external&&boom<.24
        if(w.first){
          // The neck bends forward when looking at the shoes. Keep the
          // near plane clear of the shirt collar while leaving the hands in view.
          const reach=.132+.124*T.MathUtils.smoothstep(-w.tilt,.28,1.18)
          camera.position.x+=Math.sin(w.yaw)*reach
          camera.position.z-=Math.cos(w.yaw)*reach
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
    const available=near&&w.grounded&&Math.abs((w.x-car.x)*Math.cos(car.heading)+(w.z-car.z)*Math.sin(car.heading))>.8
    ui.update(w,label||(available?'Enter auto':''),label?'e':'f',hideUI)
    if(!animate)return
    root.visible=!hidden
    root.position.set(subject.x,subject.y,subject.z)
    root.rotation.set(0,Math.PI-subject.angle,0)
    selectDetail?.(quality,camera.position.distanceToSquared(root.position),state.first||external)
    root.updateMatrixWorld()
    const rain=mode===9
    if(rain!==wet){
      wet=rain
      for(const [m,c,r] of cloth){m.color.copy(c).multiplyScalar(rain?.76:1);m.roughness=rain?r*.63:r}
    }
    const {speed,turn,seat,drive,crouch,vy,grounded,handL,handR,footL,footR,reach}=subject
    Object.assign(state,{snapTread:tread.center,tread:subject.tread||0,bench:!!subject.busy&&!subject.busy.gesture,speed,turn,seat,drive,crouch,vy,grounded,handL,handR,footL,footR,reach,quality,ground,
      forward:(subject.forward||0)*speed,right:(subject.right||0)*speed,
      lookYaw:Math.atan2(Math.sin(subject.yaw-subject.angle),Math.cos(subject.yaw-subject.angle)),lookPitch:subject.tilt})
    if(!w){
      state.lookYaw=car.turn*.28+(options.shift.driverLook||0);state.lookPitch=0
      const hand=options.shift.cashHand
      if(hand)state.handR=point(car,hand.x,-hand.z,hand.y,cashGrip)
    }
    // Retain contact fidelity in motion. On low settings throttle only
    // steady idle or seated poses. Camera, physics and root still run each frame.
    animationAge+=dt
    const steady=!speed&&!subject.busy&&!subject.board&&!vy&&!turn&&!reach
    const interval=quality===0&&steady?(w?1/36:1/24):0
    let contacts=null
    if(animationAge>=interval||w!==previousWalker||animate.first!==state.first){
      contacts=animate(Math.min(animationAge,.1),state)
      animate.first=state.first;animationAge=0;previousWalker=w
    }
    shade(w,mode,dt)
    audio.update(dt,w,contacts||empty,mode,ui.quiet||hidden,animate.feet)
  }
  return {root,control,ready,ui,toggle,tick,draw,balcony,objects,
    spawn:pose,zoom(){distance=(distance+1)%3},swap(){shoulder=-shoulder},
    use(w,car){if(!w.board)objects.use(w,car)}}
}
