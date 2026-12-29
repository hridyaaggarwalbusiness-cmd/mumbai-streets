"""Chawls, mixed-use buildings, apartment societies and coastal houses."""
from stone import *

# Bays, floor count above entrance, balcony plan, roof, facade, frame.
HOMES = [
    (3,1,'wrap','tile',0xf7d79c,0x316f65),
    (4,2,'side','tile',0xcbdbbc,wood),
    (3,2,'arc','gables',0xe2b194,green),
    (4,1,'stair','tile',0xaccac8,wood),
    (3,2,'rail','terrace',0xd6b477,0x285960),
    (4,4,'rail','tank',0xe3d5b8,iron),
    (4,5,'side','tower',0xe2b599,0x4d6b68),
    (3,3,'wrap','terrace',0xc6cac0,0x5f4634),
    (4,6,'split','tank',0xe3d3a9,0x423e3d),
    (3,5,'bay','tower',0xe9e2ce,blue),
    (4,4,'steps','tower',0xd8cfd2,0x604336),
    (4,7,'bay','terrace',0xafd2d3,0x3d5361),
    (4,3,'split','tank',0xd8cbb4,0x384d4c),
    (3,6,'rail','tower',0xf4d1b7,dark),
    (4,5,'steps','terrace',0xc4cfba,0x42655a),
    (3,8,'side','tank',0xf1d2c1,0x414f59),
    (3,2,'stair','gables',0xb2c0d0,green),
    (4,1,'arc','terrace',0xe8b8a8,green),
    (3,1,'side','gables',0xf0ddd0,rust),
    (3,2,'split','tile',0xb0d3b4,wood)
]
ARCADES = [
    (4,2,'arc','tile',0xf2cb9c,wood),
    (3,3,'wrap','gables',0xd1bd9d,green),
    (4,2,'stair','terrace',0xdfc990,0x34635e),
    (3,1,'rail','tile',0xd9a389,0x396763),
    (3,3,'split','terrace',0xf8d398,wood),
    (3,2,'steps','tank',0xdfb7a6,0x363d38),
    (4,3,'side','tile',0xe3ccae,0x764425),
    (4,1,'arc','gables',0xc1cecc,0x5f6261),
    (3,4,'bay','tower',0xf4dabb,blue),
    (4,3,'rail','tank',0xe1d1b9,iron),
    (3,2,'side','terrace',0xacd0c3,0x224e51),
    (4,1,'wrap','tile',0xf4dca8,0x604539),
    (4,4,'steps','terrace',0xb5c3cd,metal),
    (3,3,'arc','gables',0xe8d2a9,0x603d34),
    (3,2,'bay','tile',0xf7d7ca,0x3d535d)
]
cloth=[0xce553b,0x28809a,0x862751,0xcba133,0x394b7b,0xe8e5c5,0x396e55]

def laundry(m,x,y,z,w):
    r=m.r
    m.box(iron,x,y,z,w,.023,.023)
    for cx in centres(x,w*.87,max(2,int(w/.68))):
        col=r.choice(cloth)
        a=r.uniform(.15,.28); h=r.uniform(.47,1.04)
        pts=[(cx+a*(i/3-1),y+sin(i*2.5)*.036,z+.02*sin(i)) for i in range(7)]
        for i in range(6):
            x1,y1,z1=pts[i]; x2,y2,z2=pts[i+1]
            m.panel(shaded(col,.92+.04*(i%3)),(x1+.055,y1-.062,z1-h),
                    (x2+.055,y2-.062,z2-h),(x2,y2,z2),(x1,y1,z1))
        m.box(cream,cx+.055,y-.105,z-h+.062,2*a,.015,.025)

def condenser(m,x,y,z):
    m.box(metal,x,y-.215,z-.295,.93,.44,.071)
    m.box(0xeee4c7,x,y-.22,z,.83,.405,.545,.036)
    m.disk(dark,x-.12,y-.43,z,.232,12)
    m.disk(steel,x-.12,y-.442,z,.046,8)
    for i in range(-4,5):
        m.front(steel,x-.12,y-.453,z+i*.045,.45-.01*i*i,.014)
    for i in range(6):
        m.front(iron,x+.26,y-.429,z-.16+i*.047,.16,.019)

