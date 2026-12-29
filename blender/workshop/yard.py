"""Mumbai industrial yards and coastal workspaces. All measurements in metres."""
from stone import Site, shaded, centres, Vector, cos, sin, pi, tau
import math
iron=0x35434a
rubber=0x21292b
mild=0x637376
alloy=0xacb9b5
worn=0xb76237
ochre=0xffb42e
enamel=0x237e80
paint=0x397098
olive=0x708552
safety=0xd64523
canvas=0xecdcb8
pine=0xb48351
teak=0x75472e
copper=0xcf893e
sea=0x37b4aa
silver=0xd7dbcc
charcoal=0x252f35
ash=0x9c9585
brick=0xb6502e
pm=(-1,1)
X,Y,Z=(1,0,0),(0,1,0),(0,0,1)
def add(a,b,t=1):return tuple(i+j*t for i,j in zip(a,b))
def arc(t,axis=Y):
    return (cos(t),sin(t),0) if axis==Z else (0,cos(t),sin(t)) if axis==X else (cos(t),0,sin(t))
class Yard(Site):
    def __init__(s,name,description,*areas):
        super().__init__(name,0,0)
        s.description=description
        s.areas=list(areas)
    def axle(s,c,x,y,z,r,length,axis=Y,n=12,end=None):
        s.rod(c,add((x,y,z),axis,-length/2),add((x,y,z),axis,length/2),r,n,end)
    def bend(s,c,path,r,n=6):
        for a,b in zip(path,path[1:]):
            v=(Vector(b)-Vector(a)).normalized()*r*.26
            s.rod(c,Vector(a)-v,Vector(b)+v,r,n)
    def hoop(s,c,centre,R,r,axis=Y,n=14,k=6):
        points=[]
        for i in range(n):
            d=arc(i*tau/n,axis)
            for j in range(k):
                a=j*tau/k
                points.append(add(add(centre,d,R+r*cos(a)),axis,r*sin(a)*(-1 if axis==Y else 1)))
        def ix(i,j):return i%n*k+j%k
        s.patch(points,[(ix(i,j),ix(i+1,j),ix(i+1,j+1),ix(i,j+1)) for i in range(n) for j in range(k)],c)
    def wheel(s,x,y,z,r=.18):
        s.axle(rubber,x,y,z,r,r*.55)
        s.axle(mild,x,y,z,r*.66,r*.59)
        s.axle(alloy,x,y,z,r*.29,r*.7,n=8)
    def valve(s,x,y,z,r=.18,c=safety,axis=Y):
        p=(x,y,z)
        s.hoop(c,p,r,.021,axis)
        for k in range(3):s.rod(c,p,add(p,arc(k*tau/3,axis),r),.016,5)
        s.axle(alloy,x,y,z,.039,.07,axis,8)
    def panelbox(s,x,y,z,w=.4,h=.3):
        s.box(silver,x,y,z,w,.12,h,.02)
        s.box(iron,x,y-.065,z,w*.86,.022,h*.8)
        for i,c in enumerate((safety,sea,ochre)):
            s.axle(c,x+(i-1)*.24*w,y-.095,z,min(w,h)*.092,.055,n=8)
    def gauge(s,x,y,z,r=.12):
        s.axle(iron,x,y,z,r,.075)
        s.axle(canvas,x,y-.04,z,r*.85,.014)
        s.rod(rubber,(x,y-.051,z),(x+r*.46,y-.051,z+r*.49),r*.075,4)
    def pallet(s,w,d,x=0,y=0,z=0):
        for i in centres(x,w,3):s.box(teak,i,y,z+.076,.115,d,.14)
        for i in centres(y,d,6):s.box(shaded(pine,s.r.uniform(.85,1.14)),x,i,z+.17,w,d*.15,.06)
    def bench(s,w,d,h,c=iron,top=mild,x=0,y=0,z=0):
        for i in pm:
            for j in pm:s.box(c,x+i*(w/2-.065),y+j*(d/2-.065),z+h*.5,.09,.09,h)
            s.box(c,x,y+i*(d/2-.065),z+h-.13,w-.05,.08,.14)
        s.box(top,x,y,z+h-.045,w,d,.09,.024)
    def motor(s,x,y,z,r=.23,l=.54,c=enamel):
        s.axle(c,x,y,z,r,l,X)
        for i in centres(x,l*.81,6):s.axle(shaded(c,.8),i,y,z,r*1.1,.027,X)
        s.axle(iron,x,y,z,r*.65,l+.09,X)
        s.axle(alloy,x,y,z,r*.26,l+.22,X)
        s.box(c,x,y,z-r,l*.73,r*1.15,r*.55)
    def rail(s,x,y,z,w,c=ochre,h=1):
        for i in [x-w/2,x,x+w/2]:s.pipe(c,i,y,z,.033,h)
        for t in [.46,1]:s.axle(c,x,y,z+t*h,.032,w+.045,X,6)
    def tray(s,c,x,y,z,w,d,h,e=.14):
        def ring(z,l):
            return [(x+i*(w*.5-l),y+j*(d*.5-l),z) for i,j in ((-1,-1),(1,-1),(1,1),(-1,1))]
        s.loft(c,ring(z,e),ring(z+h,0),False)
        s.loft(shaded(c,.63),ring(z+h-.024,.035)[::-1],ring(z+.08,e+.022)[::-1],False)
        s.loft(shaded(c,.72),ring(z,e),ring(z+.08,e+.02))
        s.loft(c,ring(z+h,0),ring(z+h-.024,.035),False)
    def ram(s,x,y,z,r,h,c):
        s.pipe(c,x,y,z,r,h)
        for d in (.05,.87):s.pipe(iron,x,y,z+d*h,r*1.08,h*.08)
        s.pipe(alloy,x,y,z+h,r*.55,h*.58)

