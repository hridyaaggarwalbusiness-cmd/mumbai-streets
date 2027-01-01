import * as T from 'three'

// One target per plane. Each sample is reprojected from the last capture,
// so a moving camera can reuse reflections at a lower rate than the main pass.
export function planar(type=T.UnsignedByteType){
 const target=new T.WebGLRenderTarget(2,2,{type}),eye=new T.PerspectiveCamera();
 const vp=new T.Matrix4(),deck=new T.Plane(),clip=new T.Vector4(),corner=new T.Vector4(),dir=new T.Vector3();
 const previous=new T.Vector3(),rotation=new T.Quaternion();
 let stamp=-1,lastKey,captures=0;
 function capture(renderer,scene,camera,normal,point,hidden,quality,time,key,force,estate){
   const w=[192,384,544,800][quality],h=Math.round(w/camera.aspect);
   if(!force&&key===lastKey&&target.width===w&&target.height===h&&time>=stamp&&
      time-stamp<1/[9,18,28,60][quality]&&rotation.angleTo(camera.quaternion)<.025&&previous.distanceToSquared(camera.position)<.25)return;
   target.setSize(w,h);
   deck.setFromNormalAndCoplanarPoint(normal,point);
   eye.position.copy(camera.position).addScaledVector(normal,-2*deck.distanceToPoint(camera.position));
   camera.getWorldDirection(dir).reflect(normal);
   eye.up.set(0,1,0).applyQuaternion(camera.quaternion).reflect(normal);
   eye.lookAt(dir.add(eye.position));
   eye.projectionMatrix.copy(camera.projectionMatrix);
   eye.updateMatrixWorld();
   // Oblique near plane clips submerged objects and the underside of ramps.
   deck.applyMatrix4(eye.matrixWorldInverse);
   clip.set(deck.normal.x,deck.normal.y,deck.normal.z,deck.constant-.019);
   const m=eye.projectionMatrix.elements;
   corner.set((Math.sign(clip.x)+m[8])/m[0],(Math.sign(clip.y)+m[9])/m[5],-1,(1+m[10])/m[14]);
   clip.multiplyScalar(2/clip.dot(corner));
   m[2]=clip.x;m[6]=clip.y;m[10]=clip.z+1;m[14]=clip.w;
   eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
   vp.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse);
   const saved=renderer.getRenderTarget(),auto=renderer.shadowMap.autoUpdate;
   const flags=hidden.map(o=>o.visible);
   try{
     hidden.forEach(o=>o.visible=false);
     renderer.shadowMap.autoUpdate=false;
     renderer.setRenderTarget(target);
     estate?.preparePass(eye,true,false);
     renderer.render(scene,eye);
     previous.copy(camera.position);rotation.copy(camera.quaternion);
     stamp=time;lastKey=key;captures++;
   }finally{
     estate?.restorePass();
     renderer.setRenderTarget(saved);
     renderer.shadowMap.autoUpdate=auto;
     hidden.forEach((o,i)=>o.visible=flags[i]);
   }
 }
 return {vp,texture:target.texture,capture,get captures(){return captures}};
}
