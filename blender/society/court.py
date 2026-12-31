"""South court survey. Units are 30 mm. Facades use local +Z towards
the viewer, except the exposed stair which is set out in world coordinates.
The two stair runs have different longitudinal scale factors in the survey.
"""
from math import sin, cos, pi, sqrt, tau
from random import Random

BOTH = (-1,1)
CREAM, WHITE, JADE, BLUE = 'f6e7ca','fffaf0','bbd395','49899b'
INK, DARK, IRON, CHROME = '283139','34495e','303235','bec6c6'
RED, OCHRE, BRASS, WOOD = 'b83c32','f5b637','c99d50','724330'
SKY, STONE, MARBLE = 'bedadb','7c858b','e3dcd1'


def build(k):
    _ground(k)
    _mosaic(k)
    _scooter(k)
    _office(k)
    _door(k)
    _records(k)
    _gallery(k)
    _veranda(k)
    _games(k)
    _stairs(k)
    _mural(k)


def _ground(k):
    # Shallow crossfalls to gullies beside the facades. Meet both joints
    # of the entrance paving on its exact finished level.
    k.part('court',3)
    B=k.box
    def point(x,z):
        fall=min(abs(z-371),abs(z-997))
        return (x,1-.46*max(0,1-fall/68)*min(1,(x-468)/45),z)
    xs=(468,513,2316)
    zs=(175,303,371,439,929,997,1065,1350)
    for a,b in zip(xs,xs[1:]):
        for p,q in zip(zs,zs[1:]):
            k.face([point(a,p),point(a,q),point(b,q),point(b,p)],'c66a58','paving')
    k.part('court',2)
    # Stop lines and broken, slightly worn bay markings in front of A north.
    for z in (435,478,521,564,607):
        for x,w in [(1994,17),(2055,56)]:
            B(x,1.02,z,w,.1,1.9,'edd7ab','paving')
    B(2084,1.02,521,2,.09,174,'eddbbb','paving')
    k.part('court',1)
    for x,z in ((874,371),(1110,371),(1718,371),(1944,371),(839,997),
                (1268,997),(1642,997),(1944,997)):
        B(x,.36,z,21,.31,10,'a09583','stone')
        B(x,.61,z,18.6,.26,8.3,INK,'metal')
        for dz in (-3.85,0,3.85): B(x,.8,z+dz,18.7,.36,.58,'625e56','metal')
        for i in range(-6,7):
            B(x+i*1.47,.83,z,.6,.38,7.6,'757065','metal')
    for x,z in ((567,829),(1932,873),(1900,452)):
        for y,r,h,c in ((.8,14,.4,'9e846f'),(1.2,12,.26,INK),(1.46,11.4,.16,'71665c')):
            k.rod((x,y,z),(x,y+h,z),r,c,'metal',24)
        for i in range(-4,5):
            B(x,1.62,z+i*2.2,2*sqrt(104-(i*2.2)**2),.13,.36,'928374','metal')
        for s in BOTH:B(x+s*7,1.6,z,2,.18,1.7,IRON,'metal')


def _mosaic(k):
    k.part('mosaic',3)
    k.frame(1318,706)
    # Concentric cut-stone annuli with an inclined outer lip. Give the
    # radial joints a separate material response from the fired paving.
    k.rod((0,.94,0),(0,1.48,0),135,'c78460','stone',112,132)
    k.rod((0,1.48,0),(0,1.73,0),132,'dbad78','stone',112)
    def ring(n,r1,r2,y,palette,joint):
        for i in range(n):
            a,b=tau*i/n+joint,tau*(i+1)/n-joint
            k.face([(r*cos(t),y,r*sin(t)) for r,t in
                    [(r1,a),(r1,b),(r2,b),(r2,a)]],palette[i%len(palette)],'paving')
    ring(112,122,131.93,1.82,('fff5df','f8eccc','fbf3db','f9eedc','fdf5e3'),.001)
    ring(112,119,121.96,1.82,('dc9636','d09843'),.0009)
    k.rod((0,1.73,0),(0,1.92,0),119,'f9d658','paving',112)
    for i in range(8):
        ang=i*pi/4+.1
        c=('5287b8','ce5546','fff2dd','569b81')[i%4]
        def edge(j,e,side,y):
            t=j/20
            u=114*t
            v=side*(16*sin(pi*t)**.82*(.8+t*.55)+e)
            return u*cos(ang)-v*sin(ang),y,u*sin(ang)+v*cos(ang)
        for e,y,color in ((1.7,2.07,'fff2cf'),(.15,2.2,c)):
            for j in range(20):
                k.face([edge(q,e,s,y) for q,s in
                       ((j,-1),(j,1),(j+1,1),(j+1,-1))],color,'paving')
    for r,y,c in ((11,2.34,CREAM),(8,2.59,'d76441')):
        k.rod((0,2 if r==11 else 2.34,0),(0,y,0),r,c,'paving',32)
