"""Compile approved revision into deterministic plots and service bays. Run from repo root."""
import math as m, json, random, collections
from pathlib import Path
from shapely import Polygon, LineString, Point, STRtree, box, make_valid, union_all, get_parts, constrained_delaunay_triangles, prepare
from PIL import Image,ImageFont,ImageDraw
random.seed(522082)
p=json.load(open('CITY_PLAN.json'))
def poly(a):return make_valid(Polygon(a['outer'],a.get('holes',[])))
water=union_all([poly(w) for w in p['TERRAIN']['water']])
parks=union_all([poly(w) for w in p['TERRAIN']['parks']]).difference(water)
areas=[union_all(list(map(poly,d['polygons']))) for d in p['CITY_PLAN']['districts']]
road=p['ROADS']['edges']
lines=[LineString(e['points']) for e in road]
rail=LineString(p['ROADS']['railway'])
def district(q):
 for i,a in enumerate(areas):
  if a.contains(q):return i+1
 return min(range(1,13),key=lambda i:areas[i-1].distance(q))
def path(e):
 return e['width_m']/2+ {4:1.1,7:1.9}.get(e['width_m'],3.2 if e['name']=='Crescent Drive' else 2.5)
clearances=[l.buffer(path(e)) for e,l in zip(road,lines)]+[water,rail.buffer(13),parks,box(678,-311,806,155)]
# Palm-lined west side reserved for walkers.
for i in range(2,15):
 clearances.append(lines[i].buffer(32).intersection(Polygon([*lines[i].coords,(-3000,lines[i].coords[-1][1]),(-3000,lines[i].coords[0][1])]).buffer(0)))
exclusions=STRtree(clearances)
terrain=box(-2540,-2540,2540,2540).difference(water)
out=Path('public/city');out.mkdir(exist_ok=True,parents=True)
def save(path,d):path.write_text(json.dumps(d,ensure_ascii=False,separators=(',',':')))
def triangles(shape):
 return [[round(c,2) for v in tuple(t.exterior.coords)[:3] for c in v] for t in get_parts(constrained_delaunay_triangles(shape)) if t.area>.001]
save(out/'terrain.json',dict(land=triangles(terrain),green=triangles(parks)))
bins=collections.defaultdict(list)
tiles=collections.defaultdict(list)
def cells(g):
 x,z,X,Z=g.bounds
 for a in range(m.floor(x/32),m.floor(X/32)+1):
  for b in range(m.floor(z/32),m.floor(Z/32)+1):yield a,b
def place(x,z,ang,w,d,h,model,area,shops=None,allow_park=False):
 s,c=m.sin(ang),m.cos(ang)
 g=Polygon([(x+side*w*c*.5+front*d*s*.5,z-side*w*s*.5+front*d*c*.5) for side,front in [(-1,-1),(-1,1),(1,1),(1,-1)]])
 ids=exclusions.query(g,predicate='intersects')
 if any(i!=len(road)+2 or not allow_park for i in ids):return False
 keys=list(cells(g))
 if any(g.intersects(o) for k in keys for o in bins[k]):return False
 for k in keys:bins[k].append(g)
 tiles[(m.floor(x/512),m.floor(z/512))].append([round(x,2),round(z,2),round(ang,4),w,d,h,model,area,random.randrange(10000),shops])
 return True
landmarks='market station society naral crescent mill chapel wharf campus depot rise creek'.split()
dims=[(36,20,28),(62,24,29),(32,24,25),(36,28,101),(26,18,25),(36,24,48),(12,12,16),(40,26,21),(50,22,32),(48,32,13),(26,24,52),(20,16,10)]
stops=[]
def bay(eid,s,name,kind,area,side=-1,mark=None):
 l=lines[eid];q=l.interpolate(s)
 stops.append(dict(id='GG%03d'%len(stops),index=len(stops),name=name,category=kind,district=area,edge=eid,s=round(s,3),x=round(q.x,2),z=round(q.y,2),y=2,side=side,radius=2.4,access=['auto','bike'] if road[eid]['width_m']<6 else ['auto','taxi','bike'],demand=1 if mark or area in (1,2,10) else .72,interaction='refuel' if kind=='fuel' else 'passenger',landmark=mark))
