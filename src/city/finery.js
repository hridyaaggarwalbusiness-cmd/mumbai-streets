import * as T from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';

// The first-floor balcony widths mirror housing.py. Side and stair
// variants have offset landings. Leave both their access points clear.
const styles={
  home:['wrap','side','arc','stair','rail','rail','side','wrap','split','bay',
    'steps','bay','split','rail','steps','side','stair','arc','side','split'],
  arcade:['arc','wrap','stair','rail','split','steps','side','arc','bay',
    'rail','side','wrap','steps','arc','bay']
};

export function finery(root){
  const pools=new Map(),dummy=new T.Object3D(),intensity={value:0};
  const ready=new GLTFLoader().loadAsync('./models/finery/finery.glb').then(({scene})=>{
    scene.traverse(obj=>{
      if(!obj.isMesh)return;
      const mat=obj.material.clone();
      mat.side=T.DoubleSide;
      if(obj.name==='festoons'){
        mat.onBeforeCompile=shader=>{
          shader.uniforms.lamplight=intensity;
          shader.fragmentShader='uniform float lamplight;\n'+shader.fragmentShader.replace(
            '#include <emissivemap_fragment>',`
              #include <emissivemap_fragment>
              totalEmissiveRadiance+=step(.94,vColor.r)*vec3(1.,.52,.155)*lamplight;
            `);
        };
      }
      const m=new T.InstancedMesh(obj.geometry,mat,96);
      m.name='Local detail / '+obj.name;
      m.count=0;
      m.receiveShadow=m.castShadow=true;
      m.instanceMatrix.setUsage(T.DynamicDrawUsage);
      root.add(m);
      pools.set(obj.name,m);
    });
  }).catch(err=>console.warn('Street ornament unavailable',err));
  function reset(mode){
    intensity.value=mode===9?5.8:mode===8?1.45:0;
    for(const m of pools.values())m.count=0;
  }
  function enrich(l,d,q){
    const shop=l.id.startsWith('arcade');
    if(q===0||!pools.size||(!shop&&!l.id.startsWith('home'))||d>[0,23,34,46][q])return;
    const s=Math.sin(l.a),c=Math.cos(l.a);
    function add(name,x,y,z,scale=1){
      const m=pools.get(name);
      if(!m||m.count>=m.instanceMatrix.count)return;
      dummy.position.set(l.x+x*c+z*s,2.11+y,l.z+z*c-x*s);
      dummy.rotation.y=l.a;
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      m.setMatrixAt(m.count++,dummy.matrix);
    }
    const style=styles[shop?'arcade':'home'][Number(l.id.slice(-2))-1];
    if(style!=='stair'&&l.seed%4!==2){
      const offset=style==='side'?-3.35:style==='bay'?.64:2.6+(l.seed%10)*.135;
      const x=style==='side'?offset:l.seed%2?offset:-offset;
      add('bougainvillea',x,(shop?3.52:3.24)+1.13,6.09,.92+.05*(l.seed%4));
    }
    if(shop){
      add('meter',0,1.52,5.185,.82);
      // Only certain trades dress the lintel. The strings sit outboard
      // of existing canvas shades, above the footpath and below the sign.
      l.shops?.forEach((id,i)=>{
        if([0,6,7,10,11,16,19].includes(id)||l.area===1&&id%3===0)
          add('toran',i*6-3,2.57,6.29);
      });
      if(l.area===1||l.seed%3!==1)add('festoons',0,3.76,6.16);
    }else if(l.seed%4===1){
      add('meter',-2.16,1.42,4.98);
    }
  }
  function finish(){
    for(const m of pools.values()){
      m.visible=m.count>0;
      if(!m.visible)continue;
      m.computeBoundingSphere();
      m.instanceMatrix.updateRange.count=m.count*16;
      m.instanceMatrix.needsUpdate=true;
    }
  }
  return {ready,reset,enrich,finish};
}
