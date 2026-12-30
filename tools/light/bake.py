"""Bake outdoor indirect illumination and district panoramas from the compiled city."""
from pathlib import Path
import json,math,struct,subprocess,tempfile
from PIL import Image,ImageDraw,ImageFilter
import numpy as np

root=Path(__file__).resolve().parents[2]
base=root/'public/city'
out=root/'public/models/light'
out.mkdir(parents=True,exist_ok=True)
plan=json.loads((root/'CITY_PLAN.json').read_text())
models=json.loads((root/'blender/architecture/manifest.json').read_text())
size=3072
def uv(x,z):
    return round(size/2+x*size/5120),round(size/2+z*size/5120)
def polygon(points):
    return [uv(*p) for p in points]
field=Image.new('RGBA',(size,size),(134,125,108,0))
brush=ImageDraw.Draw(field)
for category,col in [('parks',(93,127,56,0)),('water',(47,102,117,0))]:
    for p in plan['TERRAIN'][category]:brush.polygon(polygon(p['outer']),fill=col)
for e in plan['ROADS']['edges']:
    if e['type'] in ('flyover','sea bridge','ramp'):continue
    brush.line(polygon(e['points']),(74,71,70,0),max(2,round(e['width_m']*.6)))
for x,z,_,_,scale,k,_ in struct.iter_unpack('<hhhhhBB',(root/'public/models/coast/planting.bin').read_bytes()):
    if k>=10:continue
    u,v=uv(x/10,z/10); r=round([2,2,2,2,4,2,3,1,4,2][k]*scale/100)
    brush.ellipse((u-r,v-r,u+r,v+r),fill=(63,98,41,round([9,6,12,3,7,6,6,1,8,5][k]*scale/100)))
for path in sorted(base.glob('*_*.json')):
    for x,z,a,w,d,_,key,area,seed,_ in json.loads(path.read_text()):
        if key=='court':continue
        c,s=math.cos(a),math.sin(a)
        rgb=(80,112,127) if 'tower' in key else (142,119,97) if 'works' in key else [(229,193,142),(191,181,145),(215,155,122),(198,195,178),(183,196,179)][seed%5]
        brush.polygon(polygon([(x+i*c+j*s,z-i*s+j*c) for i,j in [(-w/2,-d/2),(w/2,-d/2),(w/2,d/2),(-w/2,d/2)]]),fill=(*rgb,round(models[key]['height'])))
with tempfile.TemporaryDirectory() as tmp:
    folder=Path(tmp)
    exe=folder/'trace'
    (folder/'field').write_bytes(field.tobytes())
    subprocess.run(['g++','-O3','-std=c++17',str(Path(__file__).with_name('trace.cpp')),'-o',exe],check=True)
    sites=[a['approach_xz_m'] for a in plan['LANDMARKS']]
    # The seafront probe is on the palm promenade, outside the inland passenger bay.
    edge=plan['ROADS']['edges'][7]
    sites[4]=edge['points'][len(edge['points'])//2]
    (folder/'sites').write_text('\n'.join(f'{x} {z}' for x,z in sites))
    subprocess.run([exe],cwd=folder,check=True)
    indirect=Image.frombytes('RGB',(size,size),(folder/'light').read_bytes())
    indirect.filter(ImageFilter.GaussianBlur(.92)).resize((2048,2048),Image.Resampling.LANCZOS).save(out/'bounce.webp',quality=76)
    for i,(x,z) in enumerate(sites):
        im=Image.frombytes('RGB',(768,384),(folder/str(i)).read_bytes())
        im.resize((512,256),Image.Resampling.LANCZOS).save(out/f'probe-{i+1}.webp',quality=84)
    (out/'sites.json').write_text(json.dumps(sites))