def railing(m,x,y,z,w,frame,solid=False,landing=False):
    r=m.r
    m.box(plaster,x,y-.54,z+.06,w,1.18,.17,.064)
    wy=y-1.084
    m.box(frame,x,wy,z+1.13,w,.082,.075)
    m.box(frame,x,wy,z+.22,w,.054,.066)
    if solid:
        m.box(plaster,x,wy,z+.57,w,.143,.81)
        m.front(ground,x,wy-.074,z+.34,w-.22,.027)
    else:
        m.box(frame,x,wy,z+.93,w,.043,.038)
        for pos in centres(x,w,int(w/.24)):
            m.slab(frame,pos,wy,z+.19,.034,.034,.944)
    for s in (-1,1):
        if landing and s==1:continue
        m.box(frame,x+s*(w*.5-.024),y-.55,z+1.13,.082,1.16,.075)
        m.slab(frame,x+s*(w*.5-.024),wy,z+.17,.077,.079,.96)
    if landing:return
    if r.random()<.42:
        laundry(m,x,wy+.08,z+1.98,min(w,3.8))
    elif r.random()<.65:
        laundry(m,x,wy-.068,z+1.13,min(w,1.54))
    if r.random()<.5:
        px=x+w*.37
        m.pipe(rust,px,y-.78,z+.15,.139,.287,8,.21)
        for i in range(8):
            m.rod(r.choice((0x495721,0x48602c,0x768740)),(px,y-.78,z+.38),
                  (px+.26*sin(i*2.4),y-.78+.24*cos(i*2.4),z+r.uniform(.55,1.01)),.069,4,.003)

def window(m,x,y,z,w,h,frame,trim,j,canopy=True,shutter=False):
    r=m.r
    pane=r.choice([glass(0x2e3a38),glass(0x304548),glass(0x393632),glass(0x42575c),lit()])
    m.front(0x42352a,x,y-.012,z-.097,w+.29,h+.22)
    m.front(pane,x,y-.026,z,w,h)
    for k in (-1,1):
        m.slab(frame,x+k*w*.5,y-.086,z,.087,.148,h)
    m.box(frame,x,y-.095,z+h*.75,w,.114,.06)
    m.box(trim,x,y-.14,z,w+.31,.29,.112)
    m.box(trim,x,y-.29 if canopy else y-.125,z+h,w+.43,.695 if canopy else .25,.134)
    m.slab(frame,x,y-.083,z,.058,.12,h)
    if shutter:
        for s in (-1,1):
            x1=x+s*(w*.5+.27)
            m.slab(frame,x1,y-.112,z,.417,.136,h-.08)
            for i in range(9):
                m.front(shaded(frame,.63),x1,y-.183,z+.16+i*(h-.35)/9,.346,.05)
    elif j<=1 and r.random()<.63:
        for i in centres(x,w,9):
            m.front(iron,i,y-.187,z,.027,h)
        for i in range(4):
            m.front(iron,x,y-.193,z+.24+i*.26,w,.032)
    if r.random()<.66:
        m.front(0xb5ab8d,x+w*.24,y-.04,z+.08,w*.41,h*.57)
        for i in range(3):
            m.front(0x887d6e,x+w*(.09+.11*i),y-.044,z+.08,.027,h*.56)

def flight(m,first,frame):
    """Two stringers, wall ties and continuous handrails meet the open balcony end."""
    rise=(first+.145)/18
    run=.298
    for j in range(18):
        x=5.235-run*j
        z=(j+1)*rise
        m.box(ground,x,-5.57,z-.061,.31,1.065,.122)
        m.box(limestone,x+.141,-5.57,z-.029,.032,1.071,.056)
        for y in (-6.056,-5.084):
            m.slab(frame,x,y,z-.09,.044,.051,1.065)
    for y in (-6.056,-5.084):
        for dz,r in ((.97,.051),(.59,.024),(.22,.025)):
            m.rod(frame,(5.235,y,rise+dz),(.01,y,first+.145+dz),r,6)
        m.rod(iron,(5.235,y,.1),(.01,y,first-.071),.123,4)
    for j in (4,11):
        x=5.235-run*j
        z=(j+1)*rise-.166
        m.slab(ground,x,-5.55,0,.173,.19,z)
        m.box(iron,x,-5.55,z,.17,1.1,.163)
        for side in (-1,1):
            m.rod(iron,(x,-5.55,z-.43),(x,-5.55+side*.48,z),.058,4)
    m.box(ground,-.61,-5.57,first-.064,1.39,1.153,.106)
    # Hang the landing off the first-floor beam, leaving the lower doors clear.
    for x in (-1.19,.042):
        m.box(iron,x,-5.45,first-.146,.123,1.364,.13)
        m.rod(iron,(x,-5.008,first-.646),(x,-6.056,first-.161),.069,4)
        m.box(ground,x,-4.992,first-.377,.221,.159,.681)

