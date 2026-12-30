"""Objects face Blender -Y. Dimensions in metres. Each shell remains editable."""
from stone import Site, centres, shaded, sin, cos, tau, pi
black=0x232b31
bronze=0x996632
teal=0x157169
rust=0x974b32
red=0xc92939
ochre=0xe2a441
gold=0xffbc33
coral=0xec5b24
steel=0x6a7878
gray=0x999280
white=0xffefc6
pink=0xe73d73
leaf=0x43823d
blue=0x28518d
wood=0x763e22
glass=0x345262
items=[]
def model(name):
 global m
 m=Site(name,0,0)
 items.append(m)
def plate(slot,x,y,z,w):
 m.box(black,x,y+.016,z,w+.075,.092,w/4+.072,.016)
 m.front((0xffffff,slot),x,y-.032,z-w*.125,w,w*.25)
def blossom(x,y,z,c,r=.071):
 # Chrysanthemums gathered into tapered mounds.
 m.pipe(c,x,y,z,r*.7,r*.87,5,r)
 m.pipe(shaded(c,1.08),x,y,z+r*.87,r,r*.62,5,r*.46)
def kiosk(name,slot,accent):
 model(name)
 for x in (-1.15,1.15):
  for y in (-.61,.61):
   m.pipe(black,x,y,0,.046,2.48,6)
   m.pipe(steel,x,y,0,.072,.165,6)
  m.rod(black,(x,.61,2.39),(x,-.99,2.19),.039)
 m.box(wood,0,.625,1.11,2.31,.078,2.1)
 m.box(wood,0,-.36,.45,2.27,.63,.77,.052)
 m.box(white,0,-.36,.849,2.42,.73,.075,.04)
 for i,x in enumerate(centres(0,2.24,11)):
  m.box(shaded(accent,.64+.28*m.r.random()),x,-.685,.447,.197,.028,.71)
 for i,x in enumerate(centres(0,2.8,12)):
  c=white if i%3==0 else accent
  k=.118
  m.loft(c,[(x-k,-.99,2.18),(x+k,-.99,2.18),(x+k,.82,2.43),(x-k,.82,2.43)],
           [(x-k,-.99,2.22),(x+k,-.99,2.22),(x+k,.82,2.47),(x-k,.82,2.47)])
  m.box(c,x,-.98,2.112,.232,.03,.156)
  m.panel(c,(x-k,-.996,2.041),(x,-.996,1.952),(x+k,-.996,2.041))
 plate(slot,0,-.25,2.71,2.22)
 for x in (-.74,.74):m.pipe(iron,x,-.235,2.31,.033,.28,5)
 if slot==1:
  for j,x in enumerate(centres(0,2.02,5)):
   m.pipe(black,x,-.34,.886,.164,.105,9,.206)
   c=[gold,coral,pink,white,0xe24a25][j]
   for k in range(7):
    blossom(x+.12*cos(k*tau/7),-.34+.115*sin(k*tau/7),.976,shaded(c,.7+.3*m.r.random()),.076)
   blossom(x,-.34,1.024,c,.091)
  for j,x in enumerate(centres(0,2,9)):
   z=2.2
   for k in range(m.r.randint(5,10)):
    c=[gold,coral,pink][j%3] if k%4 else [white,leaf][j%2]
    m.pipe(c,x,.19,z-.109,.067,.107,5,.085)
    z-=.11
 else:
  for z in (.46,.86,1.246,1.64):
   m.box(wood,0,.41,z,2.27,.38,.056)
   for i,x in enumerate(centres(.0,2.22,28)):
    m.slab(m.r.choice([red,white,teal,ochre,blue,pink,black,rust]),x,.402,z+.029,.074,.23,m.r.uniform(.198,.33))
  for i,x in enumerate(centres(0,2.01,4)):
   for j in range(m.r.randint(3,7)):
    m.box(white,x,-.39,.91+j*.05,.35,.44,.041)
    m.box(m.r.choice([red,teal,blue]),x,-.39,.931+j*.05,.369,.45,.009)
