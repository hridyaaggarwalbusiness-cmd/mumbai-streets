"""Real camera sequence. Capture one GPU-completed frame per .1 simulation seconds."""
import sys,base64,subprocess,json
from pathlib import Path
from society_views import browser
from playwright.sync_api import sync_playwright
out=Path(sys.argv[1])
out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 b=browser(pw)
 p=b.new_page(viewport=dict(width=640,height=360))
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda m:errors.append(m.text[:280]) if m.type=='error' else None)
 p.goto('http://127.0.0.1:4221/#still')
 p.wait_for_function('window.G',timeout=120000)
 p.evaluate("""async()=>{
   G.setQuality(0)
   G.enterSite(1120,690,Math.PI/2)
   await G.ready()
   window.advance=n=>{while(n-->0)G.update(1/90)}
   window.recordFrame=()=>{
    advance(9);G.draw()
    return G.renderer.domElement.toDataURL('image/jpeg',.95)
   }
 }""")
 def capture(name,frames):
  for i in range(frames):
   shot=p.evaluate('recordFrame()')
   (out/f'{len(list(out.glob("[0-9]*.jpg"))):04}.jpg').write_bytes(base64.b64decode(shot.split(',')[1]))
  print(name,p.evaluate('[G.state.v,G.walker?.speed,G.walker?.first,G.shift.weather]'),flush=True)
 capture('drive',3)
 p.keyboard.press('f')
 capture('exit',23)
 assert p.evaluate('G.walker&&!G.walker.board')
 p.keyboard.down('w')
 capture('walk',7)
 p.keyboard.up('w')
 p.keyboard.press('v')
 p.evaluate('G.walker.tilt=-1.1')
 capture('body',5)
 p.keyboard.press('v')
 p.evaluate('G.walker.tilt=-.12')
 p.keyboard.down('s')
 capture('back',7)
 p.keyboard.up('s')
 capture('stop',3)
 p.keyboard.press('f')
 capture('reenter',25)
 assert p.evaluate('!G.walker')
 p.keyboard.down('w')
 capture('drive again',8)
 assert p.evaluate('G.state.v>.5')
 p.keyboard.up('w')
 p.keyboard.press('9')
 p.evaluate('G.enterSite(1120,690);G.walkAt(980,610);G.controls.w=true')
 capture('rain',6)
 p.keyboard.press('8')
 capture('mist',4)
 p.keyboard.press('7')
 p.evaluate('G.controls.w=false;G.setQuality(3)')
 capture('cinema',2)
 print(errors,flush=True)
 assert not errors
 b.close()
subprocess.run(['ffmpeg','-v','error','-y','-framerate','10','-i',str(out/'%04d.jpg'),'-pix_fmt','yuv420p','-c:v','libx264','-crf','16',str(out/'controls.mp4')],check=True)
