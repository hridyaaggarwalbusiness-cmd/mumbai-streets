"""District buildings on fixed plots, front towards Blender -Y."""
from stone import *
from housing import laundry,condenser,railing,window

stone=0xcd995f
sand=0xe2b681
slate=0x63554b

def tower_roof(m,x,y,z,r,style='cupola'):
    if style=='spire':
        m.pipe(slate,x,y,z,r*1.32,r*2.78,4,.057)
        m.pipe(gold,x,y,z+r*2.78,.052,1.07)
        return
    m.pipe(slate,x,y,z,r,1.02,20,.934*r)
    p=[(0,.96),(.19,.98),(.42,.91),(.61,.78),(.77,.58),(.92,.28),(1,.07)]
    for j in range(len(p)-1):
        a,b=p[j];c,d=p[j+1]
        m.pipe(0x685446,x,y,z+.93+a*r,b*r,r*(c-a)+.016,20,d*r)
        for k in range(12):
            t=k*tau/12
            def at(h,f):return (x+r*f*cos(t),y+r*f*sin(t),z+.93+h*r)
            m.rod(0xc49054,at(a,b),at(c,d),.039,4,cap=False)
    m.pipe(gold,x,y,z+r+.93,.117,1.42,8,.023)
    m.pipe(gold,x,y,z+r+1.21,.235,.27,10,.118)

def clocktower(m,x,y,w,h,style='cupola'):
    half=w*.5; face=y-half
    m.slab(stone,x,y,0,w,w,h,bevel=.136)
    for k in (-1,1):
        m.slab(sand,x+k*(half-.27),face-.06,0,.44,.39,h)
        m.slab(cream,x+k*(half-.27),face-.09,h,.33,.31,1)
        m.pipe(sand,x+k*(half-.27),face-.09,h+1,.27,1.06,6,.027)
    for j in [.47,1.14,h-w-1.4,h-w-.93,h-.66,h-.15]:
        m.box(sand,x,y,j,w+.51,w+.51,.251,.04)
        m.box(slate,x,y,j-.158,w+.22,w+.22,.063)
    m.clock(x,face-.154,h-half-.66,w*.355)
    for c in centres(x,w*.716,3):
        m.arch_window(c,face,1.45,w*.148,h-w-3.38,sand,wood,glass(0x42332b),False)
    tower_roof(m,x,y,h,w*.512,style)

