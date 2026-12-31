import {sheet} from './surfaces'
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
   const mesh=new T.Mesh(geo,new T.MeshLambertMaterial({map:soil,color:c,side:T.DoubleSide}));shadeSurface(mesh.material,y===1.87);base.add(mesh);mesh.receiveShadow=true;mesh.renderOrder=y>1.9?3:4;
   return mesh;
 }
 // Keep the shoulder uneven in colour without projecting an aerial image.
 const land=ground(terrain.land,0x888273,1.87);
 ground(terrain.green,0x79a449,1.91);
 const sea=new T.Mesh(new T.PlaneGeometry(15000,15000),new T.MeshStandardMaterial({color:0x1c4956,roughness:.33,metalness:.16,envMapIntensity:.52}));
 sea.renderOrder=5;sea.rotation.x=-Math.PI/2;base.add(sea);
 const clock={value:0},tide=api.planar(),active={value:0};
 const origin=new T.Vector3(),up=new T.Vector3(0,1,0),look=new T.Vector3();
 // Sample the actual bank contours, including the creek, harbour and lake.
 const bank=[];
 for(const poly of source.TERRAIN.water)for(const ring of [poly.outer,...poly.holes]){
   for(let i=0;i<ring.length;i++){
     const [x,z]=ring[i],[a,b]=ring[(i+1)%ring.length];
     const n=Math.ceil(Math.hypot(x-a,z-b)/24);
     for(let j=0;j<n;j++)bank.push([x+(a-x)*j/n,z+(b-z)*j/n]);
   }
 }
 let coastX=Infinity,coastZ=Infinity,nearby=[];
 function reflect(renderer,camera,cab,mode,q,time,force){
   active.value=0;
   const {x,z}=camera.position;
   if((x-coastX)**2+(z-coastZ)**2>400){
     coastX=x;coastZ=z;
     nearby=bank.filter(([a,b])=>(a-x)**2+(b-z)**2<360**2);
   }
   sea.visible=nearby.length>0||plan.edges[current[0].edge]?.kind==='sea';
   if(!sea.visible)return;
   camera.getWorldDirection(look);
   const reach=mode===8?100:[130,175,214,285][q];
   if(plan.edges[current[0].edge]?.kind!=='sea'&&!nearby.some(([a,b])=>
       (a-x)**2+(b-z)**2<reach*reach&&(a-x)*look.x+(b-z)*look.z>-10))return;
   tide.capture(renderer,scene,camera,up,origin,[sea,cab],q,time,mode,force);
   active.value=1;
 }
 sea.material.onBeforeCompile=s=>{
   Object.assign(s.uniforms,{windField:{value:sheet("haze")},waves:clock,useTide:active,tideVP:{value:tide.vp},tideMap:{value:tide.texture}});
   s.fragmentShader='uniform float waves,useTide;uniform mat4 tideVP;uniform sampler2D tideMap,windField;\n'+s.fragmentShader.replace('#include <normal_fragment_maps>',`
     vec3 world=(vec4(vViewPosition,0.)*viewMatrix).xyz;
     vec2 p=cameraPosition.xz-world.xz;
     vec2 wind=vec2(.006,.011)*waves;
     float crest=texture2D(windField,p*.021+wind).r;
     float chop=texture2D(windField,p.yx*.057-wind).r;
     float falloff=1.-.92*smoothstep(34.,330.,length(vViewPosition));
     float ripple=2.9*(crest-.5)+.55*sin(.47*p.x+1.57*p.y+3.*chop+waves)*falloff;
     float glint=3.1*(chop-.5)+.42*sin(2.*p.x+4.*crest+waves)*falloff;
     normal=normalize(normal+mat3(viewMatrix)*vec3(.09*ripple,0.,.105*glint)*falloff);
     diffuseColor.rgb*=1.+.15*falloff*glint;
   `).replace('#include <output_fragment>',`
     if(useTide>.5){
       vec4 q=tideVP*vec4(p.x,0.,p.y,1.);
       vec2 uv=q.xy/q.w*.5+.5+vec2(glint*.006,ripple*.014)*falloff;
       float edge=smoothstep(0.,.06,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y)))*step(.01,q.w);
       float f=.02+.98*pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),5.);
       vec3 shore=texture2D(tideMap,uv).rgb*vec3(.58,.74,.8);
       outgoingLight=mix(outgoingLight,shore,edge*(.11+.65*f)*falloff);
     }
     #include <output_fragment>
   `)
 };
 let coast,current;
 const ready=Promise.all(['./models/coast/terrain.json','./city/frontage.json'].map(path=>fetch(path).then(r=>r.json()))).then(async ([field,frontage])=>{
   approaches(base,frontage,soil);
   land.removeFromParent();land.geometry.dispose();land.material.dispose();
   ground(field.land,0x888273,1.87);
   hillside(base,field.hills,soil);
   promenade(base,field.borders,source,clock);
   [coast]=await Promise.all([shoreline(base,field,clock,plan.society),lightField()]);
   if(current)coast.update(...current);
 });
 return {ready,groundLight,reflect,get stats(){return {captures:tide.captures,active:active.value}},update(pos,mode,time,q,over=false){
   if(over){sea.visible=true;active.value=0}
   setSun(mode);clock.value=time;current=[pos,mode,q,over];coast?.update(...current);
 }}
}
