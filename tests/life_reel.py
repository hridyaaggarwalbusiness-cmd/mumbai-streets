"""Fixed-step capture. A frame represents 4/45 s of simulation, independent of GPU throughput."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from society_views import browser
import subprocess,sys
out=Path(sys.argv[1])
out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as engine:
    b=browser(engine)
    p=b.new_page(viewport={'width':768,'height':432})
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto('http://127.0.0.1:4221/#still')
    p.wait_for_function('window.G||window.failed',timeout=120000)
    p.evaluate("""async()=>{
       G.setQuality(0);G.enterSite(1020,630);await G.ready();await G.loadLife()
       window.tick=n=>{for(let i=0;i<n;i++)G.update(1/45)}
       window.start=async a=>{
         G.walkAt(...a);tick(6);G.draw();await G.ready();await G.life.ready();tick(15);G.draw()
       }
    }""")
    def capture(name,pose,length,actions):
        if len(sys.argv)>2 and name not in sys.argv[2:]:return
        p.evaluate('a=>start(a)',pose)
        p.wait_for_timeout(600)
        folder=out/name
        folder.mkdir(exist_ok=True)
        for i in range(length):
            if i in actions:
                cmd=actions[i]
                if cmd.startswith('G.'):p.evaluate(cmd)
                else:p.keyboard.press(cmd)
            p.evaluate("tick(4);G.draw()")
            p.screenshot(path=str(folder/('%04d.jpg'%i)),quality=93)
            if i%15==0:print(name,i,p.evaluate('document.querySelector("#neighbours").innerText'),flush=True)
        subprocess.run(['ffmpeg','-loglevel','error','-y','-framerate','45/4','-i',str(folder/'%04d.jpg'),'-c:v','libx264','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart',str(out/(name+'.mp4'))],check=True)
    capture('Courtyard',[1070,838,1.04],83,{0:'G.controls.w=true',37:'G.controls.w=false',48:'v',65:'G.controls.d=true',78:'G.controls.d=false'})
    capture('Bhide',[1823,542,1.57],86,{1:'G.controls.w=true',26:'G.controls.w=false',30:'v',34:'j',70:'2'})
    capture('Gada-home',[1498,224,0,106],70,{4:'e',16:'G.controls.w=true',24:'G.controls.w=false',32:'G.controls.d=true',62:'G.controls.d=false'})
    b.close()
    assert not errors,errors
