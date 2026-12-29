import {groundLight,lightField,setSun,shadeSurface} from './occlusion'
import {approaches} from './approaches'
import * as T from 'three'
import {hillside,promenade,shoreline} from './coast'
export function landscape(scene,api,IMG){
 const {plan,terrain}=api,source=plan.source;
 const base=new T.Group();scene.add(base);
 const soil=new T.Texture(IMG.plaster);soil.colorSpace=T.SRGBColorSpace;soil.wrapS=soil.wrapT=T.RepeatWrapping;soil.needsUpdate=true;
 function ground(tris,c,y){
   const geo=new T.BufferGeometry();
   const v=tris.flatMap(t=>[t[0],y,t[1],t[2],y,t[3],t[4],y,t[5]]);
   geo.setAttribute('position',new T.Float32BufferAttribute(v,3));
   geo.setAttribute('uv',new T.Float32BufferAttribute(tris.flat().map(x=>x/17),2));
   geo.computeVertexNormals();
   const mesh=new T.Mesh(geo,new T.MeshLambertMaterial({map:soil,color:c,side:T.DoubleSide}));shadeSurface(mesh.material,y===1.87);base.add(mesh);mesh.receiveShadow=true;
   return mesh;
 }
 // Keep the shoulder uneven in colour without projecting an aerial image.
 const land=ground(terrain.land,0x888273,1.87);
 ground(terrain.green,0x79a449,1.91);
 const sea=new T.Mesh(new T.PlaneGeometry(15000,15000),new T.MeshStandardMaterial({color:0x386577,roughness:.29,metalness:.28}));
 sea.rotation.x=-Math.PI/2;base.add(sea);
 const clock={value:0};
 sea.material.onBeforeCompile=s=>{
   s.uniforms.waves=clock;
   s.fragmentShader='uniform float waves;\n'+s.fragmentShader.replace('#include <normal_fragment_maps>',`
     vec3 world=(vec4(vViewPosition,0.)*viewMatrix).xyz;
     vec2 p=cameraPosition.xz-world.xz;
     float ripple=sin(1.57*p.x+1.1*p.y+waves)+.4*sin(3.*p.y+sin(6.*p.x)+2.*waves)+.2*sin(12.*p.y+2.*waves);
     float glint=sin(4.*p.x+ripple+waves);
     float falloff=1.-.82*smoothstep(55.,465.,length(vViewPosition));
     normal=normalize(normal+mat3(viewMatrix)*vec3(.09*ripple,0.,.105*glint)*falloff);
     diffuseColor.rgb*=1.+.15*falloff*glint;
   `)
 };
 let coast,current;
 const ready=Promise.all(['./models/coast/terrain.json','./city/frontage.json'].map(path=>fetch(path).then(r=>r.json()))).then(async ([field,frontage])=>{
   approaches(base,frontage,soil);
   land.removeFromParent();land.geometry.dispose();land.material.dispose();
   ground(field.land,0x888273,1.87);
   hillside(base,field.hills,soil);
   promenade(base,field.borders,source,clock);
   [coast]=await Promise.all([shoreline(base,field,clock),lightField()]);
   if(current)coast.update(...current);
 });
 return {ready,groundLight,update(pos,mode,time,q,over=false){
   setSun(mode);clock.value=time;current=[pos,mode,q,over];coast?.update(...current);
 }}
}
