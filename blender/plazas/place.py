"""Compile landmark forecourts. Run with Shapely 2 after frontage generation."""
from collections import Counter
from math import sin,cos,hypot,atan2,pi
import json,struct,math
from pathlib import Path
import shapely as sh

root=Path(__file__).resolve().parents[2]/'public'
city=root/'city'
out=root/'models/plazas'
def read(path): return json.loads(path.read_text())
def point(x,z,a,i,j): return x+cos(a)*i+sin(a)*j,z-sin(a)*i+cos(a)*j
def box(x,z,a,w,d):
    return sh.Polygon([point(x,z,a,i*w/2,j*d/2) for i,j in [(-1,-1),(-1,1),(1,1),(1,-1)]])
def dimensions(kit):
    return {v['name']:(v['w'],v['d']) for v in read(root/'models'/kit/'index.json')}
dims=dimensions('plazas')
dims.update(person=(.64,.64),bus=(3.4,11.2),truck=(3.4,8.6))
facilities={k:dimensions(k) for k in ['workshop','curb']}
keep=[]
lots={}
for path in city.glob('*_*.json'):
    for x,z,a,w,d,h,kind,*_ in read(path):
        keep.append(box(x,z,a,w+.29,d+.44))
        lots[kind]=a
for key,x,y,z,a in read(city/'furniture.json'):
    kit,model=key.split('/')
    keep.append(box(x,z,a,*facilities[kit][model]).buffer(.27))
for x,z,_,_,_,k,_ in struct.iter_unpack('<hhhhhBB',(root/'models/coast/planting.bin').read_bytes()):
    keep.append(sh.Point(x/10,z/10).buffer(1.52 if k<10 else .68,quad_segs=3))
