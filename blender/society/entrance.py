"""Gokuldham street frontage. All dimensions are in 30 mm survey units."""
from math import sin, cos, pi
from random import Random

IVORY, WHITE, INK = 'fff1c9', 'f8f6ed', '283d42'
JADE, RED, GOLD = '087560', 'cb4328', 'e5af51'
STEEL, OCHRE = 'a5b1b3', 'efaa22'


def build(k):
    _arch(k)
    _leaves(k)
    _lane(k)
    _store(k)
    _stock(k)


def _panel(k, rows, front, back, face, edge):
    """Extrude a ribbon of horizontal or arbitrarily oriented cross sections."""
    for (a,b),(c,d) in zip(rows, rows[1:]):
        k.face([(*v,front) for v in (a,b,d,c)],face,'metal')
        k.face([(*v,back) for v in (a,c,d,b)],face,'metal')
        for p,q in ((a,c),(d,b)):
            k.face([(*p,front),(*q,front),(*q,back),(*p,back)],edge,'metal')
    for p,q in (rows[0][::-1],rows[-1]):
        k.face([(*p,front),(*q,front),(*q,back),(*p,back)],edge,'metal')


def _arch(k):
    def level(n):
        k.part('entrance',n)
        k.frame(353,1347)
    B=k.box
    for s in (-1,1):
        level(3)
        x=s*97
        B(x,0,0,26,95,25,OCHRE,bevel=.6)
        B(x,94,0,28,4,27,'a14b32',bevel=.3)
        B(x,1,0,27,4,26,'bb7631')
        B(s*151,0,0,82,55,11,OCHRE)
        # Elliptical spandrels plus stepped enamel crown, defined from survey radii.
        strips=[]
        for i in range(87):
            t=i/86
            strips.append(((84*cos(t*1.147),119*sin(t*1.147)),
                           (110*cos(t*1.254),144*sin(t*1.254))))
        # Two tangent cubic arcs connect the surveyed ellipse to the
        # centre of the crest without stepped joins in the sheet metal.
        inner,outer=strips[-1]
        for i in range(1,33):
            f=i/32;g=1-f
            def crest(start,x,y,dx,dy,h):
                return (start[0]*g**3+3*x*f*g*g+3*dx*f*f*g,
                        start[1]*g**3+3*y*f*g*g+3*dy*f*f*g+h*f**3)
            strips.append((crest(inner,26,106,18,100,100),crest(outer,21,143,13,153,153)))
        strips=[tuple((s*u,98+v) for u,v in (pair if s>0 else pair[::-1])) for pair in strips]
        _panel(k,strips,4.5,-4.5,IVORY,'29594b')
        # Lower curved cheeks and exposed iron spear points.
        _panel(k,[((s*(110+2*j),54),(s*(110+2*j),55+35*(1-j/41)**2))
                  for j in range(42)],6,-6,OCHRE,'d08d32')
        level(2)
        for h in (68,82):
            B(s*151,h,0,82,1.4,1.8,WHITE,'metal')
        for j in range(10):
            u=s*(113+8*j)
            B(u,55,0,1,33,1,WHITE,'metal')
            k.rod((u,88,0),(u,92,0),1.5,WHITE,n=6,r2=.05)
        B(x,85,13,2.2,9,7,INK,'metal')
        for y,r,t,h,c,m in ((91,3,6,6,'ffecbb','lightWarm'),(97,6,6,1,GOLD,'brass'),
                            (98,7,1.6,3,'8a4731','metal'),(101,1.6,.1,3,GOLD,'brass')):
            k.rod((x,y,15),(x,y+h,15),r,c,m,12,t)
        # Enamel beads and hand-wrought scrolls, repeated on both faces.
        for f in (-1,1):
            level(2)
            for edge in (0,1):
                pts=[(a[0]*.944+b[0]*.056,a[1]*.944+b[1]*.056,f*4.7)
                     for a,b in (row[::1 if edge==0 else -1] for row in strips)]
                k.path(pts,.74,JADE,n=5)
            for j in range(5):
                t=.112+j*.183
                bend=(-1)**j
                def p(u,v,h=5):
                    a=t+v/131
                    return s*(97+u)*cos(a),98+(131.5+u)*sin(a),f*h
                curl=[]
                for i in range(41):
                    q=i/40
                    a=2*pi*q*1.13+.41
                    r=1+7*q
                    curl.append(p(bend*r*cos(a),r*sin(a)))
                curl.extend([p(bend*5,10),p(bend*8,16)])
                k.path(curl,.91,JADE,n=7)
                level(1)
                for u,v,c in ((-8,9,RED),(7,-10,RED),(3,-11,JADE)):
                    k.face([p(bend*u,v-4,5.1),p(bend*(u+2.2),v,5.1),
                            p(bend*u,v+4,5.1),p(bend*(u-2.2),v,5.1)][::s*f],c,'metal')
                level(2)
            # Traditional auspicious doorway motifs.
            for j in range(4):
                a=j*pi/2-s*.52
                def motif(u,v):
                    return s*53+u*cos(a)-v*sin(a),208+v*cos(a)+u*sin(a),f*4.96
                k.path([motif(0,0),motif(0,5.8),motif(5.6,5.8)],.72,RED,n=5)
                k.rod(motif(2.7,2.7),motif(2.7,2.7)[:2]+(f*5.55,),.64,RED,n=6)
    for f in (-1,1):
        level(2)
        k.rod((0,243.7,f*4.4),(0,243.7,f*5.3),4.5,GOLD,'brass',20)
        for txt,y,w,h,fg in [('गोकुलधाम को. ऑप. ह. सोसायटी',225,100,18.4,'a52d18'),
                             ('POWDER GALLI, NEAR FILM STUDIO',212.6,63,5.8,INK),
                             ('MUMBAI - 400020',206.9,40,5.6,INK)]:
            if y>220:
                for j,word in enumerate(txt.split(' ')):
                    u=[-32,-6.5,6.5,17,35][j]
                    k.sign(word,u*f,y-u*u*.004,f*5.2,[33,16,10,10,26][j],h,IVORY,fg,0 if f>0 else pi)
            else:k.sign(txt,0,y,f*4.84,w,h,IVORY,fg,0 if f>0 else pi)
        k.path([(i*2,249-.039*(i*2)**2,f*4.86) for i in range(-8,9)],.65,JADE,n=6)
        level(1)
        for j in range(12):
            a=j*pi/6
            k.rod((cos(a),243.7+sin(a),f*5.36),(3.6*cos(a),243.7+3.6*sin(a),f*5.36),.26,RED,n=4)


