"""North frontage B. Units are 30 mm. Openings, thresholds and stair nosings
are located in final court space. The stair landing is independent of the two
longer residential blocks and leaves an unobstructed space at grade.
"""
from math import pi, cos, sin
from random import Random


def bx(u):
    """Nonuniform horizontal stretch applied to B in the final survey."""
    if u < 850:
        return 1034 + (u-754)*1.9
    if u <= 1195:
        return 1216.4 + (u-850)*1.28
    return 1658 + (u-1195)*252/135


CHALK, IVORY, BISCUIT = 'fbf4df', 'f7e6c8', 'd4b899'
PEACH, BLUE, SAFFRON = 'efbc9c', '79a2b9', 'efb445'
IRON, PATINA, BRASS = '26272a', '554639', 'dfa856'
TEAK, INLAY = '834728', 'bd8552'


def build(k):
    b = k.box
    rng = Random(1021)

    def lod(n):
        k.part('bWing', n)

    def shaft(x,y,z,r,h,c,mat='metal',n=8,r2=None):
        k.rod((x,y,z),(x,y+h,z),r,c,mat,n,r2)

    def lintel(x,y,z,w):
        lod(2)
        b(x,y,z+2,w,2.5,8,CHALK,bevel=.28)
        b(x,y+2.5,z+2.5,w+3,1.25,10,IVORY,bevel=.19)
        lod(1)
        b(x,y-1,z+2,w-1,1,6,BISCUIT)

    def curtain(x,y,z,w,h,c):
        # Actual pleats recede into the window reveal.
        lod(1)
        count = int(w/2)
        def vertex(j,v):
            return (x+w*(j/count-.5), y+v*h, z+sin(2.3*j)*.8+.4*v)
        for j in range(count):
            k.face([vertex(j,0), vertex(j+1,0), vertex(j+1,1), vertex(j,1)],c,'fabric')

    def window(x,y,z,w,h,grille):
        lod(3)
        b(x,y,z-4.4,w,h,1,'6a858d','glass')
        lod(2)
        # Sliding powder-coated aluminium frames, reveal liners and drip edges.
        for d in (-1,1):
            b(x+d*(w/2-.85),y,z-1,1.8,h,5.8,CHALK,'metal')
        for yy in (y,y+h-1.7):
            b(x,yy,z-1,w-3,1.7,5.6,CHALK,'metal')
        b(x,y-2.3,z+2,w+6,2.4,10,'e5d4bc','stone',.23)
        b(x,y-3.1,z+5.7,w+4,.8,1.1,'ab9079','stone')
        lintel(x,y+h,z,w+7)
        panes = 5 if w>75 else 3
        for i in range(1,panes):
            xx = x+(i/panes-.5)*w
            lod(2)
            b(xx,y+1,z-1.75,1.42,h-2,4.4,'ece4d7','metal')
            lod(1)
            b(xx+.88,y+1,z-1,.46,h-2,3.5,'706c65','metal')
            if i == 2:
                b(xx-1,y+h*.37,z+.55,.85,6,1.6,PATINA,'metal')
        # Dark returns behind the glazing and fabric on separate tracks.
        lod(2)
        b(x,y,z-15,w,h,.8,'8d7564' if y>120 else '53676b','lightWarm' if 100<y<200 else 'plaster')
        for d in (-1,1):
            width = w*rng.uniform(.22,.43)
            curtain(x+d*(w-width)/2,y,z-8,width,h,rng.choice(('aebbc0','cbb8aa','b6bfc1','e3d2ba')))
        if grille:
            lod(1)
            for j in range(7):
                b(x,y+3+j*(h-6)/6,z+3,w-1,.65,.81,IRON,'metal')
            for j in range(panes+1):
                xx=x+(w-3)*(j/panes-.5)
                b(xx,y,z+3.25,.76,h,.75,IRON,'metal')
            lod(0)
            for d in (-1,1):
                for v in (3,h-3):
                    b(x+d*(w/2-1.4),y+v,z+1,1.2,1.8,5,IRON,'metal')

    def toran(x,y,z,w):
        # Two scalloped strands of marigolds, mango leaves and brass beads.
        lod(0)
        for i in range(33):
            xx=x+w*(i/32-.5)
            yy=y-3.5*abs(sin(pi*i/16))
            if i%4==0:
                k.instance('leaf',xx-.85,yy-2.9,z-.24,2.1,3.6,1.6,'536633','leaf',i*.52)
            c=('e89d25','efa828','b74920','a62323','c36a1f')[i%5]
            k.ball(xx,yy,z,.89,.95,.8,c,'fabric',6)
            if i%8==0:
                shaft(xx,yy-2.7,z,.64,1.25,BRASS,'brass',6,.18)

    def doorway(x,y,z,w,h,tone,hero=False):
        # The leaf and every panel lie behind the face of the pilasters.
        lod(3)
        b(x,y,z-3.1,w,h,2,tone,'wood')
        lod(2)
        for d in (-1,1):
            edge=x+d*(w/2-.9)
            b(edge,y,z-1.9,2,h,5,'69412b','wood')
            b(x+d*(w/2+1.8),y,z+1.75,3.6,h,4.4,IVORY,bevel=.27)
            b(x+d*(w/2+1.8),y+h-6.7,z+2,4.7,6.7,5,CHALK,bevel=.22)
            b(x+d*(w/2+1.8),y,z+2,4.7,5.5,5,CHALK)
            lod(0)
            for off in (-.75,.75):
                b(x+d*(w/2+1.8)+off,y+5.5,z+4,.5,h-12.25,.65,CHALK)
            lod(2)
        b(x,y+h-1,z-2,w,1,5,'69412b','wood')
        b(x,y,z+2,w+6,.98,11,'c9b198','stone',.2)
        lintel(x,y+h,z,w+11)
        lod(1)
        # Raised and fielded teak panels, with a curved upper panel.
        for d in (-1,1):
            xc = x+d*(w*.226)
            for bot,top in ((.064,.355),(.416,.876)):
                u,v = y+bot*h,y+top*h
                ww = w*.36
                b(xc,u,z-2,ww,v-u,.65,'56301e','wood')
                b(xc,u+.68,z-1.46,ww-1.3,v-u-1.36,.58,INLAY,'wood')
                b(xc,u+1.4,z-1.17,ww-2.5,v-u-2.8,.74,tone,'wood',.25)
        if hero:
            lod(0)
            for j in range(2):
                k.path([(x+(w*.35-j*1.4)*cos(i*pi/16), y+h*.88+(3.7-j)*sin(i*pi/16),z-1.5) for i in range(17)],.39,INLAY,'wood',6)
            for d in (-1,1):
                for i in range(8):
                    a=i*pi/4
                    xx,yy=x+d*w*.226,y+.66*h
                    k.rod((xx+.6*cos(a),yy+.6*sin(a),z-.7),
                          (xx+3.4*cos(a),yy+4.4*sin(a),z-.7),.87,INLAY,'wood',6,.11)
        lod(1)
        xx = x+w*.365
        b(xx,y+24,z-.78,2.55,10,1,PATINA,'metal')
        b(xx,y+24.25,z-.15,1.98,9.5,.45,BRASS,'brass')
        shaft(xx,y+26,z+2,.49,6.2,BRASS,'brass')
        lod(0)
        for off in (26,32.2):
            k.rod((xx,y+off,z-.2),(xx,y+off,z+2),.47,BRASS,'brass')
        for hh in (8,31,56):
            shaft(x-w/2+2,y+hh,z-.95,.46,3.3,'a4916a','brass')
        for r,col,f in ((.87,BRASS,-1.34),(.32,'2f241b',-1.13)):
            k.rod((x,y+40,f+z-.85),(x,y+40,f+z),r,col,'brass',10)
        b(x-w/2-6,y+35,z+.52,2.7,4.3,1.7,PATINA,'metal',.25)
        k.rod((x-w/2-6,y+37,z+1.3),(x-w/2-6,y+37,z+1.95),.78,CHALK,'metal',10)
        if hero:
            toran(x,y+h-.95,z+2.6,w-2)
        # Coir runner with contrasting weave.
        b(x,y+.03,z+12,w-3,.34,12.4,'913c30' if hero else '8c6044','fabric')
        for dz in (7.4,16.6):
            b(x,y+.38,z+dz,w-4,.04,.48,'dba665','fabric')

    def lantern(x,y,z):
        lod(1)
        b(x,y,z+.6,3.5,8,1.5,PATINA,'metal')
        b(x,y+1,z+2.5,1.25,1.6,5.1,PATINA,'metal')
        shaft(x,y+.2,z+5,.76,2,IRON,'metal',6,2.5)
        shaft(x,y+2.2,z+5,2.14,5.3,'ffdea0','lightWarm',6,2.55)
        shaft(x,y+7.5,z+5,3.43,2.18,IRON,'metal',6,.75)
        lod(0)
        shaft(x,y+9.68,z+5,.82,1.48,BRASS,'brass',6,.16)
        for j in range(6):
            a=j*pi/3
            k.rod((x+2.1*cos(a),y+2,z+5+2.1*sin(a)),(x+2.6*cos(a),y+7.6,z+5+2.6*sin(a)),.18,PATINA,n=5)

    def wall(lo,hi,level,z,c,holes):
        """Masonry jambs, spandrels and apron. All openings are full depth."""
        y=level*100
        cursor=lo
        for x,bot,w,h,kind in holes:
            lod(3)
            a=x-w*.5
            b((cursor+a)/2,y+5,z-3,a-cursor,95,6,c)
            if bot>5:
                b(x,y+5,z-3,w,bot-5,6,c)
            b(x,y+bot+h,z-3,w,100-bot-h,6,c)
            cursor = x+w*.5
            if kind=='window':
                window(x,y+bot,z,w,h,not level)
            else:
                doorway(x,y+bot,z,w,h,kind,z<200 or (lo==1216.4 and not level))
        lod(3)
        b((cursor+hi)/2,y+5,z-3,hi-cursor,95,6,c)

    def sills(x,w,z,y,c):
        lod(2)
        b(x,y-7,z,w,6.45,12,c)
        b(x,y-.55,z+.4,w+1,1.4,13,CHALK)
        lod(1)
        b(x,y-7.85,z+2,w,1,6,'95816c')
        b(x,y-3.45,z+6,w-1,.65,1.4,'cfdbd8')

    # Two long shells. The shorter connecting gallery has no roof overhang.
    for left,right in ((1034,1391.76),(1547.92,1910)):
        x=(left+right)/2
        w=right-left
        lod(3)
        b(x,5,178,w,295,6,'f3d19b')
        for i in range(3):
            b(x,i*100,240,w,5,130,'d5c4af','stone')
        b(x,300,239,w,9,138,BLUE)
        b(x,309,239,w,3,140,CHALK,bevel=.4)
        # Shallow upstand around the inset roof and a raised rear coping.
        lod(2)
        b(x,312,239,w-7,.85,131,'bea992','stone')
        b(x,312,175,w,9,5,IVORY)
        b(x,321,175,w+1,1.7,6,CHALK)
        for edge in (left+2,right-2):
            b(edge,312,241,4,9,127,IVORY)
            b(edge,321,241,5.3,1.7,128,CHALK)
        for i in (1,2,3):
            b(x,i*100-6,174,w,5,4,IVORY)
    lod(3)
    for edge in (1038,1388.76,1550.92,1906):
        b(edge,5,240,6,295,118,IVORY)
    b(1217,1,321,11.5,299,40,IVORY,bevel=.35)
    b(1551,5,313,6.1,295,16,IVORY)
    b(1652,5,313,6.1,295,16,IVORY)
    for x in (1661.72,1876.4):
        b(x,1,313,17,299,20,'89999c',bevel=.35)
    for x,c in ((1557,'f9f4e7'),(1650,'586e71')):
        b(x,1,327,12,299,12,c,bevel=.33)
    for j in range(3):
        y = j*100
        wall(1034,1216.4,j,305,SAFFRON,[(bx(803),24,117.8,49,'window')])
        wall(1216.4,1391.76,j,305,PEACH,[(bx(919),6 if j else 5,38.4,65,TEAK)])
        wall(1547.92,1658,j,327,'f0ebce',[(bx(1152),29,55.04,44,'window')])
        wall(1658,1910,j,305,'ead7be',
             [(bx(1218),29,46.667,44,'window'),(bx(1250),7,46.667,66,('a55b34' if j==1 else '924d2c'))]
             if j else [(bx(1250),24,117.6,49,'window')])
        for xx in (bx(885),bx(953)):
            lantern(xx,y+51,305)
        if j:
            lantern(bx(1270)+5,y+52,305)
        sills(1212.88,357.76,305,y+100,BLUE)
        sills(1784,252,305,y+100,BLUE)
        lod(2)
        b(bx(803),y+78,311,142.5,4.74,16,'bc6c42',bevel=.28)
        b(1603,y+84,328,82,3,6,'d7be98')
        b(1603,y,328,82,4,6,'c8b48a')
    lod(3)
    b(1306,300,329,181.76,8,48,IVORY,bevel=.32)
    b(bx(1250),300,324,194,9,43,BLUE,bevel=.37)
    b(bx(1250),309,324,196,2,45,CHALK)
    b(1603,300,317,110,8,30,IVORY)
    lod(2)
    for xx,width in ((1123,177),(1780,244)):
        b(xx,1,306,width,7.4,2,'987562','stone')
    for y in (0,100,200):
        b(1603,y,316,110,5,22,IVORY)
    b(1603,1,328,94,6,3,'a39680','stone')

    def pot(x,y,z,tint='ca5b3c',bloom='bf3552',s=1):
        lod(1)
        k.instance('pot',x,y,z,12*s,9*s,12*s,tint,'stone')
        shaft(x,y+8.3*s,z,5.2*s,.74*s,'53341e','soil',8)
        for i in range(11):
            a=i*2.4
            xx=x+sin(a)*s*3.3
            zz=z+cos(a)*s*3.3
            k.instance('leaf',xx,y+8.5*s,zz,s*7,s*rng.uniform(5.5,11),s*7.3,
                       rng.choice(('326336','63843d','55753d','849f48')),'leaf',a)
        for i in range(5):
            a=i*2.4
            xx=x+sin(a)*s*3.75
            zz=z+cos(a)*s*3.75
            height = rng.uniform(15,21)*s
            k.rod((x,y+9*s,z),(xx,y+height,zz),.18*s,'557035','leaf',4)
            k.instance('flower',xx,y+height,zz,3.4*s,2.5*s,3.4*s,bloom,'leaf',a)

    def light(x,y,z):
        lod(1)
        shaft(x,y-.82,z,4.3,.84,'9e9180','metal',12)
        shaft(x,y-1.81,z,3.84,1,'fff1ca','lightWarm',12,4)

    def medallion_band(x,y,z,w):
        lod(2)
        b(x,y-4,z,w,10,5,'dab894')
        for off in (-4,4.5):
            b(x,y+off,z+.8,w+1.7,1.6,7.9,CHALK,bevel=.22)
        lod(1)
        # Carved looping frieze beneath the railing.
        for j in range(10):
            xx=x+(j-4.5)*w/11.4
            k.path([(xx+5.3*cos(t*pi/5),y+1+3.1*sin(t*pi/5),z+2.86)
                    for t in range(10)],.58,IVORY,'plaster',4,True)
            b(xx,y+.6,z+3.1,13,.85,1,'f4e4ce')
            lod(0)
            k.ball(xx,y+1,z+3.58,1.31,1.31,.55,'bd935a','stone',6)
            lod(1)

    def rail(x,y,z,w,depth,peach):
        # Bowed slats on the peach bay, reversed spiral bars on the east bay.
        lod(2)
        for off in (1,28):
            b(x,y+off,z,w+1.4,1.45,1.63,IRON,'metal')
        b(x,y+29.45,z,w+1.5,.55,2.2,PATINA,'metal',.14)
        for d in (-1,1):
            xx=x+d*w/2
            b(xx,y,z-1,1.92,30,2,IRON,'metal')
            for off in (1,28):
                b(xx,y+off,z-depth/2,1.42,1.58,depth,IRON,'metal')
            for q in range(1,7):
                b(xx,y,z-q*depth/7,.82,29,.86,IRON,'metal')
        if peach:
            for i in range(1,24):
                xx=x+w*(i/24-.5)
                k.path([(xx,y+2.12+j*4.36,z+1.82*sin(pi*j/3)) for j in range(7)],.51,IRON,'metal',5)
                lod(0)
                b(xx,y+14.24,z,1.48,1.9,1.57,PATINA,'metal')
                lod(2)
        else:
            count=14
            for i in range(count):
                xx=x+w*((i+.5)/count-.5)
                for d in (-1,1):
                    # Tangent S through two oppositely wound spirals.
                    path=[(xx,y+15,z),(xx+d*3.4,y+15+5*d,z)]
                    for p in range(13):
                        a=-.52+p*.56
                        r=4.64-.28*p
                        path.append((xx+d*r*cos(a),y+15+d*(8.25+r*sin(a)),z))
                    k.path(path,.404,IRON,'metal',5)
                    b(xx,y+15+d*12.64-1,z,.86,2.77,.85,IRON,'metal')
                if i%4==3:
                    b(xx+w/count*.5,y,z,1.1,29,1.2,IRON,'metal')
                lod(0)
                b(xx,y+14.1,z,1.95,1.92,1.4,PATINA,'metal',.23)
                lod(2)

    def towel(x,y,z,w,c):
        # Short cotton towel over the front handrail with an uneven, sewn hem.
        lod(1)
        for d,drop in ((1,18),(-1,13)):
            def point(i,v):
                return (x+w*(i/14-.5), y-drop*v+v*(sin(i*2.4)*.41+i*.05),
                        z+d*(1.46+.56*sin(i*2.6)+v*.97))
            for i in range(14):
                for a,bv,col in ((0,.71,c),(.71,.83,'f6dfc0'),(.83,1,c)):
                    pts=[point(i,bv),point(i+1,bv),point(i+1,a),point(i,a)]
                    k.face(pts if d>0 else pts[::-1],col,'fabric')
                if d==1:
                    p=point(i,0)
                    q=point(i+1,0)
                    k.face([p,q,(q[0],y,2*z-q[2]),(p[0],y,2*z-p[2])],c,'fabric')

    # Projecting front balconies and roof corbels.
    for peach,x,w,z,depth in ((True,1306,179.2,352,48),(False,bx(1250),188.5333,343,42)):
        for i in (1,2):
            y=100*i
            t=6 if peach else 7
            lod(3)
            b(x,y,z-depth/2,w,t-.73,depth,IVORY,bevel=.4)
            b(x,y+t-.73,z-depth/2,w,.73,depth,'d9c9af','tile')
            medallion_band(x,y,z-.5,w)
            rail(x,y+t,z-1,w-3.8,z-306,peach)
            light(x,y,z-23)
            for d in (-1,1):
                xx=x+d*(w*.5-(15 if d==-1 else 22))
                pot(xx,y+t,z-13,'b65539' if peach else 'a15338',
                    'be3649' if d<0 else 'f4ac27',1.05 if i==1 else .94)
            if i==1 and peach:
                towel(bx(909),y+t+30.3,z-1,20.5,'cd695f')
        light(x,300,z-23)
        for y in (100,200,300):
            lod(2)
            if y>100 or not peach:
                for d in (-1,1):
                    for n in range(4):
                        b(x+d*(w/2-10-1.6*n),y-16+4*n,z-9,10+3.1*n,4,9+3*n,IVORY,bevel=.25)
        lod(1)
        for y in (100,200):
            for d in (-1,1):
                b(x+d*(w*.5-.7),y-.7,z-depth/2,2.5,3.45,depth,CHALK)

    def plaque(x,y,z,w,text):
        lod(1)
        b(x,y-4.3,z+.92,w+1.5,8.6,1.7,'4b3023','wood',.39)
        k.sign(text,x,y,z+1.86,w,7.05,'653d2b','ffe4ad')
        lod(0)
        for d in (-1,1):
            k.rod((x+d*(w/2-.6),y,z+1.7),(x+d*(w/2-.6),y,z+2.12),.34,BRASS,'brass',6)

    # Mehta porch. Preserve the original 17 by 7 checker and intermediate step.
    lod(2)
    b(1304.72,1,333,174.08,3.44,56,'938875','stone')
    for j in range(7):
        for i in range(17):
            tone = rng.choice(('f4ebdc','e9e6d9','ede8d9') if (i+j)%2 else ('797988','747886','81828f'))
            b(bx(855+i*8),4.44,309+8*j,10.12,.56,7.88,tone,'tile')
    b(bx(919),1,364,176.6,2,6,'dec8b2','stone',.24)
    plaque(bx(951),41,305,29.44,'MEHTA')
    lod(1)
    k.rod((bx(951),65,305),(bx(951),65,305.83),6.48,'ab4129','stone',18)
    lod(0)
    for j in range(12):
        a=j*pi/6
        k.rod((bx(951)+2*cos(a),65+2*sin(a),305.9),
              (bx(951)+5.65*cos(a),65+5.65*sin(a),305.9),.63,'e29945','brass',5,.19)
    for u,tint in ((861,'c43358'),(976,'f5b02a')):
        pot(bx(u),5,344,'b85e3c',tint,1.13)
    # Slatted cane chair and lower shoe shelf alongside the porch.
    lod(1)
    cx=bx(878)
    for d in (-1,1):
        for sz in (-1,1):
            b(cx+11*d,5,323+sz*7,2,13 if sz>0 else 29,2,'834730','wood',.24)
        b(cx+11*d,15,323,2,2.3,17,TEAK,'wood')
        b(cx,16,323+d*7.4,21,2,2,TEAK,'wood')
    for j in range(6):
        b(cx,17.8,315.6+j*3,25,1.27,2.6,'bf8556','wood',.23)
    for j in range(4):
        b(cx,20+j*3.58,316,21,3.19,1.4,'b17c4e','wood',.19)
    lod(0)
    for yy in (8,15):
        b(1365,yy,312,24,1,10.5,'985f44','wood')
    for d in (-1,1):
        b(1365+d*11.8,5,312,1.25,12.3,10.5,TEAK,'wood')
        for off in (0,10):
            xx=1360+off+d*2
            k.ball(xx,10,312,1.72,1,4.4,'564038' if off else '54382b','fabric',8)
            b(xx,10.7,314,3.2,.82,2.67,'976549','fabric')

    # Darker ground-floor passage. Open at the front below the landing.
    mx=bx(1048)
    lod(3)
    b(mx,0,266,156.16,2.32,182,'8d8173','stone')
    b(mx,3,179,156.16,90,6,'766052')
    b(mx,93,217,156.16,7,84,'987f68')
    lod(2)
    b(mx,2.32,266,156.16,.68,182,'998878','tile')
    b(mx,2.96,184,156.16,6,4,'463d37','stone')
    b(mx,1,359,156.16,2,4,'887564','stone',.18)
    for x in (1395,1544.5):
        b(x,3,218,6.34,90,73,'917765')
        b(x,3,243,6.75,7,120,'5f5248','stone')
    lod(1)
    for i in range(8):
        b(mx,3,195+i*21,155,.06,.24,'736250','stone')
    for j in range(-3,4):
        b(mx+20*j,3,268,.23,.055,170,'786858','stone')
    # Domestic distribution panel, conduit, meter windows, numbered catches.
    for i in range(3):
        xx=1414+i*17
        b(xx,30,184.9,16.8,32,5.5,'7a7c72','metal',.32)
        b(xx,31,187.84,15.7,30,.55,'9d9e8d','metal')
        b(xx,45,188.18,10,10,.65,'313944','glass')
        b(xx,48,188.63,6.2,2,.47,'b4afa2','metal')
        b(xx+6,36,188.69,1.35,4,.48,IRON,'metal')
        for j in range(3):
            b(xx,33+j*2,188.35,6,.56,.58,'605950','metal')
        shaft(xx,62,184.3,.86,30,'916645')
    k.path([(1402,85,183.5),(1489,85,183.5),(1493,83,183.5),(1493,3,183.5)],.88,IRON)
    b(1493,53,184.4,7,11,3,'6c6760','metal',.29)
    for i in range(4):
        k.path([(1420+i*7,30,185),(1420+i*7,26-i,185),(1463+i*2,26-i,185),
                (1463+i*2,86,185)],.39,'443c36','metal',5)
    light(mx,93,221)

    # Independent stair-head slab with two full-height recessed door openings.
    lod(3)
    b(mx,100,217,156.16,5.35,84,'dcc4a1')
    b(mx,105.35,217,156.16,.65,84,'e6d5b8','tile')
    b(mx,100,259,156.16,6,3,'c89559','stone',.24)
    wall(1391.76,1547.92,1,192,'ddc8ac',[
        (bx(1021),6,37.12,62,'b67c53'),(bx(1070),6,37.12,62,'be8157')])
    lantern(bx(1046),149,192)
    plaque(bx(1070),180,192,30.72,'GADA')
    light(mx,200,219)
    lod(1)
    # Brass samai on its own foot, three turned oil trays.
    dx=bx(1046)
    shaft(dx,106,198,3.84,1.15,'b8803e','brass',12)
    shaft(dx,107.15,198,3.2,4.5,BRASS,'brass',12,1.3)
    shaft(dx,111.65,198,.78,28,BRASS,'brass',10)
    for j in range(3):
        r=4.64-.57*j
        shaft(dx,120+j*7,198,1.1,1.42,BRASS,'brass',12,r)
        shaft(dx,121.42+j*7,198,r,.69,'f3c46d','brass',12)
    shaft(dx,139.6,198,1.55,3.9,BRASS,'brass',10,.1)
    # Front landing rail ends exactly at the left stringer.
    x0,x1=1394.12,bx(1075)
    lod(2)
    for y in (107,131.3):
        b((x0+x1)/2,y,258,x1-x0,1.55,2,IRON,'metal')
    for xx in (x0,x1):
        b(xx,106,258,2,27.5,2,IRON,'metal')
    for j in range(1,14):
        xx=x0+(x1-x0)*j/14
        k.path([(xx,108+i*3.96,258+1.25*sin(i*pi/3)) for i in range(7)],.46,IRON,'metal',5)
    lod(1)
    for i in range(9):
        left=x0+(x1-x0)*i/9
        right=x0+(x1-x0)*(i+1)/9
        for a,h in ((112.5,122),(122,112.5)):
            k.rod((left,a,259),(right,h,259),.45,IRON,'metal',5)
    # Open upper terrace with spear-head fencing and two shallow plaster arches.
    lod(3)
    b(mx,200,216,156.16,8,82,'d8c6ad')
    b(mx,208,183,156.16,92,6,'e4d9c5')
    b(mx,208,251,4,92,4,'718386','metal')
    lod(2)
    for i in range(20):
        xx=bx(992+i*5.88)
        b(xx,208,251,1.05,33,1.15,IRON,'metal')
        shaft(xx,241,251,1.52,4,IRON,'metal',5,.05)
    for y in (211,236):
        b(mx,y,251,153,1.48,2,IRON,'metal')
    lod(1)
    for u in (1019,1077):
        xx=bx(u)
        k.path([(xx+34*cos(j*pi/20),245+28*sin(j*pi/20),186)
                for j in range(21)],1.85,BISCUIT,'plaster',6)
        for d in (-1,1):
            b(xx+34*d,208,186,3.15,37,3.83,BISCUIT)
            b(xx+34*d,242,187,5.33,4,5.5,IVORY)
    # Folded steel treads. The first nosing is aligned with the 371 survey
    # line. The sixteenth is flush with the gallery at the back of the run.
    sx=bx(1091)
    tread_w=40.96
    lod(3)
    for j in range(16):
        z=371-7*(j+.5)
        h=3+(j+1)*103/16
        lod(3)
        b(sx,h-1.8,z,tread_w,1.8,7.22,'28292f','metal',.12)
        lod(2)
        b(sx,h-.71,z+3.58,tread_w,.77,.55,'616368','metal',.08)
        lod(0)
        for n in range(3):
            b(sx,h,z+2.6-.7*n,38.4,.1,.25,'767572','metal')
        for d in (-1,1):
            for off in (-1.92,1.92):
                shaft(sx+d*18.41,h,z+off,.41,.19,'909084','metal',6)

    def stringer(x,base,width,height,c):
        # Rectangular sloping steel section, with square cut ends. Wind faces
        # explicitly so the underside survives back-face culling.
        def corner(i,j,s):
            return (x+i*width/2,3+base+s*103+j*height/2,371-s*112)
        p=[corner(i,j,s) for s in (0,1) for i,j in ((-1,-1),(1,-1),(1,1),(-1,1))]
        for face in ((0,1,2,3),(4,7,6,5),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)):
            k.face([p[i] for i in face],c,'metal')

    for d in (-1,1):
        x=sx+d*20.48
        lod(3)
        stringer(x,1.5,1.88,5.72,IRON)
        stringer(x,29,1.97,2.09,IRON)
        lod(2)
        stringer(x,17.8,1.24,1.47,IRON)
        for n in range(9):
            h=3+n*103/8
            z=371-14*n
            b(x,h-1.46,z,1.62,30.8,1.6,IRON,'metal')
        b(x,.93,368.8,4.55,1.17,7.14,'4b4a49','metal',.2)
        b(x,99.9,259,4.66,7.06,1.75,'353334','metal')
        lod(1)
        stringer(x,30.02,2.2,.55,'514e48')
        for j in range(16):
            z=371-7*(j+.5)
            y=4.12+(j+.5)*103/16
            k.rod((x+d*.89,y,z),(x+d*1.36,y,z),.66,'676668','metal',6)
        lod(0)
        for dd in (-1,1):
            shaft(x,2.14,368.66+dd*2.42,.47,.41,'827d70','metal',6)

    # The planted sill to the right of the stairs and the narrow climbing
    # bed at the far eastern pier are separate from the courtyard trees.
    lod(2)
    b(bx(1150),1,348,76.8,8,26,'ac6146','stone',.35)
    b(bx(1150),8.95,348,72,.55,22,'79553b','soil')
    for i in range(10):
        x=bx(1120+7*i)
        b(x,1,365,1.18,22,1.2,CHALK,'metal')
        shaft(x,23,365,1.78,3.52,IVORY,'metal',5,.1)
    for yy in (7,18):
        b(bx(1152),yy,365,88.32,1.52,1.9,CHALK,'metal')
    b(bx(1308),1,325,56,8,34,'bb6544','stone',.36)
    b(bx(1308),9,325,51,.5,29,'694932','soil')

    def leafy_clump(x,y,z,size,n):
        for _ in range(n):
            a=rng.uniform(-pi,pi)
            r=size*rng.uniform(.05,.79)
            h=size*rng.uniform(.68,1.48)
            k.instance('leaf',x+r*cos(a),y+rng.uniform(-.38,.16)*size,z+r*sin(a),
                       h*.77,h,h*.98,rng.choice(('557a33','527032','698c39','447239','729348')),'leaf',a)

    lod(1)
    for i in range(6):
        x=bx(1126)+i*12.6
        h=rng.uniform(22,39)
        tip=x+rng.uniform(-5,5)
        k.rod((x,9,349),(tip,9+h,345),1.26,'624830','wood',6,.46)
        for j in range(4):
            level=j/4
            leafy_clump(tip+(j%2-.5)*6,13+level*h,346+rng.uniform(-3,3),11.3,8)
    for i in range(3):
        x=bx(1308)+(i-1)*11
        h=(153,226,197)[i]
        nodes=[(x+8*sin(t*.91+i),9+(h-9)*t/9,325+5*cos(t*.7+i)) for t in range(10)]
        k.path(nodes,1.25 if i==1 else .87,'5c4331','wood',5)
        for t in range(18):
            u=(t+1)/2
            xx=x+8*sin(u*.91+i)
            zz=325+5*cos(u*.7+i)
            leafy_clump(xx,9+(h-9)*u/9,zz,rng.uniform(10,19),8)

    # Cast iron downpipe clips, outlet shoe and head collector.
    for x in (1047,1893):
        lod(1)
        shaft(x,9,309,1.94,289,'777c75','metal',8)
        b(x,295,309,8,6,6,'93958f','metal')
        k.path([(x,10,309),(x,7,309),(x,4.2,312),(x,4.2,316)],1.95,'777c75','metal',8)
        for yy in (19,87,113,187,213,282):
            shaft(x,yy,309,2.41,1.72,'9b9688','metal',8)
            b(x,yy,306.5,6,1.72,3.4,'8d8577','metal')
    # Smaller fittings kept in the close tier.
    lod(0)
    for xx in (1047,1893):
        for yy in (19,87,113,187,213,282):
            for off in (-2.55,2.55):
                k.rod((xx+off,yy+.84,308.1),(xx+off,yy+.84,308.62),.36,'4f4944','metal',5)
        b(xx,1.25,318,11,.38,7,'43433f','metal')
        for i in range(6):
            b(xx+i*1.8-4.5,1.62,318,.66,.48,7,'85807b','metal')

    # End elevations remain mostly blind, as seen down the gap from C.
    # Tie the slab trims around both corners and add a small split-unit
    # condenser with a condensate run on the sheltered west side.
    lod(2)
    for d,x in ((-1,1035),(1,1909)):
        for h in (100,200):
            b(x,h-6.7,240,5.4,5.9,131,BLUE)
            b(x,h-.8,240,6.2,1.64,132,CHALK)
        b(x,1,240,5,7.4,130,'a1846b','stone')
    lod(1)
    for z in (229,254):
        b(1028,137,z,15.2,1.56,1.66,'675e56','metal')
        b(1034,133,z,2.25,11,1.66,'675e56','metal')
    b(1027.5,138.56,242,11,21,33,'d9d7cd','metal',.39)
    k.rod((1022.1,149,245),(1021.52,149,245),9.1,'666962','metal',16)
    b(1021.7,144,231,1,9.22,6.5,'bbb8ab','metal')
    k.path([(1026,150,226),(1026,150,218),(1033,153,216),(1037,153,216)],.8,'d3c7a9','metal')
    k.path([(1026,145,226),(1026,145,222),(1033,142,220),(1033,8,220),(1029,6,220)],.68,'bfb9ac','metal')
    lod(0)
    for n in range(-5,6):
        length=2*(9.1**2-(n*1.51)**2)**.5
        b(1021.16,148.76+1.51*n,245,.78,.52,length,'d2d0c1','metal')
    for r in (3.2,6.6,9):
        k.path([(1020.7,149+r*cos(i*pi/9),245+r*sin(i*pi/9)) for i in range(18)],
               .22,'d2d0c1','metal',4,True)
    # A dish with a pressed concave reflector, LNB feed arm and coax downlead.
    lod(1)
    b(1774,312.85,202,16,3.75,14,'9c9285','stone')
    shaft(1774,316.6,202,1.14,16.4,'838686','metal')
    def dish_point(j,r,back):
        u=r*cos(j*pi/9)
        v=r*sin(j*pi/9)
        sag=.019*r*r-.42*back
        return (1774+u,333+.84*v+.54*sag,204-.54*v+.84*sag)
    for back,tint in ((0,'e2dfd3'),(1,'9a9b94')):
        for j in range(18):
            mid=dish_point(j,0,back)
            p=dish_point(j,5.5,back)
            q=dish_point(j+1,5.5,back)
            a=dish_point(j,11,back)
            v=dish_point(j+1,11,back)
            k.face([mid,q,p] if back else [mid,p,q],tint,'metal')
            k.face([q,v,a,p] if back else [p,a,v,q],tint,'metal')
    k.path([dish_point(j,11,0) for j in range(18)],.39,'adaea6','metal',4,True)
    k.rod(dish_point(14,10.7,0),(1774,337,215),.42,'999784','metal',5)
    b(1774,337,215,3.14,2.9,4,'807d76','metal')
    k.path([(1774,332,202),(1775,315,202),(1772,313.7,199),(1740,313.7,200),
            (1721,322.9,177),(1720,322.9,171),(1720,272,171)],.34,'514f46','metal',5)