protected=sh.STRtree(keep)
occupied=[]
all_items=[]
for site in read(city/'frontage.json'):
    name=site['name']
    [[x,z],[u,v]]=site['axis']
    a=atan2(u-x,v-z)
    length=hypot(u-x,v-z)
    apron=sh.union_all([sh.Polygon([(i,j),(k,l),(m,n)]) for i,j,k,l,m,n in site['outer']]).buffer(.04)
    sh.prepare(apron)
    def obj(i,j,r,w,d,margin=.09):
        px,pz=point(x,z,a,i,j)
        return box(px,pz,a+r,w+margin,d+margin)
    occupied.append(obj(0,length/2,0,5.9,length))
    def put(key,i,j,r=0,slide=0):
        for n in range(slide*2+1):
            t=j+((n+1)//2)*(.48 if n%2 else -.48)
            q=obj(i,t,r,*dims[key])
            if not apron.covers(q) or len(protected.query(q,predicate='intersects')):continue
            if any(o.intersects(q) for o in occupied): continue
            occupied.append(q)
            px,pz=point(x,z,a,i,t)
            all_items.append([key,round(px,3),round(pz,3),round(a+r,5)])
            return True
        return False
    def gate(key):
        for i in [5.1,-5.1,6.7,-6.7]:
            if put(key,i,length-14,slide=8):break
    start=len(all_items)
    if name=='society':
        # Turn with the facade. The residential lane meets it obliquely.
        a=lots[name]
        occupied.append(obj(-8.2,13,0,6.7,2.4))
        occupied.append(obj(8,13.5,0,4.4,3.3))
        for s in [-1,1]:
            put('garden_seat',s*13.3,13.05,0,1)
            put('bloom',s*16.6,13.07,0,2)
            put('victoria_lamp',s*17.6,10.5,0,3)
            put('person',s*12.4,14,2.5,2)
    if name=='chapel':
        for s in [-1,1]:
            put('bloom',s*5.33,7.02,0,1)
            put('victoria_lamp',s*8,6.53,0,2)
            put('garden_seat',s*7.1,3,-s*pi/2,2)
    if name=='rise':
        occupied.append(obj(4,14.1,0,10,6))
        occupied.append(obj(-6,14.3,0,6,4.4))
        put('dock_check',-12.4,13.7,0,2)
        put('mill_spools',11.4,13.15,0,2)
        put('mill_spools',14.96,13.15,0,2)
        for s in [-1,1]:put('person',s*10,14.62,-s*1.34,2)
    if name=='market':
        for i in [-6,10]:occupied.append(obj(i,11.46,0,4.7,2.5))
        for i in [-12,5.6,-15.4,14.2]:
            put('florist' if abs(i)<14 else 'books',i,11.27,slide=2)
            put('person',i+1.88,11.7,-1.3)
        for i in [-9,8.22,4,12.9,-17.4]:put('person',i,11.75,2.9,1)
    if name=='station':
        for i,j,w,d in [(-13,21,4,4),(17,15,4,4),(-1.7,23,10,5),(-6,15.7,15,5)]:occupied.append(obj(i,j,0,w,d))
        put('bookings',10.7,18,0,6)
        put('taxi',6.9,23,0,6)
        put('porter',14.2,20,.2,3)
        put('porter',-9,21,-.32,2)
        put('books',-18,16,0,5)
        for i,j in [(5,21),(8,19.5),(9.8,20),(11,20.8),(11,22),(12,20.2),(15,21),(-8,22),(-17.5,18),(-19,17.5)]:put('person',i,j,pi+i*.03,2)
    if name in ['campus','crescent','naral']:
        if name=='campus':
            for s in [-1,1]:
                put('college_gate',s*3.83,length-17)
                put('iron_fence',s*6.65,length-17)
            gate('college')
            put('books',-6.3,length-24,pi/2,5)
        for step in range(25,int(length)-16,21):
            for s in [-1,1]:
                r=-s*pi/2
                j=length-step
                put('victoria_lamp',s*3.85,j+3,r,3)
                put('garden_seat',s*4.45,j,r,3)
                put('bloom',s*4.45,j-3.42,r,3)
                put('person',s*3.48,j-.5,.7*s if step%2 else 2.9,3)
    if name in ['mill','wharf','depot']:
        gate('port' if name=='wharf' else name)
        put('dock_check',5.6,length-19,-.45,4)
        for s in [-1,1]:
            put('person',s*3.9,length-17,-s,4)
            put('person',s*4.5,length-22,-1.6*s,4)
    if name=='depot':
        for i in [-4.8,-5.8,-7.5,5.5,7.5]:
            if put('bus_shelter',i,length-26,pi/2 if i<0 else -pi/2,20):break
        put('books',-5.6,length-26,pi/2,6)
        put('porter',5,length-24,0,4)
        for i in range(5):
            put('person',-4.15+.18*(i%2),length-17-i*1.4,3+.16*(i%3),2)
        for step in (29,35,43,56):
            put('garden_seat',5,length-step,-pi/2,4)
            put('bloom',5,length-step-3.2,-pi/2,4)
    if name=='wharf':
        for s,t in [(-1,34),(1,81)]:
            put('quay_crane',s*6.2,length-t,-s*pi/2,13)
        for k,step in enumerate([22,28,38,44,53,59,76,89,96,102,112]):
            put('freight',(-1 if k%4<2 else 1)*(6.1+.49*(k%3)),length-step,pi/2+.13*math.sin(k),4)
    if name=='mill':
        for step in (18,23,34,44,59):
            put('mill_spools',-5.1-.47*(step%4),length-step,pi/2+.23*math.sin(step),3)
            put('freight',5.5+.62*(step%4),length-step-8,-pi/2+.12*math.cos(step),4)
    if name in ('campus','depot','mill','wharf'):
        # Reuse live traffic templates at the kerb end of long driveways.
        for j in [24,37,48,63]:
            if any(put('bus' if name in ('campus','depot') else 'truck',i,length-j,pi+.035,8)
                for i in (8.15,-8.15,6.9,-6.9)): break
    if name=='creek':
        gate('jetty')
        for s in [-1,1]:
            for step in [18,23,31]:
                put('catch',s*4.4,length-step,-s*pi/2,3)
                put('person',s*4.4,length-step-1.9,.3*s,3)
    print(name,Counter(row[0] for row in all_items[start:]))
    assert len(all_items)>start, f'No placements at {name}'
assert {row[0] for row in all_items}==set(dims), 'Unused assets'
print('Checked',len(all_items),'placements')
(out/'sites.json').write_text(json.dumps(all_items,separators=(',',':')))