def _scooter(k):
    """Sakharam. Pressed wheel rims, curved legshield and scuttle, single
    trailing fork, rolled saddle piping and hand-formed steel side pods."""
    YEL, LIGHT, RUBBER, LEATHER='e5aa22','f5bf38','242426','573625'
    def lod(n):
        k.part('sakharam',n)
        k.frame(2024,540,-.4)
    B,R,P=k.box,k.rod,k.path
    lod(2)
    for z in (-19,19):
        k.ball(0,1.19,z,1.73,.36,3.12,RUBBER,'metal',12)
        P([(0,8.55+5.79*cos(t*tau/24),z+5.79*sin(t*tau/24)) for t in range(24)],
          1.77,RUBBER,n=10,closed=True)
        R((-1.42,8.55,z),(1.42,8.55,z),4.6,'a8aaa4',n=24)
        for s in BOTH:
            R((1.42*s,8.55,z),(1.7*s,8.55,z),3.66,'766f67',n=16)
            R((1.7*s,8.55,z),(2.16*s,8.55,z),2.62,CHROME,n=12,r2=2.25)
            P([(1.55*s,8.55+4.32*cos(t*tau/20),z+4.32*sin(t*tau/20))
               for t in range(20)],.27,CHROME,n=5,closed=True)
        lod(0)
        for s in BOTH:
            for j in range(5):
                t=j*tau/5
                y,v=8.55+3*cos(t),z+3*sin(t)
                R((s*1.6,y,v),(s*2.05,y,v),.38,CHROME,n=6)
        for i in range(32):
            t=i*tau/32
            for s in BOTH:
                P([(s*1.77*sin(a),8.55+(5.79+1.77*cos(a))*cos(t+a*.057),
                    z+(5.79+1.77*cos(a))*sin(t+a*.057)) for a in (0,.46,.98)],
                  .078,'343332',n=4)
        lod(2)
    B(0,8.96,0,14.2,2.15,29,YEL,'metal',.8)
    B(0,11.04,-2,12.8,.59,25,RUBBER,'fabric',.2)
    for s in BOTH:
        B(s*6.8,10,-1,.58,.68,25.3,CHROME,'metal',.23)
        R((s*4,1.4,7.5),(s*4,1.4,10),.63,RUBBER,n=8)
        P([(s*4,9,3),(s*4,2,7),(s*4,1.5,9)],.55,IRON)
    # Form the central body and saddle as individually sampled sections.
    def shell(sections,c,mat='metal',n=24):
        rows=[]
        for y,w,z,d in sections:
            rows.append([(w*cos(t*tau/n),y,z+d*sin(t*tau/n)) for t in range(n)])
        for low,high in zip(rows,rows[1:]):
            for i in range(n):
                k.face([low[i-1],high[i-1],high[i],low[i]],c,mat)
        k.face(rows[0],c,mat)
        k.face(rows[-1][::-1],c,mat)
    shell([(10,6,10,9),(14,7.8,15,15),(21,8,15,15.8),
           (25,7.2,14.8,14),(27,6.76,15,12.5)],YEL)
    shell([(26.6,7,14,14.8),(27.6,8.1,14,15),(30.6,7.91,14,14.95),
           (31.44,7.45,14,14),(31.94,5,14,11)],LEATHER,'fabric')
    for s in BOTH:
        # Sculpted side cover. Seat edge and vent slots follow the shell
        # instead of disappearing inside its outer surface.
        k.ball(s*6.7,18.41,16.65,4.1,6.64,13.57,'ebae28','metal',24)
        def fair(t):
            return (s*8.51,18.41+5.95*cos(t),16.65+12.15*sin(t))
        P([fair(j*tau/42) for j in range(42)],.21,'69472c','metal',6,True)
        P([(s*8.66,21.4,6.8),(s*10.61,21.1,15),(s*10.35,20.76,22),
           (s*8.8,20,28.2)],.24,CHROME,'metal',7)
        for i in range(5):
            a=(i-2)*1.77
            B(s*(10.77-.0104*a*a),16.8,16.65+a,.47,3.1,.68,'513c29','metal',.19)
        P([(s*5.3,10,3),(s*6,2.2,7),(s*7.1,1.4,10)],.54,IRON)
        B(s*6.82,1,9,2.3,.61,4.1,RUBBER,'metal',.23)
        P([(s*2.8+.67*cos(t*.66),9+t*.117,-17.8+1.6*t/52+.7*sin(t*.66))
           for t in range(53)],.16,CHROME,n=5)
        for j in range(12):
            t=j*tau/12
            for z in (-19,19):
                R((s*1.8,8.55+3.18*cos(t),z+3.18*sin(t)),(s*1.9,8.55+4.3*cos(t),z+4.3*sin(t)),.26,CHROME,n=5)
        P([(s*7.5,25,23),(s*9,29,25),(s*8,31,30),(s*6,31,31.5),
           (0,31,32)],.47,CHROME)
    # Flared apron and folded perimeter trim.
    def shield(y,u):
        width=7.25+1.42*sin((y-10)*pi/23)
        return width*u,y,-16.7+2.33*u*u+.024*(y-20)**2
    levels=(9,11,13,17,22,27,30,32)
    for i in range(-6,6):
        for p,q in zip(levels,levels[1:]):
            row=[shield(j,u/6) for j,u in ((p,i),(q,i),(q,i+1),(p,i+1))]
            k.face(row,LIGHT,'metal')
            k.face([(x,y,z+.42) for x,y,z in row[::-1]],YEL,'metal')
    for s in BOTH:
        P([shield(y,s) for y in levels],.4,CHROME)
    P([shield(32,i/6) for i in range(-6,7)],.4,CHROME)
    R((0,11,-18),(0,34,-15),2.15,YEL,n=12)
    # Round front fender swept across the top of the tyre.
    def mudguard(t,u):
        a,r=t*2.29-.4,9.36-.92*u*u
        return 3.66*u,8.55+r*cos(a),-19-r*sin(a)
    for j in range(14):
        for i in range(-3,3):
            p=[mudguard(t/14,u/3) for t,u in ((j,i),(j+1,i),(j+1,i+1),(j,i+1))]
            k.face(p[::-1],LIGHT,'metal')
            k.face([(x,y-.19,z) for x,y,z in p],YEL,'metal')
    for s in BOTH:
        P([mudguard(t/14,s) for t in range(15)],.26,YEL)
    for s in BOTH:
        P([(s*7.62,13.6,8),(s*8.12,16.7,6),(s*8.21,20,8),(s*8.18,21,18),
           (s*7.4,20,24),(s*6.4,15,25)],.25,'795d26','metal',5)
        P([(s*7.8,13.3,9),(s*8.21,13.8,17),(s*7,14.9,24)],.16,CHROME)
        R((s*2.16,8.55,-19),(s*2.6,8.55,-19),1.42,IRON,n=10)
        for j in range(6):B(s*8.11,15.3+j*.7,16.5, .24,.34,5.4,'504833','metal')
    B(0,14,-17.66,4,17,2.22,YEL,'metal',.89)
    k.ball(0,34,-16,7.53,3.45,4.7,YEL,'metal',16)
    R((0,34,-18),(0,34,-21),3.95,CHROME,n=18,r2=3.54)
    R((0,34,-21),(0,34,-21.45),3.01,'e9e3bf','lightWarm',20,2.8)
    R((-12,34,-16),(12,34,-16),.85,CHROME)
    for s in BOTH:
        R((s*10,34,-16),(s*14.5,34,-15),1.1,RUBBER,n=10)
        P([(s*8,34,-16),(s*8,39,-16),(s*10,41,-16)],.33,CHROME)
        k.ball(s*10,42,-16,2.9,2.3,.74,IRON,'metal',12)
        k.ball(s*10,42,-15.61,2.57,2,.46,SKY,'metal',12)
        for y,x,z in ((29,6.7,-16.6),(19,6.18,28.88)):
            B(s*x,y,z,3.2,2,1.5,'e27c17','bottle',.56)
    B(0,17,30.66,6.1,3.25,1.7,'a72b25','bottle',.6)
    B(0,12.68,31.14,8.1,3.5,.65,WHITE,'metal',.21)
    lod(1)
    k.sign('MH 02',0,15.21,31.6,7.63,1.48,WHITE,INK)
    k.sign('GD 108',0,13.68,31.6,7.63,1.48,WHITE,INK)
    B(0,19,-19.18,10.4,2.1,.47,WHITE,'metal',.15)
    k.sign('MH 02 GD 108',0,20,-19.52,10,1.97,WHITE,INK,pi)
    for s in BOTH:
        P([(s*9,34,-17),(s*11,34,-18.5),(s*14,34,-18.1)],.24,CHROME)
        for i in range(5):
            z=12.5+i*1.95
            B(s*(11.18-.012*(z-17)**2),16.3,z,.28,3.61,.76,'8b612d','metal',.12)
        for t in range(3): B(s*(2+t*1.57),11.6,-4,.36,.16,19,'454241','metal')
    P([(8*cos(t*tau/32),29,14+15*sin(t*tau/32)) for t in range(32)],.17,
      'c9ab77','fabric',5,True)
    for j in range(36):
        t=j*tau/36
        P([(8.1*cos(t+a),28.3,14+15.06*sin(t+a)) for a in (0,.095)],.079,CREAM,'fabric',4)
    R((-2.7,8.55,-19),(-2.7,10.6,-14.77),.98,'adad9f')
    R((-2.7,10.6,-14.77),(-2.7,17.9,-16),.58,IRON)
    P([(-2.7+.9*cos(t*pi/4),10.62+.136*t,-14.77+.85*sin(t*pi/4)-.023*t)
       for t in range(52)],.16,CHROME,n=5)
    R((-3,8.55,19),(-3,10,8),1.41,IRON)
    R((4,8.4,11),(4,8.4,28),1.36,IRON,n=10,r2=1)
    R((4,8.4,28),(4,8.4,30),.78,CHROME)
    R((4,8.4,30),(4,8.4,30.1),.51,INK)


