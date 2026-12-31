"""Reproducible production profiling. Fixed resolution and physics steps.
Usage: python tests/society_profile.py output-dir [frames per weather]
"""
import base64,json,math,statistics,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
from society_views import browser
out=Path(sys.argv[1])
out.mkdir(exist_ok=True,parents=True)
count=int(sys.argv[2]) if len(sys.argv)>2 else 24
report={'samples':count,'quality':'Play 1, fixed 640x360','weather':{},
        'method':'Chase camera, normal throttle from entrance along passage. Reset pose and warm two draws per weather. Timings include physics, scene updates, shadow, reflections and GPU readback. Simulation time sampled evenly across 3.2 s. 1% low uses mean frame time of the slowest ceil(N/100) draws. Memory is JS heap, not VRAM.'}
def save():
 (out/'performance.json').write_text(json.dumps(report,indent=2)+'\n')
with sync_playwright() as w:
 b=browser(w)
 p=b.new_page(viewport={'width':640,'height':360})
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
      local:G.site.local(G.state.x,G.state.z),speed:G.state.v}
  }
  return ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)
 }''')
 print(report['renderer'],flush=True)
 for name,mode in [('Sun',7),('Fog',8),('Rain',9)]:
  p.evaluate('async()=>{G.enterSite(342,1630);await G.ready()}')
  p.evaluate('G.weather.set('+str(mode)+')')
  warm=p.evaluate('[measure(),measure()]')
  p.evaluate('G.controls.w=true')
  rows=[]
  for i in range(count):
   n=(i+1)*144//count-i*144//count
   rows.append(p.evaluate('n=>measure(n)',n))
  p.evaluate('G.controls.w=false')
  assert rows[-1]['local']['z']<1220 and rows[-1]['speed']>1
  mean=lambda key:statistics.mean(r[key] for r in rows)
  slow=sorted((r['ms'] for r in rows),reverse=True)[:math.ceil(count*.01)]
  entry={'avgFPS':1000/mean('ms'),'low1pctFPS':1000/statistics.mean(slow),'frameMs':mean('ms'),
     'calls':mean('calls'),'triangles':mean('triangles'),'heapMiB':mean('heap')/1048576,
     'peakCalls':max(r['calls'] for r in rows),'peakTriangles':max(r['triangles'] for r in rows)}
  print(name,entry,flush=True)
  report['weather'][name]={**entry,'warm':warm,'frames':rows}
  save()
 for label,view,mode in [('chase',1,7),('side',3,8),('driver',2,9),('restored',1,7)]:
  p.evaluate('G.enterSite(1180,691,Math.PI/2)')
  data=p.evaluate(f'G.shot({view},{mode})')
  (out/(label+'.jpg')).write_bytes(base64.b64decode(data.split(',')[1]))
 p.evaluate('G.setQuality(3)')
 data=p.evaluate('G.shot(1,7)')
 (out/'cinema.jpg').write_bytes(base64.b64decode(data.split(',')[1]))
 report['errors']=errors
 save()
 assert not errors,errors
 b.close()
