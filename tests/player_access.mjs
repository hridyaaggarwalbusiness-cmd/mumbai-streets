// Exercise the production interaction and capsule code against the actual plan.
import assert from 'node:assert/strict'
import city from '../CITY_PLAN.json' with {type:'json'}
import layout from '../public/society/society-layout.json' with {type:'json'}
import {network} from '../src/city/network.js'
import {location} from '../src/society/site.js'
import {controller} from '../src/player/controller.js'
import {pose} from '../src/player/boarding.js'
import {interactions} from '../src/player/interactions.js'

const plan=network(city)
const site=location(plan,layout)
const car={...site.world(1050,750),heading:0}
const control=controller({site,plan})
const actions=interactions({site,control,scene:{children:[]},toast(){},audio:{cue(){}}})
function spawn(x,z,h=1,angle=0){
  const p=site.world(x,z,h)
  const w=pose(p.x,p.y,p.z,angle-site.yaw)
  assert(control.clear(p.x,p.z,w,car),'Starting point obstructed '+[x,z])
  return w
}
function tick(w,keys={},count=1){
  for(let i=0;i<count;i++){
    site.animate(1/45,car,site.local(w.x,w.z))
    if(!actions.tick(w,1/45,car))control.move(w,keys,1/45,car)
  }
}
const local=w=>site.local(w.x,w.z)
const reached=new Set()
for(const [x,z,h,count] of [[722,343,5,4],[1449,335,3,5],[2078,706,5,4],[1812,1072,5,4],[1131,1094,12,2]]){
  const w=spawn(x,z,h)
  const origin=local(w)
  assert.match(actions.prompt(w),/^Visit /)
  actions.use(w,car)
  tick(w,{},42)
  const first=w.balcony
  for(let i=0;i<count;i++){
    const b=w.balcony
    assert(b)
    assert(!reached.has(b.id),b.id)
    reached.add(b.id)
    assert.equal(actions.prompt(w),'Return downstairs')
    assert(control.clear(w.x,w.z,w,car),b.id)
    // Walk into the outer edge and then along its right side.
    tick(w,{w:true},40)
    assert(control.clear(w.x,w.z,w,car),b.id)
    tick(w,{d:true},75)
    const p=local(w)
    assert(p.x>b.lo[0]&&p.x<b.hi[0]&&p.z>b.lo[2]&&p.z<b.hi[2],b.id)
    assert.notEqual(actions.prompt(w),'Return downstairs',b.id)
    actions.use(w,car)
  }
  assert.equal(w.balcony,first)
  actions.use(w,car)
  assert.equal(w.balcony,null)
  assert.deepEqual(local(w),origin)
}
assert.equal(reached.size,19)
console.log('All 19 balcony destinations reached by E. Railing limits and return routes passed.')
const gate=spawn(304,1422)
actions.use(gate,car)
tick(gate,{},95)
assert.equal(site.gate,1)
const walker=spawn(353,1440)
tick(walker,{w:true},140)
assert(local(walker).z>1345)
assert(!actions.prompt(walker).includes('gate'))
tick(walker,{s:true},62)
tick(walker,{},25)
assert.match(actions.prompt(walker),/^Open society gate/)
actions.use(walker,car)
tick(walker,{},95)
assert.equal(site.gate,0)
tick(walker,{w:true},175)
assert(local(walker).z<1345)
console.log('Closed gate blocked movement and reopened from the approach.')
const office=spawn(673,1012,1,Math.PI)
tick(office,{w:true},160)
assert(local(office).z>1145)
tick(office,{s:true},170)
assert(local(office).z<1080)
console.log('Office door opens on approach and permits walking in both directions.')
const gada=spawn(1524,413)
tick(gada,{w:true},430)
assert(gada.y>site.height+2.9)
tick(gada,{s:true},430)
assert(Math.abs(gada.y-site.height)<.1)
const club=spawn(1477,957,1,Math.PI)
tick(club,{w:true},303)
tick(club,{d:true},410)
assert(club.y>site.height+2.9)
console.log('Gada ascent and descent and two-flight clubhouse ascent passed.')
