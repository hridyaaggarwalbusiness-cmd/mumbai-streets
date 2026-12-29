// All resources live across changes, including the low-resolution planar reflection.
function makeWeather() {
  const rain = makeRain(), umbrellas = makeUmbrellas();
  const mode = sky.material.uniforms.mode, beam = { value: new V() };
  const asphalt = road.materials[0], reflected = camera.clone();
  const puddles = new T.WebGLRenderTarget(448,252,{type:hdr});
  // Allocate the mirror before driving so the first rainy frame can reuse it.
  renderer.setRenderTarget(puddles);
  renderer.setRenderTarget(null);
  const mirrorMatrix = new T.Matrix4(), direction = new V();
  const button = el("weather");
  button.onclick = () => set(mode.value===9 ? 7 : mode.value+1);
  const headlamp = mat(0xffeedd, .3, 0, {emissive:0xffcf81, emissiveIntensity:4});
  const lens = ball(hero, headlamp, 0,.716,-1.217,.118,.094,.042);
  lens.castShadow = false;
  const materials = new Set();
  for(const root of [hero,cockpitRoot,...vehicles.map(a=>a.g)])root.traverse(o=>{if(o.material?.isMeshStandardMaterial)materials.add(o.material)});
  materials.add(asphalt);materials.add(rocketSkin);
  const lamps = [], tails = [];
  for(const m of materials) {
    if(m.emissive.getHex()===0x775326) lamps.push(m);
    if([0x380400,0x3b0601].includes(m.emissive.getHex())) tails.push(m);
    // Local illumination along the two lines of shopfronts. No camera fill light.
    m.onBeforeCompile = shader => {
      Object.assign(shader.uniforms, {weather:mode, beam});
      if(m===asphalt)terrainView.groundLight(shader);
      shader.vertexShader = "varying vec3 street;\n"+shader.vertexShader.replace(
        "#include <project_vertex>", "#include <project_vertex>\nstreet=(modelMatrix*vec4(transformed,1.)).xyz;");
      shader.fragmentShader = `varying vec3 street;
        uniform float weather;
        uniform vec3 beam;
        `+shader.fragmentShader;
      let light = `
        if(weather==9.) {
          float nearCab=1.-smoothstep(1.5,3.,length(street.xz-beam.xy));
          outgoingLight+=nearCab*vec3(.4,.24,.1)*diffuseColor.rgb*.43;
        }
      `;
      if(m===rocketSkin) light+=`
        if(weather>7.) {
          vec3 bounce=mix(vec3(.32,.39,.5),vec3(.32,.17,.088),step(8.5,weather));
          float edge=1.-abs(dot(normal,normalize(vViewPosition)));
          outgoingLight+=diffuseColor.rgb*bounce*(.28+1.45*edge*edge);
        }
      `;
      if(m===asphalt) {
        Object.assign(shader.uniforms,{puddleMap:{value:puddles.texture},reflectVP:{value:mirrorMatrix}});
        shader.fragmentShader="uniform sampler2D puddleMap;uniform mat4 reflectVP;\n"+shader.fragmentShader;
        light+=`
          if(weather==9.) {
            vec4 q=reflectVP*vec4(street,1.);
            vec2 uv=q.xy/q.w*.5+.5;
            vec2 wave=texture2D(normalMap,vNormalMapUv).rg-.5;
            // Broken water film. Coarse drainage basins and the tyre paths
            // share a world-space mask, continuous across road block seams.
            vec2 p=street.xz;
            float low=sin(p.y*1.65+sin(p.x*3.1))+sin(3.6*p.x+.46*p.y)+.47*sin(5.*p.y+p.x*4.);
            float tracks=abs(abs(mod(dot(p-beam.xy,vec2(cos(beam.z),sin(beam.z)))+2.,4.)-2.)-.78);
            float wet=smoothstep(-1.,.87,low+wave.x*6.-.6*exp(-tracks*tracks*12.));
            float ground=1.-smoothstep(1.,3.35,length(street.xz-beam.xy));
            wet=mix(wet,max(wet,.59),ground);
            uv+=wave*vec2(.069,.26)*(1.-.8*wet)*(1.-.68*ground);
            vec3 light=texture2D(puddleMap,uv).rgb;
            light+=texture2D(puddleMap,uv+vec2(.001,.009)).rgb;
            light+=texture2D(puddleMap,uv-vec2(.001,.009)).rgb;
            float cab=1.-smoothstep(.85,2.1,length(street.xz-beam.xy));
            outgoingLight=outgoingLight*(.38-.22*wet)+light*(.026+.18*wet+.17*cab);
          }
          if(weather>7.) {
            vec2 rel=street.xz-beam.xy;
            float dist=dot(rel,vec2(sin(beam.z),-cos(beam.z)));
            float side=dot(rel,vec2(cos(beam.z),sin(beam.z)));
            float pool=smoothstep(1.3,3.7,dist)*(1.-smoothstep(5.,17.,dist));
            pool*=exp(-side*side/max(.01,.09*dist*dist));
            outgoingLight+=diffuseColor.rgb*vec3(1.,.78,.42)*pool*1.8;
          }
        `;
      }
      shader.fragmentShader=shader.fragmentShader.replace("#include <fog_fragment>", `
        #include <fog_fragment>
        #ifdef USE_FOG
        if(weather==8.) {
          float layer=sin(street.z*.39+street.x*.26)+.46*sin(street.z*.87-street.x*.63);
          float low=1.-smoothstep(.0,3.5,street.y);
          float density=.025+.004*low+.002*layer;
          density+=.005*(1.-smoothstep(.0,.14,street.y));
          density+=.003*sin(street.y*.79+street.z*.29);
          float haze=1.-exp(-density*density*vFogDepth*vFogDepth);
          gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,clamp((haze-fogFactor)/max(.001,1.-fogFactor),0.,1.));
        }
        #endif
      `);
      shader.fragmentShader=shader.fragmentShader.replace("#include <output_fragment>",light+"\n#include <output_fragment>");
    };
    m.customProgramCacheKey=()=>m===asphalt?"pavement":m===rocketSkin?"people":m.userData.windows?"windows":"market";
  }
  // Light footprints follow the actual lamp positions on approaching traffic.
  const headlightMap = tex(96,192,c=>{
    c.scale(48,96);
    const light=c.createRadialGradient(1,1,0,1,1,1);
    [[0,.86],[.19,.47],[.53,.14],[1,0]].forEach(([r,a])=>
      light.addColorStop(r,'rgba(255,213,146,'+a+')'));
    c.fillStyle=light;
    c.fillRect(0,0,2,2);
  });
  const beams=[];
  for(const {g,dir,n} of vehicles) {
    if(dir>0)continue;
    const front=n===0?5.18:n===1?3.8:.69;
    for(const sx of n<2?[-.8,.8]:[0]) {
      for(const pool of [false,true]) {
        const m=new T.MeshBasicMaterial({map:headlightMap, transparent:true,
          blending:T.AdditiveBlending, depthWrite:false, fog:false});
        const light=plane(g,m,sx,pool?.015:.91,-front-(pool?3.5:0),
          pool?1.7:1.46,pool?11:1.14);
        light.rotation[pool?'x':'y']=pool?-PI/2:PI;
        light.castShadow=false;
        beams.push({light,g,pool});
      }
    }
  }
  const originalFog=scene.fog.clone();
  function openMarket(value) {
    cockpitRoot.userData.grip(value!==7);
    for (const {door,k} of shutters) {
      door.visible=value===8 ? k%5===2 : value===9 && k%7===1;
      door.scale.y=k%3===0 ? .49 : 1;
    }
    for(const {g,home,yaw} of kerbside) {
      if(g.userData.cup) g.userData.cup.visible=value===8;
      g.position.copy(home);
      const side=Math.sign(home.x);
      if(value===8) {
        g.position.x=side*5.16;
        g.position.z-=1.18;
      } else if(value===9) {
        g.position.x+=side*.29;
        g.position.z+=side*.87;
      }
      g.rotation.y=yaw+side*(value===7?0:value===8?1.08:-.47);
    }
    parkedBikes.forEach((g,i)=>{
      g.visible=value!==8 || i%2!==0;
      g.position.z=value===9?-5.65:-3.8;
      g.rotation.y=i===0 && value===9 ? .81 : g.userData.dayAngle;
    });
  }
  parkedBikes.forEach(g=>g.userData.dayAngle=g.rotation.y);
  openMarket(7);
  function set(value) {
    openMarket(value);
    mode.value=value;
    button.textContent=["7 SUN","8 FOG","9 RAIN"][value-7];
    dirty=true;
    mirrorTick=0;
    const fog=value===8, night=value===9;
    scene.fog.color.set(fog?0xc1d1de:night?0x29384a:originalFog.color);
    scene.fog.density=fog?.021:night?.009:originalFog.density;
    hemi.color.set(fog?0xdaebff:night?0x839fde:0xc2d6ec);
    hemi.groundColor.set(fog?0xacaeb2:night?0x916444:0xcdae91);
    hemi.intensity=fog?1.25:night?.59:1.15;
    sun.color.set(fog?0xffedd2:night?0x99c4ff:0xffd099);
    sun.intensity=fog?.48:night?.24:2.9;
    for(const m of materials)m.envMapIntensity=night?.048:fog?.44:1;
    for(const m of lamps)m.emissiveIntensity=value===7?1:32;
    for(const m of tails)m.emissiveIntensity=value===7?1:value===8?43:28;
    
  }
  function draw(driver) {
    const value=mode.value;
    if(value!==7)uniforms.flare.value.z=0;
    lens.visible=value!==7;
    beam.value.set(x,-z,heading);
    
    for(const {light,g,pool} of beams) {
      light.visible=value!==7;
      if(light.visible && g.visible) {
        const d=g.position.z+z;
        light.material.opacity=(pool?.38:1.45)*Math.exp(-d*d*(value===8?.0015:.00044));
      }
    }
    umbrellas(value===9);
    rain(value===9&&!plan.covered(contact),driver);
  }
  // World coordinates reproject correctly while the camera moves between
  // captures. Keep full-rate reflections for Cinema and sharp turns.
  // Modify the reflection camera's near plane to coincide with the deck.
  // This clips ground below the road even on double-sided materials.
  const deck=new T.Plane(),clipPlane=new T.Vector4(),corner=new T.Vector4(),up=new V();
  let lastView=0, lastTime=-1, lastHeading=0, lastZ=0;
  function reflect(driver) {
    if(mode.value!==9) { lastView=0; return; }
    if(!cinema && !still && view===lastView && time>=lastTime &&
       time-lastTime<1/30 && Math.abs(heading-lastHeading)<.018 && Math.abs(z-lastZ)<.42)return;
    lastView=view;
    lastTime=time;
    lastHeading=heading;
    lastZ=z;
    // Mirror the eye and viewing direction at the current road height.
    reflected.position.copy(camera.position);
    reflected.position.y=2*contact.y-camera.position.y;
    camera.getWorldDirection(direction);
    direction.y*=-1;
    reflected.lookAt(direction.add(reflected.position));
    reflected.projectionMatrix.copy(camera.projectionMatrix);
    reflected.updateMatrixWorld();
    up.set(-Math.sin(contact.heading)*contact.grade,1,Math.cos(contact.heading)*contact.grade).normalize();
    deck.setFromNormalAndCoplanarPoint(up,hero.position).applyMatrix4(reflected.matrixWorldInverse);
    clipPlane.set(deck.normal.x,deck.normal.y,deck.normal.z,deck.constant-.019);
    const projection=reflected.projectionMatrix.elements;
    corner.set((Math.sign(clipPlane.x)+projection[8])/projection[0],(Math.sign(clipPlane.y)+projection[9])/projection[5],-1,(1+projection[10])/projection[14]);
    clipPlane.multiplyScalar(2/clipPlane.dot(corner));
    projection[2]=clipPlane.x;projection[6]=clipPlane.y;projection[10]=clipPlane.z+1;projection[14]=clipPlane.w;
    reflected.projectionMatrixInverse.copy(reflected.projectionMatrix).invert();
    mirrorMatrix.multiplyMatrices(reflected.projectionMatrix,reflected.matrixWorldInverse);
    asphalt.visible=cockpitRoot.visible=false;
    const updateShadows=renderer.shadowMap.autoUpdate;
    renderer.shadowMap.autoUpdate=false;
    renderer.setRenderTarget(puddles);
    try{renderer.render(scene,reflected)}
    finally{
      asphalt.visible=true;
      cockpitRoot.visible=driver;
      renderer.shadowMap.autoUpdate=updateShadows;
    }
  }
  return {draw, reflect, set};
}