iron=0x404646
kiosk('florist',1,0xd52d49)
kiosk('books',2,teal)
model('bloom')
m.box(0x833c30,0,0,.242,3.23,1.23,.482,.085)
m.box(0xd7bd95,0,0,.498,3.35,1.32,.099,.101)
m.box(0x503426,0,0,.555,3.12,1.1,.041,.093)
for j in range(35):
 x,y=m.r.uniform(-1.31,1.31),m.r.uniform(-.37,.37)
 z=m.r.uniform(.64,.84)
 for k in range(3):
  c=shaded(leaf,m.r.uniform(.68,1.41))
  m.rod(c,(x,y,.57),(x+.23*cos(j+tau*k/3),y+.22*sin(j+tau*k/3),z),.088,4,.127)
 blossom(x,y,z-.02,m.r.choice([red,pink,white,coral]),.086)
model('garden_seat')
for x in (-.82,.82):
 m.box(iron,x,0,.24,.074,.53,.47)
 m.rod(iron,(x,.24,.24),(x,.33,1.0),.052)
for i in range(5):
 m.box(wood,0,.118*i-.25,.49,2.06,.097,.052,.015)
for i in range(4):
 m.box(shaded(wood,.97+i*.034),0,.28+.012*i,.621+.104*i,2.06,.049,.09,.011)
for x in (-.87,.87):
 for i in (1,-1):
  m.pipe(black,x,.18*i,.48,.024,.21)
 m.box(bronze,x,0,.716,.08,.445,.041,.017)
model('victoria_lamp')
for h,r,d in [(0,.214,.22),(.22,.163,.16),(.38,.116,.48),(.86,.154,.105),(.965,.073,2.63),(3.59,.117,.115)]:
 m.pipe(iron,0,0,h,r,d,9)
for x in (-.53,.0,.53):
 z=3.66-abs(x)*.69
 if x:
  m.rod(iron,(0,0,2.61),(x,0,z),.04)
  m.rod(iron,(0,0,z),(x,0,z),.042)
 m.pipe(bronze,x,0,z,.115,.13,6,.185)
 m.pipe(white,x,0,z+.13,.182,.407,6,.232)
 for j in range(6):
  a,b=cos(tau*j/6),sin(tau*j/6)
  m.rod(black,(x+.186*a,.186*b,z+.12),(x+.234*a,.234*b,z+.54),.016,4)
 m.pipe(iron,x,0,z+.535,.261,.272,6,.049)
 m.pipe(bronze,x,0,z+.806,.045,.121,6,.01)
model('college_gate')
for z,w,h,col in [(0,1.34,.29,gray),(.29,1.21,.35,bronze),(.64,1.35,.13,white),(.77,1.09,2.72,0xb28560),(3.49,1.203,.21,white),(3.7,1.34,.18,bronze),(3.88,1.425,.135,white),(4.015,1.101,.273,0xb28560)]:
 m.slab(col,0,0,z,w,w,h,bevel=.063)
for x in (-1,1):
 for y in (-1,1):
  m.pipe(white,x*.49,y*.49,.77,.079,2.75,6)
for k in range(6):
 m.slab(0x976443,0,0,1.1+k*.396,1.106,1.106,.019)
m.pipe(white,0,0,4.286,.61,.33,8,.31)
m.pipe(0x985634,0,0,4.616,.36,.871,8,.044)
m.pipe(bronze,0,0,5.48,.061,.16,8,.026)
model('iron_fence')
m.box(0xa27852,0,0,.237,4,.32,.474)
m.box(white,0,0,.494,4,.37,.103)
for z in (.731,1.689):
 m.box(iron,0,0,z,4,.051,.068)
for k,x in enumerate(centres(0,4,21)):
 m.pipe(iron,x,0,.54,.023,1.28,4)
 m.pipe(bronze,x,0,1.82,.055,.134,4,.005)
 if k%5==0:
  m.pipe(black,x,0,.54,.056,1.201,6)
