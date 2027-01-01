// World-space streaks and ripples use two instanced draws, with no CPU particle loop.
function makeRain() {
  const streetRain={value:0},clock = { value: 0 }, location = { value: new V() }, lamp = { value: new V() };
  const random = rng(901);
  function particles(count, vertex, fragment) {
    const geometry = new T.InstancedBufferGeometry();
    geometry.copy(new T.PlaneGeometry(2, 2));
    geometry.instanceCount = count;
    geometry.setAttribute("seed", new T.InstancedBufferAttribute(
      Float32Array.from({ length: count * 4 }, () => random()), 4));
    const material = new T.ShaderMaterial({
      transparent: true, depthWrite: false, side: T.DoubleSide,
      uniforms: { streetRain,seconds: clock, eye: location, lamp },
      vertexShader: `
        attribute vec4 seed;
        varying vec2 corner;
        varying float intensity;
        varying float warmth;
        uniform float seconds,streetRain;
        uniform vec3 eye, lamp;
        void main() {
          corner = position.xy;
          ${vertex}
        }`,
      fragmentShader: `
        varying vec2 corner;
        varying float intensity;
        varying float warmth;
        void main() {
          ${fragment}
        }`,
    });
    material.forceSinglePass = true;
    const object = new T.Mesh(geometry, material);
    object.frustumCulled = false;
    object.renderOrder = 5;
    scene.add(object);
    return object;
  }
  const streaks = particles(4200, `
    vec3 p = vec3(seed.x*14.-7., mod(seed.y*7.-seconds*(6.+2.*seed.w),7.), seed.z*27.);
    float drift = .10+.09*seed.x;
    p.x += drift*(p.y-3.);
    // Wrap in world space around the walking camera in the society.
    // A balcony observer can be many metres from the parked auto.
    vec2 size=vec2(22.,22.);
    vec2 local=mod(seed.xz*size-eye.xz+.5*size,size)-.5*size;
    p.xz=mix(p.xz+lamp.xy-vec2(0.,13.5),eye.xz+local+vec2(drift*(p.y-3.),0.),streetRain);
    p.y+=mix(eye.y-1.5,max(eye.y-1.5,cameraPosition.y-3.),streetRain);
    vec4 q = viewMatrix*vec4(p,1.);
    float d = -q.z;
    // Light fades above each fascia and outside the turning headlamp cone.
    vec3 offset = vec3(abs(p.x-eye.x)-6.8, p.y-eye.y-1.1, mod(p.z,6.)-3.);
    float lamps = 1./(1.+.26*dot(offset,offset));
    vec2 forward = vec2(sin(lamp.z),-cos(lamp.z));
    vec2 rel = p.xz-lamp.xy;
    float along = dot(forward,rel);
    float across = dot(vec2(-forward.y,forward.x),rel);
    float beam = smoothstep(1.,2.8,along)*(1.-smoothstep(6.,15.,along))
               * (1.-smoothstep(.6,1.65,p.y-eye.y+1.5))*exp(-across*across/max(.01,.11*along*along));
    warmth = clamp(lamps*1.8+.65*beam,0.,1.);
    intensity = (.021+.154*streetRain+.195*lamps+.095*beam)*(.32+.90*seed.w)
              * smoothstep(.92,2.3,d)*(1.-smoothstep(8.,19.,d));
    q.xyz += mat3(viewMatrix)*vec3(drift,1.,0.)*corner.y*(.027+.037*seed.w);
    q.x += corner.x * max(.0018,.00155*d);
    gl_Position = projectionMatrix*q;
  `, `
    float a = (1.-abs(corner.x))*(1.-corner.y*corner.y);
    gl_FragColor = vec4(mix(vec3(.46,.64,.87),vec3(.99,.67,.36),warmth),a*intensity);
  `);
  const ripples = particles(278, `
    float age = seconds*(1.24+seed.w)+seed.z;
    float phase = fract(age);
    // Following impacts land elsewhere, even when the player is stationary.
    vec2 site = fract(seed.xy+floor(age)*vec2(.618034,.414214));
    float radius = .022 + phase*(.051+.053*seed.w);
    vec3 p = vec3(lamp.x+(site.x-.5)*12., eye.y-1.5+.015,lamp.y+site.y*16.-8.);
    p.xz=mix(p.xz,eye.xz+(site-.5)*vec2(16.),streetRain);
    vec4 q = viewMatrix*vec4(p,1.);
    warmth = clamp(.28*p.x,-1.,1.);
    intensity = smoothstep(.04,.18,phase)*(1.-smoothstep(.38,.96,phase))
              * (1.-smoothstep(4.,10.,-q.z));
    p.xz += corner*radius;
    gl_Position = projectionMatrix*viewMatrix*vec4(p,1.);
  `, `
    float r = length(corner);
    float aa = clamp(fwidth(r)*.68,.06,.32);
    float ring = 1.-smoothstep(0.,aa,abs(r-.76));
    // Fade shallow, unresolved ellipses instead of collapsing into points.
    float dim = 1.-smoothstep(.51,.96,fwidth(corner.y));
    float edge = (.59+.28*corner.x*warmth-.20*corner.y)*(.45+.9*intensity);
    vec3 tint = mix(vec3(.12,.21,.30),vec3(.42,.21,.092),abs(warmth));
    gl_FragColor = vec4(tint,ring*intensity*dim*edge*.34);
  `);

  // Compile both particle programs during startup, before the first switch.
  const effects = new T.Scene();
  effects.add(streaks.clone(),ripples.clone());
  renderer.compile(effects,camera);
  // Refract the actual frame inside beads. Project each ray into the raked
  // glass plane, rejecting foreground geometry (mirror, garland, pillars).
  const film = flat.children[0].material;
  const pane = { value: new T.Vector2(-1, 0) };
  film.uniforms.pane = pane;
  film.fragmentShader = `
    uniform vec2 pane;
    vec3 beads(vec3 color, vec2 glass, vec2 pixel, sampler2D picture, float grid) {
      float t=pane.x;
      vec2 id=floor(glass*grid);
      vec3 h=fract(id.xyx*vec3(.1031,.1030,.0973));
      h+=dot(h,h.yzx+33.33);
      h=fract((h.xxy+h.yzz)*h.zyx);
      float age=fract((.13+.11*h.x)*t+h.z);
      vec2 center=id+.21+.58*h.xy;
      center.y-=.42*pow(age,4.)*h.z;
      vec2 p=glass*grid-center;
      p.y*=.95-.24*h.z;
      float size=(.077+.17*h.z*h.z)*smoothstep(.0,.1,age)*(1.-smoothstep(.83,1.,age));
      if(dot(p,p)>size*size || size<.054) return color;
      // Last passage of either stroke through this bead's radius, measured
      // from the existing arm pivot. Drops reform between passes.
      vec2 arm=(center/grid+vec2(.16,.268))*vec2(1.,1.04);
      float radius=length(arm);
      float angle=atan(arm.y,arm.x);
      // The blade is offset from the pivot by 50.5 mm; its ends sweep
      // concentric arcs but cross the same azimuth at different times.
      float rest=2.898-asin(.0505/max(radius,.071));
      float phi=rest-angle;
      if(radius>.071 && radius<.338 && phi>0. && phi<1.97) {
        float crossing=acos(clamp(1.-phi/0.985,-1.,1.));
        float phase=t*3.1+.85;
        float elapsed=min(mod(phase-crossing,6.283185),mod(phase+crossing,6.283185));
        size*=smoothstep(.22,2.7+4.*h.x,elapsed);
      }
      vec2 u=p/max(size,.0001);
      float r=length(u);
      if(r>=1. || size<.04) return color;
      vec3 lens=texture2D(picture,pixel-u*vec2(.009,.015)+vec2(0.,.008)).rgb;
      float glint=1.-smoothstep(.04,.43,length(u-vec2(-.28,.56)));
      float rim=smoothstep(.48,.84,r)*max(0.,-u.y);
      vec3 shine=mix(vec3(.46,.61,.82),vec3(.96,.61,.26),smoothstep(.12,.42,abs(glass.x)));
      lens=lens*(.53+.48*r)+shine*(.28*glint+.12*rim+.012)*(.46+.68*h.z);
      return mix(color,lens,1.-smoothstep(.75,1.,r));
    }
  ` + film.fragmentShader.replace("vec2 delta=(v-flare.xy)", `
    if(pane.x>=0. && d>.67) {
      vec2 ray=(2.*v-1.)*vec2(stepUV.y/stepUV.x,1.)*pane.y;
      // Undo driver's fixed downward camera tilt.
      float ry=ray.y*.99257-.1217, rz=.99257+ray.y*.1217;
      vec2 glass=vec2(ray.x,ry)*(.588/(rz+.289*ry));
      if(abs(glass.x)<.482 && glass.y>-.258 && glass.y<.194) {
        c=beads(c,glass,v,pic,30.);
        c=beads(c,glass,v,pic,62.);
      }
    }
    vec2 delta=(v-flare.xy)`);
  const normal = new V(0,-.289,1).normalize();
  return (active, driver) => {
    streaks.visible = ripples.visible = active;
    streetRain.value=walker?1:uniforms.siteFilm.value;
    clock.value = time;
    location.value.copy(camera.position);location.value.y=(walker?.floor??walker?.y??contact.y)+1.5;
    lamp.value.set(x,-z,heading);
    pane.value.set(active && driver ? time : -1, Math.tan(camera.fov * PI / 360));
    const angle = active ? .985 * (1 - Math.cos(time * 3.1 + .85)) : 0;
    cockpitRoot.userData.blade.quaternion.setFromAxisAngle(normal, -angle);
  };
}
