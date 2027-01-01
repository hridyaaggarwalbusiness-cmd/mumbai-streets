import * as T from 'three';

const maps=new Map(),loader=new T.TextureLoader();
const panorama={value:null},day={value:1},bounce={value:null};
let probe=-1,request=-1;
export function sheet(name,color=false,rx=1,ry=1){
 const key=[name,rx,ry].join('/');
 if(maps.has(key))return maps.get(key);
 let done;
 const task=new Promise(r=>done=r);
 const tex=loader.load('./models/light/'+name+'.webp',()=>done(tex),undefined,()=>{
   console.warn('Texture unavailable',name);done(null);
 });
 tex.name=name;tex.userData.shared=true;tex.userData.loaded=task;
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(rx,ry);
 if(color)tex.colorSpace=T.SRGBColorSpace;
 tex.anisotropy=color?4:2;
 maps.set(key,tex);
 return tex;
}
export function pbr(name,strength,rx=1,ry=1){
 return {normalMap:sheet(name+'-n',false,rx,ry),normalScale:new T.Vector2(strength,strength),
         roughnessMap:sheet(name+'-r',false,rx,ry)};
}
// The scan's R and G channels share one GPU texture and one UV set.
// All five surfaces are dielectrics. Base colour alone uses sRGB decoding.
export function scan(name,strength,rx=1,ry=rx){
 const key='scan-'+name;
 const data=pbr(key,strength,rx,ry);
 return {...data,map:sheet(key+'-c',true,rx,ry),
         aoMap:data.roughnessMap,aoMapIntensity:.88};
}
export function lighting(plan){
 let previous;
 function update(pos,mode){
   day.value=mode===9?.087:mode===8?.64:1;
   if(previous&&Math.hypot(previous.x-pos.x,previous.z-pos.z)<18)return;
   previous={x:pos.x,z:pos.z};
   const id=plan.district(pos.x,pos.z).id;
   if(request===id)return;
   request=id;
   const tex=sheet('probe-'+id,true);
   tex.wrapT=T.ClampToEdgeWrapping;
   tex.userData.loaded.then(t=>{if(t&&request===id){panorama.value=t;probe=id}});
 }
 bounce.value=sheet('bounce');
 bounce.value.flipY=false;
 bounce.value.wrapS=bounce.value.wrapT=T.ClampToEdgeWrapping;
 return {update,async ready(){
   // A failed TextureLoader request also leaves an empty sampler.
   await Promise.all([...maps.values()].map(async t=>{
     if(!await t.userData.loaded)throw Error('Could not load '+t.name+'.webp. Reload to retry.');
     await t.image.decode?.();
   }));
 },get stats(){
  return {probe,bounce:!!bounce.value.image,loaded:[...maps.values()].filter(t=>t.image).map(t=>t.name)}
 }};
}
// Linear irradiance from the offline cosine-weighted hemisphere integration.
// Bounce is stored at street height. Reduce its influence above the first floors.
export function indirect(s,point='groundPoint'){
 Object.assign(s.uniforms,{cityBounce:bounce,cityDay:day});
 s.fragmentShader='uniform sampler2D cityBounce; uniform float cityDay;\n'+s.fragmentShader.replace(
   '#include <aomap_fragment>',`
   #include <aomap_fragment>
   vec3 energy=texture2D(cityBounce,${point}.xz/5120.+.5).rgb;
   float low=1.-smoothstep(2.4,14.,${point}.y);
   reflectedLight.indirectDiffuse*=1.-low*.17;
   reflectedLight.indirectDiffuse+=diffuseColor.rgb*energy*cityDay*low*.58;
   `);
}
export function reflective(s){
 Object.assign(s.uniforms,{cityProbe:panorama,cityDay:day});
 s.fragmentShader='uniform sampler2D cityProbe; uniform float cityDay;\n'+s.fragmentShader.replace('#include <output_fragment>',`
    vec3 eyeVector=normalize(vViewPosition);
    vec3 localRay=inverseTransformDirection(reflect(-eyeVector,normal),viewMatrix);
    vec2 probeUV=vec2(atan(localRay.z,localRay.x)*.15915494,asin(clamp(localRay.y,-1.,1.))*.31830989)+.5;
    float edgeReflect=.06+.94*pow(1.-clamp(dot(normal,eyeVector),0.,1.),5.);
    vec3 reflectedCity=texture2D(cityProbe,probeUV,1.3).rgb;
    outgoingLight=mix(outgoingLight,reflectedCity*cityDay,.16+.61*edgeReflect);
    #include <output_fragment>
 `);
}
export function dressModel(o){
 const m=o.material;
 if(m.userData.finished)return;
 m.userData.finished=true;
 if(m.name==='Smoked glass'||m.name==='Glass'){
   m.onBeforeCompile=reflective;
   return;
 }
 const shop=m.name==='Weathered';
 if(!shop&&m.name!=='Mineral wash')return;
 // Preserve authored stock colours. Mineral walls carry the full
 // weathered plaster set. glTF UVs run downwards, with derivative tangents.
 const finish=scan('lime',shop?.24:.66,1.28);
 finish.normalScale.y*=-1;
 for(const t of [finish.map,finish.normalMap,finish.roughnessMap])t.flipY=false;
 if(shop)delete finish.map;
 else m.map?.dispose();
 Object.assign(m,finish);
 m.onBeforeCompile=s=>{
   s.vertexShader='varying vec3 facadePoint;\n'+s.vertexShader.replace('#include <project_vertex>',`
     #include <project_vertex>
     facadePoint=(modelMatrix*vec4(transformed,1.)).xyz;
   `);
   s.fragmentShader='varying vec3 facadePoint;\n'+s.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     // Damp plinth, dust and slight limewash variation between properties.
     float foot=1.-smoothstep(2.13,2.96+.14*sin(facadePoint.x*3.+facadePoint.z),facadePoint.y);
     diffuseColor.rgb*=mix(vec3(1.),vec3(.62,.56,.47),foot);
   `);
   indirect(s,'facadePoint');
 };
}


// Weather-aware district reflections for curved lacquer and wet fabric.
// Broader lobes on vinyl retain the nap near normal incidence.
export function coachwork(shader,cloth){
 Object.assign(shader.uniforms,{localEnv:panorama,localSun:day});
 shader.fragmentShader='uniform sampler2D localEnv; uniform float localSun;\n'+shader.fragmentShader.replace(
   '#include <output_fragment>',`
    vec3 toward=normalize(vViewPosition);
    float rim=pow(1.-clamp(dot(toward,normal),0.,1.),3.);
    vec3 ray=inverseTransformDirection(reflect(-toward,normal),viewMatrix);
    vec2 coord=vec2(atan(ray.z,ray.x)*.15915494,asin(clamp(ray.y,-1.,1.))*.31830989)+.5;
    vec3 colour=texture2D(localEnv,coord,${cloth?'2.4':'1.1'}).rgb;
    float sheen=${cloth?'.021+.13*rim':'.049+.31*rim'};
    if(localSun<.1){
      // Resolve bright shop windows separately from the blue skylight
      // on rain-darkened surfaces. Only the shallow reflection lobe warms.
      float windowBand=smoothstep(.014,.17,ray.y)*(1.-smoothstep(.27,.56,ray.y));
      float light=dot(colour,vec3(.21,.72,.07));
      vec3 spill=vec3(1.,.55,.19)*windowBand*smoothstep(.16,.59,light);
      colour=colour*vec3(.31,.38,.49)+spill*.67;
      sheen*=1.36;
    }else colour*=localSun;
    outgoingLight+=colour*sheen;
    #include <output_fragment>
   `);
}
