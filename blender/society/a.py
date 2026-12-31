"""East court. A Wing, north and south apartments and the two yellow returns.

Survey in 30 mm units. Local x runs south, positive local z faces the court.
The terrace floor, the external balcony floor and the interior floor have
different finished levels. The tower entry is centred at (2110, 706).
"""
from math import pi, cos, sin
from random import Random

WHITE, CREAM, BLUE, PINK = 'fff9eb', 'f4e6ce', '77a5bf', 'ee8e9e'
GILT, TERRA, INK, OCHRE = 'd7a65b', 'a95337', '302e31', 'efb049'
BOTH = (-1, 1)


def build(k):
    wing = Wing(k)
    for s in BOTH:
        wing.return_block(s)
        wing.apartments(s)
    wing.tower()
    wing.stairs()
    wing.terrace()


class Wing:
    def __init__(self, kit):
        self.k = kit
        self.rand = Random(70411)

    def bay(self, z, y=0, x=2110, yaw=pi/2):
        self.origin = x, z, yaw, y

    def lod(self, n):
        self.k.part('aWing', n)
        self.k.frame(*self.origin)

    def wall(self, width, colour, openings, front=0, centre=0, bottom=5, top=100):
        """Build lintels, piers and reveals around the measured clear openings."""
        B = self.k.box
        self.lod(3)
        cursor = centre-width/2
        for x, w, sill, head in sorted(openings):
            gap = x-w/2-cursor
            if gap > 0:
                B(cursor+gap/2,bottom,front-3,gap,top-bottom,6,colour)
            if sill > bottom:
                B(x,bottom,front-3,w,sill-bottom,6,colour)
            B(x,head,front-3,w,top-head,6,colour)
            cursor = x+w/2
        gap = centre+width/2-cursor
        if gap > 0:
            B(cursor+gap/2,bottom,front-3,gap,top-bottom,6,colour)

    def window(self, x, w, palette, ground=False, z=1, shade=False):
        k = self.k
        B = k.box
        self.lod(2)
        # Two tracks meet at the centre. Side returns have a third light.
        count = 3 if w>50 else 2
        pitch = (w-2)/count
        for i in range(count):
            u = x+(i-(count-1)/2)*pitch
            t = z-4.4+1.3*(i%2)
            B(u,25,t,pitch,47,.66,palette[i%len(palette)],'glass')
            B(u-pitch/2,25,t+.5,1.2,47,1.2,WHITE,'metal')
        for s in BOTH:
            B(x+s*(.5*w-.65),24,z-2,1.6,49,5,'e4dac7','metal')
        for h in (24,71.6):
            B(x,h,z-2,w,1.4,5,WHITE,'metal')
        B(x,21.6,z+1,w+6,2.45,10,'ddd0bb')
        B(x,73,z+1,w+6,3,13,'e6d3b6')
        B(x,76,z+3,w+9,2.4,15,TERRA if shade else WHITE)
        self.lod(1)
        B(x,23.4,z+1,w+7,.9,11,WHITE)
        B(x,72.7,z+2,w+4,.92,13,WHITE)
        B(x,24.5,z-.58,w-1,.48,2,'605d56','metal')
        B(x,60.5,z-.56,w-1,1,1.2,WHITE,'metal')
        for s in BOTH:
            B(x+s*(.5*w+1.2),24,z-.6,2.6,49,2,'e9dcc5')
        if ground:
            for j in range(7):
                B(x,28+6.4*j,z+4,w,.56,.85,INK,'metal')
            for j in range(-2,3):
                B(x+j*(w-2)*.25,24,z+3.35,.66,49,.85,INK,'metal')
        self.lod(0)
        for s in BOTH:
            B(x+s*(.5*w-3),69,z+3,3,4,4,CREAM,bevel=.32)
        B(x-.94,42,z+.4,.65,5,.57,'93794f','metal')
        # Pleated cloth inside the reveal. Window glass covers the track.
        self.lod(1)
        tone = self.rand.choice(('e6d5af','a6c6c9','edbe95','c8a197'))
        setback=9+1.5*cos(self.origin[0]+self.origin[1]+x)
        B(x,24,z-13,w,48,1,'5d514a')
        for i in range(22):
            if abs(i-9)<2.25+1.9*sin(x+self.origin[1]):continue
            def fold(j, height):
                return (x+(j/22-.5)*w,height,-setback+z+1.04*sin(j*2.22))
            k.face((fold(i,25),fold(i+1,25),fold(i+1,71),fold(i,71)),tone,'fabric')

    def lantern(self, x, y, z):
        k = self.k
        self.lod(1)
        k.box(x,y-2,z+1,3,6,2,INK,'metal')
        k.box(x,y+2,z+3,1,1,5,INK,'metal')
        k.rod((x,y-4,z+5),(x,y+2,z+5),2.1,'ffdeb0','lightWarm',6,2.75)
        k.rod((x,y+2,z+5),(x,y+4,z+5),3.55,INK,'metal',6,.85)
        self.lod(0)
        k.rod((x,y-6,z+5),(x,y-4,z+5),.66,INK,'metal',6,2.75)
        for a in range(6):
            u,v = cos(a*pi/3),sin(a*pi/3)
            k.rod((x+u*2.1,y-4,z+5+v*2.1),(x+u*2.75,y+2,z+5+v*2.75),.21,INK,n=4)

    def door(self, x, y, z, paint, label='', garland=False, bhide=False):
        k = self.k
        B = k.box
        self.lod(2)
        B(x,y,z-2,35,66,3,'472a20','wood')
        B(x,y+.6,z-.56,33,64.7,1.55,paint,'wood')
        for s in BOTH:
            B(x+s*18.4,y,z-1,3.6,68.5,6,'f4e7d4')
        B(x,y+66,z-1,41,4,6,CREAM)
        B(x,y+70,z,45,2.25,9,WHITE)
        B(x,y,z+1,39,1,8,'a99d89','stone')
        self.lod(1)
        for s in BOTH:
            B(x+s*16.95,y,z+.7,1.55,66,2,'794c31','wood')
            B(x+s*19.65,y+1,z+1.6,1,64,2,WHITE)
            B(x+s*18.4,y+62,z+1.6,5,5,3,WHITE)
            for base, ht in ((4,19),(28,32)):
                u = x+s*7.25
                B(u,y+base,z+.2,12.75,ht,.77,'603621','wood')
                B(u,y+base+1,z+.64,11.45,ht-2,.56,'ae7141','wood')
                B(u,y+base+1.7,z+1.1,10.6,ht-3.4,.5,paint,'wood',.22)
        B(x+12.7,y+25.2,z+1.45,2,9,.77,'86562e','brass')
        for h in (27,33):
            k.rod((x+12.7,y+h,z+1.8),(x+12.7,y+h,z+4),.47,GILT,'brass')
        k.rod((x+12.7,y+27,z+4),(x+12.7,y+33,z+4),.53,'e6bf75','brass')
        if label:
            B(x,y+54.9,z+1.55,24.5,5.8,.88,'543123','wood',.42)
            k.sign(label,x,y+57.8,z+2.06,22.9,4.2,'7c492b','ffe0a2')
        if garland:
            k.path([(x+i*2-18,y+66.5-5.5*abs(sin(pi*i/9)),z+3.5)
                    for i in range(19)],.28,'734e24','wood',4)
            for i in range(19):
                h = y+65-5.5*abs(sin(pi*i/9))
                k.rod((x+i*2-18,h,z+3.5),(x+i*2-18,h+2.7,z+3.5),1.13,
                      ('ae3721','ffc24b','e38020','8a3a26')[i%4],'plaster',5,.78)
        self.lod(0)
        if bhide:
            for side in BOTH:
                for j in range(8):
                    a = j*pi/4
                    px, py = x+side*7.25, y+42
                    k.rod((px,py,z+1.6),(px+3.9*cos(a),py+4.8*sin(a),z+1.6),
                          .76,'be8451','wood',6,.24)
        B(x-21.7,y+35,z,3.7,5.5,1.9,'403e39','metal',.32)
        k.rod((x-21.7,y+37,z+.9),(x-21.7,y+37,z+1.6),1,WHITE)
        for ht in (9,36,57):
            k.rod((x-16.3,y+ht,z+1.6),(x-16.3,y+ht+3,z+1.6),.45,GILT,'brass')
        for h, r, c in ((1.5,1.1,GILT),(1.85,.53,INK)):
            k.rod((x,y+44,z+h-.4),(x,y+44,z+h),r,c,'brass')

    def potted(self, x, y, z, h, flowers=False):
        k = self.k
        self.lod(1)
        radius = h*.61
        k.rod((x,y,z),(x,y+h,z),radius*.63,TERRA,'stone',10,radius)
        k.rod((x,y+h*.82,z),(x,y+h,z),radius*1.08,'d78053','stone',10)
        k.rod((x,y+h,z),(x,y+h+.24,z),radius*.92,'49302a','soil',9)
        self.plant(x,y+h,z,h*1.65,flowers)

    def plant(self, x, y, z, size, flowers):
        k = self.k
        r = self.rand
        for j in range(16):
            a = j*2.399
            u,v = cos(a),sin(a)
            reach = size*r.uniform(.29,.79)
            h = size*r.uniform(.31,1.22)
            tx,ty,tz = x+reach*u,y+h*.79,z+reach*v
            left = (x+u*reach*.57-v*size*.088,y+h,z+v*reach*.57+u*size*.088)
            right = (x+u*reach*.57+v*size*.088,y+h,z+v*reach*.57-u*size*.088)
            mid = (x+u*reach*.58,y+h*1.08,z+v*reach*.58)
            for p,q,c in ((left,right,'647e34'),(right,left,'41653b')):
                k.face(((x,y,z),p,mid),c,'leaf')
                k.face((mid,p,(tx,ty,tz)),c,'leaf')
            if j%5 == 0 and flowers:
                k.instance('flower',tx,ty,tz,2.8,3.1,2.8,'e97364','leaf',a)

    def column(self, x, h, tower=False):
        B = self.k.box
        self.lod(2)
        B(x,4,9,13,h-8,13,'ebddca',bevel=.44)
        B(x,1,9,19,7,19,'a59078','stone',.3)
        B(x,h-6,9,21,6,21,WHITE,bevel=.46)
        B(x,h-12,9,16,6,16,'dfcfb5')
        self.lod(1)
        B(x,8,9,17,3,17,WHITE)
        for y,w in ((11,15),(h-13.6,15),(h-7,18),(h-2,22)):
            B(x,y,9,w,1.6,w,WHITE)
        if tower:
            B(x,5,16,10,62,1.5,'bf6672')
            B(x,11,17,6.8,53,1,'ffecd5')
        else:
            for j in (-4,4):
                B(x+j,12,15.67,1,h-26,.75,'f7ead3')


    def frieze(self):
        k = self.k
        B = k.box
        self.lod(2)
        B(0,-6.5,38,147,14,4,BLUE,bevel=.33)
        B(0,-5,40,138,8.8,1.6,'e8d5b4')
        for y in (-6.25,3.55,6.4):
            B(0,y,40,148,1.08,3.25,WHITE)
        self.lod(1)
        # Alternating plaster leaf motifs cast in the inset horizontal band.
        for j in range(-7,8):
            x = j*8.7
            for s in BOTH:
                a = (x,-.65,41.75)
                b = (x+s*3.84,(-1)**j*s*2.9-.65,41.4)
                m = (x+s*1.9,(-1)**j*s*1.46-.65,42.3)
                c = (m[0],m[1]-1.58,41.19)
                d = (m[0],m[1]+1.58,41.19)
                for face in ((a,c,m),(m,c,b),(m,b,d),(m,d,a)):
                    k.face(face if s>0 else face[::-1],WHITE)
        self.lod(0)
        for j in range(-3,4):
            x = j*17.4
            k.rod((x,-.54,41.1),(x,-.54,42.55),1.18,'d8b279','plaster',8)
            for i in range(6):
                k.ball(x+2.25*cos(i*pi/3),-.54+1.9*sin(i*pi/3),42,1.37,.94,.91,'fff1cf','plaster',6)
            for s in BOTH:
                k.path([(x+s*(4.2+2.7*cos(t*.57)), -.56+s*2.44*sin(t*.57),41.57)
                        for t in range(10)],.52,WHITE,'plaster',5)

    def rail(self):
        k = self.k
        B = k.box
        self.lod(2)
        for y in (8,36):
            B(0,y,37,147,1.37,1.58,INK,'metal')
            for s in BOTH:
                B(73*s,y,18.5,1.4,1.48,38,INK,'metal')
        for i in range(-2,3):
            B(i*36.5,7,37,1.38,30,1.46,INK,'metal')
        self.lod(1)
        for s in BOTH:
            for j in range(6):
                B(73*s,7,2+j*6,.7,29,.7,INK,'metal')
            B(s*71,7,37,4.5,3,4,'ceb898')
        # Wrought S-scrolls with the spirals turning back into the central stem.
        for i in range(12):
            x = (i-5.5)*146/12
            arm = [(0,0),(2.25,3.48),(3.57,6),(4.12,8.05),(4,10.1),
                   (3,11.88),(1.4,13),(-.44,13.35),(-2.11,12.88),(-3.36,11.55),
                   (-3.76,9.76),(-3.29,8.05),(-2.12,6.88),(-.58,6.62),(.75,7.46),
                   (1,8.47),(.33,9.51)]
            k.path([(x-u,22.65-v,37) for u,v in arm[:0:-1]]+
                   [(x+u,22.65+v,37) for u,v in arm],.248,'504337','metal',5)
            self.lod(0)
            for s in BOTH:
                k.rod((x+s,22.65+s*13,37),(x+s,22.65+s*14,37),.47,INK,n=4)
                k.ball(x+.33*s,22.65+9.51*s,37,.72,.72,.66,INK,'metal',6)
            k.rod((x,22.65,36.25),(x,22.65,37.76),1.1,'75583a','metal',6)
            self.lod(1)
        self.lod(0)
        B(0,37.38,37,147.7,.36,1.92,'7c6854','metal',.13)
        for i in range(-2,3):
            for y in (10,33):
                B(i*36.5,y,37,2.46,1.3,2.5,INK,'metal',.19)

    def balcony(self, side, level):
        k = self.k
        B = k.box
        self.lod(3)
        B(0,0,17,147,6,42,'e8dac2',bevel=.47)
        self.lod(2)
        B(0,6,17,147,1,42,'e8d1b4','tile')
        for s in BOTH:
            for j in range(3):
                B(s*67.5,-12+3*j,29,5+j*1.7,3,9+6*j,'e5d7c0')
            self.potted(s*61,7,25,8+(s==side)*2,level==1)
            self.lod(2)
        if side<0 and level==2:
            self.lod(1)
            # Air-conditioner cage, discharge line and a rolled bamboo shade.
            B(-50,63,8,32,18,12,'cacbc3','metal',.58)
            for j in range(8):B(-50,65+j*1.7,14,28,.83,1.3,'706f64','metal')
            k.path([(-64,63,6),(-68,59,7),(-68,8,7)],.63,'b7a595')
            k.rod((32,80,28),(71,80,28),3.4,'b48a57','wood',12)
            for j in range(20):B(51,59+j,29,38,.86,.58,'ad8747' if j%3 else 'd3b684','wood')
            for x in (35,66):B(x,59,29.5,.46,21,.32,'8e5e33','fabric')
        if side>0 and level==1:
            self.lod(1)
            B(-43,7,28,36,13,12,'7c5236','wood',.4)
            for x in (-54,-42,-30):self.plant(x,19,29,7,True)
            for y in (10,17):B(-43,y,34,.0+37,1.1,1.3,'b48951','wood')
        self.frieze()
        self.rail()
        self.lod(1)
        B(0,7,13,30,.44,13,'8e4934','fabric')
        underside = 100 if level == 1 else 93
        B(0,underside-2.5,21,10,2,10,'fff1bf','lightWarm')
        B(0,underside-.5,21,11,.55,11,'8b7b65','metal')
        self.lod(0)
        for m in (8,11,16,19):
            B(0,7.46,m,29,.12,.52,'d5bc81','fabric')
        for i in range(-6,7):
            B(12*i,7.04,19,.14,.09,38,'af9478','tile')
        for z in (6,18,30):
            B(0,7.06,z,146,.08,.14,'af9478','tile')
        if side < 0 and level == 1:
            self.books()
            # Board and brackets, at the right edge as seen from the court.
            self.lod(1)
            for d in BOTH:
                B(55+10*d,1,41.8,1,10,4,'6b6556','metal')
            B(55,-6.25,44,27,17.5,2.1,'598599','metal',.35)
            B(55,-5.3,45.2,25,16,.65,'fff4da','metal')
            for txt,y,w,h,c in [('BHIDE',11,25,6,'ac412f'),('TUITION CLASSES',5.3,27,4,'213e55'),
                                ('भिडे क्लासेस',.3,26,5,'a94429')]:
                k.sign(txt,55,y*.88-2.4,45.73,w*.88,h*.89,'fff4da',c)
        elif side > 0 and level == 2:
            self.lod(1)
            for j in range(16):
                def point(i,h):
                    return (-37+i*1.3,37.98-h+.45*sin(i*2.67),38+.74*cos(i*1.07)+h*.09)
                for a,b,c in ((0,15,'c66d63'),(15,17,'f7dfa7'),(17,21,'ac4f49')):
                    k.face((point(j,b),point(j+1,b),point(j+1,a),point(j,a)),c,'fabric')

    def books(self):
        B = self.k.box
        self.lod(1)
        B(-31,7,1.3,16,37,2,'603c29','wood')
        for s in BOTH:
            B(-31+s*8,7,5,1.4,37,9,'75462f','wood')
        for j in range(4):
            B(-31,7+12*j,5,16,1.15,9,'955f3d','wood')
        self.lod(0)
        for row in range(3):
            for i in range(7):
                x = -37+2*i
                h = self.rand.uniform(7,10.5)
                B(x,8.2+row*12,5,1.84,h,6.8,
                  self.rand.choice(('bb7453','ede4c2','466d78','744840','527265')),'fabric')
                B(x,5.8+row*12+h,8.52,1.57,.7,.23,'f7dda8')

    def apartments(self, side):
        k = self.k
        B = k.box
        z = 706+195*side
        for level in range(3):
            self.bay(z,level*100)
            self.lod(3)
            B(0,0,-103,210,5,206,'d8c7af','tile')
            B(0,5,-203,210,95,6,CREAM)
            B(side*102,5,-103,6,95,194,'f3debd')
            B(0,91,4,210,8,16,BLUE)
            B(0,98,5,210,2,19,WHITE)
            B(side*89,1,10,18,96,12,OCHRE)
            B(-side*94,0,5,14.5,91,13,'b4c4c1')
            if level:
                self.wall(210,CREAM,[(0,35,5,71)]+[(58*s,35,24,73) for s in BOTH])
                self.balcony(side,level)
                bhide = side == -1 and level == 1
                label = ('A. M. BHIDE' if bhide else 'R. S. SODHI') if side < 0 else ''
                self.door(0,5,1,('94563a' if side<0 else '476963') if level==1 else ('73432c' if side<0 else 'a97340'),label,
                          bhide or (side>0 and level==2),bhide)
                for s in BOTH:
                    self.window(58*s,35,('748589','53606a') if side*level<1 else ('646a6b','858677'))
                    self.lantern(s*32,58,0)
            else:
                self.wall(210,CREAM,[(0,62,5,79)]+[(74*s,37,24,73) for s in BOTH])
                self.wall(68,'efdcca',[(0,35,5,71)],-61,top=81)
                self.door(0,5,-60,'81432f' if side>0 else '864e35',
                          'DR. HANSRAJ HATHI' if side>0 else '',side>0)
                self.door(0,5,-200,'88624a')
                self.porch(side)
                for s in BOTH:
                    self.window(s*74,37,('67767b','6f7e81'),True)
                    self.column(s*42,78)
                    self.lantern(52*s,64,0)
            self.lod(1)
            B(0,90,4,210,1.2,14,'536e77')
            B(-side*94,3,12,11,85,2,'c4d0cb')
            for s in BOTH:
                B(86*s,5,-.2,6,86,4,OCHRE)
            if level==2:
                self.lod(3)
                B(0,94,18,150,17,45,BLUE)
                for h in (93,103,111):
                    B(0,h,19,152,2,46,WHITE)
                self.lod(1)
                for s in BOTH:
                    for i in range(3):
                        B(s*69,84+3*i,29,5+i*2,3,9+i*6,'eadbc2')
        self.bay(z)
        self.service(side)

    def porch(self, side):
        B = self.k.box
        self.lod(2)
        B(0,76,10,109,6,30,WHITE,bevel=.58)
        B(0,82,8,112,1.7,29,'dfccb3')
        B(0,1,4,64,2,8,'d5c4aa','stone')
        B(0,3,1,63,2,3,'ede3d3','stone')
        for s in BOTH:
            B(s*32.5,5,-32,3,74,61,'f2e2c8')
            B(s*33.4,5,.32,4.9,71,5,'e9dcc7')
            B(s*30.8,5,-31,1.2,5,62,'9f8674','stone')
            B(s*67,1,2,42,7,5,'b9a78e','stone')
        self.lod(1)
        B(0,5.1,-50,31,.44,13,'88513c','fabric')
        B(0,78,-32,62,2,58,CREAM)
        B(0,76,-31,13,2,8,'ffdfa3','lightWarm')
        B(-29,47,-33,4,15,16,'b3b6a4','metal')
        B(-26.9,54,-33,.5,5,10,'555854','metal')
        B(-26.5,55,-33,.4,2.5,8,'97aa90','glass')
        self.k.path([(-29,61,-33),(-29,71,-33),(-30,73,-31),(-30,73,-1)],
                    .64,'9e947e','metal')
        if side<0:
            return
        self.lod(1)
        B(30.5,43,-30,1,17,21,'825a3d','wood',.34)
        B(29.85,44,-30,.56,15,19,'e3c5a3')
        for text,y in (('DR. HATHI',54),('M.B.B.S.',49)):
            self.k.sign(text,29.46,y,-30,17,4.4,'e3c5a3','5a3429',pi/2)

        self.lod(0)
        for t in (-38,-18):
            for x in (21,29):
                B(x,5,t,1,15,1,'805331','wood')
        for y in (6,12,19):
            B(25,y,-28,10,1,22,'8f5a3d','wood',.28)
        for j in range(4):
            for d in BOTH:
                u = -33+j%2*10+2*d
                y = 7+(j//2)*6
                self.k.ball(25,y+1,u,4.4,1,1.85,'4e3831','fabric',8)
                self.k.ball(25,y+2,u,2,.82,1.9,'b28662','fabric',8)
        self.potted(-24,5,-15,10,True)


    def service(self, side):
        """Ventilated condenser and roof drainage on the two garden walls."""
        k = self.k
        B = k.box
        self.lod(1)
        for x in (80,84):
            k.path([(x*side,316,-5),(x*side,309,2),(x*side,305,6),
                    (x*side,10,6),(x*side,6,10)],1.46,'9c9686','metal',7)
        for j in range(6):
            B(82*side,23+51*j,6,9,1.67,4,'736d60','metal')
        self.bay(706+side*300,100 if side>0 else 0,2213,0 if side>0 else pi)
        self.lod(1)
        B(45,58,6,31,20,12,'d6d6c6','metal',.49)
        k.rod((40,68,12),(40,68,13),8,'505654','metal',16)
        for x in (34,55):
            B(x,56,7,2,2,15,'887762','metal')
        k.path([(59,61,7),(66,61,7),(69,59,3),(69,49,-1)],.81,'d4bf9d','metal')
        self.lod(0)
        for j in range(11):
            B(40,61.5+j*1.2,13.15,15,.35,.39,'a29e95','metal')
        for x in (36,40,44):
            B(x,60,13.44,.28,16,.31,'b5b3a8','metal')
        for j in range(5):
            B(54,60+j,12.2,7,.34,.36,'77746a','metal')
        self.bay(706+195*side)

    def return_block(self, side):
        B = self.k.box
        for level in range(3):
            self.bay(305 if side<0 else 1106,100*level,2213,0 if side<0 else pi)
            self.lod(3)
            B(0,0,-65,206,5,130,'dec3a2')
            B(0,5,-127,206,90,6,'edb64e')
            B(0,94,-65,208,6,132,'fff1d4')
            for s in BOTH:
                B(s*100,5,-63.5,6,89,121,'efbc57')
            self.wall(206,'e8b471',[(-51,58,24,73),(51,58,24,73)],3,top=94)
            self.lod(3)
            B(0,92,5,206,7,10,BLUE)
            B(0,99,5,206,2,12,WHITE)
            for s in BOTH:
                self.window(s*51,58,('667276','878577','646e76'),level==0,4,True)
        self.lod(2)
        for s in BOTH:
            B(0,100,-65+60*s,206,13,5,'ecc37e')
            B(s*100,100,-65,5,13,116,'ecc37e')
            B(0,113,-65+60*s,206,2,6,WHITE)
            B(s*100,113,-65,6,2,116,WHITE)

    def tower(self):
        k = self.k
        B = k.box
        self.bay(706)
        self.lod(3)
        B(0,0,-103,180,5,206,'d4bf9e','tile')
        B(0,5,-203,180,295,6,CREAM)
        for s in BOTH:
            B(70*s,0,6,14,300,17,PINK)
            B(84*s,0,2,12,300,11,'b4a592')
            B(76*s,5,-3,28,295,6,CREAM)
            B(55*s,5,-3,16,90,6,CREAM)
        B(0,85,0,96,15,12,CREAM)
        for y in (91,191,291):
            B(0,y,4,180,7,16,BLUE)
            B(0,y+7,5,180,2,19,WHITE)
        for level in (1,2):
            self.bay(706,level*100)
            self.lod(3)
            B(0,0,-53,180,5,106,'e8d8bf','tile')
            B(0,0,5,126,6,10,BLUE)
            B(0,66,5,126,34,10,BLUE)
            for s in BOTH:
                B(s*61.5,6,5,3,60,10,BLUE)
            B(0,95,8,155,5,27,'e9e4d9')
            B(0,92,19,160,3.4,9,WHITE)
            self.blocks(level)
            self.lantern(0,77,10)
        self.bay(706)
        self.clock()
        self.lobby()

    def blocks(self, level):
        k = self.k
        B = k.box
        self.lod(2)
        # A dark stairwell behind the cast glass, with a diagonal rail
        # visible in silhouette and a diffuser above each half landing.
        B(0,5,-48,125,72,3,'485c67')
        B(0,58,-42,27,3,3,'f5e4b4','lightWarm')
        for i in range(11):
            x=(i-5)*10
            h=31+i*3.5*(1 if level==2 else -1)
            B(x,5,-18,9.96,h+9,8,'7f7771','stone')
            B(x,h+14,-11,.6,16,1,'574445','metal')
        k.path([(-55,61-19*(1 if level==2 else -1),-11),(55,61+19*(1 if level==2 else -1),-11)],.96,'60412f','wood')
        for i in range(6):
            for j in range(3):
                x = (i-2.5)*20
                y = 16+j*20
                B(x,y-9.5,8,19,19,6,('698d94','7a999b','77989e','638590')[(i+level+j)%4],'vitreous')
        for j in range(-3,4):
            B(j*20,5,10.8,2,62,4,WHITE)
        for i in range(4):
            B(0,5+20*i,10.8,122,2,4.3,WHITE)
        B(0,66,11,123,2.2,7,CREAM)
        self.lod(1)
        for i in range(6):
            for j in range(3):
                x,y = (i-2.5)*20,16+j*20
                for m in range(4):
                    t = pi*.5*m
                    def polar(a,r,d):
                        return (x+r*cos(a),y+r*sin(a),d)
                    # Four sloping pressed facets round a raised viewing pane.
                    k.face((polar(t-.25*pi,13,11),polar(t+.25*pi,13,11),
                            polar(t+.25*pi,11,11.95),polar(t-.25*pi,11,11.95)),
                           'a1c6c7' if m in (0,3) else '4b6870','glass')
                    if level==1:
                        k.face((polar(t,1.15,11.3),polar(t-.47,4.4,11.9),
                                polar(t,8,11.6),polar(t+.47,4.4,11.9)),'abd1c2','glass')
                        q = t+pi/4
                        k.face((polar(q,1.76,11.4),polar(q-.3,4,11.6),
                                polar(q,7.4,11.5),polar(q+.3,4,11.6)),'337f85','glass')
                if level==1:
                    k.rod((x,y,11.29),(x,y,12.22),2.28,'e6bf6d','glass',8)

    def clock(self):
        k = self.k
        B = k.box
        self.lod(3)
        # Raised stepped pediment behind the surveyed clock. The recessed
        # arched niche and the two frame piers project west over the cornice.
        B(0,300,-6,154,39,32,PINK)
        B(0,337,-36,142,51,43,'cd8390')
        B(0,349,-12,96,44,7,'61818b')
        for s in BOTH:
            B(s*54,348,-5,27,47,37,'d4868f',bevel=.47)
            B(s*48,349,14,5,45,3,CREAM)
            B(s*60,347,14,9,49,4,'e7a2a4')
            B(s*53,388,11,33,7,13,'f8dfbf')
        for y,w,h,c in [(394,147,6,BLUE),(400,155,3,WHITE),(403,147,4,PINK),(407,126,4,CREAM)]:
            B(0,y,-8,w,h,51,c,bevel=.47)
        self.lod(2)
        for i in range(24):
            def arc(j,d,z):
                t=j*pi/24
                return ((31+d)*cos(t),364+(25+d)*sin(t),z)
            k.face([arc(i,0,12),arc(i+1,0,12),arc(i+1,4,12),arc(i,4,12)],WHITE)
            k.face([arc(i,0,12),arc(i,0,-8),arc(i+1,0,-8),arc(i+1,0,12)],'d5b588')
        for s in BOTH:
            B(s*33,348,7,4,17,11,WHITE)
        B(0,349,4,44,5,11,GILT)
        k.ball(0,367,2,8,11,5,'e3a04e','brass',12)
        k.rod((0,375,2),(0,382,2),6,GILT,'brass',12,1)
        self.lod(3)
        B(0,305,11,124,29,3,'7199ab')
        B(0,338,-6,163,7,45,BLUE)
        B(0,345,-6,159,3,44,WHITE)
        k.rod((0,346,4),(0,346,10),21,CREAM,'plaster',32)
        k.rod((0,346,10),(0,346,11),17,OCHRE,'plaster',32)
        self.lod(2)
        k.rod((0,319,12),(0,319,14),13.5,WHITE,'metal',32)
        k.rod((0,319,14),(0,319,14.8),11.8,'4f7789','metal',32)
        for p in ((-5,325,15.2),(8,324,15.2)):
            k.rod((0,319,15.2),p,.94,WHITE,'metal',6)
        self.lod(1)
        for j in range(12):
            u,v = cos(j*pi/6),sin(j*pi/6)
            k.rod((9.3*u,319+9.3*v,15),(11*u,319+11*v,15),.48,GILT,'metal',5)
        k.rod((0,319,14),(0,319,16.1),1.2,GILT,'metal')

    def lobby(self):
        k = self.k
        B = k.box
        self.lod(2)
        B(0,1,16,142,4,53,'e4caa7','tile',.25)
        B(0,1,47,154,2,9,'e9d7bf','stone',.18)
        B(0,85,10,136,10,43,WHITE,bevel=.49)
        B(0,86,32,131,3,2,'e4be88')
        B(0,78,32,27,21,2,'e8d7ab','metal',.28)
        B(0,79,33.5,25,19,2,'1e645f','metal')
        k.sign('A',0,88.5,34.61,21.7,17.8,'1e645f','fff8e6')
        # Elliptical reveal with soffit and proud white archivolt.
        def point(i, r=0, z=12):
            a = i*pi/36
            return ((47+r)*cos(a),54+(29+r)*sin(a),z)
        for i in range(36):
            a,b = point(i),point(i+1)
            k.face((b,a,(a[0],88,12),(b[0],88,12)),'d7bda1')
            k.face((a,b,point(i+1,0,-3),point(i,0,-3)),'bf9f86')
            k.face((point(i+1,0,14),point(i,0,14),point(i,4,14),point(i+1,4,14)),WHITE)
            k.face((point(i,0,14),point(i+1,0,14),b,a),'d7bda1')
        self.lod(1)
        k.path([point(i,4,13.7) for i in range(37)],.67,'f4e7cc','plaster',5)
        for i in range(-4,5):
            B(i*14,5.04,15,.21,.13,52,'bb9f82','tile')
        for s in BOTH:
            self.column(55*s,86,True)
            self.lod(2)
            B(51*s,4,-39,5,91,76,'ebd3b9')
            B(50*s,5,-39,6,11,76,'bb8769')
            B(51*s,81,-37,8,4,74,CREAM)
            B(77*s,1,17,17,10,27,'aa6145','stone',.54)
            B(77*s,11,17,19,2,28,'dfaa75','stone',.44)
            self.lod(1)
            B(77*s,13,17,15,.19,24,'4f3a2c','soil')
            for j in (-1,0,1):
                self.plant(77*s,13,17+j*7,15+4*(j==0),False)
            for z in (-20,-48):
                B(s*47,51,z,3,15,7,'324250','metal')
                B(s*45,53,z,3,11,5,'ffe6a0','lightWarm')
        for z in (-21,-55):
            k.rod((0,95,z),(0,98,z),7,'f9eab8','lightWarm',16,10)
            k.rod((0,98,z),(0,100,z),11,INK,'metal',16)
        self.lod(2)
        B(0,94,-41,101,6,78,CREAM)
        B(0,5,-59.5,95,9,26,'dfc9af','tile')
        for i in range(4):
            B(0,5+i*2.2,-12-i*10,94,2.25,10,'a78f80','stone')
            B(0,6.4+i*2.2,-11.5-i*10,94,1,10.9,'dfc9af','tile',.2)
        for s in BOTH:
            B(43*s,5,-78,14,90,5,'efddc7')
            B(18*s,14,-72,36,70,4,'603823','wood')
            for h in (18,50):
                B(s*18,h,-69.58,29,27,2,'824c31','wood')
                B(s*18,h+1,-68.52,26,25,1.4,'bf8955','wood')
                B(s*18,h+2,-67.74,24,23,1.5,'804932','wood',.49)
            self.lod(1)
            for h in (32,46):
                k.rod((s*4,h,-69),(s*4,h,-62),1.08,GILT,'brass')
            k.rod((s*4,32,-62),(s*4,46,-62),1,'ffdc85','brass')
            self.lod(2)
        B(0,84,-76,92,10,7,'efddc7')
        B(0,82,-73,81,3,11,'68402a','wood')


    def stairs(self):
        """Dogleg flights behind the double doors to the upper apartment landings."""
        k = self.k
        B = k.box
        self.bay(706)
        self.lod(2)
        for s in BOTH:
            B(90*s,5,-155,6,295,90,CREAM)
            B(90*s,5,-23,6,295,34,CREAM)
            B(90*s,5,-92,6,295,36,CREAM)
            B(90*s,5,-57,6,95,34,CREAM)
            for h in (105,205):
                B(90*s,h+68,-57,6,27,34,CREAM)
                B(90*s,h,-57,3,68,34,'985b3e','wood')
        self.lod(0)
        B(0,8,-89,96,6,37,'d3c3af','tile')
        for h,height in ((14,91),(105,100)):
            for s in BOTH:
                B(60*s,h-5,-152,60,5,92,'d3c3af','tile')
            B(0,h+height*.5-5,-187,66,5,26,'cdb8a6','tile')
            for sign in BOTH:
                # Two mirrored nine-tread runs. On upper floors the landings
                # meet the open ends of the existing full-width floor slab.
                base = h+(0 if sign<0 else height/2)
                for step in range(9):
                    y = base+(step+1)*height/18
                    z = -140+sign*8*(step-4)
                    B(sign*16,y-6,z,31,6,8.02,'c3b19e','tile')
                    if step%2==0:
                        B(sign*2,y,z,1.25,31,1.25,INK,'metal')
                k.rod((sign*2,base+31+height/18,-140-sign*32),
                      (sign*2,base+31+height/2,-140+sign*32),1,INK,'metal')

    def terrace(self):
        k = self.k
        B = k.box
        self.bay(706)
        self.lod(3)
        B(0,300,-103,603,6,216,'d6c3a9','tile')
        B(0,306,-206,600,15,7,'e8d7bc')
        B(0,321,-206,602,3,10,WHITE)
        for s in BOTH:
            B(s*187,306,0,226,15,8,BLUE)
            B(s*187,321,0,226,3,12,CREAM)
            B(s*297,306,-104,6,15,202,CREAM)
            B(s*297,321,-104,9,3,202,WHITE)
        self.lod(2)
        B(-128,306,-148,111,5,58,'bca995','stone')
        for x in (-154,-103):
            k.rod((x,311,-148),(x,351,-148),23,'454849','metal',18)
            k.rod((x,351,-148),(x,356,-148),23,'4d5355','metal',18,12)
            k.rod((x,356,-148),(x,358,-148),12,'373c3e','metal',18)
            self.lod(1)
            for h in (312,321,330,339,348):
                k.rod((x,h,-148),(x,h+2,-148),23.8,'353839','metal',18)
            k.path([(x,315,-127),(x,315,-118),(x,310,-113),(x,306,-113)],1.6,'a5a6a1')
            self.lod(2)
        self.lod(1)
        k.path([(-154,310,-119),(-154,310,-113),(-103,310,-113),(-103,310,-119)],
               1.6,'a5a6a1')
        k.rod((-277,309,-113),(277,309,-113),1.6,'a5a6a1')
        for x in (-277,277):
            k.path([(x,309,-113),(x,309,-34),(x,314,-28),(x,314,-5)],1.36,'a5a6a1')
            k.rod((x-2,315,-5),(x+2,315,-5),1.5,'a5a6a1')
            for z in (-38,-66,-94):
                B(x,306,z,5,2.25,3,'b7aea1','stone')
