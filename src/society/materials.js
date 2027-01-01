// One instance per streamed society. All close finishes share two atlas
// textures. The floor has dedicated UASTC sheets for small bevels and joints.
import * as T from 'three';
import {KTX2Loader} from 'three/examples/jsm/loaders/KTX2Loader.js';
import {scan,reflective,indirect} from '../city/surfaces.js';

const root='./society/textures/';
const atlas={wood:0,tile:1,metal:2,brass:2,fabric:3};
const finishes={
  plaster:[.98],tile:[.93],paving:[1],stone:[.87],wood:[.91],
  metal:[.88,.67],vitreous:[.21,.34,.79],glass:[.095,.13,.145],bottle:[.16,.12,.39],
  light:[.27],lightWarm:[.35],lightBlue:[.24],leaf:[.88],canopy:[.84],
  fabric:[1],sign:[.51],soil:[1],brass:[.63,.96],water:[.12,.09,.67]
};
const lightColours={light:0xffeace,lightWarm:0xffb864,lightBlue:0xc9edff};

function weatherSpace(shader,uniforms){
  Object.assign(shader.uniforms,uniforms);
  shader.vertexShader='varying vec3 societyPoint;\n'+shader.vertexShader.replace(
    '#include <project_vertex>',`
    #include <project_vertex>
    vec4 sPos=vec4(transformed,1.);
    #ifdef USE_INSTANCING
      sPos=instanceMatrix*sPos;
    #endif
    societyPoint=(modelMatrix*sPos).xyz;`);
  shader.fragmentShader=`
    varying vec3 societyPoint;
    uniform float societyTime,societyRain;
    uniform sampler2D societyGrain;
  `+shader.fragmentShader;
}

