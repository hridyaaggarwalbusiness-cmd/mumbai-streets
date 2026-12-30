"""Inspect the real cinematic camera, exposure buffer and near-field mesh batches."""
import argparse
import base64
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

cli = argparse.ArgumentParser(description=__doc__)
cli.add_argument('--url',default='http://127.0.0.1:4173/')
cli.add_argument('--output',type=Path,default=Path('test-output'))
cli.add_argument('--width',type=int,default=1280)
args = cli.parse_args()
out = args.output/'film'
out.mkdir(exist_ok=True,parents=True)
errors=[]
frames={}
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),
        args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
    p=b.new_page(viewport=dict(width=args.width,height=round(args.width*9/16)))
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda m:errors.append(m.text[:600]) if m.type=='error' else None)
    p.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
    p.goto(args.url+'#still',wait_until='domcontentloaded')
    p.wait_for_function('!!window.G || !!window.failed',timeout=150000)
    p.evaluate('async()=>{G.setQuality(3);await G.ready()}')
    for label,angle,tilt,distance,weather in [
            ('monsoon',-.63,-.078,3.64,9), ('morning',2.38,-.05,3.65,8),
            ('taxi',2.37,-.062,3.76,7), ('gully',-.57,-.035,3.58,7)]:
        data=p.evaluate('''([angle,tilt,radius,w])=>{
          G.look(angle,tilt,radius);
          const image=G.shot(1,w);
          const meter=G.lab.meter;
          const half=meter.texture.type===1016;
          const pixels=half?new Uint16Array(4):new Uint8Array(4);
          G.renderer.readRenderTargetPixels(meter,0,0,1,1,pixels);
          const linear=x=>x===0?0:half?((x&1023)/1024+1)*Math.pow(2,(x>>10)-15):x/255;
          const gl=G.renderer.getContext();
          const batches={};
          G.scene.traverse(m=>{
            if(m.name.startsWith('Local detail / '))batches[m.name]=m.count;
          });
          let tris=0,coated=0;
          G.hero.traverse(m=>{
            if(!m.isMesh)return;
            tris+=(m.geometry.index||m.geometry.attributes.position).count/3;
            if(m.material.clearcoat>0)coated++;
          });
          return {image,batches,tris,coated,half,exposure:2*linear(pixels[0]),visibleSun:linear(pixels[1]),
            calls:G.stats.calls,triangles:G.stats.triangles,
            healthy:!gl.isContextLost()&&gl.getError()===gl.NO_ERROR};
        }''',[angle,tilt,distance,weather])
        (out/(label+'.jpg')).write_bytes(base64.b64decode(data.pop('image').split(',')[1]))
        print(label,data,flush=True)
        assert not errors,errors
        assert data['healthy'] and data['coated']>=2 and data['tris']>40000
        assert len(data['batches'])==4 and sum(data['batches'].values())>0
        assert .70<data['exposure']<1.50
        if weather!=7:
            assert data['visibleSun']<.001
        frames[label]=data
    assert len({d['exposure'] for d in frames.values()})>1
    b.close()
(out/'checks.json').write_text(json.dumps(frames,indent=2)+'\n')