def station():
    m=Site('station',62,24)
    m.slab(stone,0,2,0,61,18,12.03)
    m.roof(0,2,12.21,61.82,19.22,3.67,0x7d402f)
    for s in (-1,1):
        clocktower(m,s*25.88,-4.88,7.54,17.37)
        for level in range(2):
            for cx in centres(15.78*s,12.1,4):
                z=.43+level*6.04
                m.arch_window(cx,-7,z,2.21,4.76,sand,wood,glass(0x394044))
                m.box(cream,cx,-7.39,z+3.47,2.92,.25,.152)
                if level==0:
                    m.front(m.r.choice((lit(),glass())),cx,-7.28,1.23,1.83,.77)
                    m.box(slate,cx,-7.52,1.14,2.43,.67,.138)
                    m.front(0x294269,cx,-7.31,2.47,2.12,.5)
        for z in (5.63,5.96,11.62,12.02):
            m.box(sand,s*15.41,-7.12,z,13.36,.91,.212)
        for xx in centres(s*15.89,11.61,6):
            m.pipe(cream,xx,-7,12.05,.141,.93,7)
        m.box(sand,s*15.88,-7,13.02,12.21,.59,.256)
        # Paired rusticated pilasters and finials flank the central arch.
        for xx in (s*8.794,s*7.97):
            m.slab(sand,xx,-8.51,0,.636,.684,14.12,bevel=.12)
            for z in (.68,4.03,9.24,10.15,13.78):
                m.box(cream,xx,-8.51,z,.813,.813,.272,.058)
            m.pipe(cream,xx,-8.51,14.21,.461,2.4,6,.042)
    m.slab(stone,0,-5.14,0,18.47,6.16,13.52)
    for y in (-8.232,-8.348):
        m.panel(sand,(-9.2,y,13.45),(9.2,y,13.45),(0,y,20.71))
    for s in (-1,1):
        m.rod(sand,(0,-8.51,20.83),(s*9.41,-8.51,13.31),.32,7)
        m.rod(cream,(0,-8.62,20.31),(s*9.41,-8.62,12.79),.151,7)
    m.arch_window(0,-8.24,.18,14.27,15.81,sand,iron,glass(0x292d2a),False)
    m.arch(cream,0,-8.58,8.91,7.21,7.16,.38,.269,25)
    for k in range(-8,9):
        x=k*.816
        m.slab(metal,x,-8.61,4,.072,.096,4.87+sqrt(7.05**2-x*x))
    for k in range(13):
        z=5.12+.804*k
        m.box(metal,0,-8.58,z,2*sqrt(7.05**2-max(z-8.84,0)**2),.071,.074)
    m.clock(0,-8.594,17.74,1.26)
    for p in centres(0,13.96,6):
        m.box(cream,p,-8.69,1.91,.206,.28,3.85)
    # A ribbed canopy, gates, booking windows and illuminated entrance bulbs.
    m.box(0x516675,0,-9.76,4.53,20.38,4.29,.193,.1)
    m.truss((-10,-11.86,4.04),(10,-11.86,4.04),.44,.061,38,cream)
    for p in centres(0,20.51,27):
        m.box(steel,p,-9.76,4.69,.052,4.24,.101)
    for p in centres(0,20,6):
        m.pipe(iron,p,-11.51,0,.091,4.48,8)
        m.box(lit(),p,-10.29,4.39,1.79,.236,.061)
        m.rod(iron,(p,-11.51,3.15),(p,-10.18,4.46),.062)
    m.front(0x234d56,0,-8.947,4.95,13.28,1.14)
    m.box(gold,0,-8.98,6.01,13.31,.116,.138)
    return m

def market():
    m=Site('market',36,20)
    m.slab(0xc89e73,0,2,0,34.9,15,6.63)
    m.roof(0,.72,6.83,35.74,18.75,3.67,0xa24d31)
    for x in centres(0,34,10):
        m.arch_window(x,-5.5,.14,2.67,5.78,sand,wood,glass(0x2f2924))
        m.box(wood,x,-5.97,3.38,3.09,.83,.128)
        color=m.r.choice([rust,gold,blue,green,0x84323f])
        for i,p in enumerate(centres(x,3.3,9)):
            a,p2=p-.184,p+.184
            c=color if i%3 else shaded(color,1.36)
            m.panel(c,(a,-8.61,2.56),(p2,-8.61,2.56),(p2,-5.81,3.6),(a,-5.81,3.6))
            m.front(c,p,-8.61,2.32,.375,.25)
        m.pipe(wood,x-1.57,-8.36,0,.056,2.71)
        for p in centres(x,2.51,7):
            m.slab(m.r.choice((0x836135,0x8e3644,0xbd7522,green,blue)),p,-6.21,.54,.312,.388,1.57)
        m.box(wood,x,-6.69,.641,2.46,.86,.92)
        m.box(cream,x,-6.69,1.139,2.55,.92,.126)
    clocktower(m,0,-6.54,5.38,14.68)
    return m

def campus():
    m=Site('campus',50,22)
    block=0xb18967
    m.slab(block,0,1.4,0,49,17.6,10.6)
    m.roof(0,1.4,10.61,49.64,18.32,4.02,0x9f4832)
    for x in centres(0,48.8,14):
        for k in range(2):
            z=.37+5.16*k
            m.arch_window(x,-7.4,z,2.38,4.37,sand,wood,glass(0x493932))
            m.box(sand,x,-7.58,z,3.42,.45,.19)
        m.pipe(sand,x-1.62,-7.55,0,.19,11,7)
        m.pipe(cream,x-1.62,-7.55,11,.27,1.14,7,.034)
    clocktower(m,-4.1,-6.39,7.8,23.7,'spire')
    for xx in (-21.4,21.4):
        m.slab(block,xx,-6,0,6.4,6.4,12.94)
        for i in (-1,1):
            for k in (1,6.56):
                m.arch_window(xx+i*1.25,-9.2,k,1.92,4.67,sand,wood,glass())
        tower_roof(m,xx,-6,12.94,3.29,'spire')
    return m

