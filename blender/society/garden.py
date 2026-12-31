"""Temple, orchard, planted verges and court setbacks. Raw survey coordinates."""
import json
from math import cos, sin, pi, tau, hypot
from random import Random
from pathlib import Path

CREAM, MARBLE, SAND = 'f7e7c8', 'f2ebdb', 'd3a57b'
RED, OCHRE, GILT = 'ae422d', 'ee9b44', 'e7b154'
BRONZE, INK, TEAK = '9b662c', '243b39', '743d25'
FRONDS = ('406237', '446f32', '568333', '6e8c37', '819c41', '327047', '679549')
BLOOMS = ('f75e43', 'fac537', 'ff9733', 'fff2c7', 'cd4355')
SIDES = (-1, 1)


def build(k):
    plan = Path(__file__).resolve().parents[2]/'public/society/society-layout.json'
    survey = json.loads(plan.read_text())
    temple(k)
    grounds(k, Random(7120))
    planting(k, survey['planting'], Random(9874))
    shrubs=Random(144)
    for x in (225,484):
        for z in range(218,1330,29):
            if (x<350 and 375<z<530) or (x>350 and 355<z<744):continue
            k.part('verges',2)
            for j in range(3):
                a=shrubs.uniform(0,tau)
                spray(k,shrubs,x+7*cos(a),shrubs.uniform(17,36),z+9*sin(a),shrubs.uniform(13,23),FRONDS)
    # Mature palms behind the gate return and over the passage rail.
    for x,z,h,r in [(187,1248,214,104),(509,1251,238,109),(202,958,198,103),(516,884,215,104)]:
        palm(k,shrubs,x,z,h,r)
    for x in [-140,-48,78,161,650,746,877,1021,1195,1373,1492,1688,1886,2120,2261]:
        z=shrubs.uniform(1410,1570)
        canopy(k,shrubs,x,z,shrubs.uniform(1.19,1.77))
        k.part('streetEdge',2)
        k.box(x,1,z,62,4,65,'978775','stone',.6)
        k.box(x,5,z,55,.61,58,'5e5439','soil')
        for i in range(5):
            t=i*tau/5
            spray(k,shrubs,x+19*cos(t),10,z+19*sin(t),16,FRONDS)
    for start,stop in ((-186,157),(670,2274)):
        k.part('streetEdge',2)
        for z in (1623,1677):k.box((start+stop)/2,1.04,z,stop-start,.37,3.8,'d4c6b6','stone')
        for x in range(start,stop,58):k.box(x,1.05,1650,.6,.4,50,'7d776e','stone')
    shrubs=Random(144)
    for x,z in [(-167,226),(-124,195),(-14,196),(62,202),(173,214)]:
        canopy(k,shrubs,x,z,shrubs.uniform(1.55,2.14))
    # The existing lot survey leaves two open setbacks either side of
    # the compound. Pedestrian/service paving meets the Local 01 footpath.
    # Keep the public road network unchanged and leave all housing intact.
    k.part('edgeWalk',2)
    for x in (-339,2446):
        k.box(x,-8,876,96,7.52,1640,'ad9982','stone')
        for side in (-1,1):
            k.box(x+side*47,-2,876,4,3,1640,'cfbaa2','stone')
            for z in range(90,1670,53):
                k.box(x+side*33,-.4,z,24,.37,51,'c9b89c','paving')
        for z in (1624,1672):
            for j in range(-2,3):k.rod((x+j*15,-1,z),(x+j*15,22,z),1.72,'746552','metal')
    k.box(1053,-8,66,2880,7.56,64,'afa38f','stone')
    for x,z,w,d in ((-435,865,5,1593),(2544,697,5,1306),(1111,16,2846,4)):
        k.box(x,-5,z,w,52,d,'ba9470')
        k.box(x,47,z,w+3,4,d+3,'dfc9ae')
    for x,z in [(-715,260),(-860,664),(-534,937),(-719,1190),(2686,432),(2738,1117),
                (2785,267),(-255,708),(687,-114),(1030,-141),(1820,-86),(2244,-103)]:
        canopy(k,shrubs,x,z,shrubs.uniform(1.67,2.48))
    for x in (-233,2356):
        for z in range(225,1650,119):
            k.part('edgeWalk',2)
            k.box(x,-6,z,59,8,110,'9a907d','stone')
            for i in range(7):
                spray(k,shrubs,x+shrubs.uniform(-12,12),shrubs.uniform(11,21),z+shrubs.uniform(-44,44),24,FRONDS)
    for z in (408,490):
        for x in range(12,224,9):
            k.part('garden',2)
            spray(k,shrubs,x,9+5*shrubs.random(),z,12,FRONDS)
            k.part('garden',1)
            rosette(k,shrubs,x,1,z,1.1,9,x%3==0)



