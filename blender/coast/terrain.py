"""Generate camera-ready coastline and tree sites from revision 1.
Requires Python, numpy and shapely >=2.1. Run python blender/coast/terrain.py.
Coordinates are x east, z south, y above sea level in metres.
"""
from pathlib import Path
import json, math, random
import numpy as np
import shapely as sh
root=Path(__file__).resolve().parents[2]
folder=root / "public/models/coast"
folder.mkdir(exist_ok=True,parents=True)
p=json.loads((root/'CITY_PLAN.json').read_text())
t=p['TERRAIN'];edges=p['ROADS']['edges'];r=random.Random(12823)
def poly(a):return sh.make_valid(sh.Polygon(a['outer'],a.get('holes',[])))
water=sh.union_all([poly(a)for a in t['water']])
parks=sh.union_all([poly(a)for a in t['parks']])
rail=sh.LineString(p['ROADS']['railway'])
center=[sh.LineString(e['points']) for e in edges]
# Leave half the tunnel footprint unexcavated above the barrel. Exclude
# every other road including the ramps at the mouths of the tunnel.
roadbed=sh.union_all([l.buffer(e['width_m']/2+4) for l,e in zip(center,edges) if e['type']!='tunnel']+[rail.buffer(13)])
banks=sh.box(-2500,-2500,2500,2500).difference(water)
# Extend only along land at gates. No artificial lip beyond the sea.
sectors=[]
for b in [(-2500,-2500,2500,-2499),(-2500,2499,2500,2500),(2499,-2500,2500,2500)]:
    for land in sh.get_parts(banks.intersection(sh.box(*b))):
        x,z,X,Z=land.bounds
        if x>2498:sectors.append(sh.box(2499.8,z,3860,Z))
        elif z<-2499:sectors.append(sh.box(x,-3760,X,-2499.5))
        elif Z>=2499:sectors.append(sh.box(x,2499.5,X,3760))
land=sh.union_all([banks,*sectors])
def tri(shape):
    return [[round(k,3) for v in list(face.exterior.coords)[:3] for k in v]for face in sh.get_parts(sh.constrained_delaunay_triangles(shape)) if face.area>.001]
# Build hillside vertices on a five-metre horizontal grid. Thin shell meshes
# form the surface above the tunnel. No solid geometry projects through it.
# Sculpt foundation pads into the terrain before covering the slopes with trees.
# Retain an access corridor to the Creek Hills entrance at its supplied anchor.
buildings=[lot for tile in sorted((root/'public/city').glob('*_*.json')) for lot in json.loads(tile.read_text())]
pads=[]
for x,z,angle,w,d,*_ in buildings:
    c,s=math.cos(angle),math.sin(angle)
    pads.append(sh.Polygon([(x+a*c+b*s,z-a*s+b*c) for a,b in
                       [(-w/2,-d/2),(w/2,-d/2),(w/2,d/2),(-w/2,d/2)]]))
padsIndex=sh.STRtree(pads)
creek=p['LANDMARKS'][11]
access=sh.LineString([creek['approach_xz_m'],creek['anchor_xz_m']]).buffer(7)
hills=[]; fields=[]
for i,(x,z,h) in enumerate(t['hill_centres_xz_peak_m']):
    rad=240 if i!=1 else 190
    n=rad*2//5+1
    gx,gz=np.meshgrid(np.linspace(x-rad,x+rad,n),np.linspace(z-rad,z+rad,n))
    q=sh.points(gx,gz)
    roads=roadbed.intersection(sh.box(x-rad-85,z-rad-85,x+rad+85,z+rad+85))
    wet=water.intersection(sh.box(x-rad-85,z-rad-85,x+rad+85,z+rad+85))
    localPads=[pads[k] for k in padsIndex.query(sh.box(x-rad-50,z-rad-50,x+rad+50,z+rad+50))]
    roads=sh.union_all([roads,access,*localPads])
    road=sh.distance(q,roads)
    coast=sh.distance(q,wet)
    b=((gx-x)/rad)**2+((gz-z)/(rad*.89))**2
    elev=(np.maximum(0,1-b))**1.67*(h-2)
    elev*=1+.07*np.sin(gx/21)*np.cos(gz/26)+.025*np.cos((gx-gz)/8)
    mask=np.clip(np.minimum(road-5,coast-5)/49,0,1)
    elev*=mask*mask*(3-2*mask)
    elev=np.maximum(0,elev);elev*=(h-1.87)/elev.max()
    hills.append([x,z,rad,n,np.round(elev,2).ravel().tolist()])
    fields.append((x,z,rad,n,elev))
    print('Peak',(x,z),'planned',h,'constructed',round(elev.max()+1.87,2),'road overlap',sum(((road<3)&(elev>0)).ravel()))
def height(x,z):
    for X,Z,R,n,H in fields:
        u=(x-X+R)/5;v=(z-Z+R)/5
        if 0<=u<n-1 and 0<=v<n-1:
            a,b=int(u),int(v);u-=a;v-=b
            return max(1.91,1.79+(1-v)*((1-u)*H[b,a]+u*H[b,a+1])+v*((1-u)*H[b+1,a]+u*H[b+1,a+1]))
    return 1.91
models=['coconut0','coconut1','coconut2','mangrove','banyan','neem','gulmohar','shrub','rainTree','grove','breaker','trawler0','trawler1']
sites=[]; borders=[]
def site(id,x,z,yaw,size=1,alt=None):
    sites.append([id,round(x,2),round(z,2),round(alt if alt is not None else height(x,z),2),round(yaw,3),round(size,2)])