// Generated relief and tint atlas. R pigment, G roughness, B metal mask
// (warm pigment on the concrete), A occlusion. Normal texture A is height.
function relief(shader,key){
  const pavement=key==='paving',index=atlas[key];
  const lookup=pavement?`
    // The paver stones share one continuous diagonally laid bond,
    // including across the painted flower and parking stripes.
    vec2 societyUV=mat2(.8660254,.5,-.5,.8660254)*vMapUv;
    float nearField=1.-smoothstep(3.,11.,length(vViewPosition));
    vec2 plan=normalize(cameraPosition-societyPoint).xz;
    float height=texture2D(normalMap,societyUV).a;
    societyUV+=plan*.006*(1.-height)*nearField;
    vec4 pigment=texture2D(map,societyUV);
    vec3 reliefNormal=texture2D(normalMap,societyUV).xyz*2.-1.;
    float age=texture2D(map,societyUV.yx*.118+.29).r;
    vec2 block=floor(societyUV*10.);
    float repairs=fract(sin(dot(block,vec2(81.3,17.8)))*574.12);
    float grit=texture2D(societyGrain,societyPoint.xz*.147).g;
    float track=sin(societyPoint.x*1.13+sin(societyPoint.z*1.71))*.45+.5;
    float bed=smoothstep(.4,.84,height);
    float blemish=smoothstep(.46,.69,grit*.69+track*.29)*smoothstep(.15,.81,repairs);
    diffuseColor.rgb=mix(vec3(.154,.066,.032),diffuseColor.rgb,.40+.60*bed);
    diffuseColor.rgb*=1.-.263*blemish;
    float weathering=texture2D(societyGrain,societyUV*.76).g;
    float erosion=smoothstep(.42,.67,weathering+repairs*.083-.081);
    float touch=step(.865,repairs)*smoothstep(.32,.61,age);
    diffuseColor.rgb*=.916+.139*repairs-.074*touch;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.47,.177,.096),.18*erosion);
    diffuseColor.rgb*=pigment.r*vec3(1.14,1.035+.12*pigment.b,.918+.22*pigment.b);
    diffuseColor.rgb*=.91+.116*age;
    diffuseColor.rgb*=1.-.12*(1.-bed)*nearField;
    diffuseColor.rgb*=mix(vec3(1.),vec3(1.055,.969,.93),repairs*nearField);
    float societyWet=0.;
    if(societyRain>.5){
      vec2 q=societyPoint.xz;
      float low=(weathering-.5)*3.5+sin(q.x*.59+.37*sin(q.y*1.84))+sin(q.y*.85)+.29*cos(q.x*1.7+q.y);
      societyWet=clamp(.17+smoothstep(-.55,1.1,low+.16-age*.18)*.78+.11*(1.-height),0.,1.);
      // Staggered impacts, locally expanding across the packed relief.
      vec2 cell=floor(q*1.69),at=fract(q*1.69)-.5;
      float seed=fract(sin(dot(cell,vec2(31.1,71.8)))*131.14);
      at+=vec2(sin(seed*12.),cos(seed*31.))*.19;
      float t=fract(societyTime*.78+seed);
      float delta=(length(at)-t*.38)*68.;
      reliefNormal.xy+=3.7*at*sin(delta)*exp(-.052*delta*delta)*societyWet*(1.-t);
      diffuseColor.rgb*=.91-.19*societyWet;
    }
    vec2 grain=texture2D(societyGrain,societyUV*5.5).xy-.5;
    reliefNormal.xy+=grain*.46*nearField;
    reliefNormal.xy=mat2(.8660254,-.5,.5,.8660254)*reliefNormal.xy;
    reliefNormal.xy*=1.-societyWet*.60;
  `:`
    vec2 local=vMapUv*${key==='fabric'?'2.25':'1.'};
    vec2 societyUV=vec2(${(index%2)*.5},${Math.floor(index/2)*.5})+
                   (vec2(8.)+fract(local)*496.)/1024.;
    // Derivatives come from continuous UVs to avoid coarse seams at wraps.
    #if __VERSION__ >= 300
      vec2 sx=dFdx(local)*.484375,sy=dFdy(local)*.484375;
      vec4 pigment=textureGrad(map,societyUV,sx,sy);
      vec3 reliefNormal=textureGrad(normalMap,societyUV,sx,sy).xyz*2.-1.;
    #else
      vec4 pigment=texture2D(map,societyUV);
      vec3 reliefNormal=texture2D(normalMap,societyUV).xyz*2.-1.;
    #endif
    diffuseColor.rgb*=pigment.r*${key==='wood'?'vec3(1.14,1.04,.93)':'vec3(1.04)'};
  `;
  shader.fragmentShader=shader.fragmentShader
    .replace('#include <map_fragment>',lookup)
    .replace('#include <roughnessmap_fragment>',`
      float roughnessFactor=roughness*pigment.g;
      ${pavement?'roughnessFactor=mix(roughnessFactor,.15,societyWet);':''}
    `)
    .replace('#include <metalnessmap_fragment>',`
      float metalnessFactor=metalness*${key==='brass'?'(.82+.18*pigment.b)':pavement?'1.':'pigment.b'};
    `)
    .replace('#include <normal_fragment_maps>',`
      reliefNormal.xy*=normalScale;
      normal=normalize(tbn*reliefNormal);
    `)
    .replace('#include <aomap_fragment>',`
      #include <aomap_fragment>
      reflectedLight.indirectDiffuse*=mix(1.,pigment.a,.89);
    `);
}