def _leaves(k):
    for s in (-1,1):
        def level(n):
            k.part('gateWest' if s<0 else 'gateEast',n)
            k.frame(353+83*s,1345,-pi/2-s*.308)
        B=k.box
        height=lambda x:76+7*cos(pi*x/82)
        for j in range(17):
            level(2)
            x=j*82/16
            h=height(x)
            width=2.1 if j in (0,16) else 1.16
            B(x,3,0,width,h-3,1.5,WHITE,'metal')
            level(1)
            k.rod((x,h,0),(x,h+3,0),1.1,JADE if j%4 else RED,n=6,r2=.12)
            if j<16:
                u=x+82/32
                k.path([(u+1.9*cos(t*.51),height(u)-2.3+1.9*sin(t*.51),0)
                        for t in range(13)],.39,WHITE,n=4)
            if j%2==0 and 0<j<16:
                level(0)
                for f in (-1,1):
                    for i in range(6):
                        a=i*pi/3
                        k.rod((x+1.46*cos(a),31+1.46*sin(a),f*.58),
                              (x+1.46*cos(a),31+1.46*sin(a),f*1.22),.94,'9d3b39',n=6)
                    k.rod((x,31,0),(x,31,f*1.65),.91,GOLD,'brass')
        level(2)
        k.path([(x,height(x),0) for x in (j*82/16 for j in range(17))],1,WHITE)
        for y in (3,9,27,35):
            B(41,y,0,83,1.32,1.65,WHITE,'metal')
        level(1)
        for y in (5,50,69):
            k.rod((0,y,0),(0,y+7,0),1.57,STEEL)
            B(2.4,y+2,0,5,2.5,1.75,STEEL,'metal')
        if s==1:
            for x in (28,71):
                B(x,6,1,1.55,59,1.3,WHITE,'metal')
            for y in (6,65):
                B(49.5,y,1,44,1.3,1.3,WHITE,'metal')
            k.path([(68,31,1),(68,31,3),(68,38,3),(68,38,1)],.67,STEEL)
        B(79,28,1,6,7,1.15,INK,'metal')
        k.rod((75,31,2.1),(82,31,2.1),.93,STEEL)
        k.rod((80,2,1.8),(80,16,1.8),.53,STEEL)
        for y in (5,10):
            B(80,y,1.6,3,1,2.3,INK,'metal')