def mills():
    a=Yard('power_loom','Shuttle loom with a warp beam, reed comb and teal cloth roll',6)
    a.bench(2.46,1.38,.72,enamel,mild)
    for i in pm:
        x=i*1.15
        a.box(enamel,x,.03,1.16,.12,.24,.96)
        a.rod(iron,(x,-.61,.68),(x,0,1.5),.047)
        a.rod(enamel,(x,.58,.71),(x,.02,1.28),.073)
    for y,z,r,c in [(.53,1.1,.26,canvas),(-.62,.83,.21,sea),(0,1.6,.085,enamel),(-.22,1.15,.063,teak)]:
        a.axle(c,0,y,z,r,2.13,X,16)
        a.axle(iron,0,y,z,.058,2.58,X)
    a.box(canvas,0,.17,1.22,2,.8,.026)
    for x in centres(0,2.05,22):a.box(alloy,x,-.082,1.32,.022,.035,.53)
    for x in [-.9,.86,.94]:a.axle(canvas,x,-.62,.83,.215,.036,X)
    a.valve(1.32,0,1.1,.32,worn,X)
    yield a
    a=Yard('bale_press','Mill press with a piston platen and strapped cotton bale',6)
    for z in [.16,2.33]:a.box(enamel,0,0,z,2.14,1.04,.32,.085)
    for x in pm:
        a.box(iron,x*.88,0,1.22,.18,.8,2)
        a.box(ochre,x*.88,-.405,1.38,.115,.022,.73)
    a.box(canvas,0,0,.84,1.42,.92,1.03,.104)
    for x in (-.49,0,.49):a.box(teak,x,0,.84,.049,.94,1.055)
    a.box(mild,0,0,1.425,1.55,.98,.137)
    a.ram(0,0,1.49,.25,.47,ochre)
    a.panelbox(.9,-.47,1.07)
    yield a
    a=Yard('yarn_creel','Three decks of tapered thread cones on a spindle rack',6)
    for i in pm:
        a.box(teak,i*1.04,0,.91,.087,.1,1.82)
        a.box(mild,i*1.04,0,.046,.17,.87,.092)
    for j in range(3):
        z=.21+.53*j
        a.box(pine,0,0,z,2.16,.62,.082)
        for i,x in enumerate(centres(0,1.96,5)):
            a.pipe(teak,x,0,z,.044,.49,7)
            a.pipe([canvas,canvas,sea,worn,ochre][(i+j*2)%5],x,0,z+.055,.158,.365,10,.104)
            a.pipe(iron,x,0,z+.05,.17,.028)
    yield a
    a=Yard('mill_engine','Stationary single-cylinder mill engine with a spoked flywheel',6,8)
    a.box(ash,0,0,.16,2.91,1.23,.32,.08)
    a.bench(2.62,.79,.42,enamel,enamel,z=.32)
    a.axle(enamel,.64,.08,1.16,.396,1.09,X,16)
    for x in [.12,1.16]:a.axle(iron,x,.08,1.16,.44,.09,X,16)
    a.axle(alloy,-.14,.08,1.16,.087,.92,X)
    a.axle(mild,-.64,.04,1.16,.137,1.47)
    a.box(enamel,-.64,0,.97,.42,.45,.45,.09)
    for y in (-.59,.59):
        a.hoop(worn,(-.64,y,1.16),.778,.091,n=22)
        for j in range(8):a.rod(worn,(-.64,y,1.16),add((-.64,y,1.16),arc(j*pi/4),.765),.044)
        a.axle(iron,-.64,y,1.16,.18,.205)
    a.pipe(copper,.76,.08,1.53,.084,.32)
    a.valve(.76,.08,1.86,.195,safety,Z)
    yield a
    a=Yard('dye_kettle','Rimmed textile dye bath with overhead stirrer and drain tap',6)
    for i in pm:
        for j in pm:a.pipe(iron,i*.61,j*.43,0,.07,.59)
    a.pipe(enamel,0,0,.33,.76,.98,18,.98)
    a.pipe(0x313f63,0,0,1.31,.932,.011,18)
    a.hoop(alloy,(0,0,1.33),.96,.052,Z,18)
    for i in pm:a.box(mild,i*.92,0,1.45,.081,.12,.56)
    a.box(mild,0,0,1.73,1.94,.18,.097)
    a.pipe(iron,0,0,1.31,.054,.5)
    a.motor(0,0,1.98,.166,.42)
    a.axle(copper,0,-.92,.65,.07,.54)
    a.valve(0,-1.2,.65,.164)
    a.pipe(copper,0,-1.05,.45,.063,.23)
    yield a
    a=Yard('cotton_wagon','Slat-sided mill wagon laden with canvas cotton bundles',6)
    for j in pm:
        for x in (-.76,.76):
            a.wheel(x,j*.55,.21,.21)
            a.box(iron,x,j*.48,.35,.08,.09,.31)
        for x in (-1,0,1):a.box(teak,x,j*.52,.92,.096,.089,1.05)
        for z in [.57,.92,1.31]:a.box(pine,0,j*.57,z,2.17,.063,.19)
        for z in [.61,.98,1.34]:a.box(pine,j*1.04,0,z,.071,1.07,.15)
    a.box(teak,0,0,.47,2.18,1.14,.127)
    for j,x in enumerate([-.59,0,.59]):
        a.box(shaded(canvas,.89+.055*j),x,0,1.06,.57,.91,1.16,.135)
        a.box(teak,x,0,1.06,.037,.916,1.184)
    a.bend(iron,[(1,-.45,.57),(1.41,-.45,1.16),(1.41,.45,1.16),(1,.45,.57)],.038)
    yield a
    a=Yard('substation','Oil transformer with fin bank, conservator and porcelain bushings',6,8,10,11)
    a.box(ash,0,0,.157,2.46,1.65,.314,.05)
    a.box(mild,0,0,1.05,1.94,1.13,1.48,.11)
    for j in pm:
        for x in centres(0,1.73,13):a.box(iron,x,.693*j,1.073,.054,.39,1.15)
        for z in [.51,1.62]:a.box(mild,0,.707*j,z,1.82,.163,.077)
    a.box(iron,0,0,1.84,2.056,1.315,.122,.065)
    for x in (-.66,0,.66):
        a.pipe(teak,x,-.4,1.895,.071,.53)
        for z in [1.967,2.08,2.192,2.31]:a.pipe(0x6d3932,x,-.4,z,.118,.077,8,.08)
        a.pipe(copper,x,-.4,2.415,.044,.134)
    for i in pm:a.box(iron,.57*i,.33,2.06,.077,.26,.38)
    a.axle(mild,0,.33,2.36,.265,1.72,X,16)
    a.panelbox(.34,-.893,1.22)
    yield a
    a=Yard('lint_cyclone','Conical lint collector with a return duct and removable bin',6)
    for i in pm:
        for j in pm:a.box(iron,i*.62,j*.61,1.27,.073,.076,2.54)
        a.box(iron,i*.62,0,2.47,.105,1.31,.105)
        a.box(iron,0,i*.61,2.47,1.31,.105,.105)
        a.rod(mild,(-.62,i*.61,.91),(.62,i*.61,2.44),.03)
    a.pipe(paint,0,0,0,.405,.87)
    a.pipe(alloy,0,0,.83,.19,1.39,16,.737)
    a.pipe(mild,0,0,2.22,.737,.83,16)
    for z in [2.22,3.04]:a.pipe(worn,0,0,z,.77,.055,16)
    a.bend(alloy,[(0,0,3.05),(0,0,3.52),(.25,0,3.77),(1.14,0,3.77),(1.38,0,3.48),(1.38,0,.23)],.183,10)
    a.box(enamel,-.74,-.39,2.73,1.03,.375,.334)
    yield a
    a=Yard('steam_boiler','Riveted vertical boiler with fire door, pressure dial and flue',6,8)
    a.pipe(iron,0,0,0,.866,.28,18)
    a.pipe(worn,0,0,.27,.755,1.95,18)
    a.pipe(mild,0,0,2.22,.76,.34,18,.37)
    a.pipe(iron,0,0,2.54,.242,.98)
    for z in [.32,1.38,2.13]:
        a.pipe(iron,0,0,z,.796,.087,18)
        for j in range(9):
            x,y,_=arc(j*tau/9,Z)
            a.rod(alloy,(x*.77,y*.77,z+.044),(x*.822,y*.822,z+.044),.031,5)
    a.axle(iron,0,-.74,.86,.389,.25,n=16)
    a.axle(rubber,0,-.884,.86,.317,.051)
    a.valve(0,-.952,.86,.177,copper)
    a.gauge(0,-.79,1.79,.21)
    a.bend(copper,[(.45,-.49,2.2),(.87,-.49,2.2),(.87,-.49,.43),(.49,-.49,.43)],.049)
    yield a

