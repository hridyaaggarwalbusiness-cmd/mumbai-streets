// World-space streaks and ripples use two instanced draws, with no CPU particle loop.
function makeRain() {
  const clock = { value: 0 }, location = { value: new V() };
  const random = rng(901);
  function particles(count, vertex, fragment) {
    const geometry = new T.InstancedBufferGeometry();
    geometry.copy(new T.PlaneGeometry(2, 2));
    geometry.instanceCount = count;
    geometry.setAttribute("seed", new T.InstancedBufferAttribute(
      Float32Array.from({ length: count * 4 }, () => random()), 4));
    const material = new T.ShaderMaterial({
      transparent: true, depthWrite: false, side: T.DoubleSide,
      uniforms: { seconds: clock, eye: location },
      vertexShader: `
        attribute vec4 seed;
        varying vec2 corner;
        varying float intensity;
        uniform float seconds;
        uniform vec3 eye;
        void main() {
          corner = position.xy;
          ${vertex}
        }`,
      fragmentShader: `
        varying vec2 corner;
        varying float intensity;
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
    vec3 p = vec3(seed.x*12., mod(seed.y*7.-seconds*(6.+2.*seed.w),7.), seed.z*27.);
    p.x += .16*p.y;
    p.xz = mod(p.xz-eye.xz+vec2(6.,21.),vec2(12.,27.))+eye.xz-vec2(6.,21.);
    vec4 q = viewMatrix*vec4(p,1.);
    float d = -q.z;
    // Each drop catches more light near the shopfronts and within the beam.
    float lamps = smoothstep(2.4,5.8,abs(p.x));
    float beam = (1.-smoothstep(.35,2.,p.y))*(1.-smoothstep(1.,3.2,abs(p.x-eye.x)));
    intensity = (.018+.067*lamps+.052*beam)*(.28+.95*seed.w)
              * smoothstep(.85,2.6,d)*(1.-smoothstep(8.,19.,d));
    q.xyz += mat3(viewMatrix)*vec3(.16,1.,0.)*corner.y*(.033+.044*seed.w);
    q.x += corner.x * max(.002,.00155*d);
    gl_Position = projectionMatrix*q;
  `, `
    float a = (1.-abs(corner.x))*(1.-corner.y*corner.y);
    gl_FragColor = vec4(.56,.71,.89,a*intensity);
  `);
  const ripples = particles(370, `
    float phase = fract(seconds*(1.24+seed.w)+seed.z);
    float radius = .019 + phase*(.05+.058*seed.w);
    vec3 p = vec3((seed.x-.5)*10.7,.006,mod(seed.y*16.-eye.z+12.,16.)+eye.z-12.);
    vec4 q = viewMatrix*vec4(p,1.);
    intensity = smoothstep(.04,.18,phase)*(1.-smoothstep(.38,.96,phase))
              * (1.-smoothstep(4.,10.,-q.z));
    p.xz += corner*radius;
    gl_Position = projectionMatrix*viewMatrix*vec4(p,1.);
  `, `
    float r = length(corner);
    float aa = max(.055,fwidth(r)*.7);
    float ring = 1.-smoothstep(0.,aa,abs(r-.77));
    float dim = 1.-smoothstep(.34,.66,aa);
    gl_FragColor = vec4(.13,.21,.28,ring*intensity*dim*.28);
  `);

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
      float age=fract(.19*t+h.z);
      vec2 center=id+.21+.58*h.xy;
      center.y-=.42*pow(age,4.)*h.z;
      vec2 p=glass*grid-center;
      p.y*=.95-.24*h.z;
      float size=(.063+.19*h.z*h.z)*smoothstep(.0,.1,age)*(1.-smoothstep(.83,1.,age));
      // Last passage of either stroke through this bead's radius, measured
      // from the existing arm pivot. Drops reform between passes.
      vec2 arm=(center/grid+vec2(.16,.268))*vec2(1.,1.04);
      float radius=length(arm);
      float angle=atan(arm.y,arm.x);
      float rest=2.90-.048/max(radius,.068);
      float phi=rest-angle;
      if(radius>.071 && radius<.338 && phi>0. && phi<1.97) {
        float crossing=acos(clamp(1.-phi/0.985,-1.,1.));
        float phase=t*3.1+.85;
        float elapsed=min(mod(phase-crossing,6.283185),mod(phase+crossing,6.283185));
        size*=smoothstep(.08,1.6+5.*h.x,elapsed);
      }
      vec2 u=p/max(size,.0001);
      float r=length(u);
      if(r>=1. || size<.04) return color;
      vec3 lens=texture2D(picture,pixel-u*vec2(.009,.015)+vec2(0.,.008)).rgb;
      float glint=1.-smoothstep(.04,.41,length(u-vec2(-.28,.56)));
      float rim=smoothstep(.48,.84,r)*max(0.,-u.y);
      lens=lens*(.53+.48*r)+vec3(.52,.69,.92)*(.34*glint+.12*rim+.016);
      return mix(color,lens,1.-smoothstep(.75,1.,r));
    }
  ` + film.fragmentShader.replace("vec2 delta=(v-flare.xy)", `
    if(pane.x>=0. && d>.67) {
      vec2 ray=(2.*v-1.)*vec2(stepUV.y/stepUV.x,1.)*pane.y;
      // Undo driver's fixed downward camera tilt.
      float ry=ray.y*.99257-.1217, rz=.99257+ray.y*.1217;
      vec2 glass=vec2(ray.x,ry)*(.588/(rz+.289*ry));
      if(abs(glass.x)<.482 && glass.y>-.258 && glass.y<.194) {
        c=beads(c,glass,v,pic,35.);
        c=beads(c,glass,v,pic,78.);
      }
    }
    vec2 delta=(v-flare.xy)`);
  const normal = new V(0,-.289,1).normalize();
  return (active, driver) => {
    streaks.visible = ripples.visible = active;
    clock.value = time;
    location.value.copy(camera.position);
    pane.value.set(active && driver ? time : -1, Math.tan(camera.fov * PI / 360));
    const angle = active ? .985 * (1 - Math.cos(time * 3.1 + .85)) : 0;
    cockpitRoot.userData.blade.quaternion.setFromAxisAngle(normal, -angle);
  };
}
