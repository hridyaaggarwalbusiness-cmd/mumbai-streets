"""Render the supplied metre grid before meshing. No imagery is used in game."""
import json
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
p=json.loads(Path('CITY_PLAN.json').read_text())
im=Image.new('RGB',(2000,2000),'#e0dccc')
d=ImageDraw.Draw(im)
def xy(pt):return tuple((c+2500)*.4 for c in pt)
def points(pts):return list(map(xy,pts))
for a in p['CITY_PLAN']['districts']:
 for b in a['polygons']:d.polygon(points(b['outer']),a['color'])
for k,c in [('parks','#487551'),('water','#144555')]:
 for b in p['TERRAIN'][k]:
  d.polygon(points(b['outer']),c)
for e in p['ROADS']['edges']:
 d.line(points(e['points']),fill='#fff3d8' if e['type'] not in ['ramp','flyover'] else '#ffb832',width=round(.4*e['width_m']),joint='curve')
d.line(points(p['ROADS']['railway']),fill='#292a3d',width=8)
for e in p['ROADS']['nodes']:
 x,z=xy([e['x'],e['z']]);d.ellipse((x-5,z-5,x+5,z+5),'#eee2c9','#342632')
for a in p['LANDMARKS']:
 x,y=xy(a['anchor_xz_m'])
 d.text((x,y),a['name'],anchor='mm',stroke_width=5,stroke_fill='#112d33',font=ImageFont.truetype('DejaVuSans-Bold.ttf',26))
im.save('docs/master-plan.png')
