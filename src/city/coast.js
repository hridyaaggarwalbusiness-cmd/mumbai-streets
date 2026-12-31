import {shadeSurface} from './occlusion'
import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {foliage} from './foliage/crown'
import {Tile} from '../roads/batch'


const clamp=T.MathUtils.clamp;
// Keep entire strips from spanning the map. Native frustum tests on each
// section also run for the rear view and mirrored water pass.
function region(base,mesh,limit=Infinity){
  mesh.geometry.computeBoundingSphere();
  const {center,radius}=mesh.geometry.boundingSphere;
  (base.userData.regions??=[]).push({mesh,x:center.x+mesh.position.x,z:center.z+mesh.position.z,radius,limit});
  base.add(mesh);
}

export function hillside(base,hills,soil) {
  const faces=[];
  for(const [x,z,r,n,heights] of hills) {
    const geo=new T.PlaneGeometry(r*2,r*2,n-1,n-1);
    geo.rotateX(-Math.PI/2);
    const attr=geo.attributes.position;
    const colors=[];
    heights.forEach((h,i)=>{
      attr.setY(i,h+1.79);
      const top=i-n,bottom=i+n;
      const rough=Math.abs((heights[bottom]??h)-(heights[top]??h))+Math.abs((heights[i+1]??h)-(heights[i-1]??h));
      const color=new T.Color(0x476732).lerp(new T.Color(0x876145),clamp((rough-5)/17,0,1));
      color.multiplyScalar(.86+.16*Math.sin(i*45.98));colors.push(...color.toArray());
      // Blending height into both coordinates gives steep cuts a visible
      // strata direction instead of stretching the horizontal UVs.
      geo.attributes.uv.setXY(i,(attr.getX(i)+h*.59)/6,(attr.getZ(i)+h*.88)/6);
    });
    // Cull the flat skirt outside the actual peak. A full-height rectangular
    // base otherwise protrudes over water where there is no terrain mesh.
    const raised=[],indices=geo.index.array;
    for(let i=0;i<indices.length;i+=3){
      const a=indices[i],b=indices[i+1],c=indices[i+2];
      if(Math.max(heights[a],heights[b],heights[c])>.08)raised.push(a,b,c);
    }
    geo.setIndex(raised);
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
    const hill=new T.Mesh(geo,new T.MeshLambertMaterial({map:soil,vertexColors:true}));
    hill.position.set(x,0,z);hill.receiveShadow=true;region(base,hill);faces.push(hill);
  }
  return faces;
}