def byroad(l,s):
 q=l.interpolate(s);a=l.interpolate(max(0,s-.6));b=l.interpolate(s+.6)
 return q,m.atan2(b.x-a.x,a.y-b.y)
bay(168,195,'Manik Tailors','tailor',3)
for i,lm in enumerate(p['LANDMARKS']):
 anchor=Point(lm['anchor_xz_m']);eid=lm['edge'];l=lines[eid];s=l.project(Point(lm['approach_xz_m']));q,h=byroad(l,s)
 a=i+1;w,d,t=dims[i]; k=landmarks[i]
 # Face the approved approach. Move footprint to the nearest clear site if on a road.
 side=1 if (anchor.x-q.x)*m.cos(h)+(anchor.y-q.y)*m.sin(h)>0 else -1
 bay(eid,s,lm['name'],k,a,side,a)
 ang=m.atan2(q.x-anchor.x,q.y-anchor.y)
 if a==2:ang=m.pi/2
 if a==5:ang=-m.pi/2
 for r in range(0,160,3):
  if any(place(anchor.x+r*m.cos(j*.3927),anchor.y+r*m.sin(j*.3927),ang,w,d,t,k,a,allow_park=True) for j in range(16)):break
 else: raise RuntimeError(k)
 print(k,'footprint shift <=' ,r)
for eid,s,k in [(168,305,'cng'),(158,347,'cng'),(123,300,'cng'),(153,260,'cng'),(84,260,'hospital'),(73,110,'cng'),(156,190,'cng')]:
 l=lines[eid]; w,d,h=(18,12,6) if k=='cng' else (42,24,25)
 for delta in range(0,270,12):
  at=min(s+delta,l.length-30);q,yaw=byroad(l,at);a=district(q)
  for side in (1,-1):
   ang=-yaw-side*m.pi/2;off=path(road[eid])+d/2+4
   if place(q.x-off*m.sin(ang),q.y-off*m.cos(ang),ang,w,d,h,k,a):break
  else:continue
  bay(eid,at,'Seva Hospital' if k=='hospital' else 'CNG · '+p['CITY_PLAN']['districts'][a-1]['name'],'hospital' if k=='hospital' else 'fuel',a,side)
  break
