"""Offline service QA. All movement comes from W/S, all decisions from keyboard and dashboard."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import math, json, hashlib
root = Path(__file__).resolve().parents[1]
game=root/'index.html'
print(game.name, hashlib.sha256(game.read_bytes()).hexdigest())
init="""()=>{
 const s=G.shift;
 window.clearStats=()=>window.stats={frames:0, samples:0, phases:{},maxStep:0,maxSeatDrift:0,prev:null,seat:null};
 clearStats();
 window.frame=(n=1)=>{
   for(let j=0;j<n;j++){
    G.update(1/30); s.render(); stats.frames++;
    if(!['BOARDING','ON_TRIP','ARRIVED','PAYMENT','EXITING'].includes(s.phase)||s.age<.034)continue;
    let a=s.anim.actors.filter(q=>q.visible).map(q=>[q.position.x-s.x,q.position.y,q.position.z+s.z]);
    if(a.length!==s.ride.count||!a.flat().every(Number.isFinite))throw Error('Actors '+s.phase+' '+JSON.stringify(a));
    stats.samples+=a.length;
    stats.phases[s.phase]=(stats.phases[s.phase]||0)+1;
    if(stats.prev)for(let i=0;i<a.length;i++)stats.maxStep=Math.max(stats.maxStep,Math.hypot(...a[i].map((v,k)=>v-stats.prev[i][k])));
    if(s.phase==='ON_TRIP'){
      stats.seat??=a;
      for(let i=0;i<a.length;i++)stats.maxSeatDrift=Math.max(stats.maxSeatDrift,Math.hypot(a[i][0]-stats.seat[i][0],a[i][2]-stats.seat[i][2]));
    }
    stats.prev=a;
   }
 };
 window.waitPhase=p=>{
   for(let i=0;i<1300;i++){if(s.phase===p)return;frame()}
   throw Error('Timeout: '+s.phase+' expected '+p+' at '+s.z)
 };
 window.go=(goal, half=false)=>{
   const start=s.z;
   for(let i=0;i<2000;i++){
    let d=goal-s.z;
    if(half&&s.z>(start+goal)/2 || ['ARRIVED','REQUESTED'].includes(s.phase)||d<.4&&Math.abs(s.v)<.3)break;
    let slow=d<.24+s.v*s.v/20;
    G.controls.w=!slow&&s.v<8;
    G.controls.s=slow&&s.v>.31;
    frame()
   }
   G.controls.w=G.controls.s=false;
   if(!half)frame(12)
 };
 window.report=()=>({...stats,prev:undefined,seat:stats.seat?.map(row=>row.map(x=>+x.toFixed(3)))});
 s.render();
}"""
def rnd(n):return math.floor(n+.5)
def run(p):
 ev=p.evaluate
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
 def load(reload=False):
  if reload:p.reload()
  else:p.goto(game.as_uri()+'#still')
  p.wait_for_function('window.G',timeout=100000)
  ev(init)
 def key(*seq):
  for k in seq:
   p.keyboard.press(str(k));ev('frame()')
 def money():return ev('G.shift.money.data')
 def phase(name):ev(f'waitPhase("{name}")')
 def request(z,w):
  key(w)
  ev(f'clearStats();go({z})');phase('REQUESTED')
  assert ev('G.shift.ride.from.z')==z
  return ev('G.shift.ride')
 load()
 receipts=[]
 for i in range(1,13):
  if i==6:
   before=money()
   load(True)
   assert all(money()[k]==before[k] for k in ('savings','rides','completed','cancelled','cash','upi','day'))
   print('Reload preserved ledger',before['savings'])
  if i==8:
   before=money()
   key('Tab')
   assert ev('G.shift.panel')
   assert ev('()=>{let t=G.shift.clock;frame(60);return t===G.shift.clock}')
   for a in ('end','start'):
    p.locator('[data-act='+a+']').click()
    ev('G.shift.render()')
   assert money()['day']==2 and money()['rides']==0 and money()['savings']==before['savings'] and money()['completed']==7
   print('Paused, ended day 1, started day 2',before['savings'])
  if i==3:
   key('r')
   request(18,8)
   key('q')
   assert ev("G.shift.phase==='AVAILABLE'") and money()['completed']==2
   ev('frame(180)')
   print('Rejected request')
   request(32,7)
   key('e');phase('BOARDING');key('x');phase('AVAILABLE')
   assert money()['cancelled']==1 and money()['completed']==2 and money()['savings']==receipts[-1]['balance']
   print('Cancelled in boarding, no payment')
  stop=ev('G.shift.route.stops.find(t=>t.z>G.shift.z+4&&!t.terminal)?.z')
  if not stop:key('r');stop=18
  sky=[7,9,8][(i-1)%3]
  r=request(stop,sky)
  before=money()
  z0=ev('G.shift.z')
  base=25+rnd((r['to']['z']-z0)/20)
  expected=base+5*(r['luggage']=='case')+rnd(base*.25)*(sky==9)
  assert r['expected']==expected and r['weather']==sky
  fixed=r['fixed']
  if i==1:
   key('n','k','k','k','b')
   assert ev("G.shift.phase==='NEGOTIATING'")
   key('k','b')
   fixed=expected+1
  else:key('e')
  phase('BOARDING')
  key(3)
  p.keyboard.down('w');ev('frame(18)');p.keyboard.up('w')
  assert ev('G.shift.z')==z0
  phase('ON_TRIP')
  assert ev('G.shift.ride.fixed')==fixed
  wait=2 if i==2 else 0
  if wait:ev('frame(1090)')
  ev('go(G.shift.ride.to.z,true)')
  for k in [1,8,2,7,3,9]:
   key(k)
   assert ev('G.shift.'+('weather' if k>3 else 'view'))==k and ev('G.shift.ride.weather')==sky
  ev('go(G.shift.ride.to.z)')
  phase('ARRIVED');phase('PAYMENT')
  end=ev('G.shift.z')
  calculated=25+rnd((min(end,r['to']['z'])-z0)/20)
  extra=(5*(r['luggage']=='case')+rnd(calculated*.25)*(sky==9)) if fixed is None else 0
  fare=fixed if fixed is not None else calculated+extra+wait
  assert ev('G.shift.meter')=={'amount':fare,'status':'STOPPED'}
  assert money()['savings']==before['savings']
  phase('EXITING')
  paid=money()
  rec=ev('G.shift.summary')
  assert rec['fare']==fare and rec['waitFee']==wait and rec['extras']==extra
  assert rec['tender']-rec['change']==rec['total']==fare+rec['tip']
  assert rec['payment']==r['payment']
  for method in ('cash','upi'):
   assert paid[method]-before[method]==rec['total']*(method==r['payment'])
  assert paid['savings']==before['savings']+rec['total']+rec['bonus']
  assert paid['rides']==before['rides']+1 and paid['completed']==i
  key(2,8,1)
  phase('COMPLETED');phase('AVAILABLE');ev('frame(32)')
  assert ev('G.shift.meter.status==="VACANT"')
  assert all(money()[k]==paid[k] for k in ('cash','upi','savings','completed','rides','bonuses','tips'))
  stats=ev('report()')
  assert len(stats['phases'])==5 and stats['maxSeatDrift']<.01,stats
  receipts.append(dict(rec,balance=paid['savings'],samples=stats['samples'],people=r['count'],jump=stats['maxStep']))
  print(i,sky,r['name'],r['kind'],r['count'],r['luggage'],stop,'->',r['to']['z'],'meter' if fixed is None else 'fixed',json.dumps(rec),json.dumps(stats))
 assert not errors,errors
 print('PASS',len(receipts),'paid once. Overall totals', {k:sum(r[k] for r in receipts) for k in ('people','fare','tip','bonus','total','samples')},'maximum local step',max(r['jump'] for r in receipts),'balance',money()['savings'])
 print('Cash/UPI',[(m,sum(r['payment']==m for r in receipts),sum(r['total'] for r in receipts if r['payment']==m)) for m in ['cash','upi']])
import argparse
cli = argparse.ArgumentParser()
cli.add_argument('--chromium')
args=cli.parse_args()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=args.chromium,args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(offline=True,viewport={'width':960,'height':540})
 try:run(p)
 finally:b.close()