def docks():
    a=Yard('loading_stage','Raised dock with open stairs, edge rails and rubber buffers',8,6,10)
    a.bench(3.25,2,1,iron,mild,x=-.54)
    for i in pm:
        a.rail(-.54,i*.97,1,3.11 if i==1 else 1.18)
        a.box(rubber,-.52+i*1.22,-1.017,.84,.28,.16,.35,.045)
        a.rod(iron,(-2.09,i*.94,.1),(.98,i*.94,.87),.044)
    for j in range(5):
        a.slab(mild,1.206+j*.242,0,0,.244,1,.84-j*.166)
        a.box(ochre,1.32+j*.242,0,.81-j*.166,.045,1,.06)
    a.bend(ochre,[(1,.48,.71),(1,.48,1.89),(2.22,.48,1.1),(2.22,.48,.141)],.032)
    yield a
    a=Yard('chain_gantry','Mobile A-frame gantry with travelling block and suspended hook',8,6,10,11)
    for i in pm:
        x=1.68*i
        for j in pm:
            a.wheel(x,j*.75,.15,.15)
            a.rod(ochre,(x,j*.75,.26),(x,0,3.07),.093,6)
        for z,d in [(.28,1.74),(1.47,1.03)]:a.box(iron,x,0,z,.158,d,.13)
    a.box(ochre,0,0,3.15,3.83,.116,.35)
    for z in (3,3.31):a.box(worn,0,0,z,3.85,.315,.05)
    a.box(iron,.58,0,3.02,.587,.421,.33)
    a.axle(safety,.58,0,2.83,.231,.45)
    for i in pm:a.pipe(iron,.58+i*.112,0,1.81,.019,1.013)
    a.axle(ochre,.58,0,1.773,.16,.28)
    a.bend(iron,[(.58,0,1.67),(.58,0,1.52),(.45,0,1.39),(.55,0,1.258),(.702,0,1.28),(.768,0,1.436)],.045)
    yield a
    a=Yard('capstan','Twin quay bitts with a thick loop of mooring line',8,12)
    a.box(ash,0,0,.144,2.09,1.1,.288,.11)
    a.box(iron,0,0,.341,1.87,.92,.114,.08)
    for i in pm:
        a.pipe(rubber,i*.481,0,.396,.245,.644)
        a.pipe(ochre,i*.481,0,1,.321,.138)
        for j in pm:a.pipe(alloy,i*.79,j*.34,.394,.053,.067,6)
    for z in [.49,.602,.714]:
        p=[(.481*i+.31*cos(t*pi/6),.31*sin(t*pi/6),z) for i in [1,-1] for t in range(-3 if i==1 else 3,4 if i==1 else 10)]
        a.bend(pine,p+[p[0]],.058)
    yield a
    a=Yard('drum_pallet','Pallet of bunged steel lubricant drums with rolled hoops',8,6,10,11)
    a.pallet(1.98,1.31)
    for y in [-.31,.31]:
        for i,x in enumerate([-.63,0,.63]):
            c=[paint,worn,olive][i]
            a.pipe(c,x,y,.2,.294,.912,14)
            for z in [.2,.47,.818,1.095]:a.pipe(shaded(c,.73),x,y,z,.304,.031,14)
            a.pipe(alloy,x+.141,y,1.124,.047,.022,8)
            a.box(canvas,x,y-.291,.647,.154,.022,.132)
    yield a
    a=Yard('pipe_header','Flanged dock manifold with isolating valves and gauges',8,6)
    a.box(ash,0,0,.113,2.68,1,.226)
    a.axle(paint,0,0,.87,.177,2.68,X)
    for i in [-1,0,1]:
        x=.974*i
        a.pipe(iron,x,0,.22,.155,.56)
        a.pipe(enamel,x,0,.87,.165,.5)
        a.pipe(iron,x,0,1.37,.051,.206)
        a.valve(x,0,1.59,.254,safety,Z)
        a.axle(mild,x,-.21,.87,.119,.41)
        a.axle(iron,x,-.415,.87,.18,.053)
        a.axle(rubber,x,-.446,.87,.107,.018)
        a.gauge(x,-.164,1.28,.116)
    for i in pm:a.axle(worn,1.296*i,0,.87,.238,.093,X)
    yield a
    a=Yard('cargo_cradle','Braced sea freight cases with lifting eyes and routing labels',8,6,10)
    for x,z,w,d,h in [(-.72,0,1.42,1.21,1.43),(.736,0,1.34,1.17,.86),(.726,.86,1.18,1.02,.822)]:
        a.box(pine,x,0,z+h*.5,w-.1,d-.07,h-.065)
        for i in pm:
            for j in pm:a.box(teak,x+i*(w*.5-.06),j*d*.49,z+h*.5,.11,.067,h)
            for k in [.06,h-.06]:a.box(teak,x,i*d*.49,z+k,w,.08,.121)
            a.rod(teak,(x-w*.42,i*d*.49,z+.11),(x+w*.42,i*d*.49,z+h-.11),.047,4)
            a.hoop(iron,(x+i*w*.337,0,z+h-.012),.079,.019,n=8)
        a.box(canvas,x-w*.22,-d*.534,z+h*.7,.229,.026,.138)
    yield a
    a=Yard('pipe_bundle','Stillage carrying a triangular pile of hollow steel tubes',8,11,6)
    for i in pm:
        a.box(teak,0,.89*i,.09,2.25,.18,.18)
        for j in pm:a.box(worn,1.05*j,.89*i,.42,.104,.14,.832)
    for j in range(4):
        for x in centres(0,.5*(4-j),4-j):
            z=.432+j*.437
            for y in [-1.21,1.21]:a.hoop(worn,(x,y,z),.226,.023,Y,12,4)
            a.axle(mild,x,0,z,.248,2.42)
            # Replace end faces by a dark inset and open barrel through the pipe.
            del a.f[-2:];del a.palette[-2:]
            a.rod(iron,(x,1.21,z),(x,-1.21,z),.204,12,cap=False)
            a.f[-12:]=[f[::-1] for f in a.f[-12:]]
    yield a
    a=Yard('quay_davit','Pedestal cargo davit with trussed jib, winch and pulley',8,12)
    a.pipe(iron,-.94,0,0,.787,.187)
    a.pipe(ochre,-.94,0,.181,.476,2.003,12,.251)
    a.pipe(mild,-.94,0,2.14,.369,.237)
    a.truss((-.94,0,2.35),(1.81,0,3.17),.337,.068,7,ochre)
    a.rod(iron,(-.94,0,1.38),(.475,0,2.78),.077)
    a.axle(iron,1.81,0,3.26,.197,.245)
    a.axle(enamel,-.944,-.326,1.272,.3,.31)
    a.bend(rubber,[(-1.2,-.371,1.27),(-1.19,-.138,2.82),(1.794,-.138,3.479),(1.989,0,3.25),(1.989,0,1.41)],.022)
    a.axle(safety,1.989,0,1.459,.137,.15)
    a.hoop(iron,(1.989,0,1.238),.126,.032)
    yield a
    a=Yard('rescue_station','Quayside life ring and emergency cabinet with an alarm beacon',8,12)
    for i in pm:
        a.box(ash,i*.646,0,.077,.324,.718,.154)
        a.box(iron,i*.646,0,1.086,.068,.09,2.172)
    a.box(enamel,0,0,1.39,1.546,.14,1.336,.058)
    a.box(silver,0,0,2.105,1.76,.645,.09)
    a.hoop(safety,(-.262,-.181,1.437),.351,.095,Y,24,8)
    for i in pm:
        a.box(canvas,-.262+i*.35,-.182,1.437,.2,.205,.111,.03)
        a.box(canvas,-.262,-.182,1.437+i*.35,.111,.205,.2,.03)
    a.box(safety,.472,-.145,1.418,.401,.219,.687,.025)
    for w,h in [(.26,.082),(.082,.26)]:a.box(silver,.472,-.258,1.42,w,.022,h)
    a.pipe(ochre,.505,0,2.145,.106,.162,10,.072)
    yield a

