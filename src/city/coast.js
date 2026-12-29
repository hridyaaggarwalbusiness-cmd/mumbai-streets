import {shadeSurface} from './occlusion'
import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {Tile} from '../roads/batch'


const clamp=T.MathUtils.clamp;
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
      const color=new T.Color(0x56803a).lerp(new T.Color(0x855933),clamp((rough-4)/11,0,1));
      color.multiplyScalar(.86+.16*Math.sin(i*45.98));colors.push(...color.toArray());
      geo.attributes.uv.setXY(i,attr.getX(i)/13,attr.getZ(i)/13);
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
    hill.position.set(x,0,z);hill.receiveShadow=true;base.add(hill);faces.push(hill);
  }
  return faces;
}

export function promenade(base,borders,source,clock) {
  const paving=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  shadeSurface(paving);
  const tile=new Tile(),b=tile.get(2);
  // Reconstruct the promenade independently of the road deck to preserve
  // the landward view from the slip road and the gaps under the flyover.
  let last;const foam=[],edge=[];
  for(const [x,z,h] of borders) {
    const p={x,z,y:1.87,nx:Math.cos(h),nz:Math.sin(h)};
    if(last) {
      const a=last;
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
      b.quad({x,z,y:1.88},{x:u,z:v,y:1.88},{x:u,z:v,y:-.5},{x,z,y:-.5},c);
    }
  }
  const wash=new T.BufferGeometry();
  wash.setAttribute('position',new T.Float32BufferAttribute(foam,3));
  wash.setAttribute('edge',new T.Float32BufferAttribute(edge,1));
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
  });base.add(new T.Mesh(wash,surf));
  const surface=tile.finish([null,null,paving],false);base.add(surface);
}

// Two fixed pools per model. Refill only after travelling a few metres.
// Whole-city inspections use a light canopy and tall palm silhouettes.
export async function shoreline(base,terrain,clock){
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
    const y=packed.getInt16(i+4,true)/100,angle=packed.getInt16(i+6,true)/1000,scale=packed.getInt16(i+8,true)/100,k=packed.getUint8(i+10);
    const id=Math.floor(x/128)*1000+Math.floor(z/128);
    const rec={x,z,y,angle,scale,k,noise:Math.sin(x*2.44+z*.137)};
    if(!tiles.has(id))tiles.set(id,{x:Math.floor(x/128)*128+64,z:Math.floor(z/128)*128+64,sites:[]});
    tiles.get(id).sites.push(rec);records.push(rec);
  }
  canopy.colorSpace=T.SRGBColorSpace;
  const billboards=[];
  for(const [i,name] of terrain.models.slice(0,10).entries()){
    const [h,y]=frames[name];
    const g=new T.BufferGeometry(),p=[],uv=[],ix=[];
    for(let j=0;j<2;j++){
      const w=j?0:h*.375,d=j?h*.375:0;
      p.push(-w,y-h*.5,-d,w,y-h*.5,d,w,y+h*.5,d,-w,y+h*.5,-d);
      const u=(i%5)/5,v=(1-Math.floor(i/5))/2;
      uv.push(u+.001,v+.002,u+.199,v+.002,u+.199,v+.498,u+.001,v+.498);
      const n=j*4;ix.push(n,n+1,n+2,n,n+2,n+3);
    }
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);
    const m=new T.MeshBasicMaterial({map:canopy,alphaTest:.22,side:T.DoubleSide});
    const o=new T.InstancedMesh(g,m,records.filter(r=>r.k===i).length);
    o.count=0;o.frustumCulled=false;base.add(o);billboards.push(o);
  }
  const proxy=new T.IcosahedronGeometry(1,0);
  const crown=new T.MeshLambertMaterial({color:0xffffff});

  const canopyColors=[0x728341,0x829a4e,0x5d793b,0x3e632f,0x476634,0x6d8638,0x9c6424,0x8ca24d,0x46632f,0x4f753a];
  const widths=[3,2.8,3.5,2.46,6.5,4,5.4,1.15,5.8,3.7];
  const heights=[9,6,12,3,7,6,6,.93,8,4.9];
  const lowCrown=new T.InstancedMesh(proxy,crown,records.length);

  for(const m of [lowCrown,...billboards]){m.count=0;m.frustumCulled=false;base.add(m)}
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
    mesh.count=0;mesh.name=name;mesh.frustumCulled=false;
    mesh.castShadow=mesh.receiveShadow=k!==10;
    pools.push(mesh);base.add(mesh);
  }
  const tint=new T.Color();
  let last;const foam=[],edge=[];
  function update(pos,mode,q,over){
    if(last&&last.mode===mode&&last.q===q&&last.over===over&&Math.hypot(last.x-pos.x,last.z-pos.z)<8)return;
    last={x:pos.x,z:pos.z,mode,q,over};
    const rad=mode===8?115:[440,690,940,1400][q],detail=[39,60,82,108][q];
    for(const o of [...pools,...billboards,lowCrown]){o.count=0;o.material.envMapIntensity=mode===9?.06:.8}
    for(const tile of tiles.values()){
      if(!over&&(pos.x-tile.x)**2+(pos.z-tile.z)**2>(rad+95)**2)continue;
      for(const {k,x,z,y,angle,scale,noise} of tile.sites){
        const d2=(pos.x-x)**2+(pos.z-z)**2;
        if(!over&&d2>rad*rad)continue;
        let range=k===10?detail*1.42:k>=11?rad:k<3?detail*.9:detail*.76;
        if(over)range=k>=11?380:0;
        if(d2<range*range) {
          const mesh=pools[k];dummy.position.set(x,y,z);
          dummy.rotation.set(k===10?noise*1.4:0,angle,k===10?angle*.88:0);
          dummy.scale.setScalar(scale);dummy.updateMatrix();
          mesh.setMatrixAt(mesh.count,dummy.matrix);
          tint.setScalar(.92+noise*.16);mesh.setColorAt(mesh.count++,tint);
        }else if(k<=9&&!over){
          const o=billboards[k];dummy.position.set(x,y,z);dummy.rotation.set(0,angle,0);
          dummy.scale.setScalar(scale);dummy.updateMatrix();
          o.setMatrixAt(o.count,dummy.matrix);
          tint.setScalar((.94+noise*.15)*(mode===9?.12:1));o.setColorAt(o.count++,tint);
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
    for(const o of [...pools,...billboards,lowCrown]){
      o.visible=o.count>0;
      if(!o.visible)continue;
      o.instanceMatrix.needsUpdate=true;
      if(o.instanceColor)o.instanceColor.needsUpdate=true;
    }
  }
  return {update}
}