names='chai tailor medical mechanic restaurant vegetable florist sweets bookshop bakery jeweller sarees barber bicycle hardware electronics spices footwear fish toys pottery optician music gifts juice luggage laundry clock furniture lighting'.split()
boards=['सुनहरी चहा','माणिक टेलर्स','आरोग्य औषधालय','गणेश गॅरेज','मधुरिमा भोजनालय','हिरवी भाजी','जुई फुले','मोतीचूर मिठाई','नवजीवन पुस्तकालय','गुलमोहर बेकरी','चांदणी ज्वेलर्स','मोरनी साडी','सागर केशकर्तनालय','उदय सायकल','नारळ हार्डवेअर','तारा इलेक्ट्रॉनिक्स','केशर मसाले','कदम पादत्राणे','कोळी मासळी','इंद्रधनुष्य खेळणी','माती कला','दृष्टी चष्मे','सुरमयी संगीत','खुशबू भेटवस्तू','संगम रसवंती','यात्री बॅग','निर्मल लॉन्ड्री','वेळ घड्याळे','देव फर्निचर','दीप प्रकाश']
im=Image.new('RGB',(2048,2048));draw=ImageDraw.Draw(im)
for i,label in enumerate(boards):
 for j in range(2):
  xx=(i%4)*512;yy=(i//4+j*8)*128
  bg,fg=random.choice([('#79252a','#fff5c6'),('#104542','#ffdf84'),('#eac88a','#691824'),('#222f46','#ffebb1'),('#226366','#ffe3a1'),('#ffd384','#372128')])
  draw.rectangle([xx,yy,xx+512,yy+128],bg)
  if (i+j)%3==0:draw.rectangle([xx+6,yy+6,xx+505,yy+121],outline=fg,width=2)
  if (i+j)%3==1:draw.rectangle([xx,yy+119,xx+511,yy+127],fg)
  f=ImageFont.truetype('/usr/share/fonts/truetype/noto/NotoSansDevanagari-Bold.ttf',56)
  draw.text((xx+256,yy+62),label,anchor='mm',font=f,fill=fg)
  text=['CUTTING CHAI    ·    EST. 1967','MANIK TAILORS   •   ALTERATIONS','AAROGYA  +  MEDICAL','GANESH MOTOR WORKS','MADHURIMA   |   PURE VEG','FARM FRESH   •   DAILY','JUI   FLOWER MARKET','MOTICHOOR   /   MITHAI']
  subtitle=text[i] if i<len(text) else names[i].upper() if j else '  '.join(names[i].upper())
  draw.text((xx+256,yy+102),subtitle,anchor='mm',font=ImageFont.truetype('DejaVuSerif-Bold.ttf' if i%3==2 else 'DejaVuSans-Bold.ttf',22),fill=fg)
im.save(out/'signs.webp',quality=91)
save(out/'shops.json',names)
shopsets=[[],[0,1,4,5,6,7,9,10,11,16,17,20],[0,2,4,8,15,23,24,25,27],[0,1,2,4,5,8,9,12,13,19,26],[0,4,6,9,10,15,21,22,23,27],[0,4,6,9,18,23,24],[0,3,4,13,14,15,28],[0,1,4,5,6,12,14,18,20,26],[0,3,4,13,14,18,28],[0,2,4,8,9,19,21,24],[0,3,4,13,14,15,25],[0,2,3,4,12,14,28,29],[0,4,5,13,18,20]]
soc='Anand Devika Asha Neel Ratan Shanti Malhar Kasturi Madhav Ganga Parijat Prabhat Suman Kiran Salim Nandan Ambar Rajan Reva Siddhi Aangan Divya Leela Uday Sagar Amar Aakash Aditi Gita Vishal'.split()
types=[[],['Textiles','Sweets','Market Gate','Tailors'],['Ticket Hall','Auto Stand','Hotel','Lodge'],['Society','School','Residency','Garden'],['Towers','Plaza','Offices','Café'],['Gardens','Promenade','Viewpoint','Hotel'],['Mill','Works','Arcade'],['Chawl','Temple','Bakers','Chapel'],['Warehouse','Dock','Factory','Freight'],['Clinic','School','College','Pharmacy'],['Garage','Bus Stand','Workshop','Tyres'],['Heights','Builders','Enclave','Residency'],['Jetty','Landing','Village','Lookout']]
used=set()
for e,l in zip(road,lines):
 eid=e['id']
 if e['over_water'] or e['type'] in ['ramp','flyover','tunnel']:continue
 for at in range(55,int(l.length)-34,158):
  if eid==57 and at<180:continue  # Station slip overlaps this kerb.
  if any(t['edge']==eid and abs(t['s']-at)<54 for t in stops):continue
  q,yaw=byroad(l,at);a=district(q)
  if q.distance(rail)<24:continue
  while True:
   category=random.choice(types[a]);name=random.choice(soc)+' '+category
   if name not in used:break
  used.add(name);bay(eid,at,name,category.lower(),a,random.choice([-1,1]))
 for side in [-1,1]:
  if e['name']=='Crescent Drive' and side==1:continue
  at=14;prev=''
  while at<l.length-10:
   q,yaw=byroad(l,at);a=district(q);ang=-yaw-side*m.pi/2
   benchmark=eid==168 and at<400
   mode=random.random()
   if benchmark and 135<at<261:kind='arcade' if side<0 or at>185 else 'home'
   elif a==4 and mode<.72:kind='tower'
   elif a==8 and mode<.84 or a in [6,10] and mode<.43:kind='works'
   elif a==11 and mode<.45:kind='tower'
   else:kind='arcade' if mode<(.82 if a in [1,2] else .4) else 'home'
   w,d=(24,20) if kind in ['works','tower'] else (12,10)
   pool={'home':list(range(1,6)) if a in [7,12,1] else list(range(6,21)),'arcade':list(range(1,16)),'works':list(range(1,11)),'tower':list(range(1,11))}[kind]
   n=random.choice(pool);model=kind+str(n).zfill(2)
   if model==prev:continue
   h={'home':12 if n<6 else 26,'arcade':16,'works':12,'tower':72}[kind]
   off=path(e)+d/2+(.55 if benchmark else random.uniform(.35,2.4) if a in [1,2,7] else random.uniform(1.,5.))
   shops=random.sample(shopsets[a],2) if kind=='arcade' else None
   if benchmark and shops:
    shops=([0,5],[1,7],[2,4],[3,8],[9,12],[24,6])[int(at/13)%6]
    if side<0 and abs(at-195)<7:shops=[1,0]
   if place(q.x-off*m.sin(ang),q.y-off*m.cos(ang),ang,w,d,h,model,a,shops):
    prev=model;at+=w+random.uniform(.4,2.5 if a in [1,2,7] or benchmark else 10)
    if a==12:at+=random.uniform(14,50)
   else:at+=4
# Interior blocks, aligned to nearest road, reserve open courts and green space.
rt=STRtree(lines)
for _ in range(42000):
 x=random.uniform(-2500,2500);z=random.uniform(-2480,2500);q=Point(x,z)
 if water.contains(q) or parks.contains(q):continue
 l=lines[rt.nearest(q)];dist=q.distance(l)
 if dist<28 or dist>230:continue
 a=district(q)
 if a==12 or (-1380<x<-1200 and -1300<z<-1265):continue
 _,yaw=byroad(l,l.project(q));kind='tower' if a in [4,11] else 'works' if a in [8,10] else 'home'
 w,d=(24,20) if kind!='home' else (12,10)
 place(x,z,-yaw+random.randrange(4)*m.pi/2,w,d,random.choice([9,12,15]) if a in [1,7] else random.choice([45,66,78]) if kind=='tower' else random.choice([12,18,24]),kind+str(random.randint(1,5 if a in [1,7] else 10)).zfill(2),a)
# Reserve sight lines without moving any approved road, station or landmark.
court=[box(620,-73,762,12)]
for m0 in p['LANDMARKS']:
 court.append(LineString([m0['anchor_xz_m'],m0['approach_xz_m']]).buffer(15))
for i in range(2,15):
 l=lines[i]
 court.append(l.buffer(71).intersection(Polygon([*l.coords,(-3000,l.coords[-1][1]),(-3000,l.coords[0][1])]).buffer(0)))
court=union_all(court);prepare(court)
for cell,plots in tiles.items():
 tiles[cell]=[lot for lot in plots if not lot[6][-1].isdigit() or not court.intersects(Point(lot[0],lot[1]).buffer(lot[3]*.53))]
 for lot in tiles[cell]:
  x,z=lot[:2]
  if -1435<x<-1310 and -1266<z<-1220 and lot[-1]:
   if z>-1243:lot[-1]=[3,8] if x<-1362 else [6,7] if x<-1345 else [24,12]
   elif -1358<x<-1340:lot[-1]=[5,6]
   elif -1369<x<-1358:lot[-1]=[1,0]
# Preserve the approach to GG000 and avoid repeating the same tenant along the benchmark.
 # The space in the street wall is used by the society's bicycle court.
 front={4299:[26,9],4827:[7,19],1166:[2,4],637:[1,0],1268:[5,6],6379:[24,12],8286:[13,8],8912:[3,8],3541:[6,7],1340:[4,12],7779:[26,19]}
 for lot in tiles[cell]:
  if -1420<lot[0]<-1310 and -1266<lot[1]<-1220 and lot[9] and lot[8] in front:lot[9]=front[lot[8]]
 tiles[cell]=[lot for lot in tiles[cell] if not(lot[8]==1340 and abs(lot[0]+1337.73)<.3)]
# Space repeated shops by trade, with a deterministic choice among local alternatives.
shopindex=collections.defaultdict(list)
for plot in sorted([a for group in tiles.values() for a in group if a[9]],key=lambda a:a[8]):
 x,z,_,_,_,_,_,area,seed,pair=plot
 for j,kind in enumerate(pair):
  def nearby(t):return any(m.hypot(x-u,z-v)<26 for u,v in shopindex[t])
  if nearby(kind) and not(-1420<x<-1310 and -1266<z<-1220):
   choices=[t for t in shopsets[area] if t not in pair and not nearby(t)]
   if choices:pair[j]=choices[seed%len(choices)]
  shopindex[pair[j]].append((x,z))
# Fit open courts in leftover frontage. Only small, non-drivable plots,
# offset from the approved right of way. The paths to landmarks stay clear.
# The earlier sightline pass removed entire rows. Rebuild the occupancy index
# before fitting smaller plots in those openings.
bins.clear()
for lots in tiles.values():
 for x,z,ang,w,d,*_ in lots:
  s,c=m.sin(ang),m.cos(ang)
  footprint=Polygon([(x+a*c+b*s,z-a*s+b*c) for a,b in [(-w/2,-d/2),(w/2,-d/2),(w/2,d/2),(-w/2,d/2)]])
  for key in cells(footprint):bins[key].append(footprint)
courts=collections.Counter()
for at in [52,64,76]:
 q,angle=byroad(lines[182],at)
 a=-angle-m.pi/2
 if place(q.x-8.42*m.sin(a),q.y-8.42*m.cos(a),a,10.6,7.8,.22,'court',1):courts[1]+=1
clearMark=union_all([LineString([lm['anchor_xz_m'],lm['approach_xz_m']]).buffer(6) for lm in p['LANDMARKS']])
prepare(clearMark)
for e,l in zip(road,lines):
 if e['over_water'] or e['type'] in ['ramp','flyover','tunnel']:continue
 for side in [-1,1]:
  if e['name']=='Crescent Drive' and side==1:continue
  for at in range(19,int(l.length)-16,12):
   q,yaw=byroad(l,at);a=district(q)
   if a==12 and at%5:continue
   ang=-yaw-side*m.pi/2
   off=path(e)+4.65
   x,z=q.x-off*m.sin(ang),q.y-off*m.cos(ang)
   if clearMark.intersects(Point(x,z).buffer(6.3)):continue
   if place(x,z,ang,10.6,7.8,.22,'court',a):courts[a]+=1
print('Additional open courts',sum(courts.values()),courts)
# Frame the turning circles with non-drivable perimeter buildings on
# the land extensions. No extra road length or passenger stops are counted.
perimeter=0
ends=collections.Counter([i for e in road for i in (e['start'],e['end'])])
for e,line in zip(road,lines):
 for end,at in [(e['start'],0),(e['end'],line.length)]:
  if ends[end]!=1 or end==92:continue
  q,angle=byroad(line,at)
  ang=-angle+(m.pi if at==0 else 0)
  area=district(q)
  for setback in (28,49,76):
   for j in range(-4,5):
    x=q.x-setback*m.sin(ang)+j*14*m.cos(ang)
    z=q.y-setback*m.cos(ang)-j*14*m.sin(ang)
    if min(abs(x-q.x),abs(z-q.y))>90 or max(abs(x),abs(z))<2510:continue
    clampx=max(-2498,min(2498,x));clampz=max(-2498,min(2498,z))
    if water.intersects(Point(clampx,clampz).buffer(9)) or abs(clampx-150)<35:continue
    market=setback==28 and abs(j)<3
    model=('arcade' if market else 'home')+str(random.randrange(1,16)).zfill(2)
    if place(x,z,ang,12,10,16,model,area,random.sample(shopsets[area],2) if market else None):perimeter+=1
print('Scenery beyond turning circles',perimeter)
save(out/'stops.json',stops)
for (x,z),lots in tiles.items():save(out/f'{x}_{z}.json',lots)
save(out/'tiles.json',list(tiles.keys()))
print('Destinations',len(stops),collections.Counter(t['district'] for t in stops),'plots',sum(map(len,tiles.values())))
