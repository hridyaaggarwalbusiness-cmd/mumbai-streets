"""Build paths through the clear spaces between stops and their landmark entrances."""
import json, math
from pathlib import Path
import shapely as sh
root=Path(__file__).resolve().parents[1]
plan=json.loads((root/'CITY_PLAN.json').read_text())
base=root/'public/city'
lots=[lot for tile in sorted(base.glob('*_*.json')) for lot in json.loads(tile.read_text())]
districts=['market','station','society','naral','crescent','mill','chapel','wharf','campus','depot','rise','creek']
def poly(p):
 return sh.make_valid(sh.Polygon(p['outer'],p.get('holes',[])))
water=sh.union_all([poly(p) for p in plan['TERRAIN']['water']])
roads=sh.union_all([sh.LineString(e['points']).buffer(e['width_m']/2+1.05) for e in plan['ROADS']['edges'] if e['type']!='flyover'])
rail=sh.LineString(plan['ROADS']['railway']).buffer(10)
def lotshape(row):
 x,z,h,w,d=row[:5]
 s,c=math.sin(h),math.cos(h)
 return sh.Polygon([(x+a*c+b*s,z-a*s+b*c) for a,b in [(-w/2,-d/2),(w/2,-d/2),(w/2,d/2),(-w/2,d/2)]])
index=sh.STRtree([lotshape(row) for row in lots])
result=[]
def faces(a):
 return [[round(k,2) for v in list(t.exterior.coords)[:3] for k in v] for t in sh.get_parts(sh.constrained_delaunay_triangles(a)) if t.area>.04]
for m,name in zip(plan['LANDMARKS'],districts):
 x,z,h,w,d=next(a[:5] for a in lots if a[6]==name)
 end=m['approach_xz_m']
 axis=sh.LineString([(x,z),end])
 line=axis.buffer(min(w*.48,11),cap_style=2)
 court=sh.Point(x,z).buffer(min(35,max(w*.75,d*.8)))
 bed=sh.union_all([line,court]).difference(roads).difference(water).difference(rail)
 for i in index.query(bed):
  if lots[i][6]!=name:bed=bed.difference(index.geometries[i].buffer(.15))
 half=dict(station=2.8,market=1.7,naral=2.5,creek=1.35,campus=1.85,depot=2.55,mill=2.3,wharf=2.65).get(name,2.15)
 path=bed.intersection(axis.buffer(half,cap_style=2))
 depot=name in ['depot','wharf','rise','mill','station']
 result.append(dict(id=m['id'],name=name,half=half,hard=depot,path=faces(path),outer=faces(bed.difference(path)),axis=list(axis.coords)))
(base/'frontage.json').write_text(json.dumps(result,separators=(',',':')))
print('Pedestrian areas',len(result),'triangles',sum(len(a['path'])+len(a['outer']) for a in result))
