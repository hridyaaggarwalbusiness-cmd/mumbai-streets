import * as T from 'three';

// Only one pixel of history. R stores exposure / 2, G the visible fraction
// of the sun. No histogram download or CPU/GPU synchronisation during play.
const meter = `
uniform sampler2D sceneColor, sceneDepth, history;
uniform vec3 sun;
uniform float elapsed, weather;
uniform vec2 aspect;
void main(){
  float weight=0., total=0.;
  for(int j=0;j<8;j++){
    for(int i=0;i<12;i++){
      vec2 uv=(vec2(float(i),float(j))+.5)/vec2(12.,8.);
      float depth=texture2D(sceneDepth,uv).r;
      vec3 c=texture2D(sceneColor,uv).rgb;
      float ev=log2(max(.002,dot(c,vec3(.2126,.7152,.0722))));
      // Protect the driver from exposure pumping under trees, in the
      // mirror and during oncoming headlight sweeps.
      vec2 offset=uv-vec2(.5,.49);
      float w=exp(-7.*dot(offset,offset))*(1.-.87*smoothstep(.9995,1.,depth));
      total+=w*clamp(ev,weather>8.5?-8.:-5.,1.);
      weight+=w;
    }
  }
  float key=weather>8.5?.037:weather>7.5?.27:.18;
  float stops=clamp((log2(key)-total/weight)*.36,-.46,.56);
  float target=exp2(stops);
  vec2 old=texture2D(history,vec2(.5)).rg;
  float speed=target>old.x*2.?1.65:3.5;
  float amount=elapsed<0.?1.:1.-exp(-elapsed*speed);
  float openSky=0.;
  if(sun.z>0.&&all(lessThan(abs(sun.xy-.5),vec2(.499)))){
    for(int i=0;i<9;i++){
      float phi=float(i)*2.4;
      vec2 p=sun.xy+.0038*sqrt(float(i))*vec2(cos(phi),sin(phi))*aspect;
      openSky+=step(.999989,texture2D(sceneDepth,p).r)/9.;
    }
  }
  gl_FragColor=vec4(mix(old.r,target*.5,amount),openSky,0.,1.);
}`;

const highlights = `
varying vec2 v;
uniform sampler2D sceneColor;
uniform vec2 px;
uniform float knee;
vec3 extractLight(vec2 uv){
  vec3 c=texture2D(sceneColor,uv).rgb;
  // A non-finite edge sample must never spread through the entire bloom kernel.
  if(!all(lessThan(abs(c),vec3(65000.))))return vec3(0.);
  float peak=max(c.r,max(c.g,c.b));
  float excess=max(0.,peak-knee*.55);
  float soft=excess*excess/(excess+knee*.45);
  return c*(min(soft,6.)/max(peak,.0001));
}
void main(){
  vec2 dx=vec2(px.x,-px.y);
  vec3 a=extractLight(v+px)+extractLight(v-px)+extractLight(v+dx)+extractLight(v-dx);
  gl_FragColor=vec4(a*.25,1.);
}`;

const diffusion = `
varying vec2 v;
uniform sampler2D source;
uniform vec2 radius;
void main(){
  vec3 c=texture2D(source,v).rgb*.227027;
  vec2 a=radius*1.384615,b=radius*3.230769;
  c+=(texture2D(source,v+a).rgb+texture2D(source,v-a).rgb)*.316216;
  c+=(texture2D(source,v+b).rgb+texture2D(source,v-b).rgb)*.070270;
  gl_FragColor=vec4(c,1.);
}`;

export function filmLab(renderer,input,type,camera,uniforms){
  const scene=new T.Scene();
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),null);
  quad.frustumCulled=false;
  scene.add(quad);
  const target=()=>new T.WebGLRenderTarget(1,1,{type,depthBuffer:false});
  let previous=target(),reading=target(),lastMode,lastTime;
  const light=target(),temp=target();
  const pass=(fragmentShader,params)=>new T.ShaderMaterial({
    vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader,depthTest:false,depthWrite:false,uniforms:params
  });
  const exposure=pass(meter,{
    sceneColor:uniforms.pic,sceneDepth:uniforms.zMap,sun:uniforms.flare,
    history:{value:null},elapsed:{value:-1},weather:uniforms.season,aspect:{value:new T.Vector2()}
  });
  const isolate=pass(highlights,{sceneColor:uniforms.pic,knee:{value:1},px:{value:new T.Vector2()}});
  const blur=pass(diffusion,{source:{value:null},radius:{value:new T.Vector2()}});
  uniforms.reading={value:null};
  uniforms.halation={value:light.texture};
  function draw(material,buffer){
    quad.material=material;
    renderer.setRenderTarget(buffer);
    renderer.render(scene,camera);
  }
  return {
    update(time,mode,view,q,still){
      const cut=mode*10+view;
      const u=exposure.uniforms;
      u.elapsed.value=still||cut!==lastMode?-1:T.MathUtils.clamp(time-lastTime,0,.25);
      lastTime=time;lastMode=cut;
      u.aspect.value.set(input.height/input.width,1);
      u.history.value=previous.texture;
      draw(exposure,reading);
      uniforms.reading.value=reading.texture;
      [previous,reading]=[reading,previous];
      if(q===0)return;
      const divisor=Math.max(q===1?6:4,input.width/480);
      const w=Math.ceil(input.width/divisor),h=Math.ceil(input.height/divisor);
      light.setSize(w,h);temp.setSize(w,h);
      isolate.uniforms.px.value.set(.25/w,.25/h);
      isolate.uniforms.knee.value=(mode===9?.52:1.16)*(type===T.UnsignedByteType?.59:1);
      draw(isolate,light);
      blur.uniforms.radius.value.set((mode===9?1.65:1.13)/w,0);
      blur.uniforms.source.value=light.texture;
      draw(blur,temp);
      blur.uniforms.radius.value.set(0,.92/h);
      blur.uniforms.source.value=temp.texture;
      draw(blur,light);
    },
    get meter(){return previous}
  };
}
