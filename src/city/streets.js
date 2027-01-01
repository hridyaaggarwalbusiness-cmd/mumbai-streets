import {finery} from './finery'
import {detailing} from './trim'
import {dressModel} from './surfaces'
import {furniture} from './furniture'
import * as T from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import dimensions from '../../blender/architecture/manifest.json'
import {offset,distance} from './network'
const col=new T.Color(),dummy=new T.Object3D(),zero=new T.Matrix4().makeScale(0,0,0);
const cellSize=Number(new URLSearchParams(location.search).get('cell'))===256?256:128;
function atlasTile(i,cols,rows,w,h){
 const g=new T.PlaneGeometry(w,h),uv=g.attributes.uv;
 for(let j=0;j<4;j++)uv.setXY(j,(i%cols+.005+.99*uv.getX(j))/cols,1-(Math.floor(i/cols)+.995-.99*uv.getY(j))/rows)
 return g
}
// The wall atlas was baked from the same Blender models as the close geometry.
// Index the two facade views per instance and leave the roof horizontal.
function proxyMaterial(textureLoader){
 const map=textureLoader.load('./models/architecture/facades.webp');
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const m=new T.MeshLambertMaterial({map});
 m.onBeforeCompile=shader=>{
   shader.vertexShader="attribute float facadeId; varying float roof; varying vec2 roofUV; varying float wing;\n"+shader.vertexShader.replace('#include <uv_vertex>',`
    #include <uv_vertex>
    float slot=facadeId+step(.5,abs(normal.x));
    vMapUv=(vec2(mod(slot,16.),7.-floor(slot/16.))+.006+uv*.988)/vec2(16.,8.);
    roof=abs(normal.y);roofUV=uv;wing=facadeId;
   `);
   shader.fragmentShader='varying float roof; varying vec2 roofUV; varying float wing;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
    vec4 facade=texture2D(map,vMapUv);
    vec3 paint=vec3(.55,.5,.42);
    // Long pitched tile roofs in the old wards, zinc industrial sheets and flat RCC terraces.
    if(wing<10.||wing>=90.)paint=wing<10.?vec3(.41,.145,.068):vec3(.27,.30,.32);
    vec2 edge=min(roofUV,1.-roofUV);
    float parapet=smoothstep(.01,.058,min(edge.x,edge.y));
    float stair=step(.63,roofUV.y)*step(.12,roofUV.x)*step(roofUV.x,.38);
    paint*= (.7+.36*parapet-.24*stair)*(.93+.16*fract(wing*.23));
    diffuseColor.rgb*=mix(mix(vec3(.25,.23,.2),facade.rgb,facade.a),paint,roof);
   `);
 };
 return m
}
function facadeIndex(id){
 const key=id.replace(/[0-9]+$/,'');
 const index={home:0,arcade:20,tower:35,works:45}[key];
 return index==null?14:2*(index+Number(id.slice(-2))-1)
}
function release(group){
 const buffers=new Set(),mats=new Set(),textures=new Set();
 group.traverse(o=>{if(o.isMesh){buffers.add(o.geometry);mats.add(o.material)}});
 for(const g of buffers)g.dispose();
 for(const m of mats){for(const t of Object.values(m))if(t?.isTexture&&!t.userData.shared)textures.add(t);m.dispose()}
 for(const t of textures){t.dispose();t.image?.close?.()}
}
export function streets(scene,api,catalog,IMG,park,tree,person,stand,bus,road){
 const streetKit=furniture(scene,api.plan.society);
 const loader=new GLTFLoader(),textureLoader=new T.TextureLoader(),files=new Set(catalog);
 const cells=new Map(),tiles=new Map(),models=new Map(),loading=new Map(),near=new Map(),vegetation=new Map();
 const data=new Set(api.tiles.map(a=>a.join('_')));
 const signs=textureLoader.load('./city/signs.webp');signs.anisotropy=8;signs.colorSpace=T.SRGBColorSpace;
 const signMat=new T.MeshStandardMaterial({map:signs,emissive:0xffedcb,emissiveMap:signs,emissiveIntensity:0});
 const labels=Array.from({length:60},(_,i)=>atlasTile(i%30+32*Math.floor(i/30),4,16,5.78,.81));
 const walls=proxyMaterial(textureLoader);
 const shell=new T.BoxGeometry(1,1,1);shell.clearGroups();
 const booths=textureLoader.load('./models/shops/fronts.jpg');booths.colorSpace=T.SRGBColorSpace;
 const boothMat=new T.MeshLambertMaterial({map:booths});
 const boothPanels=api.shops.map((s,i)=>atlasTile(i,5,6,5.71,3.16));
 const trim=new T.BoxGeometry(),baseMat=new T.MeshLambertMaterial({color:0xa59882});
 const tileBounds=Array.from(data,key=>{
   const [i,j]=key.split('_').map(Number);
   return {key,x:(i+.5)*512,z:(j+.5)*512}
 });
 const paint=[0xd9c2a4,0xf1e6da,0xe6c2ad,0xaab8b7,0xe5d4b6,0xccc1ab,0xd2d9d2];
 function tileJobs(pos,radius){
   const jobs=[];
   for(const {key,x,z} of tileBounds){
     const dist=Math.hypot(Math.max(0,Math.abs(x-pos.x)-256),Math.max(0,Math.abs(z-pos.z)-256));
     if(dist<=radius)jobs.push({dist,key});
   }
   return jobs.sort((a,b)=>a.dist-b.dist)
 }
 const root=new T.Group();scene.add(root);
 const moldings=detailing(root),ornaments=finery(root);
 function build(rows,key){
   const groups=new Map();
   for(const row of rows){
     const [x,z,a,w,d,h,design,area,seed,shops]=row,k=Math.floor(x/cellSize)+'_'+Math.floor(z/cellSize);
     if(api.plan.society.overlaps(x,z,w,d,a))continue;
     // Match the neighbouring roof line behind A Wing at this single lot.
     const local=design==='home07'?api.plan.society.local(x,z):null;
     const id=local&&Math.hypot(local.x-3093,local.z-770)<3?'home04':design;
     if(!groups.has(k))groups.set(k,[]);
     const landmark=id!=='court'&&!/\d$/.test(id);
     groups.get(k).push({x,z,a,w,d,h:dimensions[id]?.height||h,id,area,seed,shops,landmark});
   }
   const ids=[];
   for(const [k,lots]of groups){
     const [ix,iz]=k.split('_').map(Number);
     const geometry=shell.clone();
     geometry.setAttribute('facadeId',new T.InstancedBufferAttribute(Float32Array.from(lots,l=>facadeIndex(l.id)),1));
     const low=new T.InstancedMesh(geometry,walls,lots.length);
     low.receiveShadow=true;low.castShadow=true;low.renderOrder=1;
     const cell={lots,low,x:(ix+.5)*cellSize,z:(iz+.5)*cellSize};
     low.visible=false;
     lots.forEach((l,i)=>{
       const {x,z,a,w,d,h,id,seed,area}=l;
       dummy.position.set(x,1.78+h*.5,z);dummy.scale.set(w,h,d);dummy.rotation.y=a;dummy.updateMatrix();
       l.matrix=dummy.matrix.clone();l.cell=cell;l.index=i;low.setMatrixAt(i,l.matrix);
       const color=id.startsWith('tower')?0x73939c:id.startsWith('works')?0x9c9182:paint[seed%paint.length];
       low.setColorAt(i,col.set(color).lerp(new T.Color(0xffffff),.7));
     });
     low.computeBoundingSphere();
     const cellKey=key+':'+k;cells.set(cellKey,cell);root.add(low);ids.push(cellKey)
   }
   return ids;
 }
 function load(key){
   if(!tiles.has(key)){
     const t={};
     t.abort=new AbortController();
     t.promise=fetch('./city/'+key+'.json',{signal:t.abort.signal})
       .then(r=>r.json()).then(rows=>{
         if(tiles.get(key)!==t)return;
         t.ids=build(rows,key);
         changed=-1;
       }).catch(e=>{
         if(tiles.get(key)===t)tiles.delete(key);
         if(e.name!=='AbortError')console.warn(e);
       });
     tiles.set(key,t);
   }
   return tiles.get(key).promise;
 }
 function request(key){
   if(!files.has(key)||models.has(key)||loading.has(key))return;
   loading.set(key,loader.loadAsync('./models/'+key+'.glb').then(({scene})=>{
     scene.traverse(o=>{if(o.isMesh){dressModel(o);o.castShadow=o.receiveShadow=true;o.material.userData.env=o.material.envMapIntensity;
       if(o.material.name==='Glass'){o.material.opacity=.095;o.material.transparent=true;o.material.depthWrite=false;o.material.side=T.FrontSide;o.castShadow=false}
    }});
     models.set(key,{scene,last:performance.now()});
   }).catch(e=>{files.delete(key);console.warn('Model fallback',key,e)}).finally(()=>loading.delete(key)));
 }
 function drop(l){
   const o=near.get(l);if(!o)return;
   o.removeFromParent();near.delete(l);
   l.cell.low.setMatrixAt(l.index,l.matrix);l.cell.low.instanceMatrix.needsUpdate=true;
 }
 function unload(k){
   const t=tiles.get(k);
   if(!t?.ids){t?.abort.abort();tiles.delete(k);return}
   for(const id of t.ids){const c=cells.get(id);for(const l of c.lots)drop(l);c.low.removeFromParent();c.low.dispose();c.low.geometry.dispose();cells.delete(id)}
   tiles.delete(k)
 }
 function part(id,parent,x=0,y=0,z=0){
   const item=models.get(id);if(!item)return;
   item.last=performance.now();
   const o=item.scene.clone();o.position.set(x,y,z);
   // The rigid GLB piece is never animated. Its enclosing lot still moves
   // independently of the immutable local transforms in the model.
   o.traverse(n=>{n.updateMatrix();n.matrixAutoUpdate=false});
   parent.add(o);return o
 }
 
 const plaque=new Map();
 // A shared soft falloff for light escaping from the front of open shops.
 const glow=document.createElement('canvas');glow.width=glow.height=96;
 const brush=glow.getContext('2d'),falloff=brush.createRadialGradient(48,48,0,48,48,48);
 falloff.addColorStop(0,'#ffd799');falloff.addColorStop(.5,'#e08b4c85');falloff.addColorStop(1,'#bc6f3b00');
 brush.fillStyle=falloff;brush.fillRect(0,0,96,96);
 const spill=new T.MeshBasicMaterial({map:new T.CanvasTexture(glow),transparent:true,depthWrite:false,blending:T.AdditiveBlending});
 spill.visible=false;
 const pool=new T.PlaneGeometry(6.8,4.9);

 function nameboard(g,id,y,z,w,h,label){
   if(!plaque.has(id)){
     const sheet=document.createElement('canvas');sheet.width=1024;sheet.height=96;
     const c=sheet.getContext('2d');c.fillStyle=id==='cng'?'#007047':'#18324c';c.fillRect(0,0,1024,96);
     c.fillStyle='#fff4ce';c.font='bold 62px Arial';c.textAlign='center';c.fillText(label,512,68,980);
     const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;
     plaque.set(id,new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map})))
   }
   const o=plaque.get(id).clone();g.add(o);o.position.set(0,y,z)
 }
 // Local offsets are in plot coordinates, +Z points towards the street.
 const yards={
   market:[['thela',-6,11.2],['thela',10,11.5]],station:[['shelter',-13,21],['thela',17,15]],
   society:[['kiosk',8,13.45]],naral:[['fountain',-7,19]],campus:[['shelter',12,13.3]],
   hospital:[['shelter',-14,14]],wharf:[['container',-10,14.1],['stacks',5,14.4],['stacks',11,14.3]],
   mill:[['stacks',7,13.4]],depot:[['signalbox',16,16.8],['shelter',-14,17.3]],
   rise:[['excavator',4,14.1],['stacks',-6,14.3]],creek:[['thela',5,9.2]]
 };
 function clear(l,x,z,r){
   const c=Math.cos(l.a),s=Math.sin(l.a);
   return !api.plan.project(l.x+x*c+z*s,l.z+z*c-x*s,2,null,r+.8);
 }
 function stock(l){
   if(l.stock)return l.stock;
   if(l.id==='court'){
     const goods=[
       [],['thela','thela'],['shelter','kiosk'],['kiosk','thela'],['fountain','kiosk'],['shelter','thela'],
       ['stacks','signalbox'],['thela','kiosk'],['container','stacks'],['shelter','kiosk'],['signalbox','stacks'],['excavator','container'],['kiosk','thela']
     ][l.area];
     const id=goods[l.seed%2];
     return l.stock=id==='thela'?[['thela',-3,1],['thela',.18,1.25],['thela',3.4,.91]]:[[id,0,0]];
   }
   const list=yards[l.id]||(
     l.shops?.includes(5)&&l.area!==7?[['thela',l.shops[0]===5?-3:3,6.12]]:
     l.area===8&&l.id.startsWith('works')?[['stacks',5,11.38]]:
     l.area===11&&l.id.startsWith('tower')&&l.seed%4===1?[['excavator',0,12.3]]:
     l.id.startsWith('home')&&l.seed%15===0?[['signalbox',-4.25,5.72]]:[]);
   return l.stock=list.filter(([name,x,z])=>clear(l,x,z,dimensions[name].dimensions[1]/2));
 }
 const shade=new T.MeshBasicMaterial({color:0x261c12,opacity:.29,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
 const mat=new T.PlaneGeometry(1,1);
 function shadow(g,x,z,w,d){
   const o=new T.Mesh(mat,shade);o.rotation.x=-Math.PI/2;o.position.set(x,.038,z);o.scale.set(w,d,1);g.add(o)
 }
 function detail(l,full){
   const court=l.id==='court';if(!court&&!models.has('architecture/'+l.id))return;
   const bits=l.shops&&full?l.shops.map(i=>+models.has('shops/'+api.shops[i])).join(''):'';
   const props=full||l.landmark||court?stock(l):[];
   const version=bits+'-'+props.map(([id])=>+models.has('architecture/'+id)).join('')+'-'+full;
   if(near.get(l)?.userData.bits===version)return;
   drop(l);
   const g=new T.Group();g.userData.bits=version;g.position.set(l.x,2.11,l.z);g.rotation.y=l.a;
   g.userData.refs=court?[]:['architecture/'+l.id];
   if(!court)part(g.userData.refs[0],g);
   else{
     const rear=new T.Mesh(trim,baseMat);rear.scale.set(10.6,1.15,.19);rear.position.set(0,.55,-3.77);g.add(rear);
     if(l.area===1||l.area===3||l.area===7||l.area===2){
       for(let i=0;i<3;i++)person(g,-2.87+2.5*i,.04,2.66+(i%2)*.45,3.38,l.seed+i);
     }
   }
   const base=new T.Mesh(trim,baseMat);base.scale.set(l.w+.27,.38,l.d+.42);base.position.y=-.168;g.add(base);
   if(l.id==='market'){
     const steps=new T.Mesh(trim,baseMat);steps.scale.set(l.w+.1,.19,.53);
     steps.position.set(0,-.193,l.d/2+.44);g.add(steps);
     shadow(g,0,l.d/2-1.05,l.w,2.35);
   }
   for(const [id,x,z] of props){
     const key='architecture/'+id,o=part(key,g,x,0,z);
     if(!o)continue;
     g.userData.refs.push(key);
     const [w,d]=dimensions[id].dimensions;
     shadow(g,x,z,w*.84,d*.69);
     if(id==='thela')person(g,x-1.23,.04,z-.16,1.25,l.seed+2);
   }
   if(l.id==='station'){
     for(let j=0;j<3;j++){
       const cab=stand.clone();cab.position.set(-5+j*3.3,0,23+j*.42);cab.rotation.y=2.7;cab.userData.parkedType='auto';g.add(cab);
     }
     // Taxi rank waits face the cabs. Arrivals walk out to meet them.
     for(let j=0;j<7;j++)person(g,-5.2+.23*Math.sin(7*j),.01,20-j*1.06,.23*Math.cos(j),j+17);
     for(let j=0;j<4;j++)person(g,-11+j*.96,.01,14+(j*3.33)%4,1.14+.14*j,j+24);
   }
   const gates={wharf:'IRON WHARF   /   FREIGHT GATE',campus:'GULMOHAR COLLEGE   •   LAKE CAMPUS',depot:'MUNICIPAL BUS DEPOT',mill:'GULMOHAR MILL   •   GOODS IN',rise:'EAST RISE   •   SITE OFFICE',society:'NEEM COLONY   /   RESIDENTS',market:'GULMOHAR MARKET   •   CLOTH HALL',creek:'KOLI   •   FISH LANDING'};
   if(gates[l.id])nameboard(g,l.id,3.86,l.d/2+.03,Math.min(11,l.w*.57),.88,gates[l.id]);
   if(l.id==='depot')for(let i=-1;i<2;i++){
     const x=i*5,z=22;if(!clear(l,x,z,5.3))continue;
     const o=bus.clone();o.position.set(x,0,z);o.rotation.y=3.09;o.userData.parkedType='bus';g.add(o)
   }
   if(l.id==='society')for(let j=0;j<4;j++){
     const o=park.variants[(j+1)%3].clone();o.position.set(-6-[0,1.44,3.21,4.55][j],.03,12.86+.34*Math.sin(j*4));o.rotation.y=[.54,.08,-.26,.35][j];o.userData.parkedType='motorbike';g.add(o)
   }
   if(l.id==='station')nameboard(g,l.id,5.5,9.04,13,1,'CENTRAL   /   SUBURBAN RAIL');
   if(l.id==='cng')nameboard(g,l.id,4.9,5.75,16.8,.68,'GULMOHAR       •       C N G       •       PETROL');
   if(l.shops)l.shops.forEach((id,i)=>{
     const x=6*i-3;
     if(bits[i]==='1'){
       const key='shops/'+api.shops[id];part(key,g,x,.02,5.02);g.userData.refs.push(key)
     }else{
       const panel=new T.Mesh(boothPanels[id],boothMat);panel.position.set(x,1.59,5.04);g.add(panel);
     }
     const sign=new T.Mesh(labels[id+((l.seed+i)%2)*30],signMat);
     sign.scale.set(.92+.025*(id%4),.87+.075*(l.seed%4),1);
     sign.position.set(x,2.95+(id%4)*.055,5.24);g.add(sign);
     if(full){
       shadow(g,x,4.42,5.75,1.38);
       if((l.seed+i)%5!==0){
         const light=new T.Mesh(pool,spill);light.position.set(x,.065,5.44);
         light.rotation.x=-Math.PI/2;g.add(light)
       }
       if(id===0||id===5||l.area===1||l.seed%3===i)
         person(g,x+(id===5?1.74:-1.48),.04,5.55,Math.PI+.12*(l.seed%4),l.seed+11*i);
     }
   });
   if(l.seed%5===1&&l.area!==7&&!props.length&&!l.landmark){const bike=park.variants[l.seed%3].clone();bike.position.set(-2,.04,l.d/2+1);bike.rotation.y=1;bike.userData.parkedType='motorbike';g.add(bike)}
   root.add(g);near.set(l,g);
   l.cell.low.setMatrixAt(l.index,zero);l.cell.low.instanceMatrix.needsUpdate=true;
 }
 // Keep close balcony and awning silhouettes. Away from the auto a
 // single instanced building envelope casts the block's shadow instead.
 const hulls=new T.InstancedMesh(shell,new T.MeshBasicMaterial({colorWrite:false,depthWrite:false}),512);
 hulls.name='Block shadow casters';hulls.castShadow=true;hulls.count=0;
 hulls.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(hulls);
 function shadowTier(l,d,q){
   const g=near.get(l);if(!g||l.id==='court')return;
   const coarse=!l.landmark&&d>[13,18,27,55][q]&&hulls.count<512;
   if(coarse)hulls.setMatrixAt(hulls.count++,l.matrix);
   if(g.userData.coarse===coarse)return;
   g.userData.coarse=coarse;
   g.traverse(o=>{
     if(!o.isMesh)return;
     o.userData.caster??=o.castShadow;
     o.castShadow=!coarse&&o.userData.caster;
   });
 }
 const verts=[],patches=new Map(),stops=api.plan.edges.map(()=>[]);
 for(const t of api.plan.stops)stops[t.edge].push(t.s);
 const grove=(x,z)=>Math.floor(x/96)*1000+Math.floor(z/96);
 for(const e of api.plan.edges){
   if(e.elevated||e.kind==='tunnel'||e.width<6)continue;
   for(let i=0,s=20;s<e.length-15;i++,s+=e.kind==='coast'?16:19+4*Math.sin(s)){
     if(stops[e.id].some(t=>Math.abs(t-s)<5))continue;
     const p=api.plan.sample(e.id,s,1,(i%2?1:-1)*(e.width/2+(e.width<8?.82:1.17)));
     if(!api.plan.society.driveway(p.x,p.z)&&!(e.id===168&&Math.abs(s-177)<9)&&!api.plan.covered(p)&&road.treeSpace(p)){
       const k=grove(p.x,p.z);
       if(!patches.has(k))patches.set(k,[]);
       patches.get(k).push(verts.length);verts.push(p)
     }
   }
 }
 const templates=[];
 for(let i=0;i<10;i++){
   const g=new T.Group();tree(g,0,.15,0,i);templates.push(g)
 }
 function greens(pos,r){
   for(const [i,o] of vegetation)if(distance(pos,verts[i])>r+10){root.remove(o);vegetation.delete(i)}
   const k=grove(pos.x,pos.z);
   for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)for(const i of patches.get(k+1000*dx+dz)||[]){
     const p=verts[i];if(vegetation.has(i)||distance(p,pos)>=r)continue;
     const o=templates[i%10].clone();o.position.set(p.x,p.y,p.z);o.rotation.y=i*2.39;root.add(o);vegetation.set(i,o);
   }
 }
 let viewAll=false,last,stats={},changed=-1;
 function update(pos,mode,time,q,force=false){
   const enclosed=pos.inside&&api.plan.society.local(pos.x,pos.z).z<1670;
   const radius=enclosed&&q<3?170:mode===8?190:[420,720,990,1350][q];
   if(viewAll)return;
   const now=performance.now();
   streetKit.update(pos,mode,q);
   if(!force&&last&&distance(last,pos)<2&&last.mode===mode&&last.q===q&&now-last.at<500&&changed===models.size)return;
   last={...pos,mode,q,at:now};changed=models.size;
   const predict=offset(pos,0,75);
   const keep=new Set(tileJobs(pos,radius+360).map(t=>t.key));
   for(const {key} of tileJobs(predict,radius+85))load(key);
   for(const k of tiles.keys())if(!keep.has(k))unload(k);
   const want=[],active=new Set(),mid=[];let visible=0;
   for(const c of cells.values()){
     const d=distance(c,pos);
     c.low.visible=d<radius+cellSize*.72;
     if(!c.low.visible)continue;
     visible++;
     if(d>cellSize*.72+380)continue;
     for(const l of c.lots){
       const d=distance(l,pos),range=enclosed&&q<3?(pos.y>14?82:23):l.landmark?310:[28,49,90,148][q];
       if(d<(enclosed&&q<3?(pos.y>14?105:38):[75,115,145,199][q]))mid.push([l,d]);
       if(d<range+18)want.push({d,l,range})
     }
   }
   hulls.count=0;
   want.sort((a,b)=>a.d-b.d);
   for(const {l,d,range} of want){
     const k='architecture/'+l.id;
     const full=d<[18,29,48,70][q];
     if(l.id!=='court'&&loading.size<5)request(k);
     if(full||l.landmark||l.id==='court')for(const [name] of stock(l))if(loading.size<5)request('architecture/'+name);
     if(l.shops&&full)for(const n of l.shops)if(loading.size<5)request('shops/'+api.shops[n]);
     if(d<range){active.add(l);detail(l,full);shadowTier(l,d,q)}
   }
   for(const l of near.keys())if(!active.has(l))drop(l);
   hulls.visible=hulls.count>0;
   if(hulls.visible){
     hulls.computeBoundingSphere();
     hulls.instanceMatrix.updateRange.count=hulls.count*16;hulls.instanceMatrix.needsUpdate=true;
   }
   moldings.reset();
   ornaments.reset(mode);
   for(const [l,d] of mid){
     moldings.enrich(l,near.has(l),d);
     if(near.has(l))ornaments.enrich(l,d,q);
   }
   ornaments.finish();
   moldings.finish();
   const used=new Set([...near.values()].flatMap(o=>o.userData.refs));
   for(const [key,m] of models){
     if(used.has(key))m.last=now;
     if(!used.has(key)&&models.size>46&&now-m.last>8500){release(m.scene);models.delete(key);continue}
     if(m.mode===mode)continue;
     m.mode=mode;
     m.scene.traverse(o=>{if(o.isMesh){o.material.envMapIntensity=mode===9?.11:mode===8?.42:.78;
        if(key.startsWith('shops/')&&o.material.emissive&&o.material.name==='Weathered'){
          o.material.emissive.setHex(0xffce7c);o.material.emissiveIntensity=mode===9?.068:0
        }}})
   }
   signMat.emissiveIntensity=mode===9?.92:.06;
   spill.visible=mode===9;spill.opacity=.175;
   greens(pos,[36,52,74,88][q]);
   stats={furniture:streetKit.count,chunks:visible,cached:tiles.size,models:models.size,detailed:near.size,pending:loading.size};
 }
 async function settle(pos,q=1){
   await Promise.all([streetKit.ready(pos),ornaments.ready]);
   await Promise.all(tileJobs(pos,[420,720,990,1350][q]+160).map(t=>load(t.key)));
   for(let j=0;j<28;j++){update(pos,7,0,q,true);if(!loading.size)break;await Promise.all(loading.values())}
 }
 async function start(pos){await load(tileJobs(pos,0)[0].key);update(pos,7,0,1,true);await Promise.race([Promise.all(loading.values()),new Promise(r=>setTimeout(r,800))]);update(pos,7,0,1,true)}
 async function overview(x,z,size){
   viewAll=true;await Promise.all(tileJobs({x,z},size*.75).map(t=>load(t.key)));
   for(const c of cells.values())c.low.visible=distance(c,{x,z})<size*.75+cellSize;
 }
 function restore(){viewAll=false;last=null}
 return {start,settle,update,overview,restore,get stats(){return stats}}
}