def cng():
    m=Site('cng',18,12)
    m.box(0x716f68,0,0,.05,18,12,.1)
    m.slab(cream,0,4.35,.08,15.87,3,3.08)
    for p in centres(0,14.72,5):
        m.front(glass(),p,2.829,.94,2.57,1.83)
        m.box(steel,p,2.8,1.84,.066,.07,1.82)
    m.box(green,0,4.34,3.33,16.13,3.32,.413)
    m.box(cream,0,-1.31,4.811,17.46,8.51,.68,.173)
    m.box(0x0e8460,0,-1.31,4.91,17.54,8.59,.52,.15)
    m.box(gold,0,-1.31,4.586,17.66,8.66,.073,.074)
    for x in (-5.65,0,5.65):
        m.box(ground,x,-1.27,.145,1.52,5.83,.217,.44)
        m.box(cream,x,-1.04,2.37,.671,.686,4.53,.063)
        m.box(lit(),x+1.4,-1.35,4.465,.36,3.68,.053)
        for s in (-1,1):
            y=-1.44+s*1.473
            m.slab(green,x,y,.22,1.024,.663,1.72,bevel=.081)
            m.box(cream,x,y,1.44,1.065,.701,.82,.102)
            m.front(dark,x,y-.359,1.32,.698,.39)
            m.front(lit(),x,y-.361,1.46,.572,.169)
            for k in (-1,1):
                xx=x+k*.61
                m.rod(iron,(x+k*.48,y,1.68),(xx,y-.12,.57),.043,6)
                m.rod(iron,(xx,y-.12,.57),(xx,y-.321,1.22),.046,6)
                m.box(gold,xx,y-.315,1.28,.121,.18,.312)
                m.pipe(gold,x+k*.52,y+s*.72,.234,.073,.853,8)
                m.pipe(dark,x+k*.52,y+s*.72,.63,.077,.236,8)
    return m

def chapel():
    m=Site('chapel',12,12)
    pink=0xe5afa7
    m.slab(pink,0,.25,0,10.36,10.6,5.6)
    m.roof(0,.25,5.66,11.3,11.2,2.63)
    m.panel(pink,(-5.18,-5.18,5.6),(5.18,-5.18,5.6),(0,-5.18,9.53))
    for s in (-1,1):
        m.slab(cream,4.7*s,-5.11,0,.44,.64,6.17,bevel=.14)
        m.pipe(plaster,4.7*s,-5.11,6.13,.39,1.32,6,.034)
        m.rod(cream,(0,-5.32,9.43),(5.2*s,-5.32,5.57),.167,7)
        m.arch_window(s*3.17,-5.08,1.31,1.43,3.21,cream,wood,glass())
    m.arch_window(0,-5.07,.26,2.94,4.58,cream,wood,wood)
    m.front(wood,0,-5.26,.26,2.79,2.89)
    for x in centres(0,2.63,10):m.front(dark,x,-5.293,.26,.03,2.7)
    m.box(cream,0,-5.4,9.7,.24,.23,2.38)
    m.box(cream,0,-5.4,10.1,1.62,.23,.23)
    m.disk(cream,0,-5.22,6.52,1.1)
    m.disk(glass(),0,-5.26,6.52,.87)
    for i in range(8):
        a=i*pi/4
        m.rod(cream,(0,-5.31,6.52),(.89*cos(a),-5.31,6.52+.89*sin(a)),.04)
    for i in range(3):m.slab(ground,0,-5.89+i*.27,0,4,.32,.092*(i+1))
    return m