export function promenade(base,borders,source,clock) {
  const paving=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  shadeSurface(paving);
  const cells=new Map();
  function batch(x,z){
    const id=Math.floor(x/384)*1000+Math.floor(z/384);
    if(!cells.has(id))cells.set(id,new Tile());
    return cells.get(id).get(2);
  }
  // Reconstruct the promenade independently of the road deck to preserve
  // the landward view from the slip road and the gaps under the flyover.
  let last;const foam=[],edge=[];
  for(const [x,z,h] of borders) {
    const p={x,z,y:1.87,nx:Math.cos(h),nz:Math.sin(h)};
    if(last) {
      const a=last,b=batch(x,z);
      const shore=(p,d,weight)=>{
        foam.push(p.x+p.nx*d,.055,p.z+p.nz*d);edge.push(weight);
      };
      shore(a,68,0);shore(p,68,0);shore(p,76,1);
      shore(a,68,0);shore(p,76,1);shore(a,76,1);
      const dingy=(Math.floor(x/14)%2)?0x958674:0x998a78;
      b.strip(a,p,12.2,.025,65,.025,0x76814a);
      b.strip(a,p,12.25,.03,20.6,.03,dingy);
      b.strip(a,p,13.25,.036,13.56,.036,0xdbb895);
      b.strip(a,p,19.72,.036,19.93,.036,0xd7c1a3);
      b.strip(a,p,34.3,.04,38.7,.04,0xbb8960);
      b.strip(a,p,53,.051,66.5,.051,dingy);
      b.strip(a,p,54,.058,54.21,.058,0xd6bd9f);
      b.strip(a,p,65,.058,65.4,.058,0xd6bd9f);
      // Heavy stone parapet and granite coping at sea side.
      if(Math.hypot(x+2000,z-1230)>104 && Math.hypot(x+1965,z+1400)>115){
        b.strip(a,p,67.2,.02,67.2,.65,0x73695b);
        b.strip(a,p,67.2,.65,67.89,.65,0x93897a);
        b.strip(a,p,67.89,.65,67.89,-2,0x766a5b);
      }
    }
    last=p;
  }
  // Cut faces of sea walls, lake basin and mooring piers.
  for(const [i,w] of source.TERRAIN.water.entries()){
    for(let j=1;j<w.outer.length;j++){
      const [x,z]=w.outer[j-1],[u,v]=w.outer[j];
      if(Math.abs(x)===2500&&x===u||Math.abs(z)===2500&&z===v)continue;
      const c=i>1?0x8a7761:i===1?0x786748:z<-1670?0x53432a:0x766858;
      batch(x,z).quad({x,z,y:1.88},{x:u,z:v,y:1.88},{x:u,z:v,y:-.5},{x,z,y:-.5},c);
    }
  }
  const surf=new T.ShaderMaterial({
    uniforms:{seconds:clock},side:T.DoubleSide,transparent:true,depthWrite:false,
    vertexShader:`attribute float edge; varying float w; varying vec2 pos;
    void main(){w=edge;pos=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float seconds; varying float w; varying vec2 pos;
    void main(){
      float d=length(pos-cameraPosition.xz);
      float foam=.5+.36*sin(pos.x*3.+sin(pos.y*9.)+seconds*2.)+.14*sin(pos.y*4.+pos.x*5.-seconds);
      float wave=.5+.5*sin(w*11.+seconds*1.8+.8*sin(dot(pos,vec2(.22,.07))));
      float a=smoothstep(.14,.73,foam*wave)*(1.-w)*(1.-smoothstep(120.,420.,d));
      gl_FragColor=vec4(.62,.78,.82,a*.62);
      #include <encodings_fragment>
    }`
  });
  for(const tile of cells.values()){
    const group=tile.finish([null,null,paving],false);
    region(base,group.children[0]);
  }
  // Split spray into local batches, too. Discarding a distant translucent
  // fragment in the shader would still touch its pixels.
  const strips=new Map();
  for(let i=0;i<edge.length;i+=6){
    const key=Math.floor(foam[3*i]/420)*1000+Math.floor(foam[3*i+2]/420);
    if(!strips.has(key))strips.set(key,{v:[],w:[]});
    const strip=strips.get(key);
    strip.v.push(...foam.slice(i*3,i*3+18));strip.w.push(...edge.slice(i,i+6));
  }
  for(const {v,w} of strips.values()){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(v,3));
    geo.setAttribute('edge',new T.Float32BufferAttribute(w,1));
    region(base,new T.Mesh(geo,surf),420);
  }
}