def _lane(k):
    B=k.box
    k.part('passage',3)
    B(357,-3,765,222,4,1180,'e2b898','paving')
    B(1058,-3,1525,2518,4,350,'ae9b88','paving')
    # Footpath threshold, perimeter with coping stones and recessed courses.
    for x,z,w,d in [(-200,767,5,1186),(25,1362,450,5),(35,175,470,5),
                    (1388,1352,1856,5),(2316,764,5,1182),(1380,175,1872,5)]:
        B(x,0,z,w,46,d,'d4ad86')
        B(x,45,z,w+2,2.4,d+2,IVORY)
        B(x,1,z,w+.3,5,d+.3,'9e775e','stone')
        r=0 if w>d else pi/2
        k.part('passage',2);k.frame(x,z,r)
        intervals=round(max(w,d)/115)
        for i in range(intervals):
            u=max(w,d)*((i+.5)/intervals-.5)
            B(u,1,0,8,47,8,'e6c599')
            B(u,47,0,10,2,10,IVORY)
        k.part('passage',3)
    for x,a,b in [(248,182,394),(248,506,1342),(466,182,379),(466,720,1340)]:
        m=(a+b)/2
        k.part('passage',2)
        B(x,0,m,7,8,b-a,'e4cbb0')
        B(x,8,m,8,1.5,b-a,IVORY)
        B(x,32,m,2,1.4,b-a,WHITE,'metal')
        B(x,25,m,1,1,b-a,WHITE,'metal')
        n=round((b-a)/86)
        for j in range(n+1):
            z=a+(b-a)*j/n
            B(x,0,z,9,38,9,IVORY)
            B(x,35,z,11,2.2,11,WHITE)
            k.ball(x,40,z,3.3,4,3.3,IVORY,n=6)
        k.part('passage',1)
        for i in range(int((b-a)/6)):
            z=a+3+i*6
            B(x,9,z,1,23,1,WHITE,'metal')
            k.rod((x,26,z),(x,29,z),1.7,WHITE,n=5,r2=.25)
    for x in [274,432]:
        k.part('passage',2)
        B(x,1,757,6,.18,1153,'9b6350','tile')
        B(x-4,1,757,1.1,.25,1153,IVORY,'stone')
        k.part('passage',1)
        for z in range(280,1340,158):
            B(x,1.3,z,5,.15,14,INK,'metal')
            for i in range(8):B(x,1.5,z-6+i*1.68,5,.12,.62,STEEL,'metal')
    k.part('service',3)
    B(353,0,175,218,95,10,'c69161')
    for y,c in [(82,'215d4a'),(106,'933e2d')]:
        B(353,y,177,218,25,7,c,'metal')
        for x in range(246,461,5): B(x,y,181,1,25,2,c,'metal')
    k.part('service',1)
    B(353,1,182,40,65,4,'513224','wood')
    B(353,2,185,35,62,2,'286491','metal',.4)
    for i in range(11):B(337+i*3.2,2,186,1,62,.7,'447aa5','metal')
    for y in (6,34,61):B(353,y,187,35,1,1,'1b466b','metal')
    B(366,30,188,1,5,1.5,GOLD,'brass')
    B(353,66,186,49,2,15,'805137','wood')
    k.ball(353,71,184,2,3,2,IVORY,'light')

def _shop(k,n):
    k.part('store',n);k.frame(462,1508,pi/2)