def _pot(k,x,y,z,seed):
    rng=Random(seed)
    k.rod((x,y,z),(x,y+9,z),4.5,'aa5639','stone',12,6.12)
    k.rod((x,y+8.2,z),(x,y+9.66,z),6.4,'cf8256','stone',12)
    k.rod((x,y+9.66,z),(x,y+9.89,z),5.67,'583b2c','soil',12)
    for i in range(14):
        a=tau*i/14
        reach=rng.uniform(3,11)
        h=rng.uniform(9,18)-reach*.42
        c=rng.choice(('6c923e','3a7048','85a354','416343','5f8c43'))
        def leaf(t,s):
            v=reach*t
            return (x+v*cos(a)-s*sin(a),y+9+h*t+4*sin(pi*t)-abs(s)*.41,
                    z+v*sin(a)+s*cos(a))
        row=[(0,.09),(.41,1.46),(.78,1.26),(1,.02)]
        for (j,u),(l,v) in zip(row,row[1:]):
            for s in BOTH:
                p=[leaf(j,0),leaf(j,s*u),leaf(l,s*v),leaf(l,0)]
                k.face(p[::s],c,'leaf')


def _chair(k,x,y,z,c,d=1):
    """Armchair with inset, pierced back, raised side arms and splayed feet."""
    B=k.box
    for s in BOTH:
        u=x+s*7.15
        for t in BOTH:
            k.rod((u+s*.75,y,z+t*6.66),(u,y+14,z+t*5.68),1,c,n=4,r2=1.4)
        B(u,y+13,z+5*d,1.46,7,1.78,c,'metal')
        B(u,y+19,z,1.64,1.4,14,c,'metal')
    B(x,y+12,z,15.7,2.4,13.66,c,'metal')
    B(x,y+15,z-d*6.33,15.9,2.2,1.85,c,'metal')
    B(x,y+26,z-d*7.86,15.9,2.67,2,c,'metal')
    for t in (-7,-4.2,-1.4,1.4,4.2,7):
        k.rod((x+t,y+13,z-d*6.2),(x+t,y+27,z-d*7.86),1.19,c,n=4)


def _fan(k,x,y,z):
    k.rod((x,y-17,z),(x,y,z),.61,INK)
    k.rod((x,y-5,z),(x,y,z),1.7,CREAM,n=12,r2=4.1)
    k.rod((x,y-18,z),(x,y-15,z),5,'8b6345',n=16,r2=5.7)
    k.rod((x,y-20,z),(x,y-18,z),3.46,CREAM,n=12,r2=5.1)
    for t in (0,tau/3,2*tau/3):
        def p(d,v):
            return (x+d*cos(t)-v*sin(t),y-16+.15*v,z+d*sin(t)+v*cos(t))
        k.face([p(4,1.5),p(29,3),p(31,2),p(31,-2.5),p(30,-3.5),p(4,-1.5)],WOOD,'metal')
        k.face([p(4,1.5),p(29,3),p(31,2),p(31,-2.5),p(30,-3.5),p(4,-1.5)][::-1],WOOD,'metal')


def _sconce(k,x,y,z):
    k.box(x,y-3,z+.6,3.45,6,1.34,IRON,'metal')
    k.path([(x,y+1,z),(x,y+5,z+1),(x,y+5.7,z+4.6),(x,y+4,z+5)],.59,IRON)
    for h,r,t,d,c,m in [(-5,.86,2.68,2,IRON,'metal'),(-3,2.5,3.24,6,'ffdb9d','lightWarm'),
                         (3,3.86,.86,2,IRON,'metal')]:
        k.rod((x,y+h,z+5),(x,y+h+d,z+5),r,c,m,6,t)
    for i in range(6):
        a=tau*i/6
        k.rod((x+2.43*cos(a),y-3,z+5+2.43*sin(a)),
              (x+3.23*cos(a),y+3,z+5+3.23*sin(a)),.26,IRON,n=4)