def sign(key,slot):
 model(key)
 for x in (-1.337,1.337):
  m.pipe(iron,x,0,.0,.059,2.47,7)
  m.pipe(gray,x,0,.0,.137,.31,7)
  m.rod(iron,(x,0,.72),(x*.5,0,1.45),.034)
 plate(slot,0,-.091,1.97,3.57)
for name,i in [('college',4),('port',5),('depot',6),('mill',7),('jetty',9),('taxi',10)]:sign(name,i)
model('bus_shelter')
for x in (-2.18,0,2.18):
 m.pipe(steel,x,.72,0,.068,2.511)
 m.rod(steel,(x,.72,1.8),(x,-.66,2.51),.047)
m.box(red,0,0,2.57,5.08,2.18,.168,.1)
m.box(white,0,0,2.44,5.11,2.21,.099,.09)
for x in (-1.12,1.12):
 m.box(0x276677,x,.733,1.25,2.167,.047,1.59)
 m.box(black,x,.15,.47,1.95,.53,.089,.03)
 for x2 in (x-.82,x+.82):m.pipe(steel,x2,.15,0,.046,.45)
plate(8,0,-.277,2.92,2.02)
model('porter')
for x in (-.38,.38):
 for y in (-.68,.63):
  m.rod(black,(x-.057,y,.128),(x+.057,y,.128),.128,10)
  m.rod(steel,(x-.059,y,.128),(x+.059,y,.128),.064,10)
 m.rod(steel,(x,.75,.27),(x,.849,1.07),.026)
m.rod(steel,(-.39,.849,1.07),(.39,.849,1.07),.029)
m.box(steel,0,0,.29,.93,1.64,.093,.061)
for j,(x,y,z,c) in enumerate([(0,-.398,.55,0xb17c42),(0,.311,.55,0xc39262),(-.098,.1,.921,red)]):
 m.box(c,x,y,z,.783,.64,.4,.031)
 for a in (-1,1):
  m.box(white,x+a*.231,y,z,.031,.648,.41)
model('bookings')
m.slab(0xd9cdc4,0,0,0,3.26,1.85,2.57,bevel=.048)
m.box(red,0,0,.34,3.307,1.91,.47)
m.box(blue,0,0,.62,3.312,1.92,.091)
m.box(blue,0,-.15,2.49,3.73,2.52,.18,.085)
plate(3,0,-.47,2.902,2.87)
for x in (-.76,.76):
 m.front(glass,x,-.936,1.03,1.21,1.07)
 for k in range(8):m.pipe(black,x-.514+k*.146,-.958,1.223,.016,.857,5)
 m.box(white,x,-1.04,1.02,1.309,.522,.089)
 for z in (1.26,2.08):m.box(steel,x,-.96,z,1.224,.107,.04)
for x in (-1.651,1.651):
 m.box(glass,x,0,1.58,.074,1.56,1.07)
 for i in range(4):m.pipe(white,x*1.022,(i-1.5)*.378,1.04,.026,1.075)
model('quay_crane')
for x in (-1.87,1.87):
 for y in (-1.58,1.58):
  m.box(iron,x,y,.42,1.15,1.08,.84,.084)
  m.rod(ochre,(x,y,.82),(.566*x,.555*y,5.69),.331,5)
 m.truss((x,-1.58,1.44),(x,1.58,1.44),.39,.053,6)
m.box(gold,0,0,5.71,4.58,3.86,.33)
m.pipe(iron,0,0,5.87,1.367,.56)
m.box(0xf5ac22,0,0,6.67,4.26,3.51,.62)
m.box(rust,-1.43,0,7.63,1.84,2.67,1.9,.074)
m.box(ochre,1.11,0,7.61,1.69,2.159,1.46)
m.box(glass,1.11,0,8.65,1.62,2.128,.946)
m.box(black,1.11,0,9.196,1.94,2.32,.161,.058)
for x in (.29,1.93):
 for y in (-1.07,0,1.07):m.pipe(steel,x,y,8.21,.054,1.006,5)