def _store(k):
    B=k.box
    _shop(k,3)
    B(0,0,-81,290,7,162,'399bac')
    B(0,7,-81,290,1,162,'e2d6b9','tile')
    B(0,8,-159,290,113,6,'e7c073')
    for x in (-142,142):
        B(x,6,-80,6,116,160,'21675d')
        B(x*.97,8,-83,3,86,150,'e5bf75')
    B(0,121,-75,295,5,178,'465858','metal')
    B(0,88,-71,284,3,168,'636560')
    B(0,88,5,290,36,6,'378f83','metal',.6)
    B(0,0,9,255,7.8,18,'2897ad')
    B(0,7.8,9,255,.42,18,'55aec1','tile')
    B(20,0,22,44,4,9,'4ba2b9','tile',.5)
    _shop(k,2)
    for x in range(-144,145,8):B(x,126,-75,1.4,1.3,178,'778482','metal')
    for x in (-124,44,124):
        B(x,7,0,4,81,6,STEEL,'metal',.25)
        B(x,7,3,2,81,.75,'bfc5bd','metal')
    for y in (88,123.6):B(0,y,9,289,1.5,2,'305574','metal')
    # Original enamel colours with independently lettered panels.
    for x,w,t,c in [(-92,37,'ALL','264a88'),(-64,18,'IN','c84831'),(-35,38,'ONE','874b69'),(25,80,'GENERAL','f5b756'),(91,52,'STORE','113f36')]:
        k.sign(t,x,113.5,8.8,w,17,'50988d',c)
    k.sign('ऑल इन वन जनरल स्टोर',0,97,8.85,178,14,'459184','fff4cc')
    for side in (-1,1):
        x=side*131
        shape=[(1,16),(5,18),(82,18),(93,17),(102,14),(111,8),(115,7),(116,8),(123,8),(124,7)]
        _panel(k,[((x-w,y),(x+w,y)) for y,w in shape],13,6,'c7cbc0',STEEL)
        B(x,123,9,17,2,9,INK,'metal')
        rows=['यहाँ पर','चीनी','चावल','तेल','गेहूँ','नमक','आटा','चॉकलेट','दाल','आदि','सामान','उपलब्ध'] if side<0 else ['मिलता है','चाय','बिस्किट','चिप्स','साबुन','सोडा','दूध','कॉफी','शरबत','शक्कर','नमकीन','मसाले']
        for j,t in enumerate(rows):
            k.sign(t,x,99-j*7.8,13.25,25 if j==0 else 28,7.81,[RED,'37659a','d29036','266645','a84332','295654'][j%6],IVORY)
    for x in (-86,-15,76):
        for z in (-12,-99):
            B(x,85.5,z,48,2.5,6,'bfc5bc','metal')
            for dz in (-1.5,1.5):k.rod((x-22,85,z+dz),(x+22,85,z+dz),.77,'ffffea','lightBlue')
    for x,w in [(-63,101),(81,67)]:
        B(x,8,-12,w,6,24,'1886a8','metal')
        B(x,13,-22,w,25,2,'21586b')
        B(x,37,-11,w,3,26,'35a1c5','metal',.65)
        B(x,40,-11,w,.4,26,'e5efed','tile')
        B(x,14,-.5,w,23,.6,'c1edee','glass')
        for i in (-1,0,1):B(x+i*(w/2-1),14,0,2,23,2,'5bb4d4','metal')
        B(x,24.5,-11,w,1,23,'4396b7','metal')
    for j in (-86,86):
        for d in (-1,1):
            B(j+d*3.1,14,56,5.9,1.85,60,'82462d','wood',.38)
            for z in (32,80):B(j+d*4,1,z,2.2,13,2.2,'502f22','wood',.2)
        B(j,5,56,1.8,2,50,'593728','wood')
        for z in (32,80):B(j,10.5,z,11,3.5,2.5,'6b3925','wood')
    _shop(k,1)
    for x in range(-132,139,18):B(x,8,-80,.29,.07,155,'ad997a')
    for z in range(-3,-155,-18):B(0,8,z,278,.1,.28,'ae9d7f')
    for j in range(7):B(0,81.6+j*.92,4,245,.77,1.4,STEEL,'metal',.14)
    for x in (-117,117):
        k.path([(x,35,-2),(x,83,-2),(x,87,-6),(x,87,-140)],.45,INK)
        B(x,36,-2,5,8,2,IVORY)
        B(x,37,-.9,2,3,1,RED)
    for dx in (0,90):
        for y in range(95,118,3):B(dx,y,-155,45,1.7,2,'636f68','metal')
    # Glass cooler, drink mixer, soda nozzles and till.
    B(90,8,-125,48,71,46,'953527','metal',1.2)
    B(90,12,-101,42,55,2,'26464c')
    B(90,12,-93,42,55,.7,'b5e3de','glass')
    k.sign('NIMBU',90,73,-101,43,10,RED,IVORY)
    for y in range(13,65,12): B(90,y,-97,42,1,9,WHITE,'metal')
    B(-10,8,-64,33,66,26,'24363a','metal',1)
    B(-10,35,-50,32,38,2,IVORY,'metal',.45)
    k.sign('SODA',-10,67,-48.8,29,9,IVORY,'13567d')
    for i in range(4):
        x=-22+8*i
        k.ball(x,49,-48,2.5,2.5,.9,[RED,JADE,OCHRE,'365582'][i],'metal')
        k.rod((x,46,-46),(x,41,-46),1.3,INK)
    B(-10,34,-45,34,1.8,13,STEEL,'metal')
    for x in range(-24,6,2): B(x,35.8,-45,.6,.2,10,INK,'metal')
    B(-31,40.5,-10,18,4,13,'433937','metal',.5)
    B(-31,44.4,-13,15,4,5,INK,'metal')
    k.sign('₹  20.00',-31,46,-10.4,12,2.9,INK,'b2e8a4')