def depot():
    a=Yard('tyre_rack','Welded two-tier rack for eight truck tyres',10,8,6)
    for i in pm:
        for j in pm:a.box(paint,.932*i,.534*j,1.157,.085,.086,2.315)
        for z in [.199,1.308,2.272]:
            a.box(paint,0,i*.495,z,1.933,.097,.098)
            a.box(paint,i*.935,0,z,.087,1.146,.092)
    for z in [.602,1.711]:
        for x in centres(0,1.746,4):
            a.hoop(rubber,(x,0,z),.389,.163,X,16,8)
            a.hoop(iron,(x,0,z),.516,.041,X,16,4)
    yield a
    a=Yard('air_receiver','Wheeled workshop compressor with twin cylinder heads and a belt guard',10,6)
    a.axle(safety,0,0,.49,.326,1.62,X,16)
    for i in pm:
        a.rod(safety,(i*.81,0,.49),(i*.946,0,.49),.326,16,.211)
        a.wheel(-.653,i*.257,.176,.176)
        a.pipe(iron,.692,i*.182,0,.059,.331)
        a.rod(iron,(.34,0,.84),(.34+i*.19,0,1.26),.115)
        a.rod(alloy,(.34+i*.175,0,1.212),(.34+i*.222,0,1.312),.137)
    a.box(iron,0,0,.83,1.47,.456,.092)
    a.motor(-.369,0,1.045,.146,.422,paint)
    a.box(mild,0,-.217,1.013,1.155,.093,.233,.046)
    a.gauge(-.606,-.32,.566)
    a.bend(iron,[(.69,0,.706),(.853,0,1.046),(1.113,0,1.046)],.041)
    yield a
    a=Yard('floor_jack','Hydraulic trolley jack with raised arm and release handle',10)
    for i in pm:
        for x in [-.677,.681]:a.wheel(x,i*.293,.125,.125)
        a.box(safety,0,i*.221,.238,1.575,.101,.225,.049)
        a.rod(safety,(-.366,.14*i,.243),(.626,.14*i,.704),.082)
    a.rod(alloy,(-.646,0,.276),(.389,0,.526),.082)
    a.pipe(iron,.636,0,.67,.164,.108)
    a.bend(iron,[(-.61,0,.211),(-1.053,0,1.386),(-1.321,0,1.386)],.041)
    yield a
    a=Yard('welding_cart','Oxy-fuel bottle trolley with pressure regulators and a coiled hose',10,6,8,11)
    a.box(iron,0,0,.159,.993,.59,.104)
    for i in pm:
        x=i*.235
        a.wheel(i*.465,.127,.21,.21)
        a.box(iron,i*.402,.25,.847,.064,.069,1.54)
        h=1.131+.157*i
        c=paint if i==1 else worn
        a.pipe(c,x,0,.208,.194,h)
        a.pipe(c,x,0,.208+h,.194,.143,12,.061)
        a.pipe(copper,x,0,.35+h,.044,.212)
        a.gauge(x,-.079,.529+h,.083)
        a.pipe(iron,x,-.191,0,.031,.17)
    a.box(iron,0,.25,1.601,.912,.07,.07)
    a.box(mild,0,-.197,.927,.922,.067,.063)
    for i in range(3):a.hoop(rubber,(0,-.273-i*.05,.806),.347,.027)
    yield a
    a=Yard('engine_cradle','Stripped straight-four engine with open bores and exhaust runners',10,6)
    a.bench(1.41,.831,.664,safety,iron)
    a.box(mild,0,0,.995,1.107,.631,.649,.046)
    for x in centres(0,1.056,4):
        a.pipe(alloy,x,0,1.306,.12,.052)
        a.pipe(rubber,x,0,1.351,.097,.012)
        a.bend(worn,[(x,-.274,1.161),(x,-.461,1.161),(x,-.489,.839)],.055)
    a.axle(worn,.126,-.49,.839,.079,1.341,X)
    a.axle(iron,-.588,0,1,.289,.122,X)
    a.axle(alloy,-.651,0,1,.116,.055,X)
    a.motor(.688,0,.856,.134,.31)
    yield a
    a=Yard('vice_bench','Mechanic’s workbench with a pegboard, spanners and screw vice',10,6,8)
    a.bench(2.39,.874,.902,enamel,pine)
    a.box(teak,0,.366,1.412,2.38,.09,1.057)
    for j,x in enumerate(centres(-.428,1.232,6)):
        z=1.21+j*.057
        a.pipe(alloy,x,.26,z,.028,1.799-z)
        a.hoop(alloy,(x,.26,1.799),.062,.021,n=8)
        a.hoop(mild,(x,.26,z),.051,.018,n=8)
        a.axle(iron,x,.318,1.846,.013,.156)
    for x in [-.848,-.553]:a.box(paint,x,-.29,1.064,.149,.283,.303,.026)
    a.axle(mild,-.73,-.29,1.039,.056,.844,X)
    a.pipe(alloy,-.31,-.29,.832,.023,.368)
    for z in [.286,.509,.732]:
        a.box(iron,.641,0,z,.795,.765,.204)
        a.box(alloy,.641,-.392,z,.275,.048,.042)
    yield a
    a=Yard('oil_drain','Mobile waste oil receiver with a wide funnel and sight tube',10,8)
    for i in pm:
        for j in pm:a.wheel(i*.249,j*.228,.078,.078)
    a.box(iron,0,0,.167,.694,.622,.076)
    a.pipe(safety,0,0,.202,.324,.777)
    a.pipe(worn,0,0,.978,.33,.129,12,.142)
    a.pipe(alloy,0,0,1.1,.049,.516)
    a.pipe(iron,0,0,1.56,.096,.21,16,.469)
    a.hoop(mild,(0,0,1.771),.449,.029,Z,16)
    a.bend(copper,[(.193,-.221,.291),(.265,-.291,.291),(.265,-.291,.92),(.193,-.221,.92)],.024)
    a.valve(0,-.379,.551,.112,iron)
    a.axle(mild,0,-.316,.551,.035,.137)
    yield a
    a=Yard('shop_fan','Pedestal ventilation fan with enclosed motor and radial wire guard',10,6)
    a.pipe(iron,0,0,0,.474,.098,12,.393)
    a.pipe(alloy,0,0,.093,.055,1.438)
    a.axle(enamel,0,0,1.471,.172,.573)
    for i in range(5):
        d=arc(i*tau/5);q=arc(i*tau/5+1.47)
        def blade(y):return [add(add((0,y,1.471),d,t),q,b) for t,b in [(.087,-.039),(.54,-.108),(.543,.132),(.087,.041)]]
        a.loft(sea,blade(-.11),blade(-.149))
    for i in range(8):
        a.bend(mild,[(0,-.321,1.471),add((0,-.227,1.471),arc(i*pi/4),.621),add((0,.067,1.471),arc(i*pi/4),.621),(0,.134,1.471)],.014,4)
    for y,r in [(-.23,.621),(.068,.621),(-.267,.416),(-.304,.212)]:a.hoop(iron,(0,y,1.471),r,.019,n=18,k=4)
    a.axle(ochre,0,-.306,1.471,.107,.085)
    yield a
    a=Yard('metal_lathe','Belt lathe with chuck, long bed, tool slide and tailstock',10,6)
    for i in pm:
        a.box(enamel,i*.911,0,.451,.474,.696,.902,.04)
        a.box(iron,i*.911,0,.079,.563,.773,.15)
        a.box(mild,0,i*.194,.963,2.56,.143,.137)
    a.axle(alloy,0,-.32,.914,.046,2.476,X)
    a.box(enamel,-.945,0,1.266,.573,.66,.613,.068)
    a.axle(iron,-.579,0,1.368,.228,.202,X)
    a.axle(alloy,.147,0,1.368,.076,1.278,X)
    a.box(enamel,.947,0,1.224,.366,.372,.424)
    a.box(mild,.044,-.191,1.078,.504,.505,.28)
    a.box(iron,.044,-.173,1.312,.204,.168,.269)
    a.valve(.044,-.492,1.055,.164,alloy)
    a.valve(1.189,0,1.363,.143,worn,X)
    a.axle(iron,1.128,0,1.363,.043,.208,X)
    a.panelbox(-.922,-.342,1.291)
    yield a

