"""Metre-scale construction toolkit. Z is up, the street faces -Y."""
from math import sin, cos, pi, tau, sqrt, ceil
from mathutils import Vector
from random import Random

cream=0xf2e2c1
limestone=0xdbc596
ground=0x777265
dark=0x343634
iron=0x49443d
metal=0x676865
plaster=0xe9d7b5
steel=0x9ca297
rust=0x964732
wood=0x684230
blue=0x447e93
red=0xbe3725
gold=0xd89b3f
green=0x327364

def glass(rgb=0x3b545b):
    return (rgb,1)

def lit(rgb=0xffcf7e):
    return (rgb,2)

def shaded(rgb,k):
    c,*slot=rgb if isinstance(rgb,tuple) else (rgb,)
    v=sum(max(0,min(255,int((c>>j & 255)*k)))<<j for j in (0,8,16))
    return (v,slot[0]) if slot else v

def centres(origin,span,n):
    return [origin + ((j+.5)/n-.5)*span for j in range(n)]

class Site:
    """Keep disconnected shells editable with Select Linked in Blender.

    Combine by PBR class via per-corner colour, independently of object count.
    """
    def __init__(self, name,w,d):
        self.name=name
        self.w,self.d=w,d
        self.r=Random(name)
        self.v=[]
        self.f=[]
        self.palette=[]

    def patch(self,p,faces,c):
        base=len(self.v)
        self.v.extend(p)
        self.f.extend([tuple(i+base for i in face) for face in faces])
        self.palette.extend([c if isinstance(c,tuple) else (c,0)]*len(faces))

    def panel(self,c,*points):
        self.patch(points,[range(len(points))],c)

    def loft(self,c,p,q,ends=True):
        """Extrude matched, counterclockwise rings. Bottom and top may differ."""
        n=len(p)
        faces=[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
        if ends:
            faces.extend([range(n-1,-1,-1),range(n,2*n)])
        self.patch(list(p)+list(q),faces,c)

    def box(self,c,x,y,z,w,d,h,bevel=0):
        a,b=w*.5,d*.5
        if bevel:
            e=min(a*.9,b*.9,bevel)
            plan=[(-a+e,-b),(a-e,-b),(a,-b+e),(a,b-e),(a-e,b),(-a+e,b),(-a,b-e),(-a,-b+e)]
        else:
            plan=[(-a,-b),(a,-b),(a,b),(-a,b)]
        self.loft(c,[(x+i,y+j,z-h*.5) for i,j in plan],
                     [(x+i,y+j,z+h*.5) for i,j in plan])

    def slab(self,c,x,y,z,w,d,h=.14,**kwargs):
        self.box(c,x,y,z+h*.5,w,d,h,**kwargs)

    def front(self,c,x,y,z,w,h):
        a=x-w*.5; b=x+w*.5
        self.panel(c,(a,y,z),(b,y,z),(b,y,z+h),(a,y,z+h))

    def rod(self,c,a,b,r,n=6,end=None,cap=True):
        u,v=Vector(a),Vector(b)
        along=(v-u).normalized()
        p=along.orthogonal().normalized()
        q=along.cross(p)
        axes=[p*cos(i*tau/n)+q*sin(i*tau/n) for i in range(n)]
        self.loft(c,[tuple(u+ax*r) for ax in axes],
                     [tuple(v+ax*(end if end is not None else r)) for ax in axes],cap)

    def pipe(self,c,x,y,z,r,h,n=12,end=None):
        self.rod(c,(x,y,z),(x,y,z+h),r,n,end)

    def disk(self,c,x,y,z,r,n=20):
        self.panel(c,*[(x+r*cos(i*tau/n),y,z+r*sin(i*tau/n)) for i in range(n)])

    def arch(self,c,x,y,z,rad,rise,trim=.2,d=.24,n=14):
        # Keystone joints break up the uninterrupted line of the archivolt.
        for i in range(n):
            a=i*pi/n; b=(i+1)*pi/n
            ring=[(x+(rad+v)*cos(t),z+(rise+v)*sin(t))
                  for t,v in [(a,0),(a,trim),(b,trim),(b,0)]]
            self.loft(shaded(c,1-.04*(i%3)),[(u,y,s) for u,s in ring],
                      [(u,y-d,s) for u,s in ring])
        self.box(shaded(c,1.12),x,y-d,z+rise+trim*.4,trim*1.25,.13,trim*1.46,.025)

    def arch_window(self,x,y,z,w,h,col,frame,glasscol,details=True):
        r=w/2; rise=min(h*.5,r*1.16); base=z+h-rise
        self.front(glasscol,x,y-.018,z,w,h-rise)
        self.panel(glasscol,*[(x+r*cos(i*pi/12),y-.018,base+rise*sin(i*pi/12)) for i in range(13)])
        self.arch(col,x,y-.02,base,r,rise,.14,.17,10)
        for s in (-1,1):
            self.slab(col,x+s*(r+.07),y-.093,z,.14,.16,h-rise)
            self.box(col,x+s*(r+.07),y-.13,base,.26,.24,.13)
        self.box(frame,x,y-.089,base,w,.085,.084)
        if details:
            for j in range(1,6):
                t=pi*j/6
                self.rod(frame,(x,y-.08,base),(x+cos(t)*r,y-.08,base+sin(t)*rise),.026,4)
            self.slab(frame,x,y-.064,z,.063,.084,h-rise)

    def roof(self,x,y,z,w,d,rise,tile=rust,ribs=True):
        # Ridge runs east-west, with a band of hand-laid clay coping tiles.
        for s in (-1,1):
            out=y+s*d*.5
            def p(u,k):return (x+u,out-(out-y)*k,z+rise*k)
            quad=[p(-w*.5,0),p(w*.5,0),p(w*.5,1),p(-w*.5,1)]
            if s==1: quad.reverse()
            self.loft(tile,[(a,b,c-.17) for a,b,c in quad],quad)
            self.box(wood,x,out,z-.15,w,.14,.24)
            if ribs:
                for j in centres(0,w,ceil(w/.39)):
                    self.rod(shaded(tile,self.r.uniform(.8,1.25)),p(j,0),p(j,1),.047,5,cap=False)
                for k in range(1,ceil(d)):
                    a,b=p(-w*.5,k/ceil(d)),p(w*.5,k/ceil(d))
                    self.rod(shaded(tile,.75),a,b,.019,4,cap=False)
        self.rod(shaded(tile,1.24),(x-w*.5-.12,y,z+rise),(x+w*.5+.12,y,z+rise),.115,8)
        for s in (-1,1):
            xx=x+s*(w*.5-.1)
            gable=[(xx,y-d*.5,z-.17),(xx,y+d*.5,z-.17),(xx,y,z+rise-.17)]
            self.panel(wood,*gable[::s])

    def truss(self,a,b,h,thick=.065,num=8,col=iron):
        u,v=Vector(a),Vector(b)
        lift=Vector((0,0,h))
        self.rod(col,u,v,thick,5)
        self.rod(col,u+lift,v+lift,thick,5)
        for i in range(num):
            self.rod(col,u.lerp(v,i/num)+lift*(i%2),u.lerp(v,(i+1)/num)+lift*((i+1)%2),thick*.63,5)

    def clock(self,x,y,z,r):
        self.rod(iron,(x,y,z),(x,y-.16,z),r,32)
        self.disk(cream,x,y-.17,z,r*.89,32)
        def a(t,l):return (x+r*l*sin(t),y-.195,z+r*l*cos(t))
        for j in range(12):
            t=j*pi/6
            self.rod(dark,a(t,.69),a(t,.84),r*.036,5)
        for t,l in [(-1,.54),(1.05,.76)]:
            self.rod(dark,a(t,0),a(t,l),.042*r,5)
        self.disk(iron,x,y-.25,z,r*.1,10)

    def tank(self,x,y,z,r=.78):
        self.box(ground,x,y,z+.16,r*2.28,r*2.28,.32,.075)
        self.pipe(0x303533,x,y,z+.32,r,1.64,14,r*.98)
        for t in (.4,.6,1.36,1.61,1.88):
            self.pipe(0x232525,x,y,z+t,r*1.036,.072,14)
        self.pipe(iron,x,y,z+1.96,r,.12,14,r*.6)
        self.pipe(0x1f201e,x,y,z+2.08,r*.57,.1)
        self.pipe(steel,x+r+.13,y,z,.052,1.71,7)
        self.rod(steel,(x+r+.13,y,z+1.68),(x+r-.06,y,z+1.68),.055)

    def entry(self,x,y,z,w,h=3.4):
        self.front(glass(),x,y-.036,z,w,h)
        for i in range(7):
            self.slab(steel,x+w*(i-3)/6,y-.117,z,.085,.15,h)
        self.box(steel,x,y-.12,z+h*.71,w,.136,.11)
        self.box(cream,x,y-1.02,z+h+.04,w+1,2.22,.26,.086)
        self.box(lit(),x,y-2.141,z+h+.036,w+.65,.02,.084)
        for k in (-1,1):
            self.pipe(metal,x+k*(w*.5-.1),y-1.72,z,.112,h)
            self.slab(gold,x+k*.15,y-.26,z+1,.05,.05,.51)