def shop_frontage(m,index,col,frame,trim,first):
    """Reserve the two 5.6 m shops, canopies and the game's floating sign panels."""
    m.slab(shaded(col,.78),0,1.71,0,11.93,6.58,first)
    base=shaded(frame,1.29)
    for cx in (-5.928,0,5.928):
        m.slab(shaded(col,.81),cx,-3.32,0,.142,3.5,first)
        m.slab(base,cx,-4.925,0,.173,.372,.51)
        m.slab(trim,cx,-4.97,3.17,.185,.33,.26)
        if index%3==0:
            m.pipe(frame,cx,-5.106,.48,.078,2.75,8)
            for z in (.46,.61,2.76,3.12):
                m.pipe(gold,cx,-5.11,z,.091,.066,8)
        elif index%3==1:
            m.slab(frame,cx,-5.105,.51,.127,.126,2.65)
            for z in (.58,.91,1.24,1.57,1.90,2.23):
                m.front(limestone,cx,-5.172,z,.082,.222)
        else:
            m.slab(steel,cx,-5.12,.51,.142,.148,2.65)
            m.front(frame,cx,-5.196,.52,.064,2.55)
    m.box(ground,0,-3.4,first-.049,12,3.45,.189)
    for x in (-3,3):
        # Deep transom above the shop shell and varied fascia above the sign.
        m.box(frame,x,-3.31,3.31,5.76,3.39,.25)
        if index%3==0:
            m.box(wood,x,-5.232,3.46,5.934,.654,.111)
            for u in centres(x,5.82,16):
                m.box(trim,u,-5.37,3.447,.117,.495,.09)
        elif index%3==1:
            m.box(base,x,-5.31,3.465,5.995,.844,.131,.05)
            m.box(cream,x,-5.738,3.451,5.81,.045,.043)
        else:
            m.box(trim,x,-5.095,3.473,5.9,.44,.122)
        # A side entrance in the residential wing behind the shop, visible in alleys.
        s=1 if x>0 else -1
        y=-.17 if index%2 else 3.37
        m.slab(frame,s*5.985,y,0,.086,1.74,2.63)
        m.slab(glass(),s*6.033,y,.61,.03,1.46,1.83)
        m.slab(trim,s*6.067,y,2.58,.31,2.06,.129)
        for v in centres(y,1.42,4):
            m.slab(metal,s*6.058,v,.61,.033,.056,1.84)

def lift_core(m,index,n,first,height,end,col,frame,trim):
    """Full-height external stairwell and roof access over a dressed stone podium."""
    side=1 if index==12 else -1
    x=side*4.81
    m.slab(frame,x,-.49,0,2.855,2.73,end+.93,bevel=.129)
    m.slab(shaded(col,.86),x,-.49,end+.89,2.836,2.7,1.31)
    m.slab(trim,x,-.49,end+2.2,3.04,2.93,.151)
    m.front(wood,x,-1.867,end+.25,1.09,1.93)
    for j in range(n+1):
        z=first+(j-1)*height if j else 0
        for y in (-1.46,.48):
            m.slab(trim,6.238*side,y,z,.149,.216,height if j else first)
        m.slab(glass(0x30444d),6.254*side,-.49,z+.65,.069,1.58,1.88)
        for dz in (.66,1.61,2.52):
            m.slab(steel,6.298*side,-.49,z+dz,.102,1.65,.084)
    m.box(frame,0,-4.942,first-.19,12.045,.94,.423)
    m.box(trim,0,-5.43,first-.075,12.114,.089,.111)
    for s in (-1,1):
        for cx in (2.16,5.60):
            m.slab(ground,s*cx,-4.59,0,.657,1.149,first-.31,bevel=.059)
            m.slab(frame,s*cx,-4.63,0,.709,1.203,.64,bevel=.073)
            m.slab(trim,s*cx,-4.63,first-.637,.74,1.21,.231)
            for z in (.89,1.27,1.65,2.03,2.41):
                m.front(steel,s*cx,-5.174,z,.537,.045)
        m.slab(ground,s*5.44,-4.006,0,1.01,.678,first-.3)
    m.box(trim,0,-5.29,2.868,4.86,1.357,.169,.144)
    m.box(lit(),0,-5.978,2.89,3.75,.046,.064)


