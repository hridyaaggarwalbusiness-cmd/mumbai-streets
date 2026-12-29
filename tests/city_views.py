"""Capture production WebGL colour, including north-up views in the same scene."""
from pathlib import Path
import os, json, base64, argparse, time
from playwright.sync_api import sync_playwright
from PIL import Image,ImageDraw
parser=argparse.ArgumentParser()
parser.add_argument('--url',default='http://127.0.0.1:3000/')
parser.add_argument('--output',type=Path,default=Path('test-output'))
parser.add_argument('--only',type=str,default='1,3,2,7,4,6,5,8,9,10,11,12')
parser.add_argument('--maps',action='store_true')
parser.add_argument('--look',action='store_true')
parser.add_argument('--views',action='store_true')
parser.add_argument('--width',type=int,default=768)
args=parser.parse_args()
out=args.output
for d in ['districts','maps','validation']:(out/d).mkdir(exist_ok=True,parents=True)
plan=json.loads((Path(__file__).resolve().parents[1]/'CITY_PLAN.json').read_text())
def capture(t,path,code):
    path.write_bytes(base64.b64decode(t.evaluate(code).split(',')[1]))
    print(path.name,Image.open(path).size,flush=True)
def compare(i,x,z,size):
    # Overlay the unmodified plan on an actual browser frame for inspection.
    raw=Image.open(out/'maps'/f'{i:02}.png').convert('RGB')
    overlay=raw.copy()
    draw=ImageDraw.Draw(overlay,'RGBA')
    def coord(q):return ((q[0]-x+size/2)*raw.width/size,(q[1]-z+size/2)*raw.height/size)
    for a in plan['TERRAIN']['water']:draw.line(list(map(coord,a['outer'])),(0,244,255,190),2)
    for a in plan['ROADS']['edges']:draw.line(list(map(coord,a['points'])),(255,205,70,155),1)
    draw.line(list(map(coord,plan['ROADS']['railway'])),(220,80,210,190),2)
    for a in plan['LANDMARKS']:
        u,v=coord(a['anchor_xz_m']);draw.ellipse((u-5,v-5,u+5,v+5),outline='#fff',width=2)
    comp=Image.new('RGB',(2*raw.width,raw.height));comp.paste(raw);comp.paste(overlay,(raw.width,0))
    comp.save(out/'validation'/f'{i:02}.jpg',quality=92)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
    w=args.width
    t=b.new_page(viewport=dict(width=w,height=w))
    errors=[]
    t.on('console',lambda m: errors.append(m.text[:500]) if m.type=='error' else None)
    t.on('pageerror',lambda e:errors.append(str(e)))
    t.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
    t.goto(args.url+'#still',wait_until='domcontentloaded')
    t.wait_for_function('window.G || window.failed',timeout=120000)
    assert t.evaluate('!!window.G'),errors
    t.evaluate('G.setQuality(0); Promise.all([G.road.ready,G.terrainView.ready,G.rail?.ready])')
    for i in map(int,args.only.split(',')):
        if i:
            lm=plan['LANDMARKS'][i-1]
            x,z=lm['anchor_xz_m']; size=[0,1500,1800,1800,2200,2750,2550,1600,1900,1800,2500,1850,2500][i]
            t.evaluate("""async id=>{
              const a=G.plan.stops[id];
              const dir=[0,1,-1,1,-1,-1,-1,1,1,-1,1,1,1][id];
              const e=G.plan.edges[a.edge];
              const p=G.plan.sample(a.edge,a.s-dir*Math.min(a.edge===182?25:40,e.length*.25),dir,-e.width*.23);
              G.place(p);await G.ready();
            }""",i)
        else:x=z=0;size=5000
        if args.maps:
            t.set_viewport_size(dict(width=w,height=w))
            t.evaluate('G.renderer.setSize(innerWidth,innerHeight,false)')
            capture(t,out/'maps'/f'{i:02}.png',f'G.top({x},{z},{size})')
            compare(i,x,z,size)
        if args.views and i:
            t.set_viewport_size(dict(width=w,height=round(w*9/16)))
            t.evaluate('G.setQuality(1);G.ready()')
            capture(t,out/'districts'/f'{i:02}.jpg','G.shot(1,7)')
        if args.look and i:
            (out/'look').mkdir(exist_ok=True)
            t.set_viewport_size(dict(width=w,height=round(w*9/16)))
            t.evaluate("""async id=>{
              const a=G.plan.stops[id],m=G.plan.source.LANDMARKS[id-1];
              const [x,z]=m.anchor_xz_m;
              let point=G.plan.sample(a.edge,a.s-([1,2,3,7,11].includes(id)?20:32),1,-.72);
              let angle=Math.atan2(x-point.x,point.z-z)-point.heading;
              if(id===5){
                const e=G.plan.edges[7];point=G.plan.sample(7,e.length*.48,1,-1.9);angle=.79
              }
              G.place(point);G.setQuality(1);G.look(angle,[0,.46,.42,.52,.62,.24,.34,.32,.31,.28,.25,.64,.33][id]);
              await G.ready()
            }""",i)
            capture(t,out/'look'/f'{i:02}.jpg','G.shot(1,7)')
        if errors:print(errors,flush=True);raise RuntimeError('Browser error')
    print('No console or network errors recorded.')
    b.close()