def society():
    m=Site('society',32,24)
    for s in (-1,1):
        x=s*8.25
        n=6+s
        y=-4+s*.9
        m.slab(0xe6d4b4,x,y+7,0,14.08,14,3.06*n)
        m.entry(x,y,0,4,2.79)
        for j in range(1,n):
            z=3.06*j
            for k in centres(x,13.68,4):
                window(m,k,y,z+.68,1.8,1.81,green,cream,j,canopy=j%2==0)
                if j==1:condenser(m,k-.38,y,z+.38)
            m.box(cream,x,y+6.82,z,14.32,14.49,.168)
            railing(m,x+2.9*s,y,z,7.63,iron,j%3==0)
            for side in (-1,1):
                for k in centres(y+7,13,4):
                    m.box(glass(),x+side*7.05,k,z+1.39,.091,1.76,1.56)
        m.tank(x,y+5,n*3.06)
        m.tank(x+2.16,y+5,n*3.06)
        m.slab(cream,x,-11.78,0,12.22,.33,1.46)
        m.slab(ground,s*2.22,-11.78,0,.52,.52,2.24)
        for xx in centres(x,12,26):
            m.pipe(iron,xx,-11.78,1.45,.034,.79,5)
        m.box(iron,x,-11.78,2,12,.066,.054)
    m.box(0x758644,-8,-8.39,.046,13,5.34,.092,.72)
    for x in (-10,-6):
        for y in (-10,-7):m.pipe(red,x,y,0,.069,2.72,7)
        m.box(blue,x,-8.5,2.71,.18,3.24,.19)
    for k in centres(-8,4.28,10):
        m.rod(gold,(k,-10,2.7),(k,-7,2.7),.048)
    m.slab(cream,5,-9.9,0,3.37,3.16,2.73)
    m.front(glass(),5,-11.51,.9,2.85,1.49)
    m.box(red,5,-9.9,2.86,3.94,3.7,.24,.056)
    return m

def naral():
    from commercial import podium,tower_piece
    m=Site('naral',36,28)
    podium(m,35,28)
    tower_piece(m,-6,1,6,21,23,30,0x3b5463,0xbcc3bc,'sail')
    tower_piece(m,8,2,6,14,18,21,0x41555b,0xd7b98a,'pinch')
    m.slab(0xc5b391,4,8,6,4.4,7.78,95.68,bevel=1.2)
    for x in (2.9,4,5.1):m.pipe(steel,x,7,101,.139,7 if x==4 else 3.7,8)
    return m

def crescent():
    m=Site('crescent',26,18)
    pink=0xf1b4a3
    m.slab(pink,0,1.41,0,24.6,14.45,21,bevel=2.28)
    m.entry(0,-5.83,0,6,3.13)
    for i in range(1,7):
        z=i*3.04
        for x in centres(0,20,9):
            window(m,x,-5.82,z+.68,1.8,1.78,steel,cream,i,False)
        m.box(cream,0,1.18,z,25.1,15.8,.28,2.47)
        for x in (-9,9):
            m.pipe(cream,x,-4.87,z-.16,3.53,.31,22)
            m.pipe(pink,x,-4.87,z+.15,3.46,.8,22)
            m.pipe(cream,x,-4.87,z+.95,3.49,.13,22)
            m.pipe(glass(0x595857),x,-4.87,z+1.08,3.04,1.66,22)
            m.pipe(cream,x,-4.87,z+2.74,3.24,.31,22)
            for j in range(9):
                a=j*pi/8
                m.pipe(cream,x+3.07*cos(a),-4.87-3.07*sin(a),z+1.07,.057,1.67,5)
    for x in (-.38,0,.38):m.slab(cream,x,-6.21,3.45,.23,.8,20.35)
    m.box(cream,0,.34,21.29,24.86,15.35,.53,2.1)
    m.tank(3,2,21.56)
    return m

def mill():
    from commercial import shed,chimney
    m=Site('mill',36,24)
    shed(m,-5,.18,23,19,8.91,5,0xa77753,0x594d44,'saw')
    chimney(m,11.47,5.1,38,2.31)
    for x in (9.48,14.74):
        for y in (-8,-3):
            m.pipe(iron,x,y,0,.228,16,7)
            for z in (0,4,8,12):
                m.rod(iron,(x,y,z),(x,-11-y,z+4),.108)
                m.rod(iron,(x,y,z),(24.22-x,y,z+4),.108)
    m.box(metal,12.11,-5.5,16,6.96,6.83,.49)
    m.pipe(0x706254,12.11,-5.5,16.1,3.49,4.58,18)
    for z in (16.38,17.61,19.77,20.61):
        m.pipe(iron,12.11,-5.5,z,3.56,.161,18)
    m.pipe(metal,12.11,-5.5,20.74,3.62,1.31,18,.017)
    return m

