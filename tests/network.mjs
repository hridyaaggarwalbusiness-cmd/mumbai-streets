import assert from 'node:assert/strict';
import data from '../CITY_PLAN.json' with {type:'json'};
import stops from '../public/city/stops.json' with {type:'json'};
import {network,distance} from '../src/city/network.js';
const plan=network(data,stops);
let length=0,samples=0,grade=0,high=0,sides=0,bad=[];
for(const e of plan.edges){
  const {a,b,points}=e;
  assert(distance(points[0],plan.nodes[a])<.05);
  assert(distance(points.at(-1),plan.nodes[b])<.05);
  assert.equal(points[0].y,plan.nodes[a].y);
  assert.equal(points.at(-1).y,plan.nodes[b].y);
  length+=e.length;
  for(let s=0;s<e.length;s+=.5){
    const t=plan.sample(e.id,s);
    const p=plan.project(t.x,t.z,t.y,e.id);
    if(!p||Math.abs(p.y-t.y)>.1)bad.push([e.id,s,p?.edge]);
    samples++;
    high=Math.max(high,t.y);
    grade=Math.max(grade,Math.abs(t.grade));
  }
}
assert.deepEqual(bad.slice(0,6),[]);
assert(plan.dist.flat().every(Number.isFinite));
let paths=0;
for(const stop of stops){
  const a=plan.sample(stop.edge,stop.s);
  assert(distance(stop,a)<.025);
  for(const side of [-1,1]){
    const t=plan.sample(stop.edge,stop.s,1,side*plan.edges[stop.edge].width*.24);
    const p=plan.project(t.x,t.z,t.y,t.edge);
    assert.equal(p.edge,stop.edge,stop.id);
    sides++;
  }
  for(const end of stops){
    const nav=plan.route(stop,end);
    assert(Math.abs(nav.length-nav.legs.reduce((d,l)=>d+Math.abs(l.s-l.t),0))<.01);
    assert(nav.length>=distance(stop,end)-.04);
    paths++;
  }
}
console.log({length,edges:plan.edges.length,junctions:plan.nodes.filter(n=>n.edges.length>=3).length,signals:plan.nodes.filter(n=>n.signal).length,grade,high,samples,sides,paths});