def lathe(k, x, z, profile, c, mat='brass', n=10):
    """Surface of revolution. Duplicate radii at a height cut sharp ledges."""
    vertices = [(x+r*cos(tau*j/n), y, z+r*sin(tau*j/n))
                for y,r in profile for j in range(n)]
    faces = []
    for i in range(len(profile)-1):
        for j in range(n):
            a,b = i*n+j,i*n+(j+1)%n
            faces.append((a,a+n,b+n,b))
    faces.extend((list(range(n)), list(range(len(vertices)-1,len(vertices)-n-1,-1))))
    k.shape(vertices,faces,c,mat,smooth=len(faces)-2)


def temple(k):
    def lod(n):
        k.part('temple',n)
        k.frame(-64,300)
    b = k.box
    lod(3)
    b(0,.6,0,140,12.6,125,SAND,'stone')
    b(0,12.6,0,140,1.4,125,MARBLE,'stone',.3)
    # The portico looks into the shrine through an open 37 x 53 doorway.
    b(0,14,-54,106,68,7,'e4ae68')
    for s in SIDES:
        b(49.5*s,14,-22,7,68,58,'efc684')
        b(35.75*s,14,10,34.5,68,7,'f2cb91')
    b(0,67,10,37,15,7,'f2cb91')
    for y,w,d,h,c in [(81,141,126,2,'983222'),(82,152,137,7,RED),(89,146,132,6,CREAM)]:
        b(0,y,0,w,h,d,c,bevel=.45)
    for i in range(6):
        y,r=95+10*i,54-8*i
        k.rod((0,y,-11),(0,y+10,-11),r,['de7436','e28340','e58a43'][i%3],'stone',8,r-11)
    lathe(k,0,-11,[(154,6),(157,6),(158,3),(161,5),(164,4),(166,1),
                   (177.6,.6),(178,.15)],GILT,n=14)
    # Saffron pennant with a rolled lower hem.
    def flag(t,f):
        return 1+t*20,167+f*11+1.6*sin(t*7),-11+1.83*sin(t*9)
    for i in range(12):
        for u,v,c in [(0,.075,'ffb12e'),(.075,1,'f25b15')]:
            pts=[flag(j/12,f) for j,f in ((i,u),(i+1,u),(i+1,v),(i,v))]
            k.face(pts,c,'fabric')
    lod(2)
    # Raised eave lips, corner ribs and eight terracotta arrises on each tier.
    for i in range(6):
        y,r = 95+10*i,54-8*i
        k.rod((0,y-.28,-11),(0,y+1,-11),r+.25,'af4b25','stone',8,r+.1)
        for j in range(8):
            a=tau*j/8
            k.rod((r*cos(a),y,-11+r*sin(a)),
                  ((r-11)*cos(a),y+10,-11+(r-11)*sin(a)),.95,'ffa34c','stone',5,.64)
    for y,w,d,h,c in [(85,153,138,1.35,'d96335'),(88,154,139,1.4,'eb9556'),
                       (93,148,134,2.1,MARBLE),(3,141,126,1.45,'c17e55'),
                       (10,141,126,1.8,CREAM)]:
        b(0,y,0,w,h,d,c,'stone',.25)
    for s in SIDES:
        for t in SIDES:
            x,z=55*s,49*t
            lod(3)
            b(x,14,z,12,10,12,MARBLE,'stone',.36)
            lathe(k,x,z,[(23,5.2),(26,5),(27,4.4),(64,4.1),(67,5.9),(71,6)],MARBLE,'stone',12)
            b(x,70,z,14,12,14,'e4a450','stone',.4)
            lod(2)
            for y,w,h,c in [(14,14,2,SAND),(22,13,2,CREAM),(69,14,2,CREAM),
                            (72,16,2,GILT),(78,16,2,CREAM),(80,18,2,RED)]:
                b(x,y,z,w,h,w,c,'stone',.26)
            for y in (25,29,62,65):
                k.rod((x,y,z),(x,y+1.6,z),5.2,GILT,'brass',12)
            lod(0)
            for j in range(10):
                a=tau*j/10
                k.rod((x+4.3*cos(a),30,z+4.3*sin(a)),
                      (x+4*cos(a),62,z+4*sin(a)),.36,CREAM,'stone',5)
            for j in range(3):
                b(x+4*(j-1),74,z+7*t,1,4,1,RED,'stone')
    lod(2)
    for i in range(4):
        h=14-i*3
        b(0,.7,65+i*6,76,h-1.7,6,'cfa380','stone')
        b(0,h-1,65.25+i*6,76.5,1,6.5,MARBLE,'stone',.24)
    # Teak doors folded open. The architrave masks the joints in the masonry.
    for s in SIDES:
        b(s*20,14,14.25,4,54,4,TEAK,'wood',.35)
        b(s*30,14.2,17.6,17.5,52,2.4,'853f25','wood',.25)
        for x in (18.5,21.5):
            b(s*x,14,16.35,1,53,1.1,GILT,'brass')
        for y in (18,64):
            b(s*37, y,10,32,2,9,'fce3b3','stone')
        lod(1)
        for j in range(3):
            y=16.5+j*16
            b(s*30,y,19,14,15,1,'542f1e','wood',.23)
            b(s*30,y+1,19.3,12,13,1.1,'985633','wood',.32)
            k.rod((s*30,y+7.5,19.5),(s*30,y+7.5,20.7),1.2,GILT,'brass',10,.7)
        k.path([(36*s,36,18),(36*s,36,21),(36*s,43,21),(36*s,43,18)],.52,GILT,'brass')
        lod(2)
    b(0,66,14,49,5,6,TEAK,'wood',.42)
    b(0,70.5,14,53,1.3,7,GILT,'brass')
    b(0,71.8,15,20,8,3,RED,'stone',.38)
    k.sign('ॐ',0,75.8,16.61,8.2,7.4,RED,'ffdf84')
    # Scalloped stone brackets and a festoon of flower buds.
    lod(1)
    for s in SIDES:
        for i in range(8):
            t=i*pi/16
            u=(i+1)*pi/16
            k.path([(s*(31+16*cos(q)),63+18*sin(q),49) for q in (t,u)],
                   1.58,CREAM,'stone',6)
        b(s*48,68,49,4,13,8,CREAM,'stone')
    for x,y,z,size in [(0,70,50,1.15),(-33,68,46,.75),(33,68,46,.75)]:
        k.rod((x,y,z),(x,82,z),.45,BRONZE,'brass')
        lathe(k,x,z,[(y+u*size,r*size) for u,r in
                     [(0,4.4),(.8,4.6),(1.7,3.45),(4.7,2.75),(6,1.9),(6.9,.78)]],GILT,n=14)
        k.ball(x,y-size,z,1.1*size,2*size,1.1*size,BRONZE,'brass',8)
    lod(0)
    for x,z,w,y,dip in [(0,20,46,70,6),(-26,54,51,80,12),(26,54,51,80,12)]:
        for j in range(31):
            t=j/30
            c=['f59620','ee7027','ffbe32','ffd93f','d34b34','fff5d0'][j//3%6]
            k.ball(x+w*(t-.5),y-dip*sin(t*pi),z,1.18,1.39,1.35,c,'fabric',6)
    for x in range(-60,61,12):
        b(x,14,40,.12,.04,42,'b99272','stone')
    for z in (25,37,49,61):
        b(0,14,z,138,.04,.13,'b99272','stone')
    # Recessed lamps and altar. The survey stops walking at the threshold.
    lod(2)
    b(0,14,-29,46,9,29,RED,'stone',.44)
    b(0,22,-29,48,2,30,MARBLE,'stone',.4)
    b(0,24,-40,44,47,2,'8f2116','fabric')
    k.rod((0,47,-40),(0,47,-38),17,GILT,'brass',32)
    k.rod((0,47,-38),(0,47,-37.6),14,'f6b54f','lightWarm',32)
    for x in (-33,33):
        k.rod((x,80,32),(x,81.4,32),3.1,'ffdc95','lightWarm',16)
    lod(1)
    # Small seated Ganapati in pink sandstone, crowned in gilt brass.
    skin='eeaa78'
    k.ball(0,36,-26,8,8,6.5,skin,'stone',12)
    k.ball(0,47,-24,6.6,6.6,5.3,skin,'stone',16)
    lathe(k,0,-25,[(51,7),(53,7.5),(54,5.8),(57,4),(58,4.25),(62,.6)],GILT,n=16)
    k.sweep([(0,47,-19),(0,42,-17),(.3,38,-17),(3,36,-16),(6,37,-16),(7,39,-17)],
            [2.42,2.24,1.8,1.55,1,.66],skin,'stone',9,False)
    for s in SIDES:
        k.ball(s*7.5,46,-24,4.5,6,1.67,skin,'stone',12)
        k.ball(s*7,29,-25,7,4,5,'da522a','fabric',12)
        k.path([(s*5.6,40,-26),(s*10,37,-24),(s*10,40,-21)],2.3,skin,'stone',8)
        k.ball(s*10,41,-20,1.85,2.55,1.58,skin,'stone',8)
        k.ball(s*2.8,47,-19.1,.79,.47,.46,'422821','stone',8)
        k.rod((s*3.2,44,-20),(s*4.5,40.7,-18),.98,MARBLE,'stone',8,.16)
        lathe(k,s*24,28,[(14,4),(15,4),(18,1.6),(24,1),(25,2),(27,.95),
                         (32,1.1),(34,4.5),(35,4.7),(35.4,1.6),(38,.2)],GILT,n=12)
        for j in range(4):
            a=j*pi/2
            p=(s*24+3.8*cos(a),35,28+3.8*sin(a))
            k.rod(p,(p[0]+.2,37.5,p[2]),.69,'ffcb63','lightWarm',7,.06)
        for j in range(10):
            k.ball(s*(7-.049*j*j),42-j*1.25,-21+j*.33,1.1,1.1,1,
                   BLOOMS[j//3], 'fabric',6)
    k.ball(0,49.5,-19,.52,1.35,.36,RED,'stone',8)
    lathe(k,0,-10,[(14,6),(16,6),(17,4.5),(18,7),(18.65,7)],GILT,n=16)
    for j in range(9):
        k.ball(3.5*cos(j*2.4),20+j%2, -10+3.5*sin(j*2.4),1.55,1.48,1.6,BLOOMS[j%4],'fabric',6)


def blade(k,x,y,z,a,r,h,width,c,arch=0):
    """A folded leaf with a raised midrib. Width is the half-span."""
    u,v=cos(a),sin(a)
    def p(t,d,w):
        return x+r*t*u-d*v, y+h*t+w, z+r*t*v+d*u
    start,tip=p(0,0,0),p(1,0,0)
    mid=p(.47,0,arch+.4*width)
    k.shape([start,p(.44,width,arch),tip,p(.53,-width,arch),mid],
            [(0,1,4),(1,2,4),(2,3,4),(3,0,4)],c,'leaf',smooth=True)


def rosette(k,rng,x,y,z,scale,count=11,bloom=False):
    for j in range(count):
        a=j*2.4+x
        r=scale*rng.uniform(8,15)
        h=scale*rng.uniform(12,23)*(1-j/count*.75)
        blade(k,x,y-.3,z,a,r,h,r*.22,rng.choice(FRONDS),scale*5)
    if not bloom:
        return
    c=rng.choice(BLOOMS)
    for i in range(3):
        a=i*2.4+x
        u,v=x+5*scale*cos(a),z+5*scale*sin(a)
        t=y+scale*rng.uniform(15,22)
        k.rod((x,y,z),(u,t,v),.28*scale,'5e8239','leaf',3,.17*scale)
        # Joined petal fan with alternating high and low edges.
        p=[(u,t,v)]
        for j in range(10):
            m=scale*(2.55 if j%2 else 1.17)
            p.append((u+m*cos(j*pi/5),t+m*.55,v+m*sin(j*pi/5)))
        k.shape(p,[(0,1+(j+1)%10,j+1) for j in range(10)],c,'leaf',smooth=True)


def bench(k,x):
    k.part('garden',2)
    k.frame(x,683)
    b=k.box
    for j in range(5):
        b(0,15,-6+j*3,65,2.5,2.62,['965634','884524','9c613f'][j%3],'wood',.26)
    for j in range(4):
        b(0,18+j*4.4,7+j*.65,65,3.96,2.28,['9c613f','804725'][j%2],'wood',.32)
    for s in SIDES:
        a=s*25
        k.part('garden',2)
        k.frame(x,683)
        b(a,1,0,5,1.7,17,INK,'metal')
        b(a,13,0,3,2,16,INK,'metal')
        k.path([(a,2,-6),(a,13,-4),(a,13,5),(a,2,6)],1.48,INK)
        k.rod((a,13,8),(a,34,10.5),1.28,INK)
        k.part('garden',0)
        k.frame(x,683)
        k.path([(a,15,-6),(a,21,-7),(a,23,-6),(a,24,-3),
                (a,24,4),(a,22,6),(a,16,7)],.69,INK)
        for j in range(4):
            z=7+j*.65
            k.rod((a,20+j*4.4,z),(a,20+j*4.4,z-1.48),.43,'b69e74',n=6)


def grounds(k,rng):
    from kit import tint
    b=k.box
    k.part('garden',3)
    # Slight lawn undulation with smooth ochre / green vertex colour variation.
    b(25,-3,768,451,3.55,1183,'795737','soil')
    verts,faces,colors=[],[],[]
    for i in range(21):
        for j in range(55):
            x,z=-200.5+22.55*i,176.5+j*1183/54
            f=.36*sin(.048*x+.012*z)+.33*cos(z*.037-x*.01)+rng.uniform(-.28,.28)
            if 407<z<490 or abs(x+64)<90 and z<432:
                f-=.24
            colors.append(tint((122+int(24*f))*65536+(148+int(23*f))*256+74+int(13*f)))
            verts.append((x,.88+f*.26 if i<20 else .72,z))
            n=len(verts)-1
            if i and j:
                faces.append((n-56,n-55,n,n-1))
    k.shape(verts,faces,'ffffff','soil',smooth=True)
    k.parts[(*k.key,'soil',0)][2][-16*len(faces):]=[
        c for face in faces for idx in face for c in colors[idx]]
    k.part('garden',1)
    # Patchier gradients and a dense, irregular ground layer under the fruit trees.
    grass=Random(739)
    for i in range(3410):
        x,z=grass.uniform(-177,207),grass.uniform(193,1325)
        if 405<z<497 or x<37 and z<405:continue
        h=grass.uniform(1.6,4.87)*(1+.27*sin(x*.09+z*.035))
        a=grass.random()*tau
        for j in range(5):
            k.instance('grass',x+j*sin(a),.2,z+j*cos(a),h*.138,h*(.88-.093*j),h*.47,grass.choice(FRONDS[:4]),'leaf',a+j*1.83)
    # Cut stone slabs. The sweep from the fourteenth paver to the stairs
    # is a quarter-circle made of six individual wedge-shaped blocks.
    k.part('garden',2)
    shades=('f4deba','ecdfbf','e7d6b4','ebd8b4')
    for i in range(14):
        b(246-i*18,.6,450,17.48,2.4,43,rng.choice(shades),'stone',.23)
    for i in range(6):
        def p(t,r,y):
            return -1-r*sin(t),y,387+r*cos(t)
        a,d=i*pi/12+.0035,(i+1)*pi/12-.0035
        points=[p(t,r,y) for y in (.6,3) for t,r in ((a,42),(a,84),(d,84),(d,42))]
        k.shape(points,[(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),
                        (2,6,7,3),(3,7,4,0)],rng.choice(shades),'stone',.23)
    # Clean gravel edging and exposed mulch at the roots of the flowers.
    for s in SIDES:
        z=450+41*s
        b(114,.66,z,218,.67,17,'745638','soil')
        for j in range(13):
            b(13+j*16.8,.7,z-9*s,16.55,1.5,2.6,'bf8456','stone',.17)
    for x in (-10,145):
        bench(k,x)
    k.part('garden',1)
    # Advance the source Park-Miller sequence past the paving and 22
    # garden trees. Recover the precise blossom clump centres on the lawn.
    seed=44*pow(16807,62*34+14+22*20,2147483647)%2147483647
    def rnd():
        nonlocal seed
        seed=seed*16807%2147483647
        return seed/2147483647
    for _ in range(65):
        x=-130+338*rnd()
        z=510+rnd()*367 if rnd()>.5 else 235+rnd()*155
        if not (z<400 and x<25):
            rosette(k,rng,x,.92,z,.9,14,True)
    for z in (409,490):
        for j in range(18):
            rosette(k,rng,j*12+13,1.25,z+rng.uniform(0,5),rng.uniform(.56,.91),11,True)
    for x,z in ([(36,380),(103,386),(149,514),(-73,605),(75,792),(96,549),
                 (-114,912),(85,339),(-67,960),(162,817)]+
                [(-165+14*j,193) for j in range(20)]+[(-180,262+45*j) for j in range(14)]):
        rosette(k,rng,x,.8,z,.87,9,True)
    for i in range(12):
        rosette(k,rng,-165+32*i,.78,1056+rng.random()*160,1.4,13)
    # Grass tufts, loose stones and fallen mango leaves. Leave the path clear.
    k.part('garden',0)
    for i in range(670):
        x,z=rng.uniform(-194,239),rng.uniform(180,1345)
        if (x<9 and x>-136 and 230<z<395 or
            x>=-8 and abs(z-450)<24 or x<0 and 387<z<477 and
            40<hypot(x+1,z-387)<86):
            continue
        s=rng.uniform(2.7,8)
        for j in range(4):
            k.instance('grass',x+rng.uniform(-1.8,1.8),.72,z+rng.uniform(-1.8,1.8),
                       rng.uniform(.54,1.15),s*rng.uniform(.49,1),s*.69,
                       rng.choice(FRONDS),'leaf',rng.random()*tau)
    for i in range(125):
        s=rng.uniform(.66,2.5)
        k.instance('rock',rng.uniform(6,220),1.2,rng.choice((409,490))+rng.uniform(-7,7),
                   s,.43*s,s*1.25,rng.choice(('ad895c','c4a587','85664b')),'stone',rng.random()*tau)
    for i in range(152):
        x=rng.choice((260,447))+rng.uniform(-6,6)+rng.uniform(-18,18)
        z=rng.uniform(195,1333)
        blade(k,x,1.18,z,rng.random()*tau,rng.uniform(2,5),.08,.76,
              rng.choice(('8d6738','a3783f','988449','bd995e','809543')),.14)


def lamp(k,x,z):
    k.part('verges',2)
    lathe(k,x,z,[(1,5),(4,5),(6,4),(9,3),(57,1.68),(60,2.85),(63,7),(64,7)],INK,'metal',8)
    k.rod((x,64,z),(x,76,z),6,'fff0be','lightWarm',6,7.46)
    lathe(k,x,z,[(76,9),(77,9),(81.6,2),(82,1.4)],INK,'metal',6)
    k.part('verges',1)
    for j in range(6):
        a=j*pi/3
        k.rod((x+6*cos(a),63,z+6*sin(a)),(x+7.6*cos(a),77,z+7.6*sin(a)),.53,INK,n=4)
    for y,r in [(9,3.34),(12,3.2),(52,2.58),(59,3)]:
        k.rod((x,y,z),(x,y+1.4,z),r,'ce9c51',n=8)
    k.rod((x,81,z),(x,86,z),1.7,GILT,n=8,r2=.1)


def balustrade(k,x,z,angle,w,y):
    k.part('setbacks',2)
    k.frame(x,z,angle)
    for s in SIDES:
        k.box(s*w/2,y,0,6,23,6,MARBLE,'stone',.24)
        k.rod((s*w/2,y+23,0),(s*w/2,y+28,0),3.45,CREAM,'stone',6,.16)
    k.box(0,y+19,0,w+4,3,5,MARBLE,'stone',.34)
    k.box(0,y,0,w+4,2,5.5,CREAM,'stone')
    k.part('setbacks',1)
    k.frame(x,z,angle)
    n=round(w/9)
    for j in range(1,n):
        lathe(k,(j/n-.5)*w,0,[(y+2,2.45),(y+4,1.67),(y+9,1.19),
                                (y+14,2.48),(y+16,2.25),(y+19,1.42)],MARBLE,'stone',6)


def beds(k,rng):
    for x,a,b in [(228,182,390),(228,515,1345),(487,185,370),(487,727,1340)]:
        k.part('verges',2)
        k.box(x,0,(a+b)/2,34,1.36,b-a,'775132','soil')
        k.box(x+(-17 if x<353 else 17),.65,(a+b)/2,2.4,2.5,b-a,'d7b085','stone')
        k.part('verges',1)
        for z in range(a+9,b,16):
            rosette(k,rng,x+rng.uniform(-4,4),1.31,z,rng.uniform(.86,1.47),13,rng.random()<.51)
    for s,positions,z in [(-1,(976,2007),307),(1,(928,1565,2061),1104)]:
        for x in positions:
            k.part('setbacks',2)
            k.box(x,0,z+s*25,89,5,94,'ddab8d','stone',.44)
            k.box(x,4,z+s*28,85,2,86,'685030','soil')
            balustrade(k,x,z-s*19,pi if s==1 else 0,84,4)
            k.part('setbacks',1)
            for i in range(-2,3):
                rosette(k,rng,x+15*i,6,z-s*8,1.12,15,True)
    for z in (356,1056):
        k.part('setbacks',2)
        k.box(2157,0,z,130,6,98,'e6b78c','stone',.4)
        k.box(2157,6,z,124,1,93,'655339','soil')
        balustrade(k,2094,z,pi/2,93,5)
        k.part('setbacks',1)
        for i in range(-2,3):
            rosette(k,rng,2110,7,z+i*15,1.45,14,i%2)
    k.part('setbacks',1)
    for xs,zs,s in [((559,888,1049,1892,2070),(347,1071),1),
                    ((561,899,1051,1875),(324,1082),.64)]:
        for x in xs:
            for z in zs:
                if z>700 and x in (1049,1051,1892):
                    continue
                lathe(k,x,z,[(1+u*s,v*s) for u,v in ((0,7),(10,9.6),(11,11),
                      (13,11),(13.3,9.9),(12,9.85))],rng.choice(('af5335','bd6540','ab6241')),'stone',10)
                k.rod((x,1+12.1*s,z),(x,1+12.4*s,z),9.4*s,'5a3e2b','soil',10)
                rosette(k,rng,x,1+12.35*s,z,s*.92,15,True)


def palm(k,rng,x,z,h,r):
    part='verges' if x<500 else 'setbacks'
    k.part(part,3)
    # A slight lean, taper and annular leaf scars on the cane.
    a=rng.random()*tau
    def centre(t):
        d=sin(t*1.7)*6
        return x+d*cos(a),1+h*t,z+d*sin(a)
    k.sweep([centre(j/5) for j in range(6)],[5.2,4.1,3.6,3.3,3,2.7],
            '8f7358','wood',8,False)
    u,y,v=centre(1)
    k.part(part,1)
    for j in range(1,34):
        t=j/34
        radius=5.14-t*2.02+.16*cos(j*63)
        k.rod(centre(t),centre(t+.011),radius,('847256','67503a','a0815a')[j%3],'wood',7,radius-.26)
    for j in range(3):
        k.ball(u+3*cos(2.1*j),y-3,v+3*sin(2.1*j),2,3.3,2.5,'9a922e','wood',7)
    # Pinnate fronds laid out on spirals. Blade pairs taper at the distal end.
    for j in range(15):
        k.part(part,3 if j<9 else 2)
        t=a+j*2.4
        length=r*rng.uniform(1.13,1.47)
        drop=.52+(j%5)*.286
        def p(f,s=0,d=0):
            return (u+length*f*cos(t)-s*sin(t),y+length*f*(.95-drop*f)-d,
                    v+length*f*sin(t)+s*cos(t))
        color=rng.choice(FRONDS)
        for i in range(8):
            q=i/8
            k.face([p(q,-1),p(q,1),p(q+.125,.6),p(q+.125,-.6)],color,'leaf')
            for s in SIDES:
                span=s*(1-q*.73)*rng.uniform(11.1,19.8)
                f=q+rng.uniform(.08,.19)
                d=rng.uniform(4.1,9.7)
                k.face([p(q),p(f,span,d),p(q+.125)][::s],color,'leaf')
                k.part(part,1)
                k.face([p(q+.01),p(f-.037,span*.94,d*1.14),p(q+.058)][::s],color,'leaf')
                k.face([p(q+.04),p(f+.07,span*.89,d*1.6),
                        p(q+.115)][::s],rng.choice(FRONDS),'leaf')
                k.part(part,3 if j<9 else 2)


def spray(k,rng,x,y,z,size,palette):
    # A bent ten-sided leaf spray. Order is shared with the canopy UV
    # projection in kit.py. The hub is followed by the ten perimeter
    # vertices. Changing their azimuth rotates the leaf pattern as well.
    a=rng.uniform(0,tau)
    pts=[(x,y,z)]
    for i in range(10):
        t=a+i*tau/10
        r=size*(rng.uniform(.72,1.06) if i%2 else rng.uniform(.55,.84))
        h=r*(rng.uniform(-.76,.13)+.46*sin(t+a))
        pts.append((x+r*cos(t),y+h,z+r*sin(t)))
    k.shape(pts,[(0,1+(i+1)%10,i+1) for i in range(10)],
            rng.choice(palette),'canopy',smooth=True)


def canopy(k,rng,x,z,s,tall=0):
    part='verges' if tall else 'garden' if x<246 else 'setbacks'
    k.part(part,3)
    bark=rng.choice(('664c37','66503a','78634f','554435','79604b'))
    a=rng.uniform(0,tau)
    r=5.6 if tall else 3.8*s
    h=tall or rng.uniform(89,105)*s
    spread=(54 if tall else 43*s)*rng.uniform(.77,1.27)
    # Preserve the surveyed temple sightline past the small garden tree.
    temple_view=(x==-89 and z==587)
    if temple_view:
        spread*=.7
    y0=h-88 if tall else h*.33
    lean=6 if tall else rng.uniform(3.2,12)*s
    def axis(t):
        return (x+lean*sin(t*2.9)*cos(a)-(7*t if temple_view else 0),
                y0*t,z+lean*sin(t*2.3)*sin(a))
    trunk=[axis(t) for t in (0,.18,.6,1)]
    crown=(trunk[-1][0]+(-6 if temple_view else lean*.53),h,trunk[-1][2])
    k.sweep(trunk+[crown],[r*1.3,r,r*.85,r*.75,.24*r],bark,'wood',8,False)
    k.part(part,1)
    for j in range(4):
        t=a+j*1.57
        def p(f,y):
            return (x+f*r*cos(t+.15*f),y,z+f*r*sin(t+.15*f))
        k.sweep([p(.6,r*1.84),p(1.35,1.32),p(rng.uniform(2.8,4.3),.6)],
                [.48*r,.36*r,.1*r],bark,'wood',4,False)
    if x<246 and 178<z<922:
        k.part(part,0)
        for j in range(4):
            t=a+j*1.57
            pts=[]
            for f in (.04,.19,.39,.62,.86):
                u,y,v=axis(f)
                d=r*(1-f*.39)
                pts.append((u+d*cos(t+f*.62),y,v+d*sin(t+f*.62)))
            k.sweep(pts,[.46,.69,.51,.57,.21],'58442e','wood',4,False)
    palette=rng.choice([('30542d','385e2d','436d34','558438','6b9140','81a34d'),
                        ('264d34','345637','416b38','4a793f','669147','779646'),
                        ('35502a','46642c','577438','628534','719038','8eaa4b')])
    forks=rng.randint(5,9)
    for j in range(forks):
        f=j/(forks-1)
        t=a+j*2.4+rng.uniform(-.32,.32)
        # The long clean boles at the gate fork over the lamps.
        u,y,v=trunk[-1]
        start=(u+(crown[0]-u)*f*.61,y+(h-y)*f*.61,v)
        d=spread*(.63-.34*f**3)*rng.uniform(.81,1.1)
        top=y+(h-y)*(.31+f*.69)+rng.uniform(-.06,.06)*h*(.3 if tall else 1)
        end=(u+d*cos(t)-(5 if temple_view else 0),top,v+d*sin(t))
        joint=(u+d*.58*cos(t-.19),top-(top-start[1])*.53,v+d*.58*sin(t-.19))
        k.part(part,3)
        k.sweep([start,joint,end],[r*.48,r*.29,r*.095],bark,'wood',4,False)
        # Offset sprays on each secondary branch cast broken-up shadows.
        # Larger, darker leaves form the heart of the canopy at long range.
        for i in range(16):
            level=3 if i<4 else 2 if i<8 else 1
            k.part(part,level)
            q=i*2.4+t
            m=spread*rng.uniform(.05,.32)
            dy=spread*rng.uniform(-.26,.31)
            d=spread*(.415 if i<4 else .313 if i<8 else .214)
            # First spray fills the dark, sheltered heart of each fork.
            if not i:
                m,q=spread*.34, t+pi
            spray(k,rng,end[0]+cos(q)*m,top+dy,end[2]+sin(q)*m,d,
                  palette[:4] if dy<0 else palette[1:])
        # Forking terminal twigs with paired leaves at inspection range.
        if tall or z>1240 or (x<244 and z>900):
            continue
        k.part(part,0)
        for sgn in SIDES:
            q=t+sgn*.9
            tip=(end[0]+spread*.42*cos(q),top+spread*.08,end[2]+spread*.42*sin(q))
            k.rod(end,tip,r*.13,bark,'wood',3,.1)
            for i in range(6):
                point=[u+(v-u)*(i+1)/6 for u,v in zip(end,tip)]
                blade(k,*point,q+(-1)**i*1.2,rng.uniform(5,10),rng.uniform(-5,4),
                      rng.uniform(1.5,3),rng.choice(palette),1.3)


def planting(k,survey,rng):
    beds(k,rng)
    # Street planting beyond the surveyed walls belongs to the city chunk.
    for kind,x,_,z,*args in survey:
        if x < -200 or z<175 or z>1350:
            continue
        if kind=='tree':
            canopy(k,rng,x,z,*args)
        elif kind=='lamp':
            lamp(k,x,z)
        elif kind=='palm':
            palm(k,rng,x,z,*args)
    # These particular tall trunks in the original source were authored
    # separately from its tree helper. Heights, not scale factors, are given.
    for x,z,h in [(207,1215,361),(223,1096,390),(177,1006,345),(194,1150,328),
                  (485,1220,364),(493,1069,353),(478,910,347),(212,732,318),(488,791,397)]:
        canopy(k,rng,x,z,1,h)
        k.part('verges',1)
        for j in range(3):
            rosette(k,rng,x,1.2,z+24*j,2.12,16)
    # Climbing creepers along the entrance, C Wing and office returns.
    # The eastern B Wing planter is part of the building module.
    for x,z,h in [(544,321,187),(904,321,187),(558,339,146),(901,325,146),
                  (550,324,146),(542,1096,146),(502,1184,146),(213,1282,146),(224,543,146)]:
        part='verges' if x<500 else 'setbacks'
        k.part(part,2)
        for i in range(2):
            line=[(x+6*sin(j*1.2+i*2),1+j*h/13,z+5*cos(j*1.3+i)) for j in range(14)]
            k.path(line,.85,'59452e','wood',4)
            for u,y,v in line[1:]:
                for j in range(3):
                    spray(k,rng,u+rng.uniform(-7,7),y+rng.uniform(-5,5),
                          v+rng.uniform(-6,6),rng.uniform(10,16),FRONDS)
