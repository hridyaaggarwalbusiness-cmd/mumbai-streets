const still = location.hash === "#still",
  renderer = new T.WebGLRenderer({
    antialias: false,
    alpha: false,
    powerPreference: "high-performance",
    preserveDrawingBuffer: still,
  });
document.body.prepend(renderer.domElement);
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(52, 1, 0.065, 2100),
  rear = new T.PerspectiveCamera(32, 2.68, 0.1, 171);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
renderer.outputColorSpace = T.SRGBColorSpace;
// Draw in depth bands, preserving material order inside each. This lets the
// GPU reject occluded fragments before shading distant streets and the sky.
// z is projected depth. The bands correspond to about 8, 24 and 70 metres
// at the driver's near plane. Transparent objects retain Three's own order.
function band(z){return z<.984?0:z<.9946?1:z<.9982?2:3}
renderer.setOpaqueSort((a,b)=>a.groupOrder-b.groupOrder||a.renderOrder-b.renderOrder||
  band(a.z)-band(b.z)||a.material.id-b.material.id||a.z-b.z||a.id-b.id);
const hemi = new T.HemisphereLight(0xfff5eb, 0xcdae91, 1.04);
hemi.color.set(0xc2d6ec);
scene.add(hemi);
const sun = new T.DirectionalLight(0xffd099, 2.9),
  sunDir = new V(-0.82, 0.52, -0.56).normalize();
scene.add(sun, sun.target);
sun.castShadow = true;
Object.assign(sun.shadow.camera, {
  left: -17,
  right: 17,
  top: 16,
  bottom: -10,
  near: 0.2,
  far: 112,
});
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.bias = -0.000095;
sun.shadow.normalBias = 0.018;
scene.background = new T.Color(0xf6dabc);
scene.fog = new T.FogExp2(0xf4dfc4, 0.0024);
const humidity=api.sheet("haze");
const dome=api.sheet("scan-sky");
dome.wrapT=T.ClampToEdgeWrapping;
const sky = new T.Mesh(
  new T.SphereGeometry(2000, 32, 20),
  new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: { dome: {value:dome}, humidity: {value:humidity},s: { value: sunDir }, mode: {value:7} },
    vertexShader: `varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 ray;uniform vec3 s;uniform float mode;uniform sampler2D humidity,dome;
void main(){vec3 r=normalize(ray);float h=max(0.,r.y),d=length(s-r);
vec3 c=mix(vec3(.87,.77,.66),vec3(.11,.32,.63),smoothstep(0.,.48,h));
float humid=texture2D(humidity,r.xz*.087/(.085+h)).r;
float cloud=smoothstep(.48,.79,humid)*smoothstep(.005,.17,h);
c=mix(c,mix(vec3(.51,.58,.65),vec3(1.22,1.05,.92),humid),cloud*.78);
// Align the 38-degree solar disc with the game's directional key.
float azimuth=atan(r.z,r.x)-atan(s.z,s.x);
float altitude=asin(clamp(h,0.,1.))*.63661977;
float elev=asin(s.y)*.63661977;
float band=altitude<elev?altitude*.42/elev:.42+(altitude-elev)*.58/(1.-elev);
vec3 daylight=(exp2(8.*texture2D(dome,vec2(.60+azimuth*.15915494,band)).rgb)-1.)/16.;
c=mix(c,daylight*vec3(1.87,1.76,1.68),smoothstep(.015,.20,h)*.81);
c+=vec3(1.,.52,.14)*(.085/(.06+d)+.32*exp(-d*16.))+vec3(10.,7.,3.)*(1.-smoothstep(.012,.015,d));
if(mode==8.) {
  c=mix(vec3(.66,.73,.79),vec3(.38,.48,.62),smoothstep(.03,.52,h));
  c*=1.+.18*cloud;
  c+=vec3(.46,.37,.26)*(.52*(1.-smoothstep(.006,.023,d))+.81*exp(-13.*d));
}
if(mode==9.) c=mix(vec3(.024,.038,.066),vec3(.003,.006,.018),smoothstep(0.,.6,h));
gl_FragColor=vec4(c,1.);
#include <encodings_fragment>
}`,
  }),
);
sky.frustumCulled = false;
sky.renderOrder=6;
scene.add(sky);
const env = tex(512, 256, (c) => {
  c.scale(.5,.5);
  let grad = c.createLinearGradient(0, 0, 0, 512);
  for (let [n, col] of [
    [0, "#83abce"],
    [0.42, "#fff0cf"],
    [0.5, "#fdd094"],
    [0.51, "#716458"],
    [1, "#3e3932"],
  ])
    grad.addColorStop(n, col);
  c.fillStyle = grad;
  c.fillRect(0, 0, 1024, 512);
  let r = rng(384);
  for (let i = 0; i < 1024; i += 24) {
    let h = Math.pow(Math.abs(Math.cos((i * TAU) / 1024)), 0.75) * 127 * (0.7 + r() * 0.5);
    if (h < 30) continue;
    c.fillStyle = ["#75645b", "#866f61", "#645955", "#c19668"][Math.floor(r() * 4)];
    c.fillRect(i, 260 - h, 24, h);
    for (let j = 0; j < h - 15; j += 17) {
      c.fillStyle = r() < 0.35 ? "#eeb874" : "#35383a";
      c.fillRect(i + 3, 244 - j, 16, 10);
    }
    c.fillStyle = "#f1dfbd";
    c.fillRect(i, 238, 24, 4);
  }
});
env.mapping = T.EquirectangularReflectionMapping;
scene.environment = env;
const hdr = renderer.extensions.has("EXT_color_buffer_float")
  ? T.HalfFloatType
  : T.UnsignedByteType;
