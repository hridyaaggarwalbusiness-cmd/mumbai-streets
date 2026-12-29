"""Suburban rolling stock and station structures. Units in metres, Blender Z up."""
from math import pi,sin,cos
from stone import Site,glass,lit,centres,shaded
violet=0x783d8f
white=0xe8e1d5
grey=0x807c77
gasket=0x28282b
charcoal=0x45484d
alloy=0xc5c2b7
gold=0xf4b334
steel=0x75818b
iron=0x454846
blue=0x577f9e

def car(cab):
    m=Site('motor' if cab else 'saloon',3.55,20.5)
    # All dimensions above running rail. The end coach has an ochre cab.
    m.box(iron,0,0,1.08,3.30,19.98,.30,.14)
    m.box(white,0,0,2.46,3.48,19.92,2.52,.15)
    # Rolled metal roof
    def arch(y):
        return [(1.75*cos(i*pi/12),y,3.72+.43*sin(i*pi/12)) for i in range(13)]
    m.loft(grey,arch(9.96),arch(-9.96))
    for x in [-1.45,-1.10,-.7,-.33,.33,.7,1.1,1.45]:
        z=3.72+.43*(1-(x/1.75)**2)**.5
        m.rod(alloy,(x,-9.93,z),(x,9.93,z),.026,5)
    for y in [-6,-1,3,7]:
        m.box(steel,0,y,4.19,1.22,1.15,.18,.18)
        for i in range(6):
            m.box(charcoal,0,y+(i-2.5)*.137,4.29,.91,.06,.035)
    for y in [-7.02,7.02]:
        m.box(gasket,0,y,.67,2.46,3.72,.38,.18)
        for z in [y-1.22,y+1.22]:
            m.rod(gasket,(-1.18,z,.46),(1.18,z,.46),.153)
            for k in [-1,1]:
                m.rod(shaded(steel,.58),(.795*k,z,.46),(.965*k,z,.46),.46,16)
                m.rod(charcoal,(.971*k,z,.46),(1.02*k,z,.46),.385,12)
                m.box(iron,k*1.13,z,.54,.36,.36,.45)
                m.box(steel,k*1.33,z,.59,.069,.28,.221)
        for k in [-1,1]:
            m.box(steel,k*1.24,y,.67,.24,3.13,.13)
            m.pipe(grey,k*1.23,y,.74,.19,.34,8)
    for y in [-3.33,-1.45,.26,2.8]:
        m.box(shaded(iron,1.29),0,y,.61,2.27,1.49,.65,.061)
        for k in [-1,1]:
            for z in [.45,.66,.87]:
                m.box(gasket,k*1.141,y,z,.035,1.12,.054)
    for side in [-1,1]:
        s=side
        m.box(violet,s*1.746,0,1.68,.03,19.65,.96)
        m.box(violet,s*1.748,0,3.61,.041,19.62,.17)
        m.box(white,s*1.764,0,1.32,.014,19.61,.053)
        for y in [-6.2,.05,6.31]:
            m.box(gasket,s*1.772,y,2.34,.037,1.85,2.28)
            for j in [-1,1]:
                p=y+j*.434
                m.box(alloy,s*1.80,p,2.34,.05,.822,2.19)
                m.box(glass(0x334248),s*1.837,p,2.793,.03,.58,.73)
                m.box(violet,s*1.836,p,1.628,.032,.82,.52)
                m.pipe(gold,s*1.845,y+j*.98,1.76,.031,1.32,6)
            m.box(steel,s*1.68,y,1.03,.42,1.92,.076)
            m.box(shaded(steel,.75),s*1.64,y,.88,.42,1.89,.081)
        rows=[(-8.46,2.03,2),(-3.10,4.132,4),(3.13,4.19,4),(8.48,2.20,2)]
        for start,width,n in rows:
            if cab and start<-8:n=1;width=1.08;start=-7.78
            for y in centres(start,width,n):
                m.box(gasket,s*1.763,y,2.81,.058,.90,1.062)
                m.box(glass(m.r.choice([0x293d44,0x394344,0x344a50])),s*1.799,y,2.81,.024,.83,.99)
                for k in range(3):
                    m.box(alloy,s*1.815,y,2.50+.164*k,.028,.86,.025)
                m.box(grey,s*1.822,y,3.029,.046,.84,.039)
                m.box(charcoal,s*1.807,y,3.337,.023,.89,.068)
        if cab:
            m.box(gold,s*1.777,-9.39,2.49,.049,.85,2.57)
            m.box(glass(),s*1.804,-9.39,2.76,.029,.63,.89)
        # Local roundel
        for y in [-2.1,4.13]:
            m.rod(white,(1.76*s,y,1.77),(1.804*s,y,1.77),.24,16)
            m.rod(0xa13a35,(1.805*s,y,1.77),(1.82*s,y,1.77),.20,16)
            m.box(0x263d68,1.835*s,y,1.77,.04,.58,.118)
        m.box(iron,0,s*10,1.01,.46,.45,.3)
        if not cab or s==1:
            m.box(charcoal,0,s*9.981,2.37,1.41,.16,2.33,.048)
            for i in range(3):m.box(gasket,0,s*(10.046+.064*i),2.37,1.323,.038,2.282)
    if cab:
        m.box(gold,0,-9.995,2.454,3.24,.246,2.56,.112)
        m.box(gasket,0,-10.136,2.665,2.92,.094,1.23)
        for x in [-.722,.722]:
            m.box(glass(0x293a44),x,-10.196,2.665,1.294,.03,1.096)
            m.rod(gasket,(x-.298,-10.218,2.122),(x+.118,-10.221,2.97),.027,5)
            m.box(gasket,x,-10.223,1.64,.65,.103,.29)
            for dx in [-.15,.15]:
                m.rod(lit() if dx>0 else 0xd83527,(x+dx,-10.26,1.64),(x+dx,-10.33,1.64),.102,10)
        m.box(gasket,0,-10.18,3.539,1.44,.061,.307)
        for x in centres(0,1.08,11):
            m.box(lit(0xe69e42),x,-10.22,3.54,.063,.022,.104)
        m.box(violet,0,-10.13,1.291,3.12,.117,.197)
        m.box(steel,0,-10.1,.92,3.14,.167,.40)
        for x in centres(0,2.73,23):
            m.rod(charcoal,(x,-10.29,.31),(x,-10.16,.91),.041,5)
        for x in [-.71,.71]:
            m.rod(gasket,(x,-10.18,.85),(x,-10.41,.85),.196,10)
    else:
        for x in [-.59,.59]:
            m.pipe(iron,x,-3.72,4.11,.149,.28,8)
            m.rod(steel,(x,-3.72,4.26),(x,-5.04,4.93),.057)
            m.rod(iron,(x,-5.04,4.93),(x,-3.47,5.49),.044)
        m.rod(gasket,(-1.17,-3.47,5.49),(1.17,-3.47,5.49),.044)
    return m