// Two fixed pools per model. Refill only after travelling a few metres.
// Whole-city inspections use a light canopy and tall palm silhouettes.
export async function shoreline(base,terrain,clock,site){
  const path='./models/coast/';
  const [{scene},buffer,canopy,frames]=await Promise.all([
    new GLTFLoader().loadAsync(path+'coast.glb'),
    fetch(path+'planting.bin').then(r=>r.arrayBuffer()),
    new T.TextureLoader().loadAsync(path+'canopy.png'),
    fetch(path+'canopy.json').then(r=>r.json())
  ]);
  const packed=new DataView(buffer),records=[],tiles=new Map(),pools=[];
  const dummy=new T.Object3D();
  for(let i=0;i<buffer.byteLength;i+=12){
    const x=packed.getInt16(i,true)/10,z=packed.getInt16(i+2,true)/10;
    if(site?.overlaps(x,z,1,1)||site?.driveway(x,z))continue;
    const y=packed.getInt16(i+4,true)/100,angle=packed.getInt16(i+6,true)/1000,scale=packed.getInt16(i+8,true)/100,k=packed.getUint8(i+10);
    const id=Math.floor(x/128)*1000+Math.floor(z/128);
    // Match the diagonal split of PlaneGeometry exactly, even where the
    // steep terrain would lift roots above a bilinear interpolation.
    let foot=y;
    if(k<10) for(const [cx,cz,r,n,v] of terrain.hills){
      const u=(x-cx+r)*(n-1)/(2*r),w=(z-cz+r)*(n-1)/(2*r);
      if(u<0||w<0||u>=n-1||w>=n-1)continue;
      const i=Math.floor(w)*n+Math.floor(u),a=u%1,b=w%1;
      const h=a+b<1?(1-a-b)*v[i]+a*v[i+1]+b*v[i+n]:
        (a+b-1)*v[i+n+1]+(1-a)*v[i+n]+(1-b)*v[i+1];
      foot=Math.max(1.87,h+1.79)-.08;
    }
    if(k===7)foot-=.27*scale;
    const rec={x,z,y:foot,angle,scale,k,noise:Math.sin(x*2.44+z*.137)};
    if(!tiles.has(id))tiles.set(id,{x:Math.floor(x/128)*128+64,z:Math.floor(z/128)*128+64,sites:[]});
    tiles.get(id).sites.push(rec);records.push(rec);
  }
  const atlas=foliage(scene,terrain.models,frames,canopy);
  canopy.dispose();
  const g=new T.BufferGeometry(),p=[],uv=[],ix=[];
  for(let j=0;j<2;j++){
    const w=j?0:.375,d=j?.375:0;
    p.push(-w,-.5,-d,w,-.5,d,w,.5,d,-w,.5,-d);
    uv.push(.001,.002,.199,.002,.199,.498,.001,.498);
    const n=j*4;ix.push(n,n+1,n+2,n,n+2,n+3);
  }
  const leaves=records.filter(r=>r.k<10).length;
  const offsets=new T.InstancedBufferAttribute(new Float32Array(leaves*2),2);
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);
  g.setAttribute('cell',offsets);
  const bill=new T.MeshBasicMaterial({map:atlas,alphaTest:.24,side:T.DoubleSide});
  bill.onBeforeCompile=shader=>{
    shader.vertexShader='attribute vec2 cell;\n'+shader.vertexShader.replace(
      '#include <uv_vertex>','#include <uv_vertex>\nvMapUv+=cell;');
  };
  const distant=new T.InstancedMesh(g,bill,leaves);
  const cards=terrain.models.slice(0,10).map(name=>frames[name]);
  const proxy=new T.IcosahedronGeometry(1,0);
  const crown=new T.MeshLambertMaterial({color:0xffffff});

  const canopyColors=[0x728341,0x829a4e,0x5d793b,0x3e632f,0x476634,0x6d8638,0x9c6424,0x8ca24d,0x46632f,0x4f753a];
  const widths=[3,2.8,3.5,2.46,6.5,4,5.4,1.15,5.8,3.7];
  const heights=[9,6,12,3,7,6,6,.93,8,4.9];
  const lowCrown=new T.InstancedMesh(proxy,crown,leaves);

  for(const m of [lowCrown,distant]){m.count=0;m.frustumCulled=false;base.add(m)}
  for(const [k,name] of terrain.models.entries()){
    const o=scene.getObjectByName(name);
    if(!o?.geometry)throw Error('Missing coastal mesh '+name);
    const m=o.material.clone();
    if(k<=9){
      m.onBeforeCompile=shader=>{
        shader.uniforms.gust=clock;
        shader.vertexShader='uniform float gust;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
          #include <begin_vertex>
          float canopy=smoothstep(1.5,6.,position.y);
          transformed.x+=canopy*.12*sin(gust*1.72+instanceMatrix[3].x*.172+position.z*.9);
          transformed.z+=canopy*.042*sin(gust*2.3+position.x*.8);
        `);
      }
      m.customProgramCacheKey=()=>'coast-wind';
    }else if(k>=11){
      m.onBeforeCompile=shader=>{
        shader.uniforms.gust=clock;
        shader.vertexShader='uniform float gust;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
          #include <begin_vertex>
          float t=gust*1.33+instanceMatrix[3].x;
          transformed.y+=.11*sin(t)+position.x*.016*cos(t);
        `);
      }
      m.customProgramCacheKey=()=>'coast-swell';
    }
    const mesh=new T.InstancedMesh(o.geometry,m,records.filter(r=>r.k===k).length);
    mesh.count=0;mesh.name=name;
    mesh.castShadow=mesh.receiveShadow=k!==10;
    mesh.frustumCulled=true;
    pools.push(mesh);base.add(mesh);
  }
  const tint=new T.Color();
  const all=[...pools,distant,lowCrown];
  let last;
  function update(pos,mode,q,over){
    if(last&&last.mode===mode&&last.q===q&&last.over===over&&Math.hypot(last.x-pos.x,last.z-pos.z)<4)return;
    last={x:pos.x,z:pos.z,mode,q,over};
    const rad=mode===8?115:[440,690,940,1400][q],detail=[39,60,82,108][q];
    for(const {mesh,x,z,radius,limit} of base.userData.regions||[]){
      mesh.visible=over||(pos.x-x)**2+(pos.z-z)**2<(Math.min(rad,limit)+radius+6)**2;
    }
    for(const o of all){o.count=0;o.material.envMapIntensity=mode===9?.06:.8}
    for(const tile of tiles.values()){
      if(!over&&(pos.x-tile.x)**2+(pos.z-tile.z)**2>(rad+95)**2)continue;
      for(const {k,x,z,y,angle,scale,noise} of tile.sites){
        const d2=(pos.x-x)**2+(pos.z-z)**2;
        if(!over&&d2>rad*rad)continue;
        let range=k===10?detail*1.42:k>=11?rad:detail*(k<3?1:.79)*(.97+.09*noise);
        if(over)range=k>=11?380:0;
        if(d2<range*range) {
          const mesh=pools[k];dummy.position.set(x,y,z);
          dummy.rotation.set(k===10?noise*1.4:0,angle,k===10?angle*.88:0);
          dummy.scale.setScalar(scale);dummy.updateMatrix();
          mesh.setMatrixAt(mesh.count,dummy.matrix);
          tint.setScalar(.92+noise*.16);mesh.setColorAt(mesh.count++,tint);
        }else if(k<=9&&!over){
          const [h,cy]=cards[k];
          dummy.position.set(x,y+cy*scale,z);dummy.rotation.set(0,angle,0);
          dummy.scale.setScalar(h*scale);dummy.updateMatrix();
          offsets.setXY(distant.count,(k%5)/5,(1-Math.floor(k/5))*.5);
          distant.setMatrixAt(distant.count,dummy.matrix);
          tint.setScalar((.93+noise*.19)*(mode===9?.12:1));distant.setColorAt(distant.count++,tint);
        }else if(k<=9){
          const h=heights[k]*scale,w=widths[k]*scale;
          dummy.rotation.set(0,angle,0);
          dummy.position.set(x,y+h,z);dummy.scale.set(w,w*(k<3?.37:.72),w);
          dummy.updateMatrix();lowCrown.setMatrixAt(lowCrown.count,dummy.matrix);
          tint.setHex(canopyColors[k]).multiplyScalar(.91+noise*.18);
          lowCrown.setColorAt(lowCrown.count++,tint);
        }
      }
    }
    if(distant.count){offsets.updateRange.count=2*distant.count;offsets.needsUpdate=true}
    for(const o of all){
      o.visible=o.count>0;
      if(!o.visible)continue;
      if(o.frustumCulled)o.computeBoundingSphere();
      // Upload just the active prefix, including the compact atlas offsets.
      o.instanceMatrix.updateRange.count=16*o.count;
      o.instanceMatrix.needsUpdate=true;
      if(o.instanceColor){
        o.instanceColor.updateRange.count=3*o.count;
        o.instanceColor.needsUpdate=true;
      }
    }
  }
  return {update}
}
