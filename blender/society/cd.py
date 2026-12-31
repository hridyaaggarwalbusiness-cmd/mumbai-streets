"""C and D wings. Local +Z looks out from each lobby into the compound.

The façade datum is the finished plaster face. Deep reveals are open from
both sides and each balcony lands on the 107 or 207 survey plane. All
distances are in units of 30 mm. No primitives from the HTML are imported.
"""
from math import pi, cos, sin
from random import Random


WHITE, CREAM, ASH = 'fff8e9', 'f2e6ce', 'c4b192'
BLUE, PALE, SHADOW = '77a5bf', 'a2c4cd', '507589'
INK, BRONZE, GOLD = '292527', '5c4237', 'cea155'
TEAK, HONEY, DARK = '95563a', 'bd8054', '5c3021'
SIDES = (-1, 1)


def build(k):
    Wing(k, 'C', 722, 305, 0, 392).build()
    Wing(k, 'D', 1812, 1106, pi, 400).build()


class Wing:
    def __init__(self, k, name, x, z, angle, width):
        self.k = k
        self.b = k.box
        self.name = name
        self.X, self.Z, self.r = x, z, angle
        self.w = width
        self.cx = (width/2 + 74)/2
        self.pink = 'df9b98' if name == 'C' else 'ba6363'
        self.seed = Random(141 + x)
        self.origin()

    def origin(self, x=0, y=0, z=0, angle=0):
        self.local = (self.X+x*cos(self.r)-z*sin(self.r),
                      self.Z+x*sin(self.r)+z*cos(self.r), self.r+angle, y)

    def level(self, lod):
        self.k.part('wing'+self.name, lod)
        self.k.frame(*self.local)

    def build(self):
        b = self.b
        for floor in range(3):
            y = floor*100
            self.origin(y=y)
            self.level(3)
            b(0, 0, -65, self.w, 5, 130, 'd2baa1', 'tile')
            # Cut the walls into piers, lintels and sills around each opening.
            for s in SIDES:
                x = s*self.cx
                tone = ('edaf4f' if floor<2 else 'fbe4b6') if self.name=='D' else CREAM
                start = 77
                end = self.w/2
                opening = 17.5 if floor else 37
                width = self.cx-opening-start
                b(s*(start+width/2), 5, -3, width, 95, 6, tone)
                width = end-self.cx-opening
                b(s*(end-width/2), 5, -3, width, 95, 6, tone)
                head = 71 if floor else 73
                b(x, head, -3, 2*opening, 100-head, 6, tone)
                if not floor:
                    b(x, 5, -3, 74, 19, 6, tone)
                b(s*70, 0, 4, 14, 100, 21, self.pink, bevel=.46)
                b(s*(end-8.5), 0, 2, 16, 100, 12, 'aca599', bevel=.45)
                b(s*(end-8.5), 89, 4, 17, 3, 12, ASH)
                b(s*(end-8.5), 0, 4, 17, 3.1, 12, ASH)
                if not floor:
                    b(s*55, 5, -3, 16, 95, 6, CREAM)
                    b(s*((end+78)/2), 0, .4, end-78, 7.5, 2, '91857c', 'stone')
            b(0, 91, 4, self.w, 7, 16, BLUE)
            b(0, 98, 5, self.w, 3, 19, WHITE)
            b(0, 89.9, 5, self.w-1, 1.1, 13, SHADOW)
            if floor:
                self.transom(floor)
            else:
                self.entry()
            for s in SIDES:
                self.origin(s*self.cx, y)
                if floor:
                    self.balcony(s, floor)
                else:
                    self.window(74, True, True, s)
                    self.flower_box()
                # Windowed return on the blue gate side and other exposed gables.
                west = self.name == 'C' and s == -1
                self.origin(s*self.w/2, y, -65, -s*pi/2)
                self.level(3)
                tone = 'edb44e' if west else ('f3d698' if s > 0 else CREAM)
                for side in SIDES:
                    b(47*side, 5, -2, 36, 95, 6, tone)
                b(0, 5, -2, 58, 19, 6, tone)
                b(0, 73, -2, 58, 27, 6, tone)
                b(0, 92, 3, 130, 7, 10, BLUE)
                b(0, 99, 3, 130, 2, 12, WHITE)
                self.window(58, floor == 0, west, s)
            self.rear(floor)
        self.origin()
        self.roof()

    def rear(self, floor):
        # Service elevation. Each light has real depth and a drip sill.
        b = self.b
        self.origin(0, 100*floor, -130, pi)
        self.level(3)
        bay = self.w/4
        for j in range(4):
            x = (j-1.5)*bay
            for s in SIDES:
                b(x+s*(bay+43)/4, 5, -3, (bay-43)/2, 95, 6, 'e6d6bc')
            b(x, 5, -3, 43, 23, 6, 'e6d6bc')
            b(x, 74, -3, 43, 26, 6, 'e6d6bc')
            b(x, 28, -4, 43, 46, 1, '627077', 'glass')
            self.level(2)
            for i in (-20.5, 0, 20.5):
                b(x+i, 28, -2.9, 1.7, 46, 2.1, WHITE, 'metal')
            for h in (26, 74):
                b(x, h, 2, 49, 2, 11, WHITE)
            self.level(3)
        b(0, 95, 0, self.w, 5, 6, PALE)
        self.level(2)
        for sign in SIDES:
            x = sign*bay
            self.k.rod((x, 1, 5), (x, 101, 5), 1.94, '99958d', n=8)
            for h in (17, 81):
                self.k.rod((x, h, 5), (x, h+2.2, 5), 2.3, '8e8173', n=8)
                b(x, h, 2.3, 4, 2.2, 4, BRONZE, 'metal')
        if floor:
            x = (-1 if floor == 2 else 1)*bay*1.43
            b(x, 6, 7, 30, 17, 13, 'efe8d2', 'metal', .6)
            self.level(1)
            self.k.rod((x-4, 15, 13), (x-4, 15, 14), 7, '4f4e4a', n=14)
            for i in range(-4,5):
                b(x-4+1.35*i, 9+abs(i)*.46, 14.4, .52, 12-.92*abs(i), .5, 'c8c4b7', 'metal')
            self.k.path([(x+14, 13, 7), (x+20, 13, 7), (x+20, 22, 7),
                         (x+20, 24, -1)], .92, '9d9e92')

    def window(self, w, grille, featured, s):
        k, b = self.k, self.b
        self.level(3)
        n = 4 if w > 65 else 3
        pane = (w-3)/n
        for i in range(n):
            x = pane*(i-(n-1)/2)
            z = -4.25 + 1.13*(i%2)
            warm = (i == 1 and s == 1 and featured)
            b(x, 25, z, pane, 47, .6, 'bda58c' if warm else self.seed.choice(
                ('6c8087', '71878b', '657777', '788485')), 'glass')
        self.level(2)
        for i in range(n+1):
            b((i-n/2)*pane, 24, -1.13, 1.86, 49, 3.2, 'faf6e8', 'metal')
        for h in (24, 71):
            b(0, h, -1, w+.2, 2, 4, WHITE, 'metal')
        b(0, 21.2, 2, w+6, 2.8, 12, 'd8c9b3', 'stone', .28)
        b(0, 23, 2, w+7, 1, 13, WHITE, 'stone')
        b(0, 73, 3, w+8, 2.6, 13, WHITE)
        if featured:
            # Three courses of Mangalore tiles over a thin sloped chajja.
            b(0, 75.4, 9, w+10, 1.3, 19, 'c57958', 'tile')
            for i in range(3):
                z = 3.6 + 6*i
                h = 80.3 - 1.46*i
                b(0, h-.96, z, w+10, 1.54, 6.4, 'c97956', 'tile', .24)
            self.level(1)
            for i in range(18):
                x = (i-8.5)*(w+9)/17
                k.rod((x, 81.4, 0), (x, 76.9, 19), .71, 'dd9069', 'tile', 6)
            # Pleated linen is visible between the frame and sliding glass.
            b(0,25,-12,w,47,1,'534d45')
            for i in range(30):
                if abs(i-(12+s*4)) < 3+1.6*cos(w):continue
                def fold(j):
                    return (j/30-.5)*w, -7+1.25*cos(j*1.83)
                l,z = fold(i)
                r,t = fold(i+1)
                k.face([(l,25,z),(r,25,t),(r,72,t),(l,72,z)],
                       ('b6b0a0','d3cbb6','d4c3a2')[i%3], 'fabric')
            for q in SIDES:
                b(q*(w/2-5), 71, 5, 2.7, 4.6, 7, ASH)
                b(q*.9, 42, 1.1, .9, 6, 1.1, ASH, 'metal')
        if not featured:
            b(0,25,-14,w,47,1,'484543')
            for i in range(16):
                if 4<i<9:continue
                a=(i/16-.5)*w
                k.face([(a,25,-9),(a+w/16,25,-8),(a+w/16,72,-8),(a,72,-9)],
                       ('b89982','e9d7bd','8e969b')[i%3],'fabric')
        if grille:
            self.level(1)
            for i in range(-4,5):
                x = (w-2.4)*i/8
                b(x, 24, 5.2, .72, 49, .85, INK, 'metal')
            for h in (25, 34, 46, 58, 69, 72):
                b(0, h, 5.74, w, .67, .72, INK, 'metal')
            self.level(0)
            if featured:
                for i in range(-3,4):
                    x = (w-2.4)*i/8
                    for h in (40, 52):
                        k.path([(x,h-6,6.3),(x+3.5,h,6.3),(x,h+6,6.3),
                                (x-3.5,h,6.3)], .29, '403739', n=4, closed=True)

    def flower_box(self):
        b = self.b
        self.level(2)
        b(0, 9.6, 9, 74, 6.9, 16, 'ae634c', 'tile', .48)
        b(0, 16.3, 9, 75.6, 1.4, 17.5, 'cd8962', 'tile', .24)
        b(0, 17.7, 9, 73, .4, 15, '614637', 'soil')
        for side in SIDES:
            b(26*side, 5, 5.3, 4.7, 4.9, 11, '837469', 'stone')
        self.level(1)
        for i in range(-2,3):
            self.plant(13.2*i, 18, 10, self.seed.uniform(.64, 1), flower=i%2)

    def plant(self, x, y, z, scale, flower=False):
        for i in range(9):
            theta = i*2.4 + x
            h = self.seed.uniform(9.5,18)*scale
            self.k.instance('leaf', x+cos(theta)*2.5*scale, y-.5, z+sin(theta)*2.5*scale,
                            5*scale, h, 9*scale, self.seed.choice(
                            ('476c36','607e3b','88994b','588047','94a753')), 'leaf', theta)
        if flower:
            for i in range(3):
                t = i*2.1
                self.k.instance('flower', x+3*cos(t), y+10.5*scale, z+3*sin(t),
                                3.5, 3.5, 3.5, ('df7056','fee79e','d24a59')[i], 'leaf', t)

    def transom(self, floor):
        b, k = self.b, self.k
        self.level(3)
        b(0, 1, 3, 126, 5, 16, BLUE)
        b(0, 67, 3, 126, 33, 16, BLUE)
        for s in SIDES:
            b(s*61.5, 5, 3, 3, 62, 16, BLUE)
        if self.name=='D':
            # Raked enclosure on the middle bay, stepped cream balusters
            # above blue plaster. Retain the outer balcony platforms.
            b(0,5,-9,126,63,5,'7ca4a6' if floor==1 else 'aba18e')
            b(0,5,-5,36,62,4,TEAK,'wood')
            b(0,7,-2,30,54,3,'b67d4e','wood')
            for s in SIDES:
                b(s*36,5,-5,27,39,4,'b9d5c8','glass')
                for j in range(4):b(s*(23+9*j),5,-2,.87,40,3,WHITE,'metal')
                for j in range(2):b(s*36,5+39*j,-2,29,1.6,3,WHITE,'metal')
            b(0,0,11,123,5,43,WHITE,bevel=.5)
            b(0,31,28,123,3,5,WHITE,bevel=.49)
            self.level(2)
            for i in range(-10,11):
                x=i*5.74
                if floor==2:
                    k.sweep([(x,y,28) for y in (5,9,12,19,25,28,31)],
                            [2.25,1.95,1.23,1.95,1.04,1.82,2.1],WHITE,'stone',7,False)
                else:b(x,5,28,.81,26,.81,'595249','metal')
            return
        b(0,5,-31,124,65,3,'475864')
        for i in range(6):
            for j in range(4):
                x=i*20-58+4*j
                if i==floor or (i==3 and floor==2):continue
                b(x,6,-16+j%2,4,58,2,'b3a882' if j%2 else '7a8381','fabric')
        # Cast green glass and pale enamel petals, separated by cement muntins.
        for i in range(6):
            for j in range(3):
                x, y = (i-2.5)*20, 16+20*j
                c = self.seed.choice(('649292','69868e','81a6a8','74909b'))
                self.level(3)
                b(x, y-10, 8.5, 20, 20.1, 5, c, 'vitreous')
                if floor == 1:
                    self.level(1)
                    for p in range(8):
                        a = (p+.5)*pi/4
                        # Individually faceted star petals around the amber boss.
                        def point(u,v):
                            return x+u*cos(a)-v*sin(a), y+u*sin(a)+v*cos(a), 11.24
                        k.face([point(1,0),point(5,-1.96),point(8.25,0),point(5,1.96)],
                               '579491' if p%2 else '9cc7ba', 'vitreous')
                    k.rod((x,y,11.22), (x,y,11.72), 1.89, 'ddb85f', 'brass', 7)
                else:
                    self.level(0)
                    # Cut corners of the upper row catch oblique light.
                    for s in SIDES:
                        k.face([(x+s*8.6,y-8,11.34),(x+s*7.4,y-7,11.08),
                                (x+s*7.4,y+7,11.08),(x+s*8.6,y+8,11.34)][::-s],
                               '91acaf', 'glass')
        self.level(2)
        for j in range(7):
            b((j-3)*20, 5, 11.5, 1.68, 62, 4, WHITE)
        for j in range(4):
            b(0, 5.12+20*j, 11.66, 122, 1.77, 4, WHITE)
        b(0, 67, 12, 124, 2, 6.4, WHITE, bevel=.25)
        b(0, 94, 10, 154, 5, 24, WHITE, bevel=.4)
        b(0, 92, 19, 158, 2, 10, 'dfd9cb')
        self.light(0, 76, 11)

    def light(self, x, y, z):
        self.level(1)
        b, k = self.b, self.k
        b(x, y-2, z+.6, 3.6, 8.4, 1.3, BRONZE, 'metal')
        b(x, y-.8, z+2.4, 1, 1.1, 5, INK, 'metal')
        z += 4.5
        for h,r,t,d,c,mat in ((-1.5,1,2.66,1.95,BRONZE,'metal'),
                              (.45,2.15,2.6,5.9,'ffdb97','lightWarm'),
                              (6.35,3.51,.5,2.4,INK,'metal')):
            k.rod((x,y+h,z),(x,y+h+d,z),r,c,mat,6,t)
        self.level(0)
        for i in range(6):
            a = pi*i/3
            k.rod((x+2.19*cos(a), y+.45, z+2.19*sin(a)),
                  (x+2.65*cos(a), y+6.37, z+2.65*sin(a)), .21, BRONZE, n=4)
        k.ball(x,y+9.15,z,.64,.87,.64,GOLD,'brass',6)

    def entry(self):
        k, b = self.k, self.b
        self.level(3)
        b(0, 85, 10, 136, 10, 43, WHITE, bevel=.5)
        b(0, 86, 31.6, 131, 3, 2, 'e2ba89')
        b(0, 84.4, 9, 126, 1.1, 37, 'ecd9ba')
        b(0, 85, -3, 102, 15, 6, CREAM)
        b(0, 5, -78, 105, 95, 5, CREAM)
        for s in SIDES:
            b(s*51, 5, -39, 6, 95, 76, 'edd9be')
            b(s*55, 0, 9, 14.5, 86, 14, WHITE, bevel=.3)
            for y,w,h,c in ((1,17,7,'a0927e'), (8,16,3,CREAM), (69,16,6,'d3c4ad'),
                            (75,18,5,CREAM), (80,21,5,WHITE)):
                b(s*55, y, 9, w, h, w, c, bevel=.29)
            b(s*55, 10, 16.6, 11, 59, 1.8, self.pink)
            b(s*55, 13, 17.3, 7, 53, 1.2, CREAM)
        # True elliptical opening, including intrados and two stepped archivolts.
        for j in range(32):
            p, q = j*pi/32, (j+1)*pi/32
            def arch(a, r, z):
                return ((47+r)*cos(a),54+(29+r)*sin(a),z)
            for z, sign in ((12,1),(-5,-1)):
                k.face([arch(q,0,z),arch(p,0,z),(47*cos(p),86,z),
                        (47*cos(q),86,z)][::sign], 'e9d1b6')
            k.face([arch(p,0,12),arch(q,0,12),arch(q,0,-5),arch(p,0,-5)],'d5bfa7')
            for r, t, z, c in ((0,3.2,13,WHITE),(3.2,4.5,12.5,'d9c5a5')):
                k.face([arch(q,r,z),arch(p,r,z),arch(p,t,z),arch(q,t,z)],c)
                k.face([arch(p,r,z),arch(q,r,z),arch(q,r,12),arch(p,r,12)],c)
                k.face([arch(q,t,z),arch(p,t,z),arch(p,t,12),arch(q,t,12)],c)
        self.level(2)
        b(0, 78, 32.6, 27, 21, 2.7,'b1905f','brass',.46)
        b(0, 79, 34.1, 25, 19, 1.1,'19574f','metal',.32)
        k.sign(self.name,0,88.5,34.75,16,17,'19574f',WHITE)
        b(0, .9, 16, 142, 4.1, 53, 'e7d7bf','tile',.24)
        b(0, .9, 47, 154, 2.1, 9, 'ddcab0','stone',.19)
        for i in range(4):
            z = -11.5-10*i
            b(0, 5, z-.5, 95, 1.6+i*2.2, 10, 'b69681','stone')
            b(0, 6.6+i*2.2, z, 96, .8, 11, 'ead8c3','tile',.14)
        b(0, 5, -61, 96, 9, 29, 'e5d4c1','tile')
        for s in SIDES:
            b(s*47.6, 5, -39, 1.2, 14, 74, 'ad765f','stone')
            b(s*47.3, 19, -39, 2.1, 1, 74, 'dab594','stone')
            b(s*47.5, 82, -39, 3, 4, 74, CREAM)
            b(s*77, 1, 17, 17, 10.8, 27, '9d5442','tile',.4)
            b(s*77, 11, 17, 19, 2, 28, 'db9a68','tile',.32)
            b(s*77, 13, 17, 16, .3, 25, '704632','soil')
            self.plant(s*77, 13.2, 17, 1.45, s > 0)
        self.level(1)
        for x in range(-56,57,14):
            b(x, 5, 15, .21, .075, 52, 'ad9280', 'tile')
        for z in (2,16,30):
            b(0, 5, z, 140, .06, .22, 'ad9280', 'tile')
        for s in SIDES:
            for z in (-20,-48):
                b(46.6*s, 51, z, 2.7, 15, 7, INK, 'metal', .28)
                b(44.3*s, 53, z, 3.2, 11, 4.9, 'ffd195', 'lightWarm', .48)
            z = -21 if s < 0 else -55
            k.rod((0,97,z),(0,100,z),8,BRONZE,n=12)
            k.rod((0,95,z),(0,97,z),5,'ffe8be','lightWarm',12,7)
            self.door(s*18, 14, -72, s, None)
            self.level(1)
        b(0, 81, -72, 85, 4, 9, WHITE, bevel=.38)
        b(0, 85, -72, 89, 1.8, 10, 'd5ba93', bevel=.32)
        self.level(0)
        # House meter enclosure and protected conduits on the right return.
        b(46, 39, -61, 4, 18, 12, '898b86', 'metal', .32)
        b(43.7, 48, -61, 1, 6, 9, INK, 'metal')
        b(43, 50, -61, .55, 2.8, 5.5, 'a2c8cb','glass')
        for z in (-64,-60):
            k.path([(46,57,z),(46,75,z),(46,78,z-3),(46,78,-76)], .5, '9e9b96')
        for z in (-30,-37):
            b(-45, 30, z, 6, 10, 6.9, '4e7370','metal',.31)
            b(-41.8, 37, z, .55, 1, 5.5, INK, 'metal')

    def door(self, x, y, z, side, name):
        """Panel-and-rail teak joinery. Two mirrored leaves at the lobby."""
        lobby = name is None
        k,b = self.k,self.b
        self.level(2)
        tone = self.seed.choice((TEAK, '8b4a30', '815036', '975f3f'))
        if lobby:
            tone = '8a4f30'
        elif self.name=='D' and side<0:
            tone = '4a766d'
        elif self.name=='C' and side>0:
            tone = '985f38'
        b(x,y,z-.6,36 if lobby else 35,66,4,DARK,'wood')
        b(x,y+.5,z+1.4,34,65.2,1.3,tone,'wood',.23)
        for j in SIDES:
            if not lobby or side == j:
                b(x+18.6*j,y,z+1,2.7,68,6,DARK,'wood',.22)
                b(x+21*j,y,z,2.5,68,5,'ebd7b4',bevel=.27)
        b(x,y+65.8,z+1,40 if not lobby else 36,2.2,5,DARK,'wood')
        if not lobby:
            b(x,y+68,z+1,46,3,8,WHITE,bevel=.29)
            b(x,y+71,z+1,48,1.2,9,ASH)
            b(x,y,z+2,38,2.7,8,'d3bd99','stone',.24)
        self.level(1)
        # Raised fields in stepped mouldings.
        for h, height in (((4,16),(23,17),(43,18)) if not lobby and self.name=='C' and side>0 else ((4,22),(30,32))):
            for i in ([0] if lobby else [-1,1]):
                w = 28 if lobby else 13
                centre = x+i*7.3
                b(centre,y+h,z+2.06,w,height,.62,DARK,'wood')
                b(centre,y+h+.76,z+2.38,w-1.52,height-1.52,.61,HONEY,'wood')
                b(centre,y+h+1.69,z+2.75,w-3.38,height-3.38,.61,tone,'wood',.18)
        lock = x+(-side if lobby else 1)*13.4
        b(lock,y+26,z+2.8,2.3,12,1,GOLD,'brass')
        k.path([(lock,y+28,z+2.9),(lock,y+28,z+5.6),(lock,y+37,z+5.6),
                (lock,y+37,z+2.9)], .62, 'f8ce71', 'brass', 7)
        self.level(0)
        for h in [6,31,55]:
            hinge = x+(1 if lobby and side>0 else -1)*16.95
            k.rod((hinge,y+h,z+2.2),(hinge,y+h+4,z+2.2),.52,'a2815b','brass',6)
        k.rod((lock,y+27,z+3.34),(lock,y+27,z+3.7),.45,DARK,n=6)
        if lobby:
            return
        k.rod((x,y+42,z+2.1),(x,y+42,z+2.65),.89,GOLD,'brass')
        k.rod((x,y+42,z+2.65),(x,y+42,z+2.75),.47,INK)
        b(x+26,y+35,.91,3.5,5.2,2,BRONZE,'metal',.28)
        k.rod((x+26,y+37.6,1.92),(x+26,y+37.6,2.35),1,'f1d695','brass')
        b(x-31,y+38,.85,15.5,5.9,1.8,BRONZE,'wood',.34)
        k.sign(name,x-31,y+41,1.83,14,4.7,'724530','ffe7b1')
        if self.seed.random() > .32 or 'IYER' in name:
            for i in range(23):
                h = y+65-4.9*abs(sin(i*pi/11))
                k.instance('flower',x+1.52*(i-11),h-1,z+4.2,2,2.5,2,
                           ('e2a822','e07929','a43328')[i%3], 'leaf', i)

    def balcony(self, side, floor):
        k, b = self.k, self.b
        self.level(3)
        b(0,0,17,101,6.45,42,'e0d0b2',bevel=.44)
        b(0,6.4,17,101,.6,42,'f6ebd5','tile')
        b(0,-5.7,38,101,12.55,4,BLUE,bevel=.32)
        for j in SIDES:
            b(j*51, 5, 4, 6, 86, 12,'b8c2bb')
            for t in range(3):
                b(j*44, -12+t*3, 29, 5+1.8*t, 3, 9+6*t, 'e4d5bf')
        b(0,-4.5,40,93,9.8,1.3,'9ab3ad' if self.name=='C' else 'e3ba8c')
        for y in (-5.8,5.1):
            b(0,y,39,102,1.5,5.2,WHITE,bevel=.23)
        self.level(2)
        for y in (8.15,36.1):
            b(0,y,37,101.5,1.19,1.4,WHITE if self.name=='D' else INK,'metal')
            for j in SIDES:
                b(j*50,y,19,1.3,1.19,37,INK,'metal')
        for x in (-50,-25,0,25,50):
            b(x,7,37,1.15,30,1.19,INK,'metal')
        for j in SIDES:
            for index in range(5):
                b(j*50,7,6+6.2*index,.86,29,.95,INK,'metal')
        self.level(1)
        # Eight forged S bars share four posts. Their taper is read from
        # the silhouette, so use square stock and spend the points on bends.
        for index in range(8):
            m = (index-3.5)*12.5
            turns = []
            for i in range(13):
                t = i/12
                r = 4.72-3.9*t
                a = -.56+7.11*t
                turns.append((r*cos(a), 8.03+r*sin(a)))
            k.path([(m+s*u,22.6+s*v,37) for s in SIDES
                    for u,v in (turns[::-1] if s<0 else turns)],.298,'efded3' if self.name=='D' else '554640',n=4)
            for s in SIDES:
                b(m+s*turns[3][0], 33.84 if s>0 else 8.74,37,.82,2.69,.84,INK,'metal')
            k.rod((m,22.6,36.5),(m,22.6,37.76),1.19,BRONZE,n=6)
        # Raised limewash relief on the blue balcony face. A low-cost
        # sculpted ribbon gives way to detailed brass studs at close range.
        for i in range(5):
            m = (i-2)*17.5
            for s in SIDES:
                for step in range(13):
                    def point(j, d):
                        a = j*2*pi/13
                        return (m+s*(4+(3.91-d)*cos(a)),.42+(3.14-d)*sin(a),40.78)
                    k.face([point(step,0),point(step+1,0),point(step+1,1.2),
                            point(step,1.2)][::s],WHITE)
            k.rod((m,.42,40.7),(m,.42,41.3),1.5,'b79969','brass',6)
        for j in SIDES:
            self.light(33*j, 58, 0)
            self.level(1)
            x = 39*j
            k.instance('pot', x,7,25,11,9,11,
                       self.seed.choice(('a45139','91452c','c67149')),'tile')
            self.plant(x,15.4,25,self.seed.uniform(.7,1.12),j==side)
        b(0,7,12,30,.35,13,'804036','fabric')
        for z in (8,16):
            b(0,7.35,z,30,.09,.6,'d9b479','fabric')
        self.level(0)
        for i in range(-3,4):
            b(i*13,7,17,.15,.06,34,'bcafa2','tile')
        for z in (13,26):
            b(0,7.01,z,100,.04,.23,'bcafa2','tile')
        # Laundry draped over the top rail. A shaped fold wraps both faces.
        if (self.name=='C' and floor==1 and side<0) or (
                self.name=='D' and floor==2 and side>0):
            self.level(1)
            for i in range(22):
                for j,(y,z) in enumerate(((21,35),(36,35.6),(37.59,36.8),
                                           (36.7,38.36),(23,38.8),(21.2,39),(17,39.3))):
                    if j==0:
                        last = y,z
                        continue
                    def vertex(fold,p):
                        h, d = p
                        amp = (37.7-h)/20
                        return (-28+fold*.88, h+.65*sin(fold*1.77)*amp,
                                d+.6*cos(fold*1.27)*amp)
                    k.face([vertex(i,last),vertex(i+1,last),vertex(i+1,(y,z)),
                            vertex(i,(y,z))][::-1], 'f7e9cb' if j==5 else (
                                'c96a61' if self.name=='C' else '77abbc'), 'fabric')
                    last = y,z
        name = self.name + ' ' + str(floor*100+(2 if side > 0 else 1))
        if self.name == 'C' and side < 0:
            name = 'IYER' if floor == 1 else 'POPATLAL'
        self.door(0,5,.4,side,name)
        if name in ('IYER','POPATLAL','D 102'):
            # Slatted shoe shelf and one pair of sandals.
            x = -32
            for s in SIDES:
                b(x+s*9.2,7,6,1,12.5,9,TEAK,'wood')
            for h in (9,17):
                for j in range(4):
                    b(x,h,2.6+j*2.2,18,.9,1.7,HONEY,'wood')
            for s in SIDES:
                k.ball(x+s*2.27,18.3,6,1.87,.51,4.1,DARK,'wood',8)
                k.path([(x+s*2.27+d,18.52+1.55*cos(d*.86),6.7)
                        for d in (-1.7,-1,0,1,1.7)],.6,'c08459','fabric',5)
        if name=='POPATLAL':
            # A closed umbrella rests in a small stand by the door.
            k.rod((32,7,6),(32,16,6),3.1,BRONZE,n=10)
            k.rod((32,16,6),(33,32,5),.88,'303949','fabric',9,2.62)
            k.path([(33,32,5),(33,37,5),(34,38,5),(35.5,37.5,5),
                    (36,36,5)],.47,TEAK,'wood')
            k.rod((32.4,21,5.8),(32.44,22,5.8),1.69,'716547','fabric',9)

    def roof(self):
        k, b = self.k, self.b
        self.level(3)
        b(0,300,-65,self.w+3,6,140,'c8bbab','stone')
        for z in (0,-128):
            b(0,306,z,self.w,15,8,BLUE)
            b(0,321,z,self.w+2,3,12,CREAM,bevel=.34)
        for s in SIDES:
            b(s*(self.w/2-3),306,-64,6,15,122,BLUE)
            b(s*(self.w/2-3),321,-64,10,3,121,CREAM)
            x = s*self.cx
            for h, w, d, depth, c in ((294,109,2,47,WHITE),(296,107,7,45,BLUE),
                                      (303,108,2,46,WHITE),(305,106,10,43,BLUE),
                                      (315,108,2,46,CREAM)):
                b(x,h,19,w,d,depth,c,bevel=.26)
            for m in SIDES:
                for t in range(3):
                    b(x+m*48,285+3*t,29,5+2*t,3,9+6*t,'e1d3bf')
        b(0,300,-6,154,39,32,self.pink,bevel=.48)
        b(0,305,11,124,29,3,'7199ab' if self.name=='C' else '769796')
        if self.name=='D':
            for s in SIDES:
                b(s*54,300,14,12,38,7,'e8b957')
                b(s*54,334,14,17,4,11,CREAM,bevel=.42)
                b(s*40,301,15,2,35,5,WHITE)
                for y in (100,200):
                    b(s*self.cx,y+79,16,98,2,29,'cc8b62','tile')
                    for i in range(15):b(s*self.cx+(i-7)*6.5,y+78,31,6.2,5,1.5,'edc27b' if i%2 else 'f8e3c5','fabric')
        else:
            for s in SIDES:
                b(s*49,306,14,11,28,6,CREAM)
                for i in range(4):b(s*49,309+i*6,17,8,3,2,'88a3a1')
                b(s*67,338,9,13,16,14,'e9aa69',bevel=.39)
                b(s*67,353,9,16,3,17,CREAM,bevel=.55)
        b(0,338,-6,163,7,45,BLUE,bevel=.36)
        b(0,345,-6,159,3,44,WHITE)
        k.rod((0,346,6),(0,346,9),21,WHITE,'stone',32)
        k.rod((0,346,9),(0,346,10),17,'d39c47','brass',32)
        self.level(2)
        k.rod((0,319,12),(0,319,14),13.6,WHITE,'stone',30)
        k.rod((0,319,14),(0,319,14.6),11.6,SHADOW,'metal',30)
        for i in range(12):
            a = i*pi/6
            k.rod((9*cos(a),319+9*sin(a),15),(10.6*cos(a),319+10.6*sin(a),15),
                  .39,CREAM,'metal',4)
        k.path([(-5,323,15),(0,319,15),(6,325,15)],.72,WHITE,n=5)
        k.rod((0,319,15),(0,319,16),1.34,GOLD,'brass')
        # Rear water tank, roof waste vent and support plinth.
        s = 1 if self.name == 'D' else -1
        x = -s*119
        b(x,306,-84,49,4,49,'b4aca1','stone')
        k.rod((x,310,-84),(x,346,-84),19.5,'535652',n=20)
        k.rod((x,346,-84),(x,348,-84),19,'494c47',n=20,r2=11)
        for y in (313,321,329,337,345):
            k.rod((x,y,-84),(x,y+1.1,-84),20.1,'383d3a',n=20)
        k.path([(x,344,-84),(x,352,-84),(x+27*s,352,-84),(x+27*s,308,-84),
                (x+27*s,308,-135),(x+27*s,299,-135)],.83,'b7b2a2')
        self.level(1)
        x = s*118
        k.rod((x,306,-78),(x,332,-78),1.3,'8e8c86')
        k.rod((x,332,-78),(x,335,-73),5,'d3cec4',n=16,r2=11)
        k.rod((x,335,-73),(x,335.4,-72.36),10.9,'f2e8da',n=16)
        k.path([(x,327,-76),(x,326,-64),(x,333,-62)],.57,BRONZE)
        k.rod((x,333,-62),(x,336,-62),1.8,ASH)
        k.path([(x,330,-78),(x,307,-78),(x+5,307,-78),(x+10,307,-95),
                (x+28,307,-95)],.31,INK)
