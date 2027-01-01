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
  for(let i=0;i<count;i++){
    const last=w.balcony
    tick(w,{a:true},76)
    assert.notEqual(actions.prompt(w),'Return downstairs',last.id)
    actions.use(w,car)
    assert.notEqual(w.balcony,last)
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
// Simulate a saved shortcut landing which became blocked by the gate.
const b=layout.balconies[0]
const [x,h,z]=b.stand
const visitor={...pose(0,0,0,0),...site.world(x,z,h),balcony:b,landing:site.world(353,1345)}
actions.use(visitor,car)
assert(!visitor.balcony&&control.clear(visitor.x,visitor.z,visitor,car))
assert(Math.abs(local(visitor).z-1345)>9)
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

// Reuse the same surveyed walk targets as tests/society_checks.py.
for(const [x,z,points,expected] of [
  [321,1525,[[381,1520],[449,1520],[490,1520]],8],
  [349,455,[[294,451],[174,450],[-63,450],[-63,339]],14],
  [672,965,[[673,1040],[673,1156]],20],
  [1529,505,[[1524,411],[1524,313],[1524,237]],106],
  [1476,875,[[1478,957],[1478,1064],[1302,1064]],106]
]){
  const w=spawn(x,z)
  for(const [u,v] of points){
    const goal=site.world(u,v)
    for(let i=0;i<920;i++){
      const d=Math.hypot(w.x-goal.x,w.z-goal.z)
      if(d<.069)break
      assert(i<919,JSON.stringify({u,v,p:local(w)}))
      w.yaw=Math.atan2(goal.x-w.x,w.z-goal.z)
      tick(w,{w:true,alt:d<.4})
    }
    tick(w,{},14)
  }
  assert(Math.abs(1+(w.y-site.height)/.03-expected)<1)
}
console.log('Survey routes passed for the store, garden, office and both staircases.')

// Test landing clearance on either side with two real vehicle collision boxes.
const {boarding,point}=await import('../src/player/boarding.js')
const {PerspectiveCamera}=await import('three')
const cab=boarding(control)
function bike(side,distance=1.35){
  const position=point(car,side*distance,.376)
  return {g:{position,rotation:{y:0},visible:true},n:2}
}
const traffic=[bike(-1),bike(1)]
const nearby=controller({plan,site,vehicles:traffic})
const opening=boarding(nearby)
assert.equal(opening.door(car),null)
traffic[1].g.visible=false
assert.equal(opening.door(car).sign,1)
traffic[0].g.visible=false
assert.equal(opening.door(car).sign,-1)
const shoulder=new PerspectiveCamera()
const origin=cab.door(car).end
shoulder.position.set(car.x-3.4,car.y+1.43,car.z-.38)
traffic.push(bike(-1,2.23))
nearby.boardCamera(shoulder,origin,car)
assert(shoulder.position.x>car.x-1.85&&shoulder.position.x<car.x-1.3)
console.log('Alternate dismount, blocked doors and boarding camera sweep passed.')

const analog=spawn(850,610)
for(let i=0;i<70;i++)control.move(analog,{},1/90,car,{x:.3,z:-.4})
assert(Math.abs(analog.speed-.75)<.01)
assert(Math.abs(analog.vx**2+analog.vz**2-.75**2)<.01)
for(let i=0;i<50;i++)control.move(analog,{},1/90,car,{x:0,z:0})
assert(analog.speed<.001)
console.log('Analog walking speed and release passed.')
const jumping=spawn(840,610)
tick(jumping,{space:true},10)
assert(!jumping.grounded&&jumping.vy>0)
tick(jumping,{space:true},32)
assert(jumping.grounded&&!jumping.windup,'held jump repeated')
tick(jumping,{},1)
tick(jumping,{space:true},9)
tick(jumping,{},19)
assert(!jumping.grounded&&jumping.vy<0)
tick(jumping,{space:true},12)
assert(!jumping.grounded&&jumping.vy>0,'lost buffered jump')
console.log('Held and buffered jump checks passed.')