def _stock(k):
    rng=Random(39)
    B=k.box
    colors=('c94930','dca433','247869','4889b7','934f36','78904d','a74260')
    def pack(x,y,z,w,h,kind):
        liquid=kind in ('bottle','jar')
        col=rng.choice(colors)
        if kind in ('packet','pouch') and rng.random()<.44:kind='pouch'
        k.instance(kind,x,y,z,w,h,w if liquid else w*(.32 if kind in ('packet','pouch') else .69),col,'bottle' if liquid else 'fabric',rng.uniform(-.21,.21))
        if kind in ('packet','pouch'):
            for dy in (.02,.947):
                k.instance('slat',x,y+h*dy,z,w*1.01,.37,w*.11,rng.choice((GOLD,IVORY,col)),'metal')
        if kind=='jar':
            k.instance('can',x,y+.22,z,w*.87,h*rng.uniform(.48,.79),w*.87,rng.choice(('c1a064','a67a32','e0d490','b16637')),'wood')
        if liquid:
            k.instance('can',x,y+h*.91,z,w*(.42 if kind=='bottle' else .94),h*.11,w*(.42 if kind=='bottle' else .94),rng.choice([RED,STEEL,WHITE,JADE]))
        k.instance('can' if liquid else 'box',x,y+h*.28,z,w*1.01,h*.26,w*1.02 if liquid else w*(.21 if kind in ('packet','pouch') else .71),col,'metal')
        if rng.random()<.78:
            k.sign(rng.choice(('NIMBU','TEJ','MIRCHI','BELA','LASSI','SURAJ','TARA','JAL','POHA','AMBA','KOKUM','CHANA','ZIRA')),x,y+h*.49,z+w*(.53 if liquid else .154 if kind in ('packet','pouch') else .369),w*.85,h*.18,col,IVORY)
    _shop(k,1)
    for x,w in [(-63,101),(81,67)]:
        for i in range(int((w-4)/4.4)):
            pack(x-w/2+4+i*4.4,40.5,-4,3.7,rng.uniform(9,12),'bottle' if i%5 else 'jar')
        for j in range(2):
            for i in range(int((w-6)/9)):
                pack(x-w/2+5+i*9,14+j*11.5,rng.uniform(-10,-5),rng.uniform(5.2,7.4),rng.uniform(7.1,9.7),rng.choice(['packet','box','jar','can']))
    for a in range(4):
        for b in range(6):pack(73+b*6.7,14+a*12,-97,4,10,'bottle')
    for j in (-107,-96,-87,-66,-56,52,63,82,95,104):
        base=rng.uniform(49,57)
        B(j,base,-5,.29,86-base,.29,INK,'metal')
        for i in range(rng.choice((3,4,4))):
            pack(j+rng.uniform(-1.2,1.2),base+i*7.36,-4+rng.uniform(-1,2),rng.uniform(4.8,6.3),rng.uniform(6.7,7.8),'packet')
    for u in (-109,-92,-64,-43,-25,56,72,83,103):
        pack(u,40.5,-10.4,5.7,rng.uniform(6.6,9.9),rng.choice(['can','jar','box']))
    for x in (-103,-93,-80,-70,66,79,91):
        pack(x,40.5,-17,8.5,rng.uniform(11,16),'jar')
    for x,z,r,w in [(462,1508,pi/2,184),(586,1376,0,68),(586,1640,pi,68)]:
        _shop(k,1)
        if x!=462:k.frame(x,z,r)
        u,v=(-33,-147) if x==462 else (0,2)
        for i in range(7):
            y=9+i*11
            B(u,y,v,w,1.2,13,JADE,'metal',.18)
            if i==6:break
            for j in range(int(w/7.8)):
                pack(u-w/2+5+j*7.8,y+1.2,v+rng.uniform(-3,3),rng.uniform(4.3,6.8),rng.uniform(5.7,9.6),['packet','box','jar','packet','can','bottle'][i if rng.random()<.7 else rng.randrange(6)])
        for s in (-1,1):B(u+s*w/2,8,v,1.8,70,13,JADE,'metal')
