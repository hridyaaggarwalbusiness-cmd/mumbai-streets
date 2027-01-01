"""Reproducible production profiling. Fixed resolution and physics steps.
Usage: python tests/player_profile.py output-dir [frames per weather]
"""
import base64,json,math,statistics,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
from society_views import browser
out=Path(sys.argv[1])
out.mkdir(exist_ok=True,parents=True)
count=int(sys.argv[2]) if len(sys.argv)>2 else 5
report={'samples':count,'quality':'Play Low, fixed 480x270','weather':{},
        'method':'Gokuldham courtyard. Reset pose for each test and warm two draws per weather. Timings include physics, scene updates, shadow, reflections and GPU readback. Fixed 1/45 s ticks. Four ticks per frame after warmup. Memory is JS heap, not VRAM.'}
def save():
 (out/'performance.json').write_text(json.dumps(report,indent=2)+'\n')
with sync_playwright() as w:
 b=browser(w)
 p=b.new_page(viewport={'width':480,'height':270})
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda m:errors.append(m.text[:300]) if m.type=='error' else None)
 p.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
 p.goto('http://127.0.0.1:4221/#still')
 p.wait_for_function('window.G||window.failed',timeout=120000)
 report['browser']=b.version
 report['renderer']=p.evaluate('''()=>{
  const gl=G.renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info')
  const pixel=new Uint8Array(4)
  window.measure=(n=0)=>{
    const start=performance.now()
    for(let i=0;i<n;i++)G.update(1/45)
    G.draw()
    gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
    if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error("WebGL diagnostic")
    const {calls,triangles,textures,geometries,heap}=G.stats
    return {ms:+(performance.now()-start).toFixed(2),calls,triangles,heap,textures,geometries,
      local:G.site.local((G.walker||G.state).x,(G.walker||G.state).z),speed:G.walker?.speed??G.state.v}
  }
  return ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)
 }''')
 print(report['renderer'],flush=True)
 p.evaluate("async()=>{G.setQuality(0);G.enterSite(1120,690);await G.ready()}")
 for name,mode in [('Sun',7),('Fog',8),('Rain',9)]:
  p.evaluate('G.weather.set('+str(mode)+')')
  report['weather'][name]={}
  for task in ['drive','exit','walk','sprint','enter']:
   p.evaluate("""task=>{
    const tick=n=>{while(n-->0)G.update(1/45)}
    G.enterSite(1120,690,Math.PI/2)
    for(let k in G.controls)delete G.controls[k]
    if(task==='exit'||task==='enter'){
      if(task==='enter')G.walkAt(1108,652,Math.PI/2)
      for(let type of ['keydown','keyup'])dispatchEvent(new KeyboardEvent(type,{key:'f'}))
      tick(26)
      if(!G.walker?.board||G.walker.board.enter!==(task==='enter'))throw Error('boarding failed')
    }else{
      if(task!=='drive')G.walkAt(840,610,Math.PI/2)
      G.controls.w=true
      G.controls.shift=task==='sprint'
      tick(task==='sprint'?47:21)
      if((G.walker?.speed??G.state.v)<.5)throw Error('no movement')
    }
   }""",task)
   warm=p.evaluate('[measure(1),measure(1)]')
   rows=[p.evaluate('measure(4)') for i in range(count)]
   avg=1000/statistics.mean(r['ms'] for r in rows)
   report['weather'][name][task]={'fps':avg,'frames':rows,'warmup':warm}
   print(name,task,round(avg,3),flush=True)
   save()
 report['errors']=errors
 save()
 b.close()
 assert not errors,errors