def wharf():
    from commercial import shed,shipping_box
    m=Site('wharf',40,26)
    shed(m,-6.42,4.01,25.31,15,8.64,4,0xaf9678,0x7a4833,'open')
    for j,x in enumerate((-15,-8,-1)):
        for k in range(1+j%2):
            shipping_box(m,x,-8-(j%2)*2,k*2.58,m.r.choice([rust,green,blue,gold]))
    for s in (-1,1):
        for t in (-1,1):
            m.rod(gold,(12+4*s,3+4*t,0),(12+2*s,3+2*t,11),.37,5)
            m.rod(gold,(12+3*s,3+3*t,4),(12-2*s,3+2*t,9.68),.188)
    m.box(gold,12,3,11,6.41,6.64,1.14)
    m.box(cream,12,3,13,4.11,5,3.1)
    m.front(glass(),12,.46,12.57,3.61,1.63)
    for sx in (-1,1):
        m.rod(gold,(12+sx,4,14),(12+sx,-12,26),.26,6)
        m.rod(iron,(12+sx,4,14),(12+sx,6,21),.189,6)
        m.rod(metal,(12+sx,6,21),(12+sx,-12,26),.05,5)
        m.pipe(iron,12+sx,-12,9,.045,17)
    m.box(gold,12,-12,9,3.2,.51,.42)
    return m

def hospital():
    m=Site('hospital',42,24)
    for s in (-1,1):
        xx=s*13.25
        m.slab(0xe5e8e3,xx,1.2,0,14.55,17,21)
        for j in range(6):
            z=j*3.37
            m.front(glass(0x496d76),xx,-7.33,z+.71,12.93,2.19)
            m.box(cream,xx,-7.5,z+2.99,13.81,.836,.22)
            for cx in centres(xx,12.6,8):m.slab(steel,cx,-7.39,z+.72,.094,.127,2.18)
            for side in (-1,1):
                m.box(glass(),xx+7.298*side,1,z+1.73,.12,14,2.04)
        for cx in centres(xx,12,4):
            m.slab(metal,cx,3,21,2.49,3.2,1.87)
            m.pipe(iron,cx,3,22.87,.81,.173,14)
    m.slab(cream,0,1,0,12.41,19.1,26.28,bevel=.88)
    m.front(glass(),0,-8.58,4.18,7.66,13.27)
    for x in range(-3,4):m.box(steel,x,-8.716,10.81,.114,.21,13.4)
    # Drive-through ambulance lane along the ward frontage, clear above 3.8 m.
    m.front(glass(0x26404a),0,-8.583,.016,9.8,3.97)
    for x in range(-4,5):
        m.slab(steel,x,-8.665,0,.096,.14,3.92)
    m.box(cream,0,-8.672,2.91,9.86,.161,.147)
    m.box(red,0,-8.717,1.31,9.79,.034,.119)
    m.slab(cream,0,-9.49,4.16,21.45,4.846,.461,bevel=.34)
    m.slab(red,0,-9.49,3.91,21.65,4.98,.56,bevel=.35)
    for x in (-9.65,-5.32,5.32,9.65):
        m.pipe(steel,x,-11.65,0,.179,3.99,10)
        m.pipe(ground,x,-11.65,0,.281,.82,10)
        for z in (.37,.62):m.pipe(gold,x,-11.65,z,.295,.097,10)
        m.box(lit(),x,-9.8,3.875,.214,2.27,.085)
    for x in (-7.47,0,7.47):
        m.box(cream,x,-11.81,4.252,1.21,.374,1.208,.08)
        m.front(red,x,-12.005,3.803,.279,.914)
        m.front(red,x,-12.009,4.118,.93,.286)
    for z in (-11.57,-8.99):
        m.box(gold,0,z,.048,18.63,.102,.036)
    for x in centres(0,3.2,6):
        m.box(cream,x,-10.28,.046,.301,2.37,.034)
    for side in (-1,1):
        for j in range(3):
            x=side*5.64+j*.668
            for q in (-1,1):
                m.rod(cream,(x,-10.26+.58*q,.077),(x+.466,-10.26,.077),.064,4)
    for w,h in [(5.72,1.72),(1.72,5.72)]:m.box(red,0,-8.68,21.78,w,.31,h)
    return m