def _office(k):
    B=k.box
    def lod(n):
        k.part('office',n)
        k.frame(700,1106,pi)
    wall,navy,base='ded4c7','3b4f67','384757'
    lod(3)
    B(0,0,-78,348,19,104,base)
    B(0,19,-78,348,1,104,MARBLE,'tile')
    B(0,20,-128,348,99,4,'ead9c3')
    # Recessed wall returns flank the two raised planting beds.
    for s in BOTH:
        B(s*171,20,-78,6,96,104,wall)
        B(s*124,20,-41,98,96,6,'d7c9bd')
        B(s*81,1,-23,12,116,41,navy)
        B(s*169,1,-30,9,116,21,navy)
        B(s*124,0,-21,82,16,34,base)
        B(s*124,16,-21,82,1.5,34,wall,'stone',.37)
    # Glazing and entrance are clear openings through the masonry.
    for a,b,y,t in [(-76,-58,20,113),(-58,-2,20,40),(-58,-2,85,113),
                    (-2,10,20,113),(10,44,87,113),(44,76,20,113)]:
        B((a+b)*.5,y,-31,b-a,t-y,6,wall)
    for x,w in [(-33,86),(60,32)]:
        B(x,0,-14,w,19,24,base)
        B(x,19,-14,w,1,24,MARBLE,'tile')
        B(x,20,-27.6,w,4.3,1,base)
    for z,h,d in [(15,6,12),(3,11,12),(-9,16,12),(-20.5,19,11)]:
        B(27,0,z,34,h-.38,d,base if z<10 else 'ad5744')
        B(27,h-.52,z+.29,34.2,.84,d+.7,MARBLE if z<10 else 'cf7356','stone',.21)
    B(0,113,-67,351,6,133,wall)
    B(0,111,-66,180,2,144,'efe4cd')
    B(0,117,-67,353,8,136,OCHRE)
    B(0,114,2,180,11,10,OCHRE)
    B(0,123,-66,355,17,138,navy)
    B(0,123,4,182,17,10,navy)
    B(0,140,-65,357,1.5,138,'586873','stone')
    lod(2)
    B(0,119.4,8,181,1,2,'d39633')
    B(0,139,8.9,183,2.3,2.26,'698393')
    B(0,140,-65,359,.63,140,'697989','metal')
    for s in BOTH:
        B(s*81,1,-23,12.6,4.5,41.6,base)
        B(s*81,106,-22,12.6,5.1,42.6,'405976')
        for j in range(-2,3):
            B(s*124+14*j,18,-37,3,74,4,'c6bcb1',bevel=.4)
        _sconce(k,s*124,76,-36)
        x=s*173
        k.path([(x,118,-110),(x+s*4,112,-110),(x+s*4,10,-110),
                (x+s*6,6,-110),(x+s*6,4,-110)],1.42,'9fadae')
    for x in (-54,-27,0,27,54):
        k.rod((x,110.55,-9),(x,111.2,-9),2.21,IRON)
        k.rod((x,110.36,-9),(x,110.57,-9),1.76,'ffefce','lightWarm')
    # Blue lettering on a two-tone amber enamel board.
    B(-2,89,-25,119,23.8,4,'433128','metal',.54)
    B(-2,90,-22.85,117,21.8,.62,'ebae37','metal',.21)
    k.sign('GOKULDHAM CO.OP.HSG.SOCIETY',-2,105.7,-22.39,115,11.54,'f4bf4e','193e69')
    k.sign('O F F I C E',-2,95.1,-22.39,115,9.65,'ecad34','9b2f23')
    for x in (8,46):
        B(x,20,-28,4,67,7,DARK)
        B(x+(2 if x<20 else -2),20,-28,1.2,67,6,WHITE)
    B(27,86,-28,42,1.91,6,DARK)
    for x in (-58,-2):B(x,38,-29,3,49,7,DARK)
    for y in (38,84):B(-30,y,-29,59,3,7,DARK)
    for x in (-43,-17):
        t=-31.5 if x<-30 else -30
        B(x,41,t,25.86,43,.43,'9cb8b9','glass')
        for s in BOTH:
            B(x+12.38*s,41,t,1.36,43,1.73,WHITE,'metal')
            B(x,62+20.58*s,t,26,1.45,1.73,WHITE,'metal')
    B(-30,40,-25,55,1.25,7,WHITE,'stone',.22)
    lod(1)
    for x in (-43,-17):
        for s in BOTH:
            for r in (3.51,11):
                B(x+s*r,41,-25,.65,43,.77,INK,'metal')
            for y in (46,78):B(x,y,-25,25.9,.7,.79,INK,'metal')
            B(x+s*8.4,62,-25,8,.65,.79,INK,'metal')
        k.path([(x,67,-25),(x+4,62,-25),(x,57,-25),(x-4,62,-25)],.49,INK,n=5,closed=True)
        for j in range(4):
            v=lambda a:(x+3*cos(a*pi/2),62+4*sin(a*pi/2),-25)
            k.face([(x,62,-25),v(j),v(j+1)],('bd8b42','477169')[j%2],'metal')
    for i in range(-19,20):B(i*9,1.04,27,8.89,.24,12,'e2ab45','paving')
    for i in range(-9,10): B(18*i,20,-78,.22,.05,100,'bfb8b0','tile')
    for z in range(-18,-125,-18):B(0,20,z,335 if z<-38 else 150,.06,.22,'bfb8b0','tile')
    B(27,20.05,-21,27,.27,11,'87553b','fabric')
    B(-.6,54,-24,3,5,2,WHITE,'metal',.32)
    k.rod((-.6,56.5,-23),(-.6,56.5,-22.4),.82,RED)
    for x in (10,44):
        for y in (24,53,79):B(x,y,-30,1,.5,4,BRASS,'brass')
    for s in BOTH:
        for i in range(-1,2):_pot(k,s*124+21*i,17.5,-21,18*i+31*s)
    lod(0)
    for i in range(35):
        y=85.9-2.15*abs(sin(pi*i/17))
        B(i+10,y,-24,1.05,.92,1,'e8bb71','wood')
        for j in range(1,4+i%3):
            k.rod((10+i,y-.69*j,-24),(10+i,y-.69*j+.68,-24),
                  .34,RED if j==3 else 'e6b25d','wood',5,.22)
    for i in range(4):
        B(27,20.34,-24+i*2,26,.08,.25,'4c3128','fabric')
    for x in (-59,55):
        for y in (90,111):k.rod((x,y,-22.4),(x,y,-22.1),.42,CHROME,n=6)


def _door(k):
    # Absolute hinge for the engine's door controller. Do not centre this mesh.
    k.part('officeDoor',2)
    B=k.box
    B(673,20,1136,33.9,66.7,2.18,'95592e','wood',.42)
    for j in range(7):
        B(658.45+4.85*j,20.3,1134.82,4.74,66,.31,
          ('b27742','af7041','b98046')[j%3],'wood',.11)
    for s in BOTH:
        z=1136+s*1.38
        for x in (658.26,687.74): B(x,20.5,z,3.8,65,.52,'a06334','wood',.18)
        for y in (22.2,49,81.3): B(673,y,z,26,3.65,.58,'a76a3d','wood',.18)
        B(685,51,z+s*.5,2.45,7.2,.75,'593e31','metal',.24)
        k.path([(685,56,z),(685,56,z+s*2.4),(680,56,z+s*2.4)],.63,BRASS,'brass')
        k.rod((685,53,z),(685,53,z+s*1.5),.68,BRASS,'brass')
    for y in (24,54,78):k.rod((656.55,y,1136),(656.55,y+5,1136),.84,BRASS,'brass')
    B(685,46,1133.54,8.5,1.84,1.41,'523b30','metal')
    k.rod((681,47,1132.6),(689.6,47,1132.6),.52,BRASS,'brass')


def _pinboard(k,x,y,z,w,h):
    B=k.box
    B(x,y,z,w,h,2.4,CREAM,'wood',.34)
    B(x,y+1.76,z+1.3,w-3.5,h-3.5,1.1,'3f6968','fabric')
    for i in range(-2,3):
        u=x+i*w*.17
        v=y+h*(.26+.11*(i%2))
        B(u,v,z+2,w*.138,h*.48,.33,'fbc768' if i==-1 else WHITE,'tile')
        k.rod((u,v+h*.45,z+2.1),(u,v+h*.45,z+2.62),.62,RED)
        for j in range(5):
            B(u,v+h*(.38-.06*j),z+2.26,w*(.09 if j==0 else .117),.32,.22,'978779','tile')


