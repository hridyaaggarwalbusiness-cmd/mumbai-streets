"""Bake scalar contact, sun occlusion and vegetation cover from placed 3D objects."""
from pathlib import Path
import math, struct, json
from PIL import Image, ImageDraw, ImageFilter
base = Path(__file__).resolve().parents[1]
city = base / 'public/city'
models = json.loads((base / 'blender/architecture/manifest.json').read_text())
# Map the 5 km plan inside a 60 m guard on all four sides.
n = 2048
layers = [Image.new('L', (n, n)) for _ in range(3)]
contact, sun, cover = [ImageDraw.Draw(im) for im in layers]

def uv(x,z):
    return round(x*.4+n/2), round(z*.4+n/2)

def disc(layer, x,z,r, level):
    layer.ellipse([uv(x-r,z-r),uv(x+r,z+r)], fill=level)

for chunk in sorted(city.glob('*_*.json')):
    for x,z,a,w,d,h,key,*_ in json.loads(chunk.read_text()):
        if key=='court': continue
        c,s=math.cos(a),math.sin(a)
        length = min(60, models[key]['height'])*.84
        corners = [(x+u*c+v*s,z-u*s+v*c) for u,v in
                   [(-w/2,-d/2),(w/2,-d/2),(w/2,d/2),(-w/2,d/2)]]
        low = [uv(*p) for p in corners]
        high = [uv(px+length*.82/.52,pz+length*.56/.52) for px,pz in corners]
        contact.polygon(low,fill=255)
        sun.polygon(high,fill=255)
        for i in range(4):
            sun.polygon([low[i-1],low[i],high[i],high[i-1]],fill=255)
plants=(base/'public/models/coast/planting.bin').read_bytes()
for x,z,_,_,scale,k,_ in struct.iter_unpack('<hhhhhBB',plants):
    if k>=10:continue
    x,z,scale=x/10,z/10,scale/100
    radius=[3,2.8,3.5,2.46,6.5,4,5.4,1.15,5.8,3.7][k]*scale
    height=[9,6,12,3,7,6,6,.93,8,4.9][k]*scale
    disc(sun,x+height*.82/.52,z+height*.56/.52,radius*.85,194)
    disc(contact,x,z,radius*.7,170)
    disc(cover,x,z,radius*1.62,225)
bake = Image.merge('RGB', [im.filter(ImageFilter.GaussianBlur(r)) for im,r in zip(layers,[1.1,.65,2.4])])
# Prevent clamping from stretching a tower's shadow along the entire
# landscape beyond a turnaround. Reserve the outer 40 m for a neutral fade.
from PIL import ImageChops
guard = Image.new('L', bake.size)
pen = ImageDraw.Draw(guard)
for i in range(17):
    pen.rectangle((i,i,n-1-i,n-1-i), fill=round(255*max(0,i-4)/12))
bake = ImageChops.multiply(bake,Image.merge('RGB',(guard,guard,guard)))
bake.save(city/'occlusion.webp', quality=68, method=5)
