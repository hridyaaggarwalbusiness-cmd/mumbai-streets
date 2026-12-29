"""Post-industrial sheds and Naral Point high-rises."""
from stone import *

def tower_piece(m,x,y,z,w,d,n,col,trim,profile='slab',pitch=3.47):
    """Floor plates interpolate between stepped setbacks or a sculpted crown."""
    r=m.r
    h=n*pitch
    round_plan=profile in ('oval','trumpet','sail')
    def ring(i):
        q=i/n
        sx,sy=1.,1.
        offset=0
        if profile=='trumpet':sx=sy=.75+.25*(2*q-1)**2
        elif profile=='sail':sx=.73+.27*cos(q*pi*.65); offset=w*(1-sx)*.46
        elif profile=='steps':sx=1-.105*int(q*3); sy=1-.05*int(q*3)
        elif profile=='lean':sx=.86-.068*q; offset=w*.064*(2*q-1)
        elif profile=='blade':sy=1.-.23*q
        elif profile=='terraced':sx=1-.083*(i>=6)-.064*(i>=11); sy=1-.082*(i>=11)
        elif profile=='pinch':sx=1.-.21*sin(q*pi)
        if round_plan:
            points=[(cos(k*tau/18),sin(k*tau/18)) for k in range(18)]
        else:
            points=[(-.85,-1),(.85,-1),(1,-.83),(1,.83),(.85,1),(-.85,1),(-1,.83),(-1,-.83)]
        return [(x+offset+a*w*.5*sx,y+b*d*.5*sy,z+i*pitch) for a,b in points]
    offset=lambda p,dz:[(a,b,c+dz) for a,b,c in p]
    expand=lambda p,t:[(x+(a-x)*t,y+(b-y)*t,c) for a,b,c in p]
    for i in range(n):
        lo=ring(i); hi=ring(i+1)
        for k,b in enumerate(lo):
            a=lo[k-1]
            tint=shaded(col,r.uniform(.79,1.28))
            m.panel(glass(tint),a,b,hi[k],hi[k-1])
            if not round_plan and ((i+k)%4==0 or r.random()<.27):
                q,z1=Vector(a),Vector(b)
                delta=Vector((0,0,pitch*.66))
                norm=(z1-q).cross(delta).normalized()*.031
                u=q.lerp(z1,.52)+norm; v=q.lerp(z1,.58)+norm
                m.panel(lit(),u,v,v+delta,u+delta)
        m.loft(trim,offset(expand(hi,1.017),-.26),expand(hi,1.017),False)
        m.loft(shaded(trim,.47),offset(expand(hi,1.003),-.59),offset(expand(hi,1.003),-.24),False)
        if i%6==0 and not round_plan:
            m.loft(trim,offset(expand(lo,1.06),-.14),expand(lo,1.06))
    top=ring(n)
    m.loft(trim,offset(top,-.06),offset(top,.71))
    if round_plan:
        for i,p in enumerate(ring(0)):
            for j in range(0,n,4):
                m.rod(trim,ring(j)[i],ring(min(n,j+4))[i],.076,4)
    else:
        for j in range(0,n,3):
            start=ring(j);end=ring(min(n,j+3))
            for i,p in enumerate(start):
                a=Vector(p); b=Vector(start[i-1]); length=(b-a).length
                for k in range(max(1,round(length/1.96))):
                    t=k/max(1,round(length/1.96))
                    m.rod(trim,a.lerp(b,t),Vector(end[i]).lerp(Vector(end[i-1]),t),.059,4,cap=False)
    centre=sum((Vector(p) for p in top),Vector())/len(top)
    m.slab(metal,centre.x,centre.y,z+h,.33*w,.36*d,2.3,bevel=.25)
    for a in (-1,1):m.pipe(ground,centre.x+.066*w*a,centre.y,z+h+2.3,min(w,d)*.059,.46)
    if profile in ('slab','sail','steps'):
        m.pipe(steel,centre.x,centre.y,z+h+2,.121,6.7,7,.038)
        m.pipe(lit(),centre.x,centre.y,z+h+8.6,.113,.21,7)

