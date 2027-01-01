"""Sample the production game at 10 Hz, using review camera positions in #still."""
from society_views import browser
from playwright.sync_api import sync_playwright
from pathlib import Path
import json,base64,subprocess,sys,time
out=Path(sys.argv[1])
out.mkdir(exist_ok=True,parents=True)
width=int(sys.argv[2]) if len(sys.argv)>2 else 512
jobs=[('face',6),('full',6),('walk',12),('run',13),('turn',12),('stairs',19),('jump',11),('sit',16),('enter',24)]
script="""async()=>{
const g=G
g.setQuality(0)
g.enterSite(1120,690,0)
await g.ready()
const tap=k=>{for(let type of ['keydown','keyup'])dispatchEvent(new KeyboardEvent(type,{key:k}))}
let action,n
const site=g.site,ctrl=()=>g.controls
function advance(num){for(let i=0;i<num;i++)g.update(1/90)}
window.startShot=name=>{
  action=name;n=0
  g.enterSite(1120,690,0)
  for(const k in ctrl())delete ctrl()[k]
  const starts={sit:[405,1452,Math.PI],stairs:[1524,382,0],enter:[1082,677,0],run:[1140,670,Math.PI/2],walk:[920,610,Math.PI/2]}
  g.walkAt(...(starts[name]||[1000,640,0]))
  advance(8)
  if(name==='enter')tap('f')
  if(name==='sit')tap('e')
  if(['run','walk','stairs','turn'].includes(name))ctrl().w=true
  if(name==='run')ctrl().shift=true
  if(name==='jump')ctrl()[' ']=true
}
g.lens=(cam,actor)=>{
  const w=g.walker
  const loc=actor.position.clone()
  let [x,y,z,target,fov]=({
    face:[.12,1.66,.8,1.59,33],full:[.56,1.04,3.2,.91,36],
    walk:[2.6,1.1,1.5,.9,39],run:[2.9,1.1,.81,.91,42],turn:[1.7,1.35,2.7,.93,40],
    jump:[2.75,1.32,2,1.26,49],sit:[-1.8,1.11,2.1,.86,41],
    stairs:[-.42,1.42,-3.22,.98,42],enter:[3.85,1.09,.82,.95,43]
  })[action]
  if(action==='enter')loc.set(g.state.x,g.state.y,g.state.z)
  if(action==='jump')loc.y=site.height
  if(action==='sit'){let a=site.world(406,1438,1);loc.set(a.x,a.y,a.z)}
  const offset=loc.clone().set(x,y,z)
  if(action==='turn'||action==='enter'||action==='sit')offset.applyAxisAngle(loc.clone().set(0,1,0),(action==='sit'?0:Math.PI)+site.yaw)
  else offset.applyQuaternion(actor.quaternion)
  cam.position.copy(loc).add(offset)
  cam.lookAt(loc.x,loc.y+target,loc.z)
  cam.fov=fov;cam.far=36;cam.updateProjectionMatrix()
}
window.frame=()=>{
  if(action==='turn'&&n>=2&&n<10)g.walker.yaw+=.29
  if(action==='jump'&&n===1)ctrl()[' ']=false
  advance(action==='jump'&&n===0?5:9)
  g.draw()
  n++
  const w=g.walker
  return [g.renderer.domElement.toDataURL('image/jpeg',.95),w&&{...site.local(w.x,w.z),y:w.y,v:w.speed,seat:w.seat,air:!w.grounded}]
}
}"""
with sync_playwright() as pw:
 b=browser(pw)
 p=b.new_page(viewport=dict(width=width,height=round(width*9/16)))
 errors=[]
 def err(message):
  errors.append(str(message));print('ERROR',str(message)[:500],flush=True)
 p.on('pageerror',err)
 p.on('console',lambda m:err(m.text) if m.type=='error' else None)
 p.goto('http://127.0.0.1:4221/#still')
 p.wait_for_function('window.G||window.failed',timeout=120000)
 p.evaluate(script)
 log={};idx=0
 for name,count in jobs:
  start=time.time()
  p.evaluate('name=>startShot(name)',name)
  trace=[]
  for i in range(count):
   img,pos=p.evaluate('frame()')
   data=base64.b64decode(img.split(',')[1])
   (out/f'{idx:04}.jpg').write_bytes(data)
   if i==int(count*(.8 if name=='sit' else .5)):(out/(name+'.jpg')).write_bytes(data)
   trace.append(pos);idx+=1
  log[name]=trace
  print(name,round(time.time()-start,2),trace[-1],flush=True)
  (out/'trace.json').write_text(json.dumps(log,indent=1))
 b.close()
 assert not errors
subprocess.run(['ffmpeg','-v','error','-y','-framerate','10','-i',str(out/'%04d.jpg'),'-pix_fmt','yuv420p','-c:v','libx264','-crf','16',str(out/'gameplay.mp4')],check=True)
