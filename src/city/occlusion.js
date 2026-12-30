import {indirect} from './surfaces'
import * as T from 'three';

// A shared light field extends the short live shadow pass past the first block.
// R = soft contact, G = directional occlusion, B = extent of the tree canopy.
// Empty texels remain neutral while the map streams.
const baked={value:null}, sunlight={value:1};
let loaded;
export function lightField(){
  if(!loaded){
    const loader=new T.TextureLoader();
    loaded=loader.loadAsync('./city/occlusion.webp').then(tex=>{
      tex.flipY=false;
      baked.value=tex;
    }).catch(e=>console.warn('Using local shadows only',e));
  }
  return loaded;
}
export function setSun(mode){sunlight.value=mode===7?1:mode===8?.14:0}
export function groundLight(shader,green=false){
  Object.assign(shader.uniforms,{bakedGround:baked,daylight:sunlight});
  shader.vertexShader='varying vec3 groundPoint;\n'+shader.vertexShader.replace(
      '#include <project_vertex>','#include <project_vertex>\ngroundPoint=(modelMatrix*vec4(transformed,1.)).xyz;');
  shader.fragmentShader='varying vec3 groundPoint;uniform sampler2D bakedGround;uniform float daylight;\n'+
    shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec3 occ=texture2D(bakedGround,groundPoint.xz/5120.+.5).rgb;
      float outOfRange=smoothstep(9.,27.,length(groundPoint.xz-cameraPosition.xz));
      float atGrade=1.-smoothstep(2.3,4.9,groundPoint.y);
      float shade=occ.g*daylight*mix(.17,1.,outOfRange);
      diffuseColor.rgb*=1.-atGrade*min(vec3(.82),occ.r*vec3(.65,.62,.57)+shade*vec3(.55,.49,.41));
      ${green?'diffuseColor.rgb*=mix(vec3(1.),vec3(.48,.9,.34),occ.b);':''}
    `);
  indirect(shader);
}
export function shadeSurface(material,green=false){
  material.onBeforeCompile=shader=>groundLight(shader,green);
  material.customProgramCacheKey=()=>green?'pervious':'paved';
  return material;
}
