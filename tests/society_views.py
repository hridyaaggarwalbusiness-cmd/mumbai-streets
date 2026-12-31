"""Repeatable production-canvas survey of the 20 review angles and weather.
Start a server on port 4221 with dist as its root.
"""
import os, argparse, base64, json, time
from pathlib import Path
from playwright.sync_api import sync_playwright

def browser(w):
    mesa=os.getenv('SOCIETY_MESA')=='1'
    flags=['--use-gl=angle','--use-angle=gl','--enable-webgl','--ignore-gpu-blocklist'] if mesa else ['--enable-unsafe-swiftshader','--use-angle=swiftshader']
    return w.chromium.launch(headless=not mesa,executable_path='/usr/bin/chromium',args=flags+['--disable-dev-shm-usage'])
def view(x,y,z,yaw,tilt,zoom=1.53):
    return dict(eye=[x,y,z],yaw=yaw,pitch=tilt,zoom=zoom)

views=[
    ('aerial',0),('gate',1),('shop',2),('counter',60),('passage',44),('garden',29),
    ('temple',4),('entry',6),('a-wing',12),('b-wing',25),('c-wing',8),('d-wing',15),
    ('gada',view(1726,86,546,-.53,.15,1.67)),('bhide',view(1934,112,536,1.49,.18,1.88)),
    ('hathi',13),('clubhouse',16),('office',17),('pavers',view(1120,41,738,1.49,-.49,1.66)),
    ('sakharam',14),('driver',None),('sun',46),('fog',46),('rain',46)]
def capture(p,out,select):
    log=[]
    for i,(name,camera) in enumerate(views,1):
        if select and i not in select:continue
        start=time.time()
        mode=8 if i==22 else 9 if i==23 else 7
        shot=p.evaluate('G.shot(2,7)' if camera is None else 'G.survey('+json.dumps(camera)+','+str(mode)+')')
        data=base64.b64decode(shot.split(',')[1])
        (out/f'{i:02}-{name}.jpg').write_bytes(data)
        stats=p.evaluate('({calls:G.stats.calls,triangles:G.stats.triangles,heap:G.stats.heap,weather:G.weather.captures})')
        log.append(dict(name=name,camera=camera,mode=mode,stats=stats))
        print(i,name,round(time.time()-start,2),stats['calls'],stats['triangles'],flush=True)
    (out/'views.json').write_text(json.dumps(log,indent=2)+'\n')
if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('directory',type=Path)
    ap.add_argument('--width',type=int,default=576)
    ap.add_argument('--quality',type=int,default=1)
    ap.add_argument('--url',default='http://127.0.0.1:4221/')
    ap.add_argument('--views',nargs='*',type=int)
    args=ap.parse_args()
    out=args.directory
    out.mkdir(exist_ok=True,parents=True)
    errors=[]
    with sync_playwright() as w:
        b=browser(w)
        p=b.new_page(viewport={'width':args.width,'height':round(args.width*9/16)})
        def error(e):
            errors.append(str(e));print('FAIL',e,flush=True)
        p.on('console',lambda m:error(m.text[:1800]) if m.type=='error' else None)
        p.on('pageerror',error)
        p.goto(args.url+'#still')
        p.wait_for_function('window.G||window.failed',timeout=120000)
        p.evaluate('G.setQuality('+str(args.quality)+')')
        assert p.evaluate('G.enterSite(330,1578)')
        p.evaluate('G.ready()')
        s=p.evaluate('G.estate.stats')
        print(s,flush=True)
        assert not s['errors']
        capture(p,out,args.views)
        b.close()
    assert not errors,errors
