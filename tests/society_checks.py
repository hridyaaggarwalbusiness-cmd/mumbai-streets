"""Physics, walking and streaming checks for the production #still harness."""
from society_views import browser
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,json
out=Path(sys.argv[1])
out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as w:
 b=browser(w)
 p=b.new_page(viewport={'width':640,'height':360})
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda m:errors.append(m.text[:300]) if m.type=='error' else None)
 p.goto('http://127.0.0.1:4221/#still')
 p.wait_for_function('window.G||window.failed',timeout=120000)
 p.evaluate('G.player.ready.then(()=>true)')
 p.add_script_tag(path='tests/society-drive.js')
 data={}
 def record(k,v):
  data[k]=v
  print(k,str(v)[:300],flush=True)
  (out/'play.json').write_text(json.dumps(data,indent=2)+'\n')
 # A live first frame has a hailer even before the player moves.
 p.evaluate("G.update(1/45)")
 assert p.evaluate("G.shift.candidate?.from.name==='Manik Tailors' && !G.shift.ride")
 p.keyboard.press('g')
 p.locator('#visitSite').click()
 assert p.evaluate('G.state.inside && !G.shift.candidate && !G.shift.ride')
 record('startShortcut',True)
 for i in range(2):
  ride=p.evaluate('roadTest()')
  record('roundTrip'+str(i+1),ride)
  assert ride['entered']['x']>1280 and ride['exit']['z']>1800
 p.evaluate('''()=>{
 window.position=()=>({...G.site.local(G.state.x,G.state.z),v:G.state.v})
 window.tick=n=>{for(let i=0;i<n;i++)G.update(1/45)}
 window.drive=n=>{G.controls.w=true;tick(n);G.controls.w=false;tick(100);return position()}
 window.key=k=>{dispatchEvent(new KeyboardEvent('keydown',{key:k}));dispatchEvent(new KeyboardEvent('keyup',{key:k}))}
 }''')
 for name,x,z,angle in [('gate',330,1600,0),('passage end',353,411,0),('Gada stairs',1524,572,0),('club stairs',1477,782,3.14159),('scooter',1840,540,1.570796),('shop front',307,1500,1.570796),('C lobby',728,579,0)]:
  assert p.evaluate(f'G.enterSite({x},{z},{angle})'),name
  if name=='gate':p.evaluate("key('o');tick(80)")
  pt=p.evaluate('drive(145)')
  record(name,pt)
  assert pt['v']==0 and (pt['z']>1370 if name=='gate' else pt['x']<1970 if name=='scooter' else pt['z']<960 if name=='club stairs' else pt['x']<410 if name=='shop front' else pt['z']>210)
  if name=='gate':p.evaluate("G.enterSite(330,1600);key('o');tick(80)")
 parking=p.evaluate('''()=>{
 const result={}
 for(const poi of G.site.poi){
   const [x,z]=poi.local,sign=z>680?1:-1
   let sx=x,sz=z-sign*90,a=sign===1?Math.PI:0
   if(x<460){a=0;sz=z+80}
   if(x>1880){sx=x-90;sz=z;a=Math.PI/2}
   if(!G.enterSite(sx,sz,a))throw Error(poi.name)
   result[poi.name]=drive(28)
 }
 return result
 }''')
 record('parking',parking)
 assert len(parking)==10
 for (label,pt),poi in zip(parking.items(),p.evaluate('G.site.poi')):
  x,z=poi['local']
  assert (pt['x']-x)**2+(pt['z']-z)**2<85**2 and abs(pt['v'])<.01,label
 p.evaluate("G.enterSite(353,754);key('f');tick(93)")
 assert p.evaluate('!!G.walker')
 record('walking',p.evaluate("""()=>{const w=G.walker;G.controls.w=true;tick(45);G.controls.w=false;
 const locs=[];for(let i=0;i<19;i++){key('y');locs.push(w.balcony.id)}key('y')
 return {floor:w.y,z:G.site.local(w.x,w.z).z,balconies:locs}}"""))
 assert len(set(data['walking']['balconies']))==19 and data['walking']['z']<730
 p.evaluate("key('f');tick(177)")
 assert p.evaluate("!G.walker")
 p.evaluate("key('g')")
 assert p.evaluate('G.gps.open')
 p.locator('#visitSite').click()
 assert p.evaluate('!G.gps.open && G.state.inside && Math.abs(position().z-1640)<1')
 p.evaluate("key('g')")
 p.locator('#navigation details summary').click()
 assert p.locator('#gokulStops button').count()==10
 p.locator('#gokulStops button').last.click()
 record('guided',p.evaluate('G.gps.target.name'))
 assert data['guided']=='Courtyard mosaic'
 p.evaluate('G.gps.select(null)')
 for label,x,z,waypoints,level in [
     ('store',321,1525,[[381,1520],[449,1520],[490,1520]],8),
     ('garden',349,455,[[294,451],[174,450],[-63,450],[-63,339]],14),
     ('office',672,965,[[673,1040],[673,1156]],20),
     ('Gada landing',1529,505,[[1524,411],[1524,313],[1524,237]],106),
     ('club landing',1476,875,[[1478,957],[1478,1064],[1302,1064]],106)]:
  path=p.evaluate('args=>onFoot(...args)',[x,z,waypoints])
  record(label,path)
  assert abs(path[-1]['h']-level)<1,label
 for i in range(3):
  p.evaluate('''async()=>{G.place(G.plan.sample(15,60,1,-1.5));G.estate.update(G.state,7,0,1)}''')
  empty=p.evaluate('G.estate.stats')
  assert not empty['live'] and not empty['groups']
  p.evaluate('async()=>{G.enterSite();G.estate.update(G.state,7,0,1);await G.estate.ready}')
  again=p.evaluate('G.estate.stats')
  assert again['groups']>55 and not again['errors']
  record('reload'+str(i+1),[empty,again])
 record('errors',errors)
 b.close()
 assert not errors
