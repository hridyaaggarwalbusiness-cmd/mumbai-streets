import * as T from 'three'
import {distance,tangent} from './network'
export function landscape(scene,api,IMG){
 const {plan,terrain}=api,source=plan.source;
 const base=new T.Group();scene.add(base);
 function ground(tris,c,y){
   const geo=new T.BufferGeometry();
   const v=tris.flatMap(t=>[t[0],y,t[1],t[2],y,t[3],t[4],y,t[5]]);
   geo.setAttribute('position',new T.Float32BufferAttribute(v,3));
   geo.setAttribute('uv',new T.Float32BufferAttribute(tris.flat().map(x=>x/17),2));
   geo.computeVertexNormals();
   const map=new T.Texture(IMG.plaster);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.needsUpdate=true;
   const mesh=new T.Mesh(geo,new T.MeshLambertMaterial({map,color:c,side:T.DoubleSide}));base.add(mesh);mesh.receiveShadow=true;
 }
 ground(terrain.land,0xb0a38b,1.87);ground(terrain.green,0x689040,1.91);
 const sea=new T.Mesh(new T.PlaneGeometry(15000,15000),new T.MeshStandardMaterial({color:0x326071,roughness:.28,metalness:.32}));
 sea.rotation.x=-Math.PI/2;base.add(sea);
 const clock={value:0};
 sea.material.onBeforeCompile=s=>{
   s.uniforms.waves=clock;
   s.fragmentShader='uniform float waves;\n'+s.fragmentShader.replace('#include <normal_fragment_maps>',`
     vec3 world=(vec4(vViewPosition,0.)*viewMatrix).xyz;
     vec2 p=cameraPosition.xz-world.xz;
     float ripple=sin(2.*p.x+1.1*p.y+waves)+.4*sin(3.*p.y+sin(6.*p.x)+2.*waves)+.2*sin(12.*p.y+2.*waves);
     normal=normalize(normal+mat3(viewMatrix)*vec3(.08*ripple,0.,.14*sin(4.*p.x+ripple+waves)));
   `)
 };
 for(const [x,z,h] of source.TERRAIN.hill_centres_xz_peak_m){
   const shape=new T.SphereGeometry(1,48,22);
   const a=shape.attributes.position;
   for(let i=0;i<a.count;i++)a.setY(i,a.getY(i)*(.92+.08*Math.sin(11*a.getX(i)+3*a.getZ(i))+.04*Math.sin(23*a.getZ(i))));
   shape.computeVertexNormals();
   const hill=new T.Mesh(shape,new T.MeshLambertMaterial({color:0x486135}));
   hill.scale.set(178,h,145);hill.position.set(x,0,z);base.add(hill);
 }
 return {update(pos,mode,time,q,over=false){clock.value=time}}
}