function masonry(shader,key){
  const stone=key==='stone';
  // For sloped stone and turned mouldings use the projected world normal to
  // blend the three albedo projections. Preserve UVs for planar finish maps.
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
    ${stone?`
      vec3 w=abs(normalize(cross(dFdx(societyPoint),dFdy(societyPoint))));
      w=w*w*w*w;
      w/=max(dot(w,vec3(1.)),.0001);
      vec3 p=societyPoint*.55;
      diffuseColor.rgb*=texture2D(map,p.zy).rgb*w.x+texture2D(map,p.xz).rgb*w.y+
        texture2D(map,p.xy).rgb*w.z;
    `:'#include <map_fragment>'}
    diffuseColor.rgb=mix(vec3(1.),diffuseColor.rgb,.56);
    float level=societyPoint.y-2.11;
    vec2 run=vec2(societyPoint.x+societyPoint.z*.93,level);
    float streak=texture2D(map,run*vec2(1.14,.20)).r;
    float fade=1.-smoothstep(.01,.19+.29*streak,level);
    float drip=(1.-smoothstep(.02,.24,mod(-level,3.15)))*(1.-streak);
    float damp=clamp(.18*fade+.17*drip+societyRain*(.07+.09*(1.-streak)),0.,.43);
    diffuseColor.rgb*=mix(vec3(1.),vec3(.18,.134,.072),damp);
    // Break up the splash line around plinths with the existing grain tile.
    float fleck=texture2D(societyGrain,run*vec2(1.9,3.2)).r;
    diffuseColor.rgb*=.955+.073*streak-.14*fade*smoothstep(.51,.68,fleck);
  `);
  if(key==='plaster'){
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`
      vec3 renderNormal=texture2D(normalMap,vNormalMapUv).xyz*2.-1.;
      float micro=1.-smoothstep(1.,7.,length(vViewPosition));
      renderNormal.xy+=(texture2D(societyGrain,vNormalMapUv*4.5).xy-.5)*.29*micro;
      renderNormal.xy*=normalScale;
      normal=normalize(tbn*renderNormal);
    `);
  }
}

export function materials(renderer,worldToSite){
  const library=new Map();
  const weather={societyRain:{value:0},societyTime:{value:0},societyGrain:{value:null}};
  const cement=scan('cement',.34);
  const lime=scan('lime',.19,1.31);
  for(const t of [lime.map,lime.normalMap,lime.roughnessMap])t.flipY=false;
  lime.normalScale.y=-Math.abs(lime.normalScale.y);
  weather.societyGrain.value=cement.normalMap;
  const loader=new KTX2Loader().setTranscoderPath(root+'basis/').setWorkerLimit(1).detectSupport(renderer);
  const maps={},owned=new Set();
  let dead=false;
  function neutral(color){
    const t=new T.DataTexture(new Uint8Array(color),1,1);
    t.needsUpdate=true;owned.add(t);return t;
  }
  const paint=neutral([228,202,160,255]),normal=neutral([128,128,255,240]);
  function bind(m,key){
    if(key!=='paving'&&!(key in atlas))return;
    const floor=key==='paving';
    m.map=maps[floor?'casts':'finishes']||paint;
    m.normalMap=maps[floor?'relief':'finishes-n']||normal;
    m.normalScale.set(floor?.76:.74,floor?-.76:-.74);
  }
  const load=async name=>{
    const t=await loader.loadAsync(root+name+'.ktx2');
    if(dead){t.dispose();return}
    t.name='society-'+name;
    t.colorSpace=T.NoColorSpace;
    t.wrapS=t.wrapT=T.RepeatWrapping;
    t.anisotropy=Math.min(name==='casts'||name==='relief'?4:2,renderer.capabilities.getMaxAnisotropy());
    t.needsUpdate=true;
    owned.add(t);maps[name]=t;
    for(const [key,m] of library)bind(m,key);
  };
  const spill={value:paint};
  const ready=Promise.all([
    new T.TextureLoader().loadAsync(root+'court-light.png').then(t=>{
      if(dead){t.dispose();return}
      t.flipY=false;t.colorSpace=T.NoColorSpace;owned.add(t);spill.value=t;
    }),
    ...['casts','relief','finishes','finishes-n'].map(load),
    ...[cement,lime].flatMap(set=>[set.map,set.roughnessMap,set.normalMap].map(t=>t.userData.loaded))
  ]).finally(()=>loader.dispose());

  let mode=7;
  function season(key,m){
    const rain=mode===9,fog=mode===8;
    const [roughness]=finishes[key];
    m.envMapIntensity=rain?.27:fog?.54:.79;
    if(key==='vitreous'){
      m.opacity=.38;m.color.setHex(0x83c5ce);m.emissive.setHex(0xffb66a);m.emissiveIntensity=rain?.31:fog?.035:0;
    }
    if(key==='fabric'){
      m.emissive.setHex(0xffb973);m.emissiveIntensity=rain?.49:fog?.061:0;
    }
    if(key==='leaf'||key==='canopy'||key==='soil'){
      m.color.setScalar(rain?.59:1);
      m.roughness=rain?.54:roughness;
    }else if(key==='plaster'||key==='stone'){
      m.roughness=rain?roughness*.74:roughness;
    }else if(lightColours[key]){
      m.emissiveIntensity=rain?(key==='lightWarm'?1.56:3.34):fog?.89:.12;
    }else if(key==='sign'){
      m.emissiveIntensity=rain?.42:.035;
    }
  }

  function get(name){
    const key=Object.hasOwn(finishes,name)?name:'plaster';
    if(library.has(key))return library.get(key);
    const [roughness,metalness=0,opacity=1]=finishes[key];
    const m=new T.MeshStandardMaterial({
      name:'society/'+key,vertexColors:true,side:T.DoubleSide,roughness,metalness,
      transparent:opacity<1,opacity,depthWrite:opacity===1,
      emissive:lightColours[key]|| (key==='sign'?0xffddaa:0),
      ...(key==='stone'||key==='soil'?cement:key==='plaster'?lime:{})
    });
    m.forceSinglePass=true;
    m.userData.shared=true;
    bind(m,key);
    season(key,m);
    m.customProgramCacheKey=()=> 'society-2-'+key;
    m.onBeforeCompile=shader=>{
      weatherSpace(shader,weather);
      if(key==='paving'||key in atlas)relief(shader,key);
      if(key==='plaster'||key==='stone'||key==='soil')masonry(shader,key);
      if(key==='wood')shader.fragmentShader=shader.fragmentShader.replace('reliefNormal.xy*=normalScale;',`
        vec2 grainUV=vec2(societyPoint.x+.71*societyPoint.z,societyPoint.y)*vec2(4.2,.57);
        vec2 furrows=texture2D(societyGrain,grainUV).rg-.5;
        float relief=(1.-smoothstep(3.,11.,length(vViewPosition)))*(1.-abs(normal.y));
        reliefNormal.xy+=furrows*relief*.58;
        diffuseColor.rgb*=1.+furrows.x*relief*.31;
        reliefNormal.xy*=normalScale;`);
      if(key==='glass'||key==='vitreous'||key==='water'||key==='bottle')reflective(shader);
      if(key==='glass'||key==='vitreous')shader.fragmentShader=shader.fragmentShader.replace('#include <output_fragment>',`
        // Schlick reflectance for architectural glass (IOR 1.52).
        float grazingPane=.043+.957*pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),5.);
        diffuseColor.a+=grazingPane*.29;
        outgoingLight+=vec3(.18,.29,.42)*grazingPane*(1.-societyRain*.94);
        #include <output_fragment>
      `);
      if(key==='fabric')shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`
        #include <emissivemap_fragment>
        vec3 unit=floor(societyPoint*vec3(.14,.315,.14));
        totalEmissiveRadiance*=smoothstep(2.,3.7,societyPoint.y)*(.09+.91*step(.43,fract(sin(dot(unit,vec3(33.3,5.2,3.8)))*91.3)));
      `);
      if(key==='leaf'||key==='canopy')shader.fragmentShader=shader.fragmentShader.replace('#include <output_fragment>',`
        vec3 sunView=mat3(viewMatrix)*normalize(vec3(-.82,.52,-.56));
        float wrap=max(0.,-dot(normal,sunView));
        float through=pow(max(0.,dot(-normalize(vViewPosition),sunView)),4.);
        outgoingLight+=diffuseColor.rgb*vec3(.46,.59,.18)*through*wrap*(1.-societyRain);
        outgoingLight+=diffuseColor.rgb*(.07+.23*wrap)*(1.-.83*societyRain);
        // Coherent crown tint without another texture or a per-leaf draw.
        float canopyMix=smoothstep(-.8,.8,sin(dot(societyPoint.xz,vec2(.84,1.13)))+.34*sin(societyPoint.y*2.1));
        outgoingLight*=mix(vec3(.91,.96,1.01),vec3(1.09,1.04,.89),canopyMix);
        #include <output_fragment>
      `);
      if(lightColours[key]||key==='sign'){
        shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`
          #include <emissivemap_fragment>
          totalEmissiveRadiance*=diffuseColor.rgb;
        `);
      }
      if(['paving','stone','plaster','tile','soil','wood'].includes(key)){
        indirect(shader,'societyPoint');
        shader.uniforms.toCourtyard={value:worldToSite};
        shader.uniforms.societySpill=spill;
        shader.fragmentShader='uniform mat4 toCourtyard;uniform sampler2D societySpill;\n'+shader.fragmentShader.replace(
          '#include <output_fragment>',`
            vec3 courtyard=(toCourtyard*vec4(societyPoint,1.)).xyz;
            vec2 loc=(courtyard.xz-vec2(-6.4,4.5))/vec2(76.8,48.);
            vec4 field=texture2D(societySpill,loc);
            float nearGround=1.-smoothstep(.02,.85,courtyard.y);
            // Soften the edges of fixture pools between occlusion samples.
            if(societyRain>.5&&courtyard.y<4.1){
              vec2 m=vec2(.008,.013);
              field.gb=field.gb*.28+.18*(texture2D(societySpill,loc+m).gb+
                texture2D(societySpill,loc-m).gb+texture2D(societySpill,loc+vec2(m.x,-m.y)).gb+
                texture2D(societySpill,loc+vec2(-m.x,m.y)).gb);
            }
            vec2 planAt=courtyard.xz/.03;
            float storey=mod(courtyard.y+.04,3.);
            float facade=min(abs(planAt.y-306.),min(abs(planAt.y-1106.),abs(planAt.x-2110.)));
            float soffit=(1.-smoothstep(3.,43.,facade))*step(505.,planAt.x);
            float ceiling=smoothstep(1.4,2.73,storey);
            float skirting=1.-smoothstep(.025,.25,storey);
            float porch=step(975.,planAt.x)*step(planAt.x,1340.)*smoothstep(1035.,1082.,planAt.y)*step(planAt.y,1233.);
            outgoingLight*=1.-soffit*(.21+.35*ceiling+.17*skirting);
            outgoingLight*=1.-porch*(.18+.31*ceiling);
            // Let the baked bounce reach the wall base above the contact shadow.
            float bounce=1.-smoothstep(.04,1.65,courtyard.y);
            outgoingLight*=mix(1.,pow(max(field.r,.47),1.31),nearGround);
            outgoingLight+=diffuseColor.rgb*vec3(.34,.24,.14)*max(0.,field.a*2.-1.)*bounce*cityDay;
            vec3 lamp=field.g*vec3(1.05,.72,.48)+field.b*vec3(1.37,1.98,2.75);
            vec2 scoot=courtyard.xz-vec2(60.72,16.2);
            vec2 tyre=vec2(dot(scoot,vec2(.92106,-.38942)),abs(dot(scoot,vec2(.38942,.92106)))-.57);
            outgoingLight*=1.-nearGround*.86*exp(-dot(tyre*vec2(9.,4.),tyre*vec2(9.,4.)));
            outgoingLight*=1.-nearGround*.47*exp(-dot(scoot,scoot)*2.4);
            // Amber sconces in the A Wing bays and downlight in the stairwell.
            if(societyRain>.5 && planAt.x>1992.){
              float dx=.03*(planAt.x-2100.);
              float dy=mod(courtyard.y-0.23,3.)-1.50;
              float dz=.03*(abs(abs(planAt.y-706.)-195.)-32.);
              float warm=1./(1.+dot(vec3(dx,dy,dz),vec3(dx,dy,dz))*4.);
              outgoingLight+=vec3(1.36,.69,.25)*diffuseColor.rgb*warm;
            }
            outgoingLight+=lamp*diffuseColor.rgb*(1.-smoothstep(2.3,4.1,courtyard.y))*max(societyRain,(1.-cityDay)*.53);
            #include <output_fragment>
          `);
      }
    };
    library.set(key,m);
    return m;
  }

  function update(next,time){
    weather.societyTime.value=time;
    if(next===mode)return;
    mode=next;
    weather.societyRain.value=mode===9?1:0;
    for(const [key,m] of library)season(key,m);
  }
  function dispose(){
    dead=true;
    for(const m of library.values())m.dispose();
    for(const map of owned)map.dispose();
    owned.clear();library.clear();
  }
  return {get,ready,update,dispose};
}
