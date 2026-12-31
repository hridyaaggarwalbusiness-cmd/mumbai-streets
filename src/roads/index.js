import {sheet} from '../city/surfaces';
import * as THREE from 'three';
import {alignRoads,offset} from './alignment.js';
import {roadMaterials,lightCycle} from './materials.js';
import {fixtures,cables} from './fixtures.js';
import {Tile,free} from './batch.js';
import {ribbon,junction} from './surface.js';
import {pierSites,tunnel,pylons} from './engineering.js';
import {signAtlas,crossing,stripes,maintenance,kerbPaint} from './details.js';
export {green} from './materials.js';
export {pathWidth,turningRadius} from './alignment.js';

function square(grid,p,size) {
  const x=Math.floor(p.x/size),z=Math.floor(p.z/size),key=x*1000+z;
  if(!grid.has(key))grid.set(key,{x:(x+.5)*size,z:(z+.5)*size,tile:new Tile(),jobs:[]});
  return grid.get(key);
}

export function createRoads(scene,plan,IMG) {
  const root=new THREE.Group();
  root.name='Street network';
  scene.add(root);
  const mats=roadMaterials();
  const {sign,material}=signAtlas(plan);
  mats.push(material);
  mats.push(new THREE.MeshBasicMaterial({map:sheet('wear',true),vertexColors:true,
    side:THREE.DoubleSide,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,
    polygonOffsetUnits:-1,forceSinglePass:true}));
  const base=new Map(),detail=new Map(),props=[];
  const tileAt=(p,landmark=false)=>{
    const cell=square(base,p,256);
    if(landmark)cell.landmark=true;
    return cell.tile;
  };
  const near=(p,job)=>square(detail,p,128).jobs.push(job);
  const prop=(name,p,scale,y=p.y,yaw=0)=>props.push({name,p,scale,y,yaw});
  const {roads,junctions}=alignRoads(plan),clear=pierSites(plan);
  const stops=plan.stops||[];
  const freePath=p=>!stops.some(o=>(o.x-p.x)**2+(o.z-p.z)**2<24);

  for(const road of roads){
    const {edge,at,sections,start,end,distance}=road;
    if(edge.id===168){
      for(const s of [82.6,83.4,90.6,91.4])sections.push(at(s));
      sections.sort((a,b)=>a.s-b.s);
    }
    const line={...edge,at};
    const w=edge.width/2;
    for(let i=1;i<sections.length;i++){
      const a=sections[i-1],b=sections[i],tile=tileAt(a,edge.elevated);
      ribbon(tile,edge,a,b);
      near(a,t=>{
        stripes(t,line,a,b);
        kerbPaint(t,line,a,b);
      });
    }
    if(edge.kind==='tunnel'){
      const arch=[at(24),...sections.filter(p=>p.s>24&&p.s<distance-24),at(distance-24)];
      for(let i=1;i<arch.length;i++)tunnel(tileAt(arch[i]),edge,arch[i-1],arch[i]);
    }
    const towers=edge.kind==='sea'?pylons(road,tileAt,prop):[];
    const pitch=edge.elevated?5:11;
    for(let i=0,s=start.trim+3.6;s<distance-end.trim-3.6;s+=pitch,i++){
      const index=i,S=s;
      if(edge.id===168&&Math.abs(s-87)<6)continue;
      near(at(s),t=>maintenance(t,road,S,index));
    }
    if(edge.elevated){
      for(let s=start.trim+13;s<distance-end.trim-8;s+=edge.kind==='sea'?41:30){
        const p=at(s);
        if(p.y<4.25||towers.some(x=>Math.abs(x-s)<151)||!clear(p,edge))continue;
        prop('pier',p,[edge.width/16,(p.y-1.12)/10,1],-.36);
      }
    }
    if(edge.kind==='tunnel')continue;
    const spacing=edge.width>15?36:edge.width<6?25:32;
    let last;
    for(let i=0,s=start.trim+spacing*.55;s<distance-end.trim-5;i++,s+=spacing){
      const p=at(s),side=w<4?-1:i%2?1:-1;
      const loc=offset(p,side*(w+(edge.elevated?.54:.42)));
      if(plan.society?.driveway(loc.x,loc.z)||!freePath(loc)||plan.covered?.({...p,edge:edge.id}))continue;
      const fixture=edge.kind==='coast'?'heritage':w<4?'power':'lamp';
      prop(fixture,{...p,...loc},[1,1,1],p.y+.15,side>0?Math.PI:0);
      if(fixture==='power'){
        const here={...p,...loc};
        if(last&&s-last.s<spacing*1.8){
          const prev=last;
          near(here,t=>cables(t,prev,here));
        }
        last=here;
      }
      if(fixture==='heritage'&&i%2===1){
        const q=offset(p,w+2.27,.15,6.1);
        if(freePath(q))prop('bench',{...p,...q},[1,1,1],q.y,-Math.PI/2);
      }
    }
  }
  for(const j of junctions){
    junction(tileAt(j.node,j.node.y>4),j);
    if(j.arms.length>=3)for(const a of j.arms){
      near(j.node,t=>crossing(t,a,j.node,sign));
    }
  }
  for(const cell of base.values()){
    cell.group=cell.tile.finish(mats);
    root.add(cell.group);
    cell.group.visible=false;
  }
  const hardware=fixtures(root,props);
  const bays=new Map(),bin=(x,z)=>Math.floor(x/16)*1000+Math.floor(z/16);
  for(const {p} of props){
    const k=bin(p.x,p.z);
    if(!bays.has(k))bays.set(k,[]);
    bays.get(k).push(p);
  }
  function treeSpace(p){
    const k=bin(p.x,p.z);
    for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){
      for(const t of bays.get(k+dx*1000+dz)||[]){
        if((t.x-p.x)**2+(t.z-p.z)**2<3.1**2)return false;
      }
    }
    return true;
  }
  let overviewMode=false,lastX=Infinity,lastZ=Infinity,quality=-1,weather=-1,pending=[],active=[];
  const visible=(x,z,c,r)=>(c.x-x)**2+(c.z-z)**2<r*r;
  function rebuild(x,z){
    lastX=x;lastZ=z;
    hardware.update(x,z,weather,quality,overviewMode);
    const limit=weather===8?320:[520,750,980,1310][quality];
    for(const c of base.values()){
      c.group.visible=overviewMode||visible(x,z,c,limit+(c.landmark?650:209));
    }
    pending=[];
    for(const c of detail.values()){
      const squared=(c.x-x)**2+(c.z-z)**2;
      const use=!overviewMode&&squared<(weather===8?168:[169,207,255,302][quality])**2;
      if(use&&!c.group){
        c.distance=squared;
        pending.push(c);
      }
      if(c.group)c.group.visible=use;
    }
    pending.sort((a,b)=>b.distance-a.distance);
    active=active.filter(c=>{
      if(visible(x,z,c,480))return true;
      free(c.group);
      c.group=null;
      return false;
    });
  }

  function update(x,z,mode,time,preset=1){
    lightCycle(mats,time,mode);
    if(Math.abs(lastX-x)+Math.abs(lastZ-z)>8||mode!==weather||quality!==preset){
      quality=preset; weather=mode;
      rebuild(x,z);
    }
    // Prioritise cells within the first turning radius. The rest are filled
    // incrementally well before a 15 m/s auto can cross the margin.
    for(let i=0;pending.length&&(i===0||pending.at(-1).distance<112**2);i++){
      const c=pending.pop();
      for(const make of c.jobs)make(c.tile);
      c.group=c.tile.finish(mats);
      root.add(c.group);
      active.push(c);
    }
  }
  function overview(on) {
    overviewMode=on;
    rebuild(lastX,lastZ);
  }
  function dispose(){
    hardware.dispose();
    root.removeFromParent();
    for (const c of [...base.values(),...active])free(c.group);
    for(const m of mats){
      m.map?.dispose();
      m.normalMap?.dispose();
      m.dispose();
    }
  }
  return {update,overview,dispose,treeSpace,materials:mats,ready:hardware.ready,
    get stats(){return {base:base.size,cached:active.length,visible:active.filter(c=>c.group.visible).length,fixtures:props.length};}
  };
}