def depot():
    from commercial import shed
    m=Site('depot',48,32)
    for s in (-1,1):
        shed(m,s*11.69,4.15,22.12,21.86,7.33,4,0xb8a991,0x5a615f,'open')
        for x in centres(s*11.69,22,4):
            for j in range(9):
                m.box(gold,x,-9-j*.79,.033,2.94,.16,.055)
    for x in (-21,21):
        m.pipe(ground,x,-14,0,.16,9)
        m.box(iron,x,-14,9.19,3.6,.47,.66)
        m.front(lit(),x,-14.26,8.927,3.41,.47)
    return m

def rise():
    m=Site('rise',26,24)
    for k in range(9):
        z=k*3.24
        m.box(0xb1a795,-2,0,z+.156,19.83,19.68,.312)
        for x in centres(-2,22.44,6):
            for y in centres(0,22.08,6):
                m.slab(ground,x,y,z,.53,.53,3.28 if k<8 else 1.4)
                if k==8:
                    for s in (-1,1):
                        for t in (-1,1):m.pipe(rust,x+s*.17,y+t*.17,z+1.4,.024,m.r.uniform(.87,1.7),4)
        if k in (2,3,6):
            for s in (-1,1):m.box(0x407568,-2,s*10.09,z+1,20,.137,1.77)
    for x in centres(-2,20,15):m.pipe(iron,x,-10.2,0,.047,23.4,6)
    for z in range(1,24,2):
        m.rod(steel,(-12,-10.21,z),(8,-10.21,z),.053)
    for x in (9,11):
        for y in (-1,1):
            m.pipe(gold,x,y,0,.144,39,6)
            for z in range(0,39,3):
                m.rod(gold,(x,y,z),(x,-y,z+3),.078,4)
                m.rod(gold,(x,y,z),(20-x,y,z+3),.078,4)
        m.rod(gold,(x,-1,39),(10,0,45),.156)
    for y in (-1,1):
        m.truss((-17,y,38),(18,y,38),2.13,.159,34,gold)
        m.rod(iron,(10,0,45),(-16,y,40),.044)
        m.rod(iron,(10,0,45),(18,y,40),.044)
    m.box(gold,1,0,37.92,35,2.16,.173)
    m.box(ground,16,0,38.73,4.63,2.8,2.14)
    m.box(gold,8.34,0,36.81,2.14,2.89,2.11)
    m.front(glass(),8.34,-1.49,36.36,1.85,1.28)
    m.pipe(iron,-14,0,12,.046,26)
    m.box(gold,-14,0,11.74,.66,.44,.74)
    for y in (-11.34,11.34):
        for x in range(-12,13):
            m.box(blue if x%6 else steel,x,y,1.1,.996,.18,2.2)
    return m

def creek():
    m=Site('creek',20,16)
    for i,(x,y,col) in enumerate([(-5.26,-.64,0xf5ac97),(4.31,2.64,0x83a7ab)]):
        m.slab(col,x,y,0,8.19,9.16,3.37)
        m.roof(x,y,3.45,8.91,10.89,1.66,rust if i==0 else blue)
        m.front(wood,x,y-4.61,0,1.76,2.46)
        for s in (-1,1):window(m,x+s*2.41,y-4.59,.93,1.3,1.26,green,cream,0,True,True)
        laundry(m,x,y-5.73,2.11,5.71)
    for x in (1,3,5,7):
        for z in (.17,.54):m.box(m.r.choice([rust,blue,green]),x,-6,z,1.36,.99,.36)
        m.pipe(wood,x,-5,0,.091,3.2)
    return m