def building(index,mixed=False):
    bays,n,style,top,col,frame=(ARCADES if mixed else HOMES)[index-1]
    m=Site(('arcade' if mixed else 'home')+f'{index:02}',12,10)
    r=m.r
    face=-5; first=3.52 if mixed else 3.24
    height=r.uniform(2.95,3.27)
    end=first+height*n
    trim=shaded(col,1.12)
    stairs=style=='stair' and not mixed
    tall=not mixed and index in (12,16)
    if mixed:
        shop_frontage(m,index,col,frame,trim,first)
    else:
        yy=-3.73
        m.slab(shaded(col,.92),0,.635,0,11.92,8.73,first)
        m.box(ground,0,.635,.23,11.97,8.77,.46)
        piers=() if tall else (-5.8,-2.16,2.16,5.8)
        for x in piers:
            m.slab(trim,x,-4.84,0,.31,.33,first,bevel=.029)
            m.slab(ground,x,-4.84,0,.4,.4,.42)
        m.front(wood,0,yy-.016,.05,2.56,2.69)
        for s in (-1,1):
            m.front(glass(0x344145),s*.616,yy-.03,.71,1.03,1.89)
            m.slab(gold,s*.189,yy-.08,.94,.04,.04,.42)
            window(m,s*3.85,yy,.88,1.66,1.62,frame,trim,0)
            for j in range(4):
                m.box(steel,s*1.85,yy-.08,1.15+j*.243,.216,.156,.19)
                m.front(dark,s*1.85,yy-.164,1.18+j*.243,.13,.058)
        for i in range(3):
            m.slab(metal,0,-4.64+i*.305,0,3.19,.34,.087*(i+1))
        m.front(lit(0xffdb82),0,yy-.093,2.81,.76,.126)
    m.slab(col,0,0,first,11.918,10,n*height)
    # Window surrounds and stacked floor edges change with setback, frontage and age.
    for j in range(n):
        z=first+j*height
        m.slab(trim,0,-.061,z,12.02,10.163,.157)
        m.front(shaded(col,.64),0,face-.009,z+.16,11.89,.085)
        for k,cx in enumerate(centres(0,11.66,bays)):
            if stairs and not j and bays==3 and k==0:cx=-4.13
            inset=style=='bay' and k in (0,bays-1)
            fy=face-(.62 if inset else 0)
            if inset:
                m.slab(shaded(col,.97),cx,face-.297,z+.018,2.71,.646,height-.023,bevel=.085)
            if stairs and j==0 and k==1:
                # The landing door replaces the window beside the stairhead.
                cx=-1.474 if bays==4 else -.973
                m.front(wood,cx,fy-.039,z+.146,1.19,2.27)
                m.front(glass(),cx,fy-.059,z+1.08,.973,1.18)
                m.box(trim,cx,fy-.166,z+2.493,1.56,.356,.161)
                for s in (-1,1):m.slab(frame,cx+.633*s,fy-.093,z+.146,.11,.18,2.37)
                m.box(gold,cx+.407,fy-.144,z+1.047,.13,.136,.056)
                continue
            if style=='arc':
                m.arch_window(cx,fy,z+.4,1.72,2.27,trim,frame,glass(),True)
            else:
                window(m,cx,fy,z+.66,1.62 if bays==4 else 1.77,1.78,frame,trim,j,
                       canopy=style!='wrap',shutter=(top=='tile' or style=='stair') and j<2)
            if j<3 and r.random()<.38 and not (stairs and j==0):
                condenser(m,cx-.66,fy,z+.386)
            for _ in range(3):
                m.front(shaded(col,r.uniform(.72,.95)),cx+r.uniform(-1,1),fy-.017,z+.11,r.uniform(.03,.15),r.uniform(.14,.73))
        # Side and rear windows remain visible down alleys.
        for s in (-1,1):
            xx=s*5.967
            for t in (-3.48,-.51,2.92):
                if tall and t==-.51 and s==(1 if index==12 else -1):continue
                m.panel(glass(r.choice((0x314445,0x505e60,0x424442))),
                        *[(xx,t-.71,z+.86),(xx,t+.71,z+.86),(xx,t+.71,z+2.46),(xx,t-.71,z+2.46)][::s])
                m.box(trim,s*6.052,t,z+2.48,.29,1.63,.108)
                m.slab(frame,s*5.981,t,z+.86,.046,.067,1.63)
        for cx in centres(0,11,3):
            m.panel(glass(),(cx+.78,5.014,z+.76),(cx-.78,5.014,z+.76),
                    (cx-.78,5.014,z+2.48),(cx+.78,5.014,z+2.48))
        balconies={'wrap':[(0,11.9)],'rail':[(0,11.36)] if j%2==0 else [],
                   'side':[(3.21 if j%2 else -3.21,5.38)],'split':[(-4.01,3.72),(4.01,3.72)],
                   'arc':[(0,11.36)] if j==0 else [],'steps':[(0,11.54-1.36*j)],
                   'bay':[(0,5.41)],'stair':[(-2.74,5.52)]}[style]
        for cx,bw in balconies:
            railing(m,cx,face,z,bw,frame,style in ('steps','bay') or j>3,landing=stairs and j==0)
        if style in ('wrap','arc'):
            for x in centres(0,11.52*(bays+1)/bays,bays+1):
                m.slab(frame,x,-6.036,z+.13,.11,.118,height-.1)
                m.box(cream,x,-6.032,z+height-.16,.22,.23,.31)
    if stairs:flight(m,first,frame)
    if tall:lift_core(m,index,n,first,height,end,col,frame,trim)
    for s in (-1,1):
        m.pipe(metal,s*5.812,-5.22,.052,.067,end-.052,7)
        for k in range(n+1):
            m.box(iron,s*5.812,-5.211,first-.48+k*height,.168,.326,.066)
    m.slab(trim,0,-.42,end,12.17,11.17,.24)
    if top in ('tile','gables'):
        m.roof(0,-.42,end+.35,12.33,11.63,1.55 if top=='tile' else 2.12,shaded(rust,r.uniform(.79,1.26)))
        if top=='gables':
            for xx in (-3.25,3.25):
                m.box(col,xx,-4.13,end+.67,1.96,2.4,1.32)
                m.roof(xx,-4.13,end+1.34,2.37,2.85,.54,wood)
                m.front(iron,xx,-5.342,end+.41,1.01,.746)
                for j in range(6):m.front(wood,xx,-5.351,end+.43+j*.11,.91,.041)
    else:
        for s in (-1,1):
            m.box(col,s*5.894,0,end+.55,.15,10,.81)
            m.box(col,0,s*4.917,end+.55,11.9,.15,.81)
        if top=='tower':
            m.slab(trim,2.9,1,end+.21,4,4.3,2.59)
            m.slab(ground,2.9,1,end+2.79,4.35,4.64,.16)
            m.front(wood,2.9,-1.16,end+.22,1.19,2.24)
        m.tank(-2.51,-1,end+.24)
        if top=='tank':m.tank(-.19,-1,end+.24)
        m.pipe(iron,3.78,-3.84,end+.24,.041,1.18,6)
        m.rod(steel,(3.78,-3.84,end+1.42),(3.78,-4.006,end+1.57),.061,12,.464)
        m.rod(iron,(3.78,-4,end+1.54),(3.78,-4.39,end+1.77),.027)
    return m
