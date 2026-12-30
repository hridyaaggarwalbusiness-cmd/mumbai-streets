import * as T from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {offset} from './alignment.js';
import {tube} from './batch.js';

// Infrastructure instances all share one source material. A separate lens
// mask comes from the pale bulb finish in the exported vertex tint.
export function fixtures(root,items){
  const glow={value:0};
  const batches=[];
  let released=false,group,current;
  const ready=new GLTFLoader().loadAsync('./models/infrastructure/civil.glb').then(({scene})=>{
    group=scene;
    if(released){dispose();return;}
    scene.traverse(o=>{
      if(!o.isMesh)return;
      const records=items.filter(i=>i.name===o.name);
      const m=o.material;
      m.onBeforeCompile=shader=>{
        shader.uniforms.civicGlow=glow;
        shader.fragmentShader='uniform float civicGlow;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
          #include <emissivemap_fragment>
          #ifdef USE_COLOR
            totalEmissiveRadiance+=vec3(1.,.71,.38)*smoothstep(.78,.97,vColor.r)*civicGlow;
          #endif
        `);
      };
      m.customProgramCacheKey=()=>'Gulmohar civic lighting';
      const mesh=new T.InstancedMesh(o.geometry,m,records.length);
      mesh.name=o.name;
      mesh.count=0;
      mesh.castShadow=mesh.receiveShadow=true;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      for(const r of records){
        const {p,y,yaw,scale}=r;
        r.matrix=new T.Matrix4().makeRotationY(yaw-Math.atan2(p.nz,p.nx));
        r.matrix.scale(new T.Vector3(...scale));
        r.matrix.setPosition(p.x,y,p.z);
      }
      batches.push({mesh,records});
      root.add(mesh);
    });
    if(current)update(...current);
  }).catch(e=>console.warn('Road hardware',e));
  function update(x,z,mode,quality,overview){
    current=[x,z,mode,quality,overview];
    glow.value=mode===7?0:mode===8?1.36:4.25;
    for(const {mesh,records} of batches){
      const range=mesh.name==='pier'?[480,735,930,1270][quality]:
        mode===8?91:[84,134,207,317][quality];
      let n=0;
      for(const {p,matrix} of records){
        if(overview?mesh.name==='pier':(p.x-x)**2+(p.z-z)**2<range*range)mesh.setMatrixAt(n++,matrix);
      }
      mesh.count=n;mesh.visible=n>0;
      if(!n)continue;
      mesh.computeBoundingSphere();
      mesh.instanceMatrix.updateRange.count=n*16;
      mesh.instanceMatrix.needsUpdate=true;
      mesh.material.envMapIntensity=mode===9?.16:mode===8?.42:.76;
    }
  }
  function dispose(){
    released=true;
    for(const {mesh} of batches){
      mesh.removeFromParent();
      mesh.dispose();
    }
    group?.traverse(o=>{
      if(!o.isMesh)return;
      o.material.map?.dispose();
      o.geometry.dispose();o.material.dispose();
    });
    batches.length=0;
  }
  return {ready,update,dispose};
}

export function cables(tile,from,to) {
  // Ceramic terminal heights are shared with blender/infrastructure/civil.py.
  for(let i=0;i<4;i++){
    const x=[-.58,-.32,.32,.58][i],h=(i%2?6.02:7.12)+.33;
    const a=offset(from,x,h),b=offset(to,x,h);
    let prev=a;
    for(let j=1;j<=6;j++){
      const t=j/6;
      const p={x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,y:a.y+(b.y-a.y)*t-(i%2?1.23:2.11)*t*(1-t)};
      tube(tile.get(2),prev,p,.014,0x2d2623,3);
      prev=p;
    }
  }
}