def platform():
    m=Site('platform',7.8,20)
    m.box(0x9b9489,0,0,.32,7.6,20,1.56)
    for s in [-1,1]:
        m.box(0xedcc69,3.416*s,0,1.11,.244,20,.036)
        m.box(white,3.727*s,0,1.007,.14,20,.216)
        # painted I-beam supports
        for p in [-.093,.093]:m.box(steel,p,s*5.01,2.841,.037,.282,3.47)
        m.box(iron,0,s*5.01,2.85,.16,.062,3.49)
        m.box(0x29487f,0,s*5.01,1.76,.29,.32,1.32)
        m.box(iron,0,s*5.01,4.31,7.43,.25,.18)
        for sign in [-1,1]:
            m.rod(steel,(0,s*5.01,2.99),(sign*3.23,s*5.01,4.27),.086)
            m.box(charcoal,1.97*sign,s*5.01,4.12,.207,2.11,.118)
            m.box(lit(),1.97*sign,s*5.01,4.046,.163,1.91,.027)
            m.box(0x233950,1.63*sign,s*5,3.766,1.51,.087,.502)
    for off in [-1,1]:
        p=[(0,-10,5.412),(3.94*off,-10,4.53),(3.94*off,10,4.53),(0,10,5.412)]
        if off<0:p.reverse()
        m.loft(blue,[(x,y,z-.116)for x,y,z in p],p)
        m.box(0x2e4355,off*3.925,0,4.439,.142,20,.27)
        for y in centres(0,20,10):m.rod(0x7b9bb4,(0,y,5.415),(3.897*off,y,4.549),.036,4)
        # waiting benches
        m.box(grey,.44*off,0,1.58,.59,4,.09)
        m.box(steel,.18*off,0,1.88,.081,4,.65)
        for y in [-1.81,0,1.81]:m.box(iron,.421*off,y,1.337,.45,.125,.459)
    m.clock(0,-5.24,3.72,.417)
    return m

def bridge():
    m=Site('walkway',12,4.4)
    m.box(0x828485,0,0,-.255,12,4.01,.51)
    m.roof(0,0,3.1,12,4.4,.56,blue,False)
    for side in [-1,1]:
        y=side*1.96
        m.truss((-6,y,0),(6,y,0),2.82,.105,6,steel)
        for x in centres(0,12,6):m.box(steel,x,y,1.47,.11,.12,2.95)
        for z in [.24,.68,1.16]:m.box(steel,0,y,z,12,.064,.095)
        m.box(blue,0,y,2.97,12,.18,.37)
        m.box(lit(),0,y*.89,2.77,2.22,.153,.051)
    return m

def stairs():
    m=Site('stairs',2.92,9.8)
    for i in range(32):
        m.box(0xb2af9c,0,-4.65+i*.30,.09+i*.18,2.6,.305,.18)
    for s in [-1,1]:
        x=s*1.285
        for z in [.98,.72,.46,-.095]:m.rod(steel,(x,-4.8,z),(x,4.8,z+5.76),.042 if z>0 else .14,5)
        for i in range(9):m.pipe(iron,x,-4.8+1.2*i,.72*i,.053,1.01)
    return m