def podium(m,w,d,col=cream):
    m.slab(col,0,.49,0,w,d-2.8,5.52,bevel=1.12)
    m.slab(col,0,.12,5.5,w+.54,d-1.38,.487,bevel=.79)
    y=1.89-d/2
    m.entry(0,y,0,w*.41,4.41)
    for s in (-1,1):
        m.front(glass(0x3e5055),s*w*.34,y-.03,.42,w*.207,4.27)
        m.box(metal,s*w*.34,y-.32,.36,w*.214,.72,.79)
        for cx in centres(s*w*.34,w*.21,4):
            m.slab(steel,cx,y-.081,.31,.082,.122,4.48)
            m.pipe(0x536435,cx,y-.35,.72,.397,.64,7,.27)
            m.pipe(steel,cx,y-1.73,0,.076,.81,8)
            m.pipe(lit(),cx,y-1.73,.69,.081,.063,8)
        m.slab(iron,s*w*.464,y,0,.44,.52,5.52)

def service_spine(m,i):
    """A solid escape stair ties the glazed floors back to a two-storey plinth."""
    floors=15 if i==4 else 14
    side=1 if i==4 else -1
    cap=6+floors*3.47
    x=side*8.22
    cladding=0xe4d5b9 if i==4 else 0xc8ccc4
    m.slab(cladding,x,1.27,5.51,5.46,10.44,cap-4.09,bevel=.36)
    m.slab(iron,x,1.27,cap+1.42,5.65,10.59,.21,bevel=.31)
    for y in (-3.13,5.67):
        m.slab(ground,side*10.97,y,5.96,.31,.58,cap-4.92)
    for j in range(floors):
        z=6+j*3.47
        m.slab(glass(0x3e5358),side*10.986,1.27,z+.49,.123,6.94,2.35)
        for y in (-1.34,1.27,3.88):
            m.slab(steel,side*11.066,y,z+.52,.14,.082,2.309)
        m.slab(cladding,side*11.173,1.27,z+2.85,.47,7.27,.149)
        m.front(glass(0x39505e),side*9.79,-3.985,z+.74,1.18,1.99)
        m.box(steel,side*9.79,-4.15,z+2.76,1.48,.43,.12)
    # Slatted parking levels, a drop edge and structural pilasters on all sides.
    m.slab(ground,0,.21,5.92,22.6,17.04,6.99,bevel=.77)
    for j in range(2):
        z=6+j*3.47
        m.slab(cladding,0,.21,z+3.14,23.13,17.73,.39,bevel=.74)
        for sign in (-1,1):
            m.box(dark,0,.21+sign*8.56,z+1.81,20.79,.134,2.18)
            m.box(dark,sign*11.324,.21,z+1.81,.14,15.38,2.18)
            for k in range(6):
                m.box(steel,0,.21+sign*8.69,z+.87+.35*k,20.86,.24,.134)
                m.box(steel,sign*11.466,.21,z+.87+.35*k,.249,15.52,.134)
    for sign in (-1,1):
        for xx in centres(0,23.61,7):
            m.slab(cladding,xx,.21+sign*8.63,5.94,.526,.487,6.94)
        for yy in centres(.21,17.5,5):
            m.slab(cladding,sign*11.41,yy,5.94,.47,.48,6.94)

def boiler_plant(m):
    """Insulated flues from the boiler room to both stacks, with service deck."""
    m.slab(ground,6.8,-1.89,0,8.39,8.94,.365,bevel=.27)
    m.slab(metal,6.76,-.61,.36,7.91,3.07,4.28,bevel=.22)
    m.slab(steel,6.76,-.61,4.64,8.19,3.31,.181)
    m.rod(steel,(1.64,-.48,3.87),(3.17,-.48,3.87),.57,12)
    for x in (5,9):
        chimney(m,x,3.42,15.4,1.46)
        m.pipe(ground,x,3.42,0,1.73,1.41,14,1.62)
        m.pipe(iron,x,3.42,1.36,1.63,.14,14)
        m.pipe(steel,x,-.4,4.78,.57,1.31)
        m.rod(steel,(x,-.4,6.06),(x,.36,6.85),.57,12)
        m.rod(steel,(x,.36,6.85),(x,3.18,6.85),.57,12)
        for y in (.46,1.15,1.89):
            m.rod(iron,(x,y,6.85),(x,y+.116,6.85),.624,12)
        # Vertical feed vessel, ring clamps, branch and handwheel.
        m.pipe(0xa05e43,x,-4.03,.36,1.25,3.91,14)
        m.pipe(steel,x,-4.03,4.27,1.25,.53,14,.318)
        for z in (.47,1.31,3.64,4.21):
            m.pipe(iron,x,-4.03,z,1.302,.109,14)
        m.pipe(gold,x,-4.03,4.79,.171,.81,8)
        m.rod(gold,(x,-4.03,5.55),(x,-.57,5.55),.171,8)
        m.rod(iron,(x,-5.12,2.17),(x,-5.64,2.17),.179,8)
        m.rod(red,(x,-5.65,2.17),(x,-5.73,2.17),.364,10)
        m.disk(steel,x,-5.74,2.17,.145,10)
    for x in centres(6.76,8.7,8):
        m.pipe(gold,x,-2.176,4.815,.041,1.07,6)
    for z in (5.31,5.86):
        m.box(gold,6.76,-2.176,z,7.71,.083,.078)
    for x in (6.64,7.26):
        m.pipe(gold,x,-2.367,.36,.061,5.55,6)
        m.box(iron,x,-2.249,4.61,.107,.35,.081)
    for j in range(14):
        m.box(steel,6.95,-2.36,.61+.31*j,.68,.088,.074)