def _ground(a):
    """Centre each free-standing assembly on the pavement, including its handles."""
    x,y,z=zip(*a.v)
    offset=((max(x)+min(x))/2,(max(y)+min(y))/2,min(z))
    a.v=[add(v,offset,-1) for v in a.v]
    return a

def construction():
    a=Yard('cement_mixer','Tilting site mixer with a banded drum, geared cradle and handwheel',11)
    for i in pm:
        a.wheel(-.54,i*.45,.21,.21)
        a.bend(iron,[(-.54,i*.45,.21),(-.03,i*.45,1.14),(.58,i*.45,.05)],.06)
        a.box(ochre,0,i*.45,.34,1.15,.08,.12)
        a.box(iron,.58,i*.45,.03,.27,.17,.06)
    a.axle(mild,0,0,1.14,.08,1.24)
    a.valve(0,-.64,1.14,.31,ochre)
    a.box(ochre,-.57,0,.59,.55,.71,.49,.064)
    for z in [.52,.61,.7]:a.box(iron,-.57,-.358,z,.31,.018,.03)
    def drum(t):return (.8*t,0,1.19+.6*t)
    for p,q,r,s,c in [(-.56,-.25,.24,.432,ochre),(-.25,.15,.432,.432,ochre),
                       (-.15,-.06,.455,.455,iron),(.15,.54,.432,.283,ochre),
                       (.54,.61,.304,.304,worn),(.6,.614,.255,.255,charcoal)]:
        a.rod(c,drum(p),drum(q),r,16,s)
    yield _ground(a)

    a=Yard('scaffold_bay','Cross-braced staging with timber planks, access ladder and toe boards',11)
    for i in pm:
        for j in pm:
            x,y=i*1.41,j*.565
            a.box(iron,x,y,.035,.25,.23,.07)
            a.pipe(mild,x,y,.06,.044,2.94)
            for z in [.25,1.89,2.85]:a.pipe(worn,x,y,z,.066,.12,8)
        for z in [.28,1.94,2.85]:
            a.axle(mild,i*1.41,0,z,.037,1.28)
            a.axle(ochre,0,i*.565,z,.039,3.02,X)
        a.rod(alloy,(-1.41,i*.565,.28),(1.41,i*.565,1.94),.031)
        a.rod(alloy,(1.41,i*.6,.28),(-1.41,i*.6,1.94),.031)
        a.box(worn,0,i*.533,2.12,2.77,.06,.148)
        a.rod(iron,(1.98,i*.24,.03),(1.39,i*.24,2.12),.039)
    for y in centres(0,1.04,5):a.box(shaded(pine,a.r.uniform(.84,1.06)),0,y,2.01,2.99,.196,.085)
    for n in range(1,8):a.axle(alloy,1.98-n*.073,0,.26*n,.027,.51)
    yield _ground(a)

    a=Yard('barrow','Single-wheel barrow filled with broken masonry and rubble',11)
    a.wheel(-.73,0,.211,.211)
    a.tray(enamel,-.13,0,.453,1.22,.759,.389,.166)
    for i in pm:
        a.bend(mild,[(-.73,.115*i,.211),(-.34,.21*i,.443),(.43,.21*i,.443),(1.08,i*.312,.702)],.036)
        a.bend(iron,[(.07,i*.221,.45),(.19,i*.221,.034),(.35,i*.221,.034),(.408,i*.221,.45)],.031)
        a.axle(rubber,1.157,.312*i,.701,.048,.237,X)
    for j in range(3):
        for x in centres(-.13,.997,5):
            a.pipe(a.r.choice([ash,worn,brick,mild]),x+a.r.uniform(-.035,.035),.172*(j-1),.535,.119,a.r.uniform(.23,.394),5,.072)
    yield _ground(a)

    a=Yard('column_cage','Starter bars and square stirrups rising out of plywood column shutters',11)
    a.box(ash,0,0,.124,1.53,1.53,.248,.076)
    for i in pm:
        a.box(pine,0,i*.445,.902,.954,.071,1.308)
        a.box(pine,i*.445,0,.902,.071,.824,1.308)
        for j in pm:
            a.rod(teak,(.7*i,.677*j,.221),(.476*i,.29*j,1.232),.047,4)
        for z in [.39,.876,1.38]:
            a.box(iron,0,i*.503,z,1.15,.055,.079)
            a.box(iron,i*.502,0,z,.055,1.152,.079)
        for j in [-1,0,1]:
            a.pipe(worn,.314*i,.314*j,1.47,.028,1.68+.12*j,6)
            a.pipe(ochre,.314*i,.314*j,3.101+.12*j,.048,.08,8)
    a.box(ash,0,0,1.489,.825,.825,.068)
    for j in range(6):
        z=1.64+j*.227
        for i in pm:
            a.axle(teak,0,i*.35,z,.018,.745,X,5)
            a.axle(teak,i*.35,0,z,.018,.743,Y,5)
    yield _ground(a)

    a=Yard('masonry_saw','Water-cooled stone saw with a sliding bed and blade shroud',11)
    a.bench(1.786,.821,.826,iron,paint)
    for i in pm:a.axle(alloy,0,.317*i,.89,.037,1.745,X)
    a.box(mild,-.26,0,.933,1.103,.718,.082)
    a.box(ash,-.31,-.144,1.044,.821,.306,.141)
    a.box(paint,.692,.231,1.13,.155,.159,.694)
    a.box(paint,.409,.231,1.461,.702,.19,.117)
    a.axle(iron,.087,.181,1.32,.154,.414)
    a.axle(alloy,.087,-.038,1.32,.367,.044,n=24)
    a.axle(rubber,.087,-.088,1.32,.087,.081)
    def guard(y):return [(.087+.413*cos(j*pi/12),y,1.32+.413*sin(j*pi/12)) for j in range(13)]
    a.loft(safety,guard(.04),guard(-.131))
    a.bend(sea,[(.726,.24,.819),(.733,.24,1.658),(.181,.24,1.716),(.18,-.044,1.687)],.024)
    a.panelbox(.628,-.422,.729,.281,.198)
    yield _ground(a)

    a=Yard('plate_compactor','Petrol plate tamper with tubular roll cage and vibration-isolated handle',11)
    a.box(iron,0,0,.059,.914,.581,.118,.082)
    a.box(ochre,0,0,.18,.758,.527,.145,.034)
    a.axle(mild,-.219,0,.308,.151,.555)
    a.box(iron,.084,0,.43,.358,.312,.401)
    a.axle(safety,.086,-.143,.431,.177,.208)
    a.axle(rubber,.086,-.257,.431,.109,.037)
    a.box(silver,.058,0,.684,.431,.361,.164,.055)
    a.pipe(iron,.146,0,.766,.047,.034)
    for i in pm:
        y=i*.229
        a.bend(ochre,[(-.352,y,.245),(-.31,y,.826),(.299,y,.826),(.343,y,.207)],.026)
        a.bend(mild,[(.281,y,.249),(.774,y,.478),(1.113,y,1.138)],.03)
    a.axle(rubber,1.113,0,1.138,.044,.633)
    yield _ground(a)

    a=Yard('brick_stock','Staggered courses of burnt clay bricks with nested mortar pans',11)
    a.pallet(1.53,.96)
    for k in range(7):
        for j in range(4):
            for i in range(5-(k+j)%2):
                x=-.564+.282*i+.141*((k+j)%2)
                a.box(shaded(brick,a.r.uniform(.76,1.25)),x,.222*(j-1.5),.258+k*.115,.271,.21,.111,.012)
    for j in range(3):
        z=1.005+j*.071
        a.pipe(mild,.32,0,z,.157,.163,14,.329)
        a.pipe(iron,.32,0,z+.162,.302,.009,14)
        a.hoop(alloy,(.32,0,z+.163),.325,.017,Z,14,4)
    yield _ground(a)

    a=Yard('concrete_skip','Suspended-pour concrete hopper on a cage stand with gate lever',11)
    a.pipe(ochre,0,0,.339,.205,.976,16,.74)
    a.pipe(ochre,0,0,1.315,.74,.456,16)
    a.pipe(iron,0,0,1.769,.7,.014,16)
    a.hoop(worn,(0,0,1.781),.747,.039,Z,16)
    for i in pm:
        a.pipe(iron,i*.724,0,0,.052,1.419)
        a.box(iron,i*.724,0,.051,.117,1.35,.102)
        for j in pm:a.rod(mild,(i*.721,j*.584,.078),(i*.72,0,1.168),.035)
    a.bend(iron,[(-.754,0,1.426),(-.754,0,1.917),(0,0,2.422),(.754,0,1.917),(.754,0,1.426)],.041)
    a.hoop(mild,(0,0,2.494),.109,.028)
    a.box(mild,0,0,.315,.502,.447,.163)
    a.bend(safety,[(0,-.2,.32),(0,-.59,.32),(.75,-.59,.77)],.036)
    yield _ground(a)

    a=Yard('light_mast','Telescoping twin floodlight tower on a vented diesel generator',11)
    a.box(iron,0,0,.316,1.66,.917,.143)
    a.box(ochre,0,0,.715,1.52,.891,.694,.092)
    for i in pm:
        a.wheel(.135,i*.485,.249,.249)
        a.box(iron,.135,i*.425,.295,.18,.242,.143)
        for j in pm:a.pipe(mild,.743*i,.379*j,0,.063,.332)
    for x in centres(-.364,.542,7):a.box(iron,x,-.448,.718,.039,.019,.413)
    a.panelbox(.369,-.454,.742)
    a.pipe(iron,0,0,1.06,.09,1.524)
    a.pipe(alloy,0,0,2.57,.061,1.083)
    a.box(iron,0,0,3.611,1.376,.117,.093)
    for i in pm:
        a.box(mild,.41*i,0,3.863,.663,.281,.473,.058)
        a.box(iron,.41*i,-.147,3.863,.592,.031,.401)
        a.box(canvas,.41*i,-.167,3.863,.516,.022,.329)
    yield _ground(a)