def _records(k):
    def lod(n):
        k.part('office',n)
        k.frame(700,1106,pi)
    B=k.box
    lod(1)
    _fan(k,0,111,-86)
    B(0,20,-97,75,23,24,'794532','wood',.45)
    B(0,43,-97,79,3,28,'b57b50','wood',.68)
    B(0,23,-84.8,68,16,.6,'95593f','wood')
    B(0,46,-86,20,5,2,'422b28','wood',.26)
    k.sign('OFFICE',0,48.6,-84.75,16,4,'422b28','ffce77')
    _chair(k,0,20,-117,'473f3a')
    for s in BOTH:
        for i in range(2):_chair(k,s*(68+i*23),20,-65,'344c63',-1)
        x=91*s
        for i in BOTH:B(x+i*28,20,-113,2.2,73,19,WOOD,'wood')
        B(x,20,-122,58,73,2,WOOD,'wood')
        for j in range(4):
            B(x,22+22*j,-112,58,2.27,21,WOOD,'wood')
            if j==3:break
            for i in range(-4,5):
                u=x+i*5.8
                h=16+(i+j)%3
                c=('307088','8e4131','357169','c49b6e','ebe8d5')[(i+5+j)%5]
                B(u,24.27+22*j,-110,5.35,h,13,c,'fabric')
                B(u,33+22*j,-103.38,3.87,4,.32,WHITE,'tile')
    for j in range(4):
        B(-121,20+17*j,-89,24,17,30,'8c9c98','metal')
        B(-108,21+17*j,-89,2,14,26,'9facac','metal')
        B(-106,28+17*j,-89,2,2,7,INK,'metal')
    _pinboard(k,0,56,-124,79,40)
    B(-17,46,-99,20,13,1.74,INK,'metal',.58)
    B(-17,46,-104,20,.8,12,INK,'metal')
    B(-17,47,-99.91,18,10,.32,'508090','glass')
    for j in range(4):B(18,46+j,-97,20,1,13,WHITE if j%2 else BLUE,'tile')
    B(0,46,-97,16,.8,11,WHITE,'tile')
    k.rod((-28,46,-93),(-28,51,-93),2.37,'247d71')
    for i in range(-1,2):k.rod((-28+i,49,-93),(-28+1.5*i,55+i,-93),.35,BLUE)
    lod(0)
    for i in range(5):B(0,46.85,-93-i*1.82,13,.067,.19,INK,'tile')
    for i in range(4):
        for j in range(13):B(-24+j*1.14,46.81,-107+i*1.27,1,.16,.99,'617070','metal')
    for s in BOTH:
        x=s*122
        B(x,110,-89,36,3,5,WHITE,'metal')
        k.rod((x-15,109,-89),(x+15,109,-89),1,'fff8ec','lightBlue')


def _south(k,name,n):
    k.part(name,n)
    k.frame(1160,1106,pi)


