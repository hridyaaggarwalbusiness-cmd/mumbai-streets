import * as T from 'three';
import {sheet,pbr} from './surfaces';

// One set of four extruded profiles for the intermediate mesh tier and
// close street cornices. Atlas gutters prevent bleeding at oblique angles.
export function detailing(root){
 const profiles=[],temp=new T.Object3D(),tint=new T.Color();
 const mat=new T.MeshStandardMaterial({map:sheet('trim-c',true),...pbr('trim',.68),metalness:.09});
 for(let i=0;i<4;i++){
   const geo=new T.BoxGeometry(),uv=geo.attributes.uv;
   for(let j=0;j<uv.count;j++)uv.setXY(j,uv.getX(j)*(i===3?1:3),1-(i+.026+.948*(1-uv.getY(j)))/4);
   const mesh=new T.InstancedMesh(geo,mat,1200);
   mesh.name='Cornice '+i;mesh.count=0;mesh.receiveShadow=true;
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
   root.add(mesh);profiles.push(mesh);
 }
 function reset(){for(const m of profiles)m.count=0}
 function enrich(l,near,d){
   if(l.landmark||l.id==='court')return;
   const housing=l.id.startsWith('home'),shop=l.id.startsWith('arcade');
   const s=Math.sin(l.a),c=Math.cos(l.a);
   function part(k,x,y,z,w,h,depth,shade=1){
     const m=profiles[k];
     if(m.count>=m.instanceMatrix.count)return;
     temp.position.set(l.x+x*c+z*s,2.11+y,l.z+z*c-x*s);
     temp.rotation.y=l.a;temp.scale.set(w,h,depth);temp.updateMatrix();
     m.setMatrixAt(m.count,temp.matrix);
     m.setColorAt(m.count++,tint.setScalar(shade));
   }
   if(shop||housing){
     const line=shop?3.55:3.28;
     part(l.seed%3,0,line+.035,5.11,12.04,.195,.41);
     if(near){
       if(shop){
         for(const x of [-3,3])part((l.seed+(x<0?1:0))%4,x,3.401,5.37,5.76,.118,.18);
       }else if(l.seed%4!==1){
         for(const x of [-5.8,5.8])part(3,x,.38,4.94,.4,.65,.26);
       }
       return;
     }
     // Projected galleries preserve depth between full mesh and distant bake.
     for(let y=line+3.08;y<l.h-2;y+=3.1)
       part(l.seed%3,0,y,5.14,11.98,.175,l.seed%3?.55:1.02,.83);
     if(shop)part(1,0,3.09,5.28,11.7,.24,.85);
     if(l.seed%3&&l.h>15)part(3,l.seed%4-2,l.h-.18,-.33,2.33,1.42,2.56);
   }else if(!near&&l.id.startsWith('tower')){
     part(3,0,4.36,9.86,24.25,.42,2.1);
     for(let y=12;y<l.h-2;y+=10.4)part(2,0,y,0,24.3,.46,20.37);
     part(3,0,l.h+.66,0,8,1.45,8);
   }else if(!near)part(3,0,5.36,10,21.94,.35,1.32);
 }
 function finish(){
   for(const m of profiles){
     m.visible=m.count>0;
     if(!m.visible)continue;
     m.computeBoundingSphere();
     m.instanceMatrix.updateRange.count=m.count*16;m.instanceMatrix.needsUpdate=true;
     m.instanceColor.updateRange.count=m.count*3;m.instanceColor.needsUpdate=true;
   }
 }
 return {reset,enrich,finish};
}
