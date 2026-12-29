"""Place the curb and workshop kits independently of the gameplay graph."""
import json, struct, random, math
from pathlib import Path
import shapely as sh
from frontage import root,base,index,lots,roads,water,rail,plan
random.seed(565383)
catalog={}
for kit in ['curb','workshop']:
 records=json.loads((root/f'public/models/{kit}/index.json').read_text())
 assert len(records)==45
 for data in records:
  key=kit+'/'+data['name']
  assert key not in catalog
  catalog[key]=data
counts={k:0 for k in catalog}
groups=[[] for _ in range(13)]
for key,data in catalog.items():
 for area in data['areas']:groups[int(area)].append(key)
# The hard exclusion includes all legal driving surfaces and a pavement buffer.
safety=sh.union_all([roads.buffer(.68),rail,water,*[sh.LineString([a['anchor_xz_m'],a['approach_xz_m']]).buffer(3.6) for a in plan['LANDMARKS']]])
sh.prepare(safety)
trees=sh.STRtree([sh.Point(x/10,z/10) for x,z,_,_,_,k,_ in struct.iter_unpack('<hhhhhBB',(root/'public/models/coast/planting.bin').read_bytes()) if k<10])
sites=[];avoid={}
def place(key,x,z,h,y=1.88):
 d=catalog[key]
 if abs(x)>2494 or abs(z)>2494:return False
 w,b=d['w']+.2,d['d']+.2
 s,c=math.sin(h),math.cos(h)
 shape=sh.Polygon([(x+a*c+v*s,z-a*s+v*c) for a,v in [(-w/2,-b/2),(w/2,-b/2),(w/2,b/2),(-w/2,b/2)]])
 if sh.intersects(safety,shape) or len(index.query(shape,predicate='intersects')):return False
 if len(trees.query(shape,predicate='dwithin',distance=1)):return False
 a,b=int(x//9),int(z//9)
 for i in range(a-1,a+2):
  for j in range(b-1,b+2):
   if any(shape.distance(g)<1.1 for g in avoid.get((i,j),[])):return False
 avoid.setdefault((a,b),[]).append(shape)
 sites.append([key,round(x,2),y,round(z,2),round(h,4)])
 counts[key]+=1
 return True
# Give site-specific assets first choice and then distribute the general kit.
def choose(a):
 def score(key):
  data=catalog[key]
  return counts[key]+.6*data['areas'].index(a)+random.random()*2
 return sorted(groups[a],key=score)
# Keep the original lot order aligned with the indices returned by the STRtree.
shuffled=lots.copy()
random.shuffle(shuffled)
for x,z,angle,w,d,_,model,area,seed,shops in shuffled:
 if not model[-1].isdigit():continue
 if seed%4!=0 and abs(x+1360)+abs(z+1245)>118:continue
 s,c=math.sin(angle),math.cos(angle)
 lateral=(.27 if seed%3 else -.29)*w
 for key in choose(area)[:6]:
  front=d/2+catalog[key]['d']*.5+1.27
  if place(key,x+s*front+c*lateral,z+c*front-s*lateral,angle):break
# Fill purpose-built side yards in industrial areas. Only rows with a
# clear, short path to the nearest street qualify.
for n,e in enumerate(plan['ROADS']['edges']):
 if e['type'] in ('flyover','ramp','tunnel') or e['over_water']:continue
 line=sh.LineString(e['points'])
 for t in range(30,int(line.length)-22,33):
  q,r=line.interpolate(t),line.interpolate(t+1)
  yaw=math.atan2(r.x-q.x,q.y-r.y)
  for side in (-1,1):
   if e['name']=='Crescent Drive' and side==1:continue
   angle=-yaw-side*math.pi/2
   dx=math.sin(angle);dz=math.cos(angle)
   dist=e['width_m']*.5+random.uniform(6,10)
   x=q.x-dx*dist;z=q.y-dz*dist
   i=index.nearest(sh.Point(x,z))
   if i is None or index.geometries[i].distance(sh.Point(x,z))>28:continue
   area=lots[i][7]
   for key in choose(area)[:3]:
    if place(key,x,z,angle):break
print('placements',len(sites),'used',sum(v>0 for v in counts.values()),'unplaced',[k for k,v in counts.items() if not v])
(base/'furniture.json').write_text(json.dumps(sites,separators=(',',':')))