for y in (-.66,.66):
 m.truss((0,y,7.05),(.397,y,15.58),1.05,.116,8,ochre)
 m.truss((-.4,y,11.8),(6.37,y,19.64),1.184,.105,12,gold)
 m.rod(black,(-2.05,y,8.19),(.4,y,16.63),.047)
 m.rod(black,(.4,y,16.63),(6.35,y,20.71),.044)
 m.rod(black,(6.35,y,20.65),(6.35,0,10.8),.029)
m.box(iron,6.35,0,10.57,.78,.42,.53,.03)
m.pipe(ochre,6.35,0,9.8,.131,.527)
m.rod(ochre,(6.35,0,9.81),(6.04,0,9.62),.087)
m.rod(ochre,(6.04,0,9.62),(5.887,0,9.84),.088)
for z in (7.2,10.48,13.95):
 m.box(ochre,.17,0,z,.47,1.42,.21)
for y in (-1.585,1.585):
 for x in (-1.847,1.847):m.pipe(black,x,y,6.918,.042,.916)
 m.rod(black,(-1.85,y,7.8),(1.85,y,7.8),.047)
model('freight')
for j,(x,y,col) in enumerate([(-.05,.0,0xa13c25),(.13,.02,0x347186)]):
 z=1.255+j*2.517
 m.box(col,x,y,z,6.06,2.42,2.51,.045)
 for s in (-1,1):
  m.box(steel,x,y,z+1.20*s,6.12,2.46,.09,.032)
  for t in centres(x,5.87,22):m.box(shaded(col,.85),t,y+1.22*s,z,.118,.056,2.315)
  for t in centres(y,2.11,4):
   m.pipe(steel,x+3.074*s,t,z-1.1,.031,2.18,5)
   m.box(iron,x+3.063*s,t,z-.469,.117,.233,.068)
  m.box(white,x+1.881,y+1.26*s,z+.43,1.689,.041,.53)
  for k in range(5):
   m.box(col,x+1.355+.244*k,y+1.287*s,z+.43,.116,.026,.316)
model('dock_check')
m.slab(0x33576b,0,0,0,2.17,2.34,1.041)
m.box(glass,0,0,1.677,2.084,2.257,1.267)
m.box(ochre,0,0,2.45,2.5,2.7,.278,.063)
for x in (-1.057,1.057):
 for y in (-1.179,0,1.179):m.pipe(white,x,y,.96,.051,1.405)
m.box(white,0,-1.22,1.048,2.29,.451,.097)
plate(11,0,-.59,2.83,2.05)
for y in (-1.15,1.15):m.box(black,0,y,1.727,2.17,.04,.047)
model('mill_spools')
for x,y,z in ((-.849,0,.818),(.819,.0,.818),(0,0,2.242)):
 for dy in (-.589,.589):
  m.rod(wood,(x,y+dy-.045,z),(x,y+dy+.045,z),.815,14)
  m.rod(iron,(x,y+dy-.053,z),(x,y+dy+.053,z),.207,9)
 for i in range(10):
  y1=-.543+i*.108
  m.rod(shaded(steel,.7+.25*(i%2)),(x,y1,z),(x,y1+.101,z),.595,11)
model('catch')
for j in range(4):
 x,y,z=(j%2-.5)*1.03,(j//2-.5)*.718,.26
 c=[0x398ab4,0x38528f,teal,coral][j]
 m.box(c,x,y,z,.924,.645,.507,.054)
 for q in (-1,1):
  m.box(shaded(c,.78),x,y,z+q*.191,.966,.692,.052,.016)
  m.box(iron,x,y+.332*q,z+.068,.246,.025,.056)
 for i in range(5):
  v=y+(i-2)*.113
  m.rod(steel,(x-.257,v,.537),(x+.278,v,.544),.056,5,.019)
  m.rod(0x9fadaa,(x+.278,v,.544),(x+.349,v,.54),.029,4,.069)