def _gallery(k):
    B=k.box
    def lod(n):_south(k,'gallery',n)
    lod(3)
    B(0,0,-33,356.4,11,190,'a67a5c')
    B(0,11,-33,356.4,1,190,'eddaae','tile')
    B(0,1,65,310.2,4.4,6,'b46335')
    B(0,5.4,65,310.2,.6,6.3,'edb561','stone',.17)
    B(0,12,-58,356.4,88,5,JADE)
    B(0,12,-128,356.4,88,4,DARK)
    for s in BOTH:B(s*175.56,12,-37,5.28,88,182,JADE)
    B(0,89,51,356.4,8,11,OCHRE)
    B(0,96,60,356.4,4,15,DARK)
    for x in (-165,-44,44,165):
        B(x,1,56,18.48,99,15,'3e6572',bevel=.53)
        B(x,1,56,19.8,14,16,'9d443a')
        B(x,1,56,22.44,5,17,'873934')
    lod(2)
    B(0,12,-55,356.4,5,2,INK)
    B(0,12,61,356.4,.32,2,'ebac4e','tile')
    for s in BOTH:B(s*172,12,-1,5,5,110,INK)
    for x in (-82,82):
        k.rod((x,94,2),(x,98,2),5,'fff5bd','lightWarm',12,8)
        k.rod((x,98,2),(x,100,2),9,WOOD,'wood',12)
        B(x,87,55,143,2.1,2.9,'d28e2f')
        # Shallow architrave projects over each opening of the ground loggia.
        for i in range(24):
            a=i*pi/24;b=(i+1)*pi/24
            def rim(t,d,z):return (x+(71+d)*cos(t),65+(21+d)*sin(t),z)
            k.face([rim(a,0,65),rim(b,0,65),rim(b,4,65),rim(a,4,65)],CREAM)
            k.face([rim(a,0,49),rim(b,0,49),rim(b,0,65),rim(a,0,65)],'a58961')
            k.face([rim(a,4,63),rim(b,4,63),(x+75*cos(b),94,63),(x+75*cos(a),94,63)],JADE)
        B(x,83,65.4,10,11,5,'e6b16d',bevel=.82)
    for x in (-165,-44,44,165):
        B(x,92,56,20,4,16,'354e60')
        B(x,15,56,20,1.51,16.3,'cfb18e','stone')
    colors=('d79080','e9c478','8ec1b9','ab909b')
    for j in range(10):
        for i in range(-4,5):
            x,z=i*39.6,60-j*11
            for s in BOTH:
                p=[(x,12.1,z),(x+19.8*s,12.1,z-5),(x+19.8*s,12.1,z-16),(x,12.1,z-11)]
                k.face(p[::s],colors[j%4],'tile')
    for x,y,w,h in [(-85.8,38,76.56,47),(85.8,33,129.36,53)]:
        B(x,y,-54,w,h,2,WHITE,'wood',.26)
        B(x,y+1,-52.7,w-2,h-2,1,'292930','stone')
        B(x,y-.57,-51,w,1.62,6.1,'d8c9b3','wood',.23)
    bg,fg='292930','fff9e9'
    def chalk(txt,x,y,w,h):
        k.sign(txt,x,y,-51.96,w,h,bg,fg)
    chalk('सोसायटी के नियम',-85.8,79.2,57,8.72)
    B(-85.8,74.65,-51.87,73,.29,.32,fg,'tile')
    for j,t in enumerate(('परिसर स्वच्छ रखें।','कचरा डिब्बे में डालें।','पानी व्यर्थ न बहाएँ।',
                          'गाड़ी सही जगह लगाएँ।','शांति बनाए रखें।')):
        chalk(t,-84.1,70.6-j*6.62,59,6.51)
        B(-117,70.33-j*6.62,-51.85,1,.99,.52,fg,'tile')
    chalk('सुविचार',85.8,76.52,45,13.66)
    chalk('दिनांक',134,75,19,7.4)
    chalk('मिलकर चलें, मिलकर बढ़ें।',85.8,55.21,112,12.84)
    for x in (56,115):
        for j in range(4):
            u=3.8*cos(j*pi/4)
            v=3.8*sin(j*pi/4)
            k.rod((x-u,75-v,-52),(x+u,75+v,-52),.45,fg,'tile',4)
    lod(1)
    B(135,34,-50,9,2.52,3,WOOD,'wood',.27)
    B(135,34,-50,9,.55,3,'504345','fabric')
    for i in range(3):
        k.rod((108+i*4.6,34.4,-49),(112+i*4.6,34.4,-49),.45,
              (WHITE,'ffc198','ffde7b')[i],'tile')
    for x in (-150,-127,150,127):_chair(k,x,12,-15,'363a3f')
    palette=('ce795e','f1b948','9ebcb2','763e43','d38d9a','e3b957','9e8caa','d8acaf')
    for i in range(108):
        for j in range(4):
            x,y=-178.2+3.3*i,1+2.74*j
            c=palette[(i//4+i//28)%8]
            k.face([(x,y,62.22),(x+3.18,y,62.22),(x+3.18,y+2.61,62.22),(x,y+2.61,62.22)],c,'tile')


def _scrolls(k,a,b,y0,y1,z,n):
    """Forged double volute with a central flat and rolled top handrail."""
    def point(t,d,h):
        return (a+(b-a)*t+d,y0+(y1-y0)*t+h+d*(y1-y0)/(b-a),z)
    for h in (1.5,33):
        k.rod(point(0,0,h),point(1,0,h),.85 if h>2 else .61,INK,n=6)
    for i in range(n+1):
        if i%4==0 or i==n:k.rod(point(i/n,0,.2),point(i/n,0,33),.76,INK,n=5)
    for i in range(n):
        t=(i+.5)/n
        def arc(j):
            q=j/12
            r=.77+4.1*q
            return r*cos(1.23+6.29*q),r*sin(1.23+6.29*q)
        pts=[arc(j) for j in range(13)]
        k.path([point(t,d,7.8+h) for d,h in pts]+
               [point(t,-d,25.2-h) for d,h in pts[::-1]],.42,INK,n=4)
        for s in BOTH:
            k.rod(point(t,s*1.55,16.5+s*13.97),
                  point(t,s*1.55,16.5+s*16.5),.53,INK,n=4)


def _veranda(k):
    def lod(n):_south(k,'club',n)
    B=k.box
    lod(3)
    # The open edge of the veranda is notched around the stair head.
    B(7.26,100,-30,341.88,6,196,'f5e0c4','tile')
    B(-170.94,100,-55,14.52,6,146,'f5e0c4','tile')
    B(0,100,63,356.4,6,15,DARK)
    B(0,106,-128,356.4,94,4,'e9b397')
    for s in BOTH:
        B(s*175.56,106,-65,5.28,94,130,'f3ba97')
        x=111*s
        center=110.88 if s==1 else -89.76
        for a,b in ((x-67.32,center-28.5),(center+28.5,x+67.32)):
            B((a+b)/2,106,-2,b-a,94,4,JADE)
        B(center,106,-2,57,21,4,JADE)
        B(center,174,-2,57,26,4,JADE)
        B(x,106,1,134.64,4,2,DARK)
    B(0,176,-2,87.4,24,4,JADE)
    B(0,175,1,94.8,5,6,WOOD,'wood',.42)
    # Projecting blue upper entrance wraps the veranda's central door.
    for x in (-165,-44,44,165):B(x,106,56,12,94,15,'306582',bevel=.53)
    for x in (-44,44):
        B(x,103,68,15,110,17,'3b799c',bevel=.45)
        for y in (106,158,206):B(x,y,68,17,4,19,CREAM,bevel=.5)
    B(0,190,65,100,25,23,'477f9d')
    B(0,214,65,106,5,30,WHITE,bevel=.5)
    B(0,210,66,104,3,26,OCHRE)
    B(0,100,73,105,7,13,WHITE,bevel=.48)
    for i in range(32):
        def arch(j,d,z):
            a=j*pi/32
            return ((36+d)*cos(a),161+(26+d)*sin(a),z)
        k.face([arch(i,0,78),arch(i+1,0,78),arch(i+1,4,78),arch(i,4,78)],WHITE)
        k.face([arch(i,0,78),arch(i,0,49),arch(i+1,0,49),arch(i+1,0,78)],'dcc49f')
        k.face([arch(i,4,76),arch(i+1,4,76),(40*cos((i+1)*pi/32),193,76),(40*cos(i*pi/32),193,76)],'376888')
    B(175.56,106,31,5.28,94,62,'e89c9c')
    B(0,187,57,356.4,11,15,OCHRE)
    B(0,197,60,356.4,3,17,DARK)
    B(0,200,-30,359.04,7,201,BLUE)
    B(0,207,65,357.72,13,9,'658d9a')
    B(0,220,65,360.36,2,10,CREAM,'stone',.36)
    for x in (-173,173):B(x,207,-32,10.56,13,188,BLUE)
    B(0,207,-127,357.72,13,6,BLUE)
    lod(2)
    B(0,197,67,357,2,3,'336171')
    B(0,189,64,356,1.7,3,'e4a436')
    B(0,105,65,356.2,1.45,12,'efdfc5','stone',.31)
    B(0,202,70,358,1.44,3,'9ab7b8')
    B(0,206.7,-36,339,.81,177,'bcae97','stone')
    for x in (-165,-44,44,165):
        for h in (106,185):B(x,h,56,20,3.7,16,'275368')
    for x in (-89.76,110.88):
        B(x,125,2,63.36,2,7,CREAM,'stone',.26)
        for i in range(-1,2):
            for j in range(-1,2):
                u,v=x+18.7*i,150.5+15.43*j
                B(u,v-7.66,-1,18.6,15.31,2.78,'cce1dc','glass')
                for a in range(8):
                    t=a*pi/4
                    def p(r,ang):return (u+8.77*r*cos(ang),v+7.21*r*sin(ang),.65)
                    k.face([p(.27,t),p(.86,t-.316),p(1,t),p(.86,t+.316)],
                           '306c67' if a%2 else '46647c','tile')
                k.rod((u,v,.68),(u,v,1.1),2.61,'e8bd64','tile',8)
        for i in (-1.5,-.5,.5,1.5):
            B(x+18.7*i,126,-1,1.55,49,5,WHITE,'stone')
            B(x,150.5+15.43*i-.7,-1,58,1.45,5,WHITE,'stone')
    for s in BOTH:
        _sconce(k,s*62,181,0)
        B(s*46,106,0,6.61,73,12,WOOD,'wood')
        B(s*43.5,106,-16,4,69,30,'955132','wood')
        B(s*43.5,115,-16,4.8,51,23,'ab744a','wood',.53)
        B(s*41,136,-27,2,5,1.4,BRASS,'brass')
    lod(1)
    for s in BOTH:
        _scrolls(k,s*10,s*155,106,106,62,11)
        x=179*s
        k.path([(x,214,-103),(x+s*3,202,-103),(x+s*3,12,-103),
                (x+s*4,5,-104),(x+s*5,4,-110)],1.52,'98a8a7')
        for h in range(12,202,41):B(x+s*2,h,-103,6,1.4,4,'76787b','metal')
    # Off-white joints throughout the veranda and a dado inside the meeting room.
    for i in range(-9,10):
        B(i*17.76,106,-30,.22,.08,188,'b59978','tile')
    for z in range(-116,64,18):B(4,106,z,334,.081,.22,'b59978','tile')


def _games(k):
    def lod(n):_south(k,'hall',n)
    B=k.box
    lod(2)
    B(0,106,-124,155.76,94,2,'efbd52')
    for r,z,c,m in [(37,-122,WHITE,'stone'),(34,-121,'3977a3','tile'),(31,-120,SKY,'glass')]:
        k.rod((0,154,z-1),(0,154,z),r,c,m,48)
    for i in range(-2,3):
        h=2*sqrt(31**2-(11*i)**2)
        B(i*11,154-h/2,-119,1.3,h,1,WHITE,'metal')
        B(0,154+i*11,-119,h,1.3,1,WHITE,'metal')
    for s in BOTH:
        B(s*63.36,128,-122,19.8,55,2,CREAM)
        for j in range(-2,3):
            for i in BOTH:
                k.rod((s*63.36-8,155+10*j-i*5,-120.7),
                      (s*63.36+8,155+10*j+i*5,-120.7),.43,'c59154','wood',4)
    lod(1)
    _fan(k,0,200,-55)
    for s in BOTH:
        for j in range(5):_chair(k,s*(34+25*j),106,-102,CREAM if j==2 else RED)
        for j in range(4):_chair(k,s*(62+27*j),106,-18,RED if j%2 else CREAM,-1)
        _pinboard(k,s*121.44,139,-123.5,67,40)
        for z in (-24,-92):
            B(s*103,197.8,z,43,2.2,6,WHITE,'metal')
            for d in BOTH:
                k.rod((s*103-20,197,z+d*1.45),(s*103+20,197,z+d*1.45),
                      .72,'fff6df','lightWarm')
    # Carrom board and turned hardwood frame.
    for s in BOTH:
        for d in BOTH:
            x,z=68.64+s*17,-53+d*15
            k.rod((x,106,z),(x,126,z),1.52,WOOD,'wood',8,2.32)
            k.rod((x,121,z),(x,123,z),2.62,'915536','wood')
    x,z=68.64,-53
    B(x,127,z,44,4,41,WOOD,'wood',.53)
    B(x,131,z,39,.61,36,'e8c080','wood')
    for s in BOTH:
        B(x+s*20.51,130,z,2.7,2.26,41,WOOD,'wood',.26)
        B(x,130,z+s*19.11,39,2.26,2.7,WOOD,'wood',.26)
        for d in BOTH:k.rod((x+16*s,131.61,z+15*d),(x+16*s,131.8,z+15*d),1.65,INK)
    B(-153,106,-64,31,20,53,WOOD,'wood')
    B(-153,126,-64,33,2,54,'cf9361','wood')
    for j in range(3):
        for i in range(4):
            B(-157,128+18*j,-83+i*13,17,17.88,12.87,'9b573b','wood')
            B(-148.4,129+18*j,-83+i*13,1,15,11,'734734','wood')
            B(-147.6,135+18*j,-83+i*13,1,1.88,4,BRASS,'brass')
    lod(0)
    for s in BOTH:
        for d in BOTH:
            B(x,131.65,z+s*12+d*.62,22,.1,.18,INK,'wood')
            B(x+s*12+d*.62,131.65,z,.18,.1,22,INK,'wood')
            k.rod((x+12*s,131.65,z+12*d),(x+12*s,131.89,z+12*d),1.21,RED,'wood')
    for i in range(8):
        t=i*pi/4
        p=(x+3.2*cos(t),z+3.2*sin(t))
        k.rod((p[0],131.72,p[1]),(p[0],132.43,p[1]),1.1,WHITE if i%2 else INK,'wood',10)
    k.rod((x,131.71,z),(x,132.41,z),1.15,RED,'wood',10)
    k.path([(x+5.77*cos(t*tau/28),131.74,z+5.77*sin(t*tau/28))
            for t in range(28)],.124,INK,'wood',4,True)
    for i in range(4):_chair(k,-119,106+i*2.6,-65,CREAM)


def _stairs(k):
    B=k.box
    k.part('clubStair',3)
    B(1508.48,1,1045.125,7.92,210,117.75,'ede2cd')
    for z in (989,1101):
        B(1504,9,z,2,200,6,'d6ae77',bevel=.38)
    for y in (13,101,204):B(1504,y,1045,2,5,117,'769ba4')
    for y in (125,165):
        B(1504,y,1045,1.8,33,71,'769ba4')
        for i in range(10):
            B(1502,y+2+i*3,1045,3,1.75,67,'f5dfc0',bevel=.21)
    # Lime pilasters, horizontal coping and projecting dripline on the
    # otherwise bare outside return of the stair mural wall.
    for z in (989,1045,1101):
        B(1513.8,11,z,4.8,198,5.1,'e7d2a7',bevel=.48)
        for y in (18,104,201):B(1514.1,y,z,6.5,4.2,7.5,CREAM,bevel=.36)
    for z in (1017,1073):
        for y in (22,116):
            B(1512.6,y,z,1.2,78,46,'97b4b5')
            for v in (-21,21):B(1513.5,y,z+v,1.45,78,1.1,'d9d9bb')
            for h in (0,76):B(1513.5,y+h,z,1.5,2.1,42,'d9d9bb')
    for y in (13,102,207):B(1512.8,y,1045,6,3.8,121,'d7ac62',bevel=.5)
    B(1508.48,211,1045.125,9.23,1.24,119,CREAM)
    B(1508.48,1,1045.125,9.24,13,118.5,'9f433a')
    B(1421.36,1,1091,166.32,183,6,'fff9ef')
    B(1421.36,183,1091,166.32,2,7,'ddd4c9')
    B(1477.46,1,1064.25,54.12,28.5,47.5,DARK)
    B(1477.46,29.5,1064.25,54.12,1.5,47.5,STONE,'stone')
    for i in range(5):
        z,y=993.25+10.5*i,7+6*i
        B(1477.46,1,z,54.12,y-2.3,10.5,'515768','stone')
        B(1477.46,y-1.3,z-.4,54.78,1.3,11.3,STONE,'stone',.22)
    B(1393.84,1,1064.25,113.12,11,47.5,'954239')
    B(1393.84,12,1064.25,113.12,1,47.5,'61b4a8','tile')
    B(1393.84,13,1086,113.12,15,4,JADE)
    # Two aligned skins for the diagonal soffit and a stepped outer stringer.
    for j in range(12):
        x=1450.4-10.56*j
        y=31+6.25*j
        q=x-10.56
        for f,z in ((1,1088),(-1,1040.5)):
            k.face([(x,y-11,z),(x,y+5,z),(q,y+5,z),(q,y-4.75,z)][::f],OCHRE)
        k.face([(x,y-11,1040.5),(q,y-4.75,1040.5),(q,y-4.75,1088),(x,y-11,1088)],'cf8935')
        k.face([(x,y-1.25,1040.5),(x,y+5,1040.5),(x,y+5,1088),(x,y-1.25,1088)],OCHRE)
        B(x-5.03,y+5,1064.25,11.06,1.25,48.25,'68727b','stone',.22)
    k.part('clubStair',2)
    for i in range(6):
        z=988+10.5*i
        B(1450.44,1+i*6,z,1.71,33,1.71,IRON,'metal')
    for y in (4,34):
        k.rod((1450.4,y,988),(1450.4,y+31,1040.5),1.02,IRON)
    _scrolls(k,1450.4,1323.68,31,106,1039.7,10)
    # Under-flight recess with a fire cabinet and the waste segregation bins.
    B(1354.04,13,1064.25,22.44,5,18.75,'77332d','metal')
    B(1354.04,18,1064.25,22.44,49,18.75,'a3423c','metal',.56)
    B(1354.04,20,1054.61,18.48,45,.8,'6a3434','metal')
    B(1354.04,20,1053.58,17.5,44,.34,'815552','glass')
    B(1354.04,22,1053,1.25,41,1,RED,'metal')
    k.part('clubStair',1)
    for x in (1349,1359):
        k.rod((x,24,1054.26),(x,48,1054.26),3.1,'b93629')
        k.rod((x,48,1054.26),(x,51,1054.26),3.1,RED,r2=.86)
        B(x,51,1053.82,4,2,2,IRON,'metal')
        B(x,34,1051.17,3,7,.47,WHITE,'metal')
    k.sign('FIRE',1354,59,1051.08,14,4.6,RED,WHITE,pi)
    _pot(k,1380.44,13,1076.75,17)
    for i in range(5):
        for j in (2,3):
            B(1477.46,7.01+i*6,988+i*10.5+j,52,.07,.28,'4c535d','stone')
    for i in range(12):
        B(1448.69-i*10.56,37.26+i*6.25,1064.25,.31,.07,46,'474e59','stone')
    for i,c in enumerate(('317471','386784')):
        x=1394+i*22
        B(x,13,1069,16,22,16,c,'metal',1.35)
        B(x,35,1069,17.56,1.4,17.56,INK,'metal',.41)
        B(x,36.4,1069,17,2,17,c,'metal',.64)
        B(x,38.4,1069,6,1,1,INK,'metal')
        k.sign(('WET','DRY')[i],x,26,1060.87,12,4,c,WHITE,pi)


def _mural(k):
    """Individual enamel strokes for the cricketer and badminton players.
    Local X points left in survey coordinates and faces the open square."""
    k.part('clubStair',2)
    k.frame(1421.36,1088,pi)
    navy,sky,skin,green='234f79','689bc0','c68355','3d855e'
    k.sign('CLUB HOUSE',-2.64,153.4,1.2,118.8,17.2,'fff9ef','bd362d')
    z=.3
    def patch(c,*pts):
        nonlocal z
        z+=.043
        area=sum(x*v-y*u for (x,y),(u,v) in zip(pts,pts[1:]+pts[:1]))
        k.face([(x,y,z) for x,y in pts[::1 if area>0 else -1]],c,'tile')
    def stroke(c,w,*pairs):
        for (x,y),(u,v) in zip(pairs,pairs[1:]):
            d=w*.5/sqrt((y-v)**2+(x-u)**2)
            a,b=(y-v)*d,(u-x)*d
            patch(c,(x+a,y+b),(u+a,v+b),(u-a,v-b),(x-a,y-b))
    def dot(x,y,r,c):
        patch(c,*[(x+r*cos(j*tau/14),y+r*sin(j*tau/14)) for j in range(14)])
    for x in (-73,65):
        stroke(RED,4,(x-6,153),(x+3,153))
        patch(RED,(x+1,147),(x+8,153),(x+1,159))
    for x in (-78,-73,-68):stroke(navy,2.1,(x,64),(x,99))
    stroke(sky,1.74,(-79,100),(-68,100))
    dot(-75,115,2.35,RED)
    for x in (-48,-30):
        stroke(navy,11,(x,67),(x+3 if x==-48 else x-3,105))
        stroke(sky,8,(x,68),(x,91))
        stroke(navy,4.5,(x-7,66),(x+4,66))
        for s in BOTH:stroke(WHITE,1,(x+2*s,71),(x+2*s,89))
    patch(navy,(-60,122),(-43,128),(-30,103),(-48,99))
    for i in range(3):stroke(sky,1.6,(-52+i*4,121),(-40+i*4,106))
    dot(-57,130,6,skin)
    patch(navy,(-64,131),(-61,136),(-56,138),(-51,136),(-49,131))
    stroke(navy,2,(-67,131),(-49,131))
    stroke(sky,6,(-43,123),(-43,113),(-55,105))
    stroke(navy,5,(-58,122),(-58,112),(-54,105))
    stroke(WOOD,2,(-47,110),(-58,99))
    stroke('d69d56',5.3,(-55,103),(-75,81))
    dot(-53,105,3.2,'e9dcc7')
    for x,y,c in [(-4,107,navy),(46,133,'b6b1a5')]:
        stroke(skin,3,(x-3,y-21),(x-12,y-37),(x-17,y-43))
        stroke(skin,3,(x+2,y-22),(x+10,y-31),(x+10,y-43))
        stroke(green,4,(x-18,y-43),(x-13,y-45))
        stroke(green,4,(x+8,y-44),(x+14,y-44))
        stroke(sky,8,(x-1,y-19),(x-7,y-28))
        stroke(sky,8,(x+1,y-19),(x+6,y-29))
        stroke(skin,3,(x-5,y-6),(x-14,y+3),(x-18,y+5))
        stroke(skin,3,(x+5,y-6),(x+12,y-2),(x+18,y+3))
        patch(c,(x-7,y-4),(x+7,y-4),(x+5,y-19),(x-6,y-19))
        dot(x,y,4.5,skin)
        patch(INK,(x-4.5,y),(x-4,y+4),(x,y+5),(x+4,y+4),(x+4.5,y))
    stroke(INK,1.43,(28,138),(23,143))
    stroke(INK,1.1,*[(20+4.8*cos(j*tau/16),146+4.7*sin(j*tau/16)) for j in range(17)])
