import {occludeTraffic,restoreTraffic} from './society/occlusion'
import {cabDetail} from './cabDetail'
import {protagonist} from './player'
import {location as sitePlan} from './society/site'
import {societyFloor} from './city/societyFloor'
import {society} from './society/render'
import {filmLab} from './film'
import {plazas} from './city/plazas'
import {planar} from './city/planar'
import {lighting,sheet,scan,coachwork} from './city/surfaces'
import * as THREE from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {launch} from 'virtual:driver'
import data from '../CITY_PLAN.json'
import {network,offset,distance} from './city/network'
import {createRoads,green} from './roads/index'
import {streets} from './city/streets'
import {landscape} from './city/landscape'
import {railway} from './city/railway'
import {atlas} from './city/atlas'
import {commuters} from './city/commuters'
const el=id=>document.getElementById(id);
function fail(e){
  window.failed=true;console.error(e.stack||e);el('load').style.display='grid';el('task').textContent=e.message||e;
}
window.onerror=(m,f,l,c,e)=>fail(e||m);
const IMG={},BIN={};
async function start(){
  const urls=import.meta.glob(['../assets/*','!../assets/boards.jpg','!../assets/roadway.jpg','!../assets/asphaltNormal.jpg'],{eager:true,query:'?url',import:'default'});
  let done=0;
  const read=async name=>{
    const res=await fetch('./city/'+name+'.json');
    if(!res.ok)throw Error('Could not load '+name);
    return res.json();
  };
  const survey=fetch('./society/society-layout.json').then(r=>r.json());
  const base=Promise.all(['stops','terrain','tiles','shops'].map(read));
  await Promise.all(Object.entries(urls).map(async([path,url])=>{
    const [id,ext]=path.split('/').pop().split('.');
    if(ext==='bin')BIN[id]=new Uint8Array(await (await fetch(url)).arrayBuffer());
    else{const image=IMG[id]=new Image();image.src=url;await image.decode()}
    el('line').style.width=(8+6*++done)+'%';
  }));
  const [stops,terrain,tiles,shops]=await base;
  const plan=network(data,stops);
  plan.society=sitePlan(plan,await survey);
  return launch(THREE,RoundedBoxGeometry,IMG,BIN,el,fail,{occludeTraffic,restoreTraffic,cabDetail,protagonist,societyFloor,society,lighting,sheet,scan,coachwork,filmLab,planar,plazas,plan,terrain,tiles,shops,streets,atlas,railway,landscape,commuters,createRoads,green,offset,distance});
}
start().catch(fail)