def tower(i):
    m=Site(f'tower{i:02}',24,20)
    tint=m.r.choice([0x416379,0x50646e,0x664f43,0x355057,0x4c6770])
    trim=m.r.choice([0xc7c2b6,0x9b9d98,0x45484c,gold])
    podium(m,23,20)
    profile=['slab','oval','sail','lean','steps','blade','trumpet','terraced','twins','offset'][i-1]
    if profile=='twins':
        tower_piece(m,-5.8,0,6,10,15,17,tint,trim,'blade')
        tower_piece(m,5.8,.8,6,10,15,12,tint,trim,'slab')
        m.box(glass(tint),0,0,34,4,8,3.61)
    elif profile=='offset':
        tower_piece(m,-3,-1.91,6,15,12,16,tint,trim,'slab')
        tower_piece(m,5,4.49,6,11,7,10,tint,trim,'pinch')
    else:
        tower_piece(m,0,.3,6,20,16,[19,16,21,15,24,12,18,14][i-1],tint,trim,profile)
        if i in (4,8):service_spine(m,i)
        if i in (1,3,6):
            m.slab(cream,-9,4.38,6,3.58,5.4,3.47*[19,16,21,15,24,12][i-1]+1,bevel=.47)
    return m

def shipping_box(m,x,y,z,color,large=False):
    w=6.04 if not large else 12.13
    m.slab(color,x,y,z,w,2.43,2.58)
    for side in (-1,1):
        for k in centres(x,w-.18,int(w/.28)):
            m.box(shaded(color,.79),k,y+side*1.221,z+1.29,.083,.085,2.36)
        for q in (-1,1):
            m.slab(steel,x+side*(w/2+.022),y+q*.69,z+.098,.052,.079,2.36)
            m.box(metal,x+side*(w/2+.061),y+q*.51,z+.78,.062,.47,.081)

def chimney(m,x,y,h,r):
    m.pipe(0xa55634,x,y,0,r,h,16,.66*r)
    for j in range(8):
        m.pipe(iron,x,y,h*(j+.13)/8,r*(1.02-.34*j/8),.119,16)
    m.pipe(0x493530,x,y,h-.94,r*.725,.97,16)
    m.pipe(0x1e1817,x,y,h+.04,r*.621,.024,16)
    for j in range(1,int(h/.55)):
        m.rod(metal,(x-.22,y-r*(1.03-.34*j*.55/h),j*.55),
              (x+.22,y-r*(1.03-.34*j*.55/h),j*.55),.028,4)

