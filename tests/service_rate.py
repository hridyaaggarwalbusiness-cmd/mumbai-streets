"""Matched chase-view Play samples. One pixel read fences each completed frame."""
from pathlib import Path
import argparse
from playwright.sync_api import sync_playwright
parser=argparse.ArgumentParser()
parser.add_argument("--chromium")
parser.add_argument("--html",type=Path,default=Path(__file__).resolve().parents[1]/'index.html')
parser.add_argument("--frames",type=int,default=8)
parser.add_argument("--width",type=int,default=960)
args=parser.parse_args()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=args.chromium,args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
    page=browser.new_page(offline=True, viewport={'width':args.width,'height':round(args.width*9/16)})
    page.on("pageerror",lambda e:print(str(e),flush=True))
    page.goto(args.html.resolve().as_uri()+'#still')
    page.wait_for_function("window.G",timeout=120000)
    print(page.evaluate('''()=>{
      const gl=document.querySelector('canvas').getContext('webgl2'), ext=gl.getExtension('WEBGL_debug_renderer_info');
      window.sample=(n)=>{
        const pixel=new Uint8Array(4), times=[];
        for(let i=-2;i<n;i++){
          const a=performance.now();
          G.update(1/30); G.draw();
          gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
          if(i>=0)times.push(performance.now()-a);
        }
        return {frames:times.length,fps:1000*n/times.reduce((a,b)=>a+b),worst_ms:Math.max(...times),
          phase:G.shift?.phase, count:G.shift?.ride?.count||0, z:G.state.z};
      };
      return [gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),gl.drawingBufferWidth,gl.drawingBufferHeight,!!G.shift];
    }'''),flush=True)
    for load in range(1+int(page.evaluate("!!G.shift"))):
        if load:
            page.keyboard.press('7')
            page.keyboard.down('w')
            page.evaluate("for(let j=0;j<400&&G.state.z<13.45;j++)G.update(1/30)")
            page.keyboard.up('w')
            page.keyboard.down('s')
            page.evaluate("for(let j=0;j<45 && G.shift.phase==='AVAILABLE';j++)G.update(1/30)")
            page.keyboard.up('s')
            assert page.evaluate("G.shift.phase")== "REQUESTED"
            page.keyboard.press('e')
            page.evaluate("for(let j=0;j<450 && G.shift.phase!=='ON_TRIP';j++)G.update(1/30)")
            assert page.evaluate("G.shift.phase==='ON_TRIP' && G.shift.ride.count===3")
        page.keyboard.down('w')
        for key in '789':
            page.keyboard.press(key)
            print(key,page.evaluate('n=>sample(n)',args.frames),flush=True)
        page.keyboard.up('w')
        page.keyboard.press('r')
    browser.close()