const rt = new T.WebGLRenderTarget(2, 2, {
    type: hdr,
    depthTexture: new T.DepthTexture(2, 2, T.UnsignedIntType),
  }),
  flat = new T.Scene(),
  quadCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const uniforms = {
  lens: { value: 1 },
  siteFilm:{value:0},
  pic: { value: rt.texture },
  zMap: { value: rt.depthTexture },
  stepUV: { value: new T.Vector2() },
  hi: { value: 1 },
  season:sky.material.uniforms.mode,
  preset:{value:1},
  flare: { value: new V() },
};
const lab=api.filmLab(renderer,rt,hdr,quadCam,uniforms);
flat.add(
  new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader: `
varying vec2 v;
uniform sampler2D pic,zMap,reading,halation;
uniform vec2 stepUV;
uniform float hi,lens,season,preset,siteFilm;
vec3 acesFitted(vec3 rgb){
 // ACES input transform, fitted RRT + display curve and output transform.
 vec3 x=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*rgb;
 vec3 f=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.432951)+.238081);
 return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*f,0.,1.);
}
uniform vec3 flare;
float depth(vec2 q){return .065/(1.-texture2D(zMap,q).r*.99996905);}
float noise(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
const vec3 REC709=vec3(.2126,.7152,.0722);
vec3 develop(vec3 rgb){
 // Split tone before the shoulder, so lamps and white signs fade to neutral.
 float y=dot(rgb,REC709);
 float lift=1.-smoothstep(.025,.22,y);
 float gain=smoothstep(.20,1.36,y);
 vec3 shade=vec3(.81,1.01,1.14),key=vec3(1.14,1.012,.854);
 float saturation=.955;
 if(season==8.){
   shade=vec3(.89,1.015,1.098); key=vec3(1.018,1.,.977);
   saturation=.84;
 }else if(season==9.){
   shade=vec3(.83,1.018,1.16); key=vec3(1.115,1.,.878);
   saturation=.955;
 }else{
   // Hold yellows in foliage back without shifting skin or traffic reds.
   float leaf=smoothstep(.01,.19,min(rgb.g-rgb.b,rgb.g-rgb.r*.91));
   rgb*=mix(vec3(1.),vec3(.86,.91,.98),leaf*.74);
 }
 rgb*=mix(vec3(1.),shade,lift)*mix(vec3(1.),key,gain);
 // Hold a little colour out of deep courtyard shadows, retaining
 // separation between painted plaster and the red pavers in full sun.
 saturation*=1.-.11*siteFilm*lift;
 rgb=mix(vec3(dot(rgb,REC709)),rgb,saturation);
 float peak=max(rgb.r,max(rgb.g,rgb.b));
 rgb=mix(rgb,vec3(dot(rgb,REC709)),.32*smoothstep(1.45,6.,peak));
 // Soft shoulder and a short, gently tinted toe. Work in linear light
 // through this curve. Only the final output performs sRGB encoding.
 vec3 t=(rgb*(2.34*rgb+.045))/(rgb*(2.28*rgb+.62)+.15);
 t=mix(clamp(t,0.,1.),acesFitted(rgb*1.48),siteFilm);
 return mix(vec3(.003,.0045,.006),vec3(1.),t);
}
void main(){
 float d=depth(v),n=noise(gl_FragCoord.xy);
 vec3 c=texture2D(pic,v).rgb;
 float occ=0.;
 if(hi>.5){
 float coc=lens>2.5?smoothstep(5.6,12.2,d)*.004:(lens>1.5?smoothstep(18.,38.,d)*.0013:smoothstep(7.,20.,d)*.0017);
 vec3 soft=c;
 float angle=n*6.283;vec2 dir=vec2(cos(angle),sin(angle));
 vec2 scale=stepUV*clamp(.32/(d*stepUV.y),4.,62.);
 for(int i=0;i<16;i++){dir=mat2(-.7374,-.6755,.6755,-.7374)*dir;
 float radius=(float(i)+.5)/16.;
 vec2 off=dir*scale*radius;
 soft+=texture2D(pic,v+dir*stepUV/stepUV.y*coc*sqrt(radius)).rgb;
 float za=depth(v+off),zb=depth(v-off);
 float m=.012*d+.006;
 float a=smoothstep(m*.2,m*1.5,d-za)*(1.-smoothstep(.17,.64,d-za));
 float b=smoothstep(m*.2,m*1.5,d-zb)*(1.-smoothstep(.17,.64,d-zb));
 occ+=max(0.,a+b-.91)*.7+(a+b)*.16*smoothstep(-.04,.01,2.*d-za-zb);

 }
 c=soft/17.;c*=1.-min(.56,occ*.064)*(1.-smoothstep(14.,42.,d));

 }
 if(hi<.5&&(preset>.5||siteFilm>.6)){
   // Restrict edge smoothing to high contrast edges. Preserve small lettering.
   vec2 k=stepUV*.72;
   vec3 east=texture2D(pic,v+vec2(k.x,0.)).rgb,west=texture2D(pic,v-vec2(k.x,0.)).rgb;
   vec3 north=texture2D(pic,v+vec2(0.,k.y)).rgb,south=texture2D(pic,v-vec2(0.,k.y)).rgb;
   vec3 luma=vec3(.2126,.7152,.0722);
   float gx=abs(dot(east-west,luma)),gy=abs(dot(north-south,luma));
   float edge=smoothstep(.046,.24,(gx+gy)/(.28+dot(c,luma)));
   vec3 filtered=mix(north+south,east+west,gx/(gx+gy+.0001))*.5;
   c=mix(c,filtered,edge*.22);
   if(preset>1.5&&d<36.){
     vec2 stepAO=stepUV*clamp(.165/(d*stepUV.y),2.,20.);
     float contact=0.;
     for(int i=0;i<3;i++){
       float phi=float(i)*1.0472+n*2.;
       vec2 offset=vec2(cos(phi),sin(phi))*stepAO*(.4+.26*float(i));
       float dz=d-depth(v+offset);
       // Reject continuous tilted surfaces using the opposite tap.
       float back=d-depth(v-offset);
       float crease=smoothstep(.005,.05,dz+back);
       contact+=crease*(smoothstep(.01,.06,dz)*(1.-smoothstep(.16,.49,dz))+
                        smoothstep(.01,.06,back)*(1.-smoothstep(.16,.49,back)));
     }
     c*=1.-.064*contact*(1.-smoothstep(12.,36.,d));
   }
 }
 // Marine aerosol scatters short wavelengths into distant shaded facades.
 if(season<7.5){
   float veil=smoothstep(24.,310.,d)*(1.-smoothstep(320.,900.,d));
   c=mix(c,vec3(.53,.65,.78),veil*.29);
 }
 vec2 exposure=texture2D(reading,vec2(.5)).rg;
 vec2 delta=(v-flare.xy)*vec2(stepUV.y/stepUV.x,1.);
 if(exposure.y>.01){
   float sunGhost=.126*exp(-4.8*length(delta));
   if(hi>.5){
     float scatter=0.;
     for(int i=1;i<=8;i++){
       vec2 uv=mix(v,flare.xy,.052*float(i));
       scatter+=smoothstep(460.,1100.,depth(uv));
     }
     sunGhost+=.021*scatter*exp(-3.8*length(delta));
   }
   c+=vec3(1.,.56,.29)*sunGhost*exposure.y;
 }
 if(preset>.5){
   vec3 halo=texture2D(halation,v).rgb;
   c+=(halo+vec3(.115,.019,.006)*dot(halo,REC709))*(season==9.?.266:.158);
 }
 vec2 edge=v-.5;
 c*=1.028-.49*dot(edge,edge);
 c=develop(max(vec3(0.),c*(1.56*exposure.r)));
 gl_FragColor=vec4(c,1.);
 #include <encodings_fragment>
 gl_FragColor.rgb+=(n-.5)*.014;
}`,
    }),
  ),
);