def shed(m,x,y,w,d,h,n,col,tile,style):
    front=y-d*.5
    m.slab(col,x,y,0,w,d,h)
    m.slab(ground,x,y,0,w+.09,d+.07,.57)
    for p in centres(x,w,n):
        span=w/n
        m.front(0x2e302f,p,front-.026,.54,span-.89,h*.63)
        for side in (-1,1):
            m.slab(iron,p+side*(span*.5-.39),front-.108,0,.234,.317,h)
        lift=m.r.uniform(.54,.86) if style!='open' else .1
        for i in range(int(lift*3.54*h)):
            m.box(shaded(steel,.88+.15*(i%2)),p,front-.102,.52+h*.63-.176*i,span-.8,.175,.151)
        m.front(glass(),p,front-.024,h-1.21,span-.61,.891)
        for j in centres(p,span-.61,7):
            m.front(iron,j,front-.056,h-1.21,.067,.891)
        m.box(gold,p,front-.13,h*.63+.72,span-.63,.16,.176)
        if style=='open':
            for j in (0,1):
                for k in (-1,1):
                    m.box(shaded(0x9d704a,m.r.uniform(.8,1.23)),p+1.01*k,front-.37,1.29+j*1.4,1.928,1.14,1.36)
                    m.box(iron,p+1.01*k,front-.97,1.29+j*1.4,.064,.09,1.36)
    m.box(metal,x,front-.65,.355,w+1,1.67,.71,.087)
    for p in centres(x,w,round(w/.91)):m.front(gold,p,front-1.498,.31,.43,.26)
    for s in (-1,1):
        for k in centres(y,d,round(d/.57)):
            m.box(shaded(col,.78),x+s*w*.5,k,h*.5,.121,.132,h)
    if style=='saw':
        dz=d/3
        for py in centres(y,d,3):
            m.loft(tile,[(x-w*.5,py-dz/2,h),(x+w*.5,py-dz/2,h),(x+w*.5,py+dz/2,h+1.73),(x-w*.5,py+dz/2,h+1.73)],
                  [(x-w*.5,py-dz/2,h+.11),(x+w*.5,py-dz/2,h+.11),(x+w*.5,py+dz/2,h+1.84),(x-w*.5,py+dz/2,h+1.84)])
            m.box(glass(),x,py+dz*.5,h+.82,w,.166,1.63)
            for s in (-1,1):
                u=x+s*w/2
                m.panel(col,*[(u,py-dz*.5,h),(u,py+dz*.5,h),(u,py+dz*.5,h+1.72)][::s])
    elif style=='flat':
        m.box(steel,x,y,h,w+.81,d+.78,.39)
        for j in centres(x,w,4):
            m.pipe(metal,j,y,h+.12,.79,.74)
            m.pipe(dark,j,y,h+.86,.61,.031)
    else:m.roof(x,y,h+.21,w+.78,d+1.21,2.69,tile)
    m.truss((x-w*.5,front-1.02,h*.76),(x+w*.5,front-1.02,h*.76),.61,.058,int(w*1.27),iron)
    m.box(tile,x,front-.47,h*.76+.67,w+.16,1.41,.128)

def works(i):
    m=Site(f'works{i:02}',24,20)
    col=m.r.choice([0xa3846e,0xd4c19a,0xbdab91,0x8b9284,0xbc7e53])
    tile=m.r.choice([0x5d747d,0x7d5041,0x8a665a,0x535250])
    if i==1:
        shed(m,-3,1.56,16,15,7.81,3,col,tile,'open')
        chimney(m,8.31,4,24,2)
    elif i==2:
        shed(m,0,1.66,22,15,6.4,4,col,tile,'saw')
    elif i==3:
        for s in (-1,1):
            shed(m,s*5.9,1.46,10.38,15,8.8+s*.6,2,col,tile,'open')
    elif i==4:
        shed(m,0,4.16,22,10,5.55,3,col,tile,'flat')
        for j in range(3):
            shipping_box(m,-7.22,-6.62,j*2.58,(rust,blue,green)[j])
        shipping_box(m,4,-5,0,blue,True)
    elif i==5:
        shed(m,-5.73,1.6,11.41,15,6.8,2,col,tile,'flat')
        for y in (-5,1,7):
            m.pipe(steel,6,y,0,2.48,10.42,16)
            m.pipe(cream,6,y,10.42,2.48,1.55,16,.414)
            for h in (1.8,6.1,9.7):m.pipe(iron,6,y,h,2.51,.17,16)
        m.box(metal,6,1,12,.55,14,.31)
    elif i==6:
        shed(m,0,3.61,22,11,7.54,3,col,tile,'open')
        m.truss((-11,-7,6),(11,-7,6),1.09,.098,18,gold)
        for x in (-11,11):m.pipe(gold,x,-7,0,.22,6)
        m.box(iron,0,-7,5.68,2.1,.8,.77)
        m.pipe(iron,0,-7,2.45,.05,3.42)
    elif i==7:
        shed(m,-4.71,1.62,13.1,15,6.67,2,col,tile,'saw')
        boiler_plant(m)
    elif i==8:
        shed(m,0,1.3,22.4,15,9.62,3,col,tile,'high')
        for x in (-7,7):
            m.box(steel,x,1.3,12.61,3.2,2.63,.34)
            m.pipe(metal,x,1.3,12.74,.63,2.12,10)
    elif i==9:
        shed(m,0,2.1,22,13,6.74,5,col,tile,'flat')
        m.box(col,4,4,8.84,10,8,4.37)
        m.entry(4,.03,6.74,7.1,3.73)
    else:
        shed(m,3,1.7,16,15,8.14,2,col,tile,'saw')
        for y in (-4,2,7):
            m.pipe(rust,-8.41,y,0,2.18,5.52,16)
            m.pipe(iron,-8.41,y,5.49,2.31,.34,16)
    return m