def fishing():
    def catch(a,x,y,z,d,l=.36):
        def p(t):return add((x,y,z),d,t*l)
        a.rod(alloy,p(-.48),p(.11),l*.04,6,l*.174)
        a.rod(silver,p(.11),p(.45),l*.174,6,l*.048)
        a.rod(paint,p(-.63),p(-.43),l*.119,4,l*.036)
        a.axle(rubber,*p(.262),l*.033,l*.26,n=6)

    a=Yard('bombil_rack','Bamboo drying rack strung with rows of Bombay duck',12)
    for i in pm:
        for j in pm:a.rod(pine,(1.472*i,.549*j,.015),(1.472*i,0,2.2),.052)
        a.axle(teak,1.472*i,0,.435,.042,.98)
    for k in range(3):
        z=.827+.629*k
        a.axle(pine,0,0,z,.045,3.244,X)
        for x in centres(0,2.69,11):
            catch(a,x,0,z-.254,(0,0,-1),a.r.uniform(.371,.463))
    yield _ground(a)

    a=Yard('koli_skiff','Beached plank skiff with a painted strake, thwarts and two paddles',12)
    for i in pm:a.box(teak,i*.914,0,.093,.217,1.31,.186)
    def hull(z,r):
        return [(x*r,y*r,z+.24*(abs(x)/2.14)**3) for x,y in
                [(-1.94,-.366),(-1,-.608),(.589,-.682),(1.58,-.391),(2.14,0),
                 (1.58,.391),(.589,.682),(-1,.608),(-1.94,.366)]]
    a.loft(paint,hull(.162,.766),hull(.582,.946))
    a.loft(canvas,hull(.582,.946),hull(.724,.982),False)
    a.loft(safety,hull(.724,.982),hull(.819,1),False)
    a.loft(teak,hull(.819,1),hull(.793,.961),False)
    a.loft(enamel,hull(.793,.961),hull(.539,.869),False)
    for x in [-1.097,-.087,.934]:a.box(pine,x,0,.739,.311,1.127,.079)
    for i in pm:
        a.axle(teak,-.196,.207*i,.811,.024,2.35,X)
        a.box(ochre,1.09,.207*i,.812,.441,.146,.034,.066)
    yield _ground(a)

    a=Yard('landing_counter','Catch sorting table with iced trays, beam scale and steel weighing bowl',12)
    a.bench(2.73,1.018,.824,enamel,teak)
    for k in range(2):
        x=-.849+.904*k
        a.tray([paint,sea][k],x,0,.824,.87,.901,.201,.037)
        a.box(silver,x,0,.963,.776,.831,.063)
        for y in centres(0,.742,5):catch(a,x,y,1.037,X,.535)
    a.box(enamel,.967,0,.935,.587,.625,.222,.036)
    a.pipe(mild,.967,0,1.04,.101,.27)
    a.gauge(.967,-.213,1.21,.19)
    a.pipe(alloy,.967,0,1.31,.164,.155,14,.345)
    a.hoop(iron,(.967,0,1.471),.339,.019,Z)
    yield _ground(a)

    a=Yard('gillnet','Mending frame with diamond mesh, cork floats and weighted footrope',12)
    for i in pm:
        a.box(teak,i*1.365,0,.061,.18,.94,.122)
        a.pipe(pine,i*1.365,0,.093,.052,1.961)
        a.axle(teak,0,0,.308 if i<0 else 1.847,.032,2.794,X)
        for j in range(-6,13):
            x=-1.356+j*.226
            p=max(0,-j);q=min(6,12-j)
            if p<q:a.rod(enamel,(i*(x+p*.226),0,.308+p*.2565),(i*(x+q*.226),0,.308+q*.2565),.011,4)
    for j,x in enumerate(centres(0,2.646,10)):
        a.axle(ochre if j%2 else safety,x,0,1.847,.083,.164,X,8)
        a.pipe(iron,x,0,.207,.052,.123,6)
    yield _ground(a)

    a=Yard('seine_winch','Powered hauling reel with a full seine and flanged spools',12)
    a.box(iron,0,0,.096,2.724,1.292,.192)
    for i in pm:
        for j in pm:a.rod(paint,(.839*i,.506*j,.173),(.839*i,0,.902),.072)
        a.axle(ochre,.709*i,0,.913,.641,.072,X,18)
    a.axle(mild,0,0,.913,.129,2.144,X)
    for j,x in enumerate(centres(0,1.336,12)):
        a.axle([enamel,sea,paint][j%3],x,0,.913,.493+.019*sin(j),.113,X,14)
    a.motor(1.112,0,.467,.206,.412,worn)
    a.box(iron,1.067,0,.823,.266,.32,.571)
    a.valve(-1.078,0,.913,.339,safety,X)
    yield _ground(a)

    a=Yard('crab_pots','Pair of wicker crab pots with funnel entrances and braided ribs',12)
    for x in [-.589,.589]:
        for j in range(7):
            r=.51-.031*j
            a.hoop(pine,(x,0,.022+.117*j),r,.022,Z,14,4)
        for j in range(14):
            d=arc(tau*j/14,Z)
            a.bend(teak,[add((x,0,.019),d,.51),add((x,0,.724),d,.324),add((x,0,.724),d,.15),add((x,0,.415),d,.085)],.017,4)
        a.hoop(sea,(x,0,.723),.153,.022,Z)
    yield _ground(a)

    a=Yard('outboard_stand','Service trestle carrying two outboard motors with exposed propellers',12)
    for i in pm:
        x=i*.463
        a.box(teak,i*.788,0,.058,.125,1.066,.116)
        a.box(teak,i*.788,0,.706,.122,.13,1.411)
        a.box(mild,x,-.118,1.207,.27,.372,.268)
        a.box(safety if i<0 else paint,x,-.227,1.543,.606,.677,.492,.126)
        a.box(canvas,x,-.227,1.482,.611,.682,.074,.128)
        a.pipe(iron,x,-.271,.303,.122,.926)
        a.axle(mild,x,-.286,.287,.114,.443)
        for j in range(3):
            p=(x,-.529,.287)
            a.rod(alloy,p,add(p,arc(j*tau/3),.208),.035,5,.076)
        a.axle(iron,x,-.528,.287,.063,.145)
    a.box(pine,0,0,1.216,1.811,.121,.273)
    yield _ground(a)

    a=Yard('ice_breaker','Block ice crusher with a feed chute and insulated receiving chest',12)
    a.bench(1.162,.828,.944,paint,iron,x=-.462)
    a.box(sea,-.462,0,1.233,.924,.752,.578,.04)
    a.tray(paint,-.462,0,1.512,1.113,.938,.473,.24)
    a.axle(iron,-.462,-.409,1.238,.219,.131)
    a.valve(-.462,-.512,1.238,.255,ochre)
    a.bend(alloy,[(-.084,0,1.163),(.211,0,1.163),(.565,0,.841)],.164,8)
    a.tray(enamel,.708,0,0,1.018,.887,.699,.043)
    for x in centres(.708,.731,4):
        for y in centres(0,.694,3):a.pipe(0xc5e6e9,x,y,.101,.129,a.r.uniform(.45,.642),5,.091)
    yield _ground(a)

    a=Yard('marker_buoys','Flagged fishing marker buoys with rope coils in a slatted carrier',12)
    a.pallet(1.97,.881)
    for i in pm:
        for j in pm:a.box(teak,.934*i,.409*j,.451,.081,.081,.588)
        for z in [.29,.596]:a.box(pine,0,.428*i,z,1.961,.066,.126)
    for j,x in enumerate([-.623,0,.623]):
        c=[safety,ochre,sea][j]
        for z,r,s,k in [(.2,.112,.288,c),(.44,.288,.288,canvas),(.68,.288,.116,c)]:
            a.pipe(k,x,0,z,r,.24,12,s)
        h=1.647+j*.173
        a.pipe(iron,x,0,.899,.023,h-.899)
        def flag(y):return [(x,y,h-.253),(x+.43,y,h-.103),(x,y,h)]
        a.loft(c,flag(.013),flag(-.013))
        for z in [.945,.995]:a.hoop(pine,(x,0,z),.114,.026,Z,10,5)
    yield _ground(a)