sh.prepare(roadbed);sh.prepare(water)
def can(x,z):return not sh.contains_xy(roadbed,x,z)and not sh.contains_xy(water,x,z)
# Dense parks with open glades, shaded walking loops and denser mangroves.
for i,a in enumerate(t['parks']):
    cover=poly(a).difference(water)
    sh.prepare(cover)
    mn,mt,mx,mb=cover.bounds
    step=13 if i<=1 else 11
    for u in range(int(mn),int(mx),step):
        for v in range(int(mt),int(mb),step):
            x=u+r.random()*step;z=v+r.random()*step
            if not sh.contains_xy(cover,x,z) or not can(x,z): continue
            if access.contains(sh.Point(x,z)) or len(padsIndex.query(sh.Point(x,z),predicate='dwithin',distance=3)):continue
            if i>=3 and math.hypot(x-(mn+mx)/2,z-(mt+mb)/2)<(mx-mn)*.24: continue
            if i<2 and r.random()<.13:continue
            a=r.choice([4,5,8,8,9] if i<2 else [4,5,6,6,7,8,9])
            site(a,x,z,r.random()*6.28,r.uniform(.77,1.4))
# Coast features sampled by the approved chainage. Interpolate lateral
# offsets from the road only on the palm promenade, whose coast is 68 m out.
prom=sh.LineString([v for e in edges[2:15]for v in e['points']])
def sample(l,s,d):
    p=l.interpolate(s);q=l.interpolate(min(l.length,s+1))
    h=math.atan2(q.x-p.x,p.y-q.y)
    return (p.x+math.cos(h)*d,p.y+math.sin(h)*d,h)
for j in range(20,int(prom.length)-15,13):
    for xoff in [15,54]:
        x,z,h=sample(prom,j,xoff+r.uniform(-1.3,1.1))
        if can(x,z):site(r.choice([0,1,2]),x,z,r.random()*6.28,r.uniform(.8,1.24),1.96)
    x,z,h=sample(prom,j,29+r.uniform(-3,9))
    if can(x,z)and r.random()<.38:site(r.choice([6,9]),x,z,r.random()*6.28,r.uniform(.53,.72),1.89)
for j in range(18,int(prom.length)-12,2):
    for d in [68.7,70.35]:
        x,z,h=sample(prom,j+r.uniform(-1.,1.),d+r.uniform(-.42,.42))
        if sh.contains_xy(water,x,z)and not sh.contains_xy(roadbed,x,z):
            site(10,x,z,r.random()*6.28,r.uniform(.87,1.43),.83 if d<70 else .33)
for j in range(1,int(prom.length)-1,10):
    x,z,h=sample(prom,j,0)
    borders.append([round(x,2),round(z,2),round(h,5)])
for j in range(28,int(prom.length),243):
    x,z,h=sample(prom,j,r.uniform(115,280))
    if sh.contains_xy(water,x,z) and not sh.contains_xy(roadbed,x,z):
        site(r.choice([11,12]),x,z,h+r.uniform(-.5,.5),r.uniform(.91,1.48),.035)
for l in [sh.LineString(t['water'][0]['outer'][0:326]),sh.LineString(t['water'][0]['outer'][326:700])]:
    for s in range(3,int(l.length)-1,6):
        for dx in (-2.1,2.1):
            x,z,h=sample(l,s,dx)
            if can(x,z):
                site(3,x,z,r.random()*6.28,r.uniform(.76,1.47),1.72)
                if r.random()<.022:
                    x,z,h=sample(l,s,-dx*8)
                    if sh.contains_xy(water,x,z)and not sh.contains_xy(roadbed,x,z):site(r.choice([11,12]),x,z,h+r.uniform(-.5,.45),r.uniform(.88,1.28),.02)
for x,z in [(2440,107),(2422,174),(2445,230),(2480,510),(2430,563),(2380,534),(2300,580),(2470,913),(2457,861)]:
    if sh.contains_xy(water,x,z):site(r.choice([11,12]),x,z,r.uniform(-.6,.6),r.uniform(.89,1.72),.01)
# Shade interior courts without growing through the building footprints.
# Use the same final tile set as the runtime. Leave the station forecourt
# and palm promenade clear and keep space between adjoining tree trunks.
index=padsIndex
sh.prepare(parks)
rng=random.Random(7851)
for X in range(-2490,2490,22):
    for Z in range(-2490,2490,22):
        if rng.random()<.36:continue
        x=X+rng.uniform(-8,8);z=Z+rng.uniform(-8,8)
        if not can(x,z) or sh.contains_xy(parks,x,z) or 610<x<795 and -310<z<142:continue
        if any(sh.LineString([m['anchor_xz_m'],m['approach_xz_m']]).distance(sh.Point(x,z))<8 for m in p['LANDMARKS'] if abs(m['anchor_xz_m'][0]-x)<270 and abs(m['anchor_xz_m'][1]-z)<270):continue
        if len(index.query(sh.Point(x,z),predicate='dwithin',distance=4)):continue
        if x< -1000 and sh.Point(x,z).distance(prom)<71:continue
        site(rng.choice([4,5,5,6,8,9]),x,z,rng.random()*6.28,rng.uniform(.72,1.36))
data=dict(land=tri(land),green=tri(parks.difference(water)),models=models,hills=hills,borders=borders)
(folder/'terrain.json').write_text(json.dumps(data,separators=(',',':')))
# 12 byte records. 10 cm is ample precision for foliage and breakers.
import struct
with (folder/'planting.bin').open('wb')as out:
    for k,x,z,y,yaw,size in sites:out.write(struct.pack('<hhhhhBB',round(x*10),round(z*10),round(y*100),round(yaw*1000),round(size*100),k,0))
print('Sites',len(sites))
