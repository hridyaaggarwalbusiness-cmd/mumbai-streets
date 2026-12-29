"""Street details and large equipment, using the common metre-scale material library."""
from stone import *
black=0x28292b
orange=0xeb9514

def basket(s,x,y,z,col):
 s.box(wood,x,y,z,.53,.48,.14)
 for i in [-1,1]:
  s.box(0xa6804f,x,y+i*.255,z+.05,.56,.035,.15)
 for i in [-1,0,1]:
  for j in [-1,0,1]:
   s.pipe(shaded(col,s.r.uniform(.78,1.1)),x+i*.163,y+j*.15,z+.072,.071,.12,7,.048)
 s.pipe(col,x+.05,y+.04,z+.18,.08,.1,7,.067)

def thela():
 s=Site('thela',2,.98)
 s.box(blue,0,0,.74,1.92,.94,.19,.04)
 s.box(wood,0,0,.86,2,.99,.08)
 for y in [-.5,.5]:
  for x in [-.55,.55]:
   s.rod(steel,(x,0,.34),(x,y,.34),.048)
   s.pipe(iron,x,y*.59,.34,.042,.38)
   for i in range(14):
    a=i*tau/14;b=(i+1)*tau/14
    p=lambda t:(x+.312*cos(t),y,.344+.312*sin(t))
    s.rod(black,p(a),p(b),.031,5)
    s.rod(steel,p(a),(x,y,.344),.009,4)
 for i in range(3):basket(s,(i-1)*.62,0,.97,[0xa43023,0xeebb1b,0x658a37][i])
 s.pipe(wood,.14,.29,.85,.029,1.6)
 for i in range(12):
  p=lambda k:(1.19*cos(k*tau/12)+.14,1.19*sin(k*tau/12)+.29,2.14)
  s.loft([red,gold,cream][i%3],[p(i),p(i+1),(.14,.29,2.54)],[(x,y,z+.022) for x,y,z in (p(i),p(i+1),(.14,.29,2.54))])
 return s

def container():
 s=Site('container',6.08,2.44)
 s.box(0x9e3825,0,0,1.3,6,2.4,2.59,.04)
 for side in (-1,1):
  for x in centres(0,5.9,24):s.box(0xb45230,x,side*1.21,1.3,.107,.05,2.48,.015)
  for y in [-.86,-.35,.35,.86]:s.pipe(steel,side*3.04,y,.06,.026,2.45)
  for z in [.055,2.55]:s.box(rust,0,1.22*side,z,6.1,.07,.11)
  s.box(cream,-2.37,1.245*side,1.91,.78,.018,.4)
  for i in range(3):s.box(iron,-2.4,1.26*side,2-i*.09,.5,.024,.033)
 return s

def excavator():
 s=Site('excavator',7,3)
 for side in [-1,1]:
  s.box(black,0,side*1.17,.51,4.5,.66,1,.3)
  for x in centres(0,4.05,5):
   s.rod(iron,(x,side*1.47,.51),(x,side*1.53,.51),.36,12)
   s.rod(steel,(x,side*1.51,.51),(x,side*1.56,.51),.19,10)
  for x in centres(0,4,15):s.box(dark,x,side*1.17,1.02,.08,.67,.06)
 s.pipe(iron,0,0,.98,1.05,.42)
 s.box(orange,-.2,0,1.78,3.9,2.72,.91,.28)
 for i in range(8):s.box(black,-1.94+i*.14,-1.37,1.89,.05,.04,.43)
 s.box(black,.48,-.77,3.08,1.7,1.23,1.86,.15)
 s.box(glass(),.54,-1.396,3.23,1.36,.04,1.23)
 s.box(glass(),1.346,-.77,3.23,.036,.91,1.41)
 s.box(orange,.44,-.75,4.06,1.91,1.4,.16,.08)
 for a,b in [((.38,.35,1.8),(2.4,.35,5.22)),((2.4,.35,5.22),(4.7,.35,4.88)),((4.7,.35,4.88),(5.44,.35,1.06))]:
  s.rod(orange,a,b,.36,5,.235)
  x,y,z=a;u,v,w=b
  s.rod(steel,(x,y-.32,z),(u,v-.32,w),.075)
  s.rod(iron,(x,y-.32,z),((u+x)/2,v-.32,(w+z)/2),.119)
 s.box(0x4c4339,5.39,.29,.62,.87,1.4,1.2,.15)
 s.box(iron,4.89,.29,.13,1.78,1.4,.22)
 for i in range(5):s.box(black,4,.29+(i-2)*.3,.08,.33,.09,.16)
 return s

def kiosk():
 s=Site('kiosk',2,2)
 s.box(0xdac29b,0,0,.71,1.9,1.88,1.4)
 s.box(0x45453f,0,0,1.94,1.88,1.87,1.15)
 for x in [-.89,0,.89]:
  for y in [-.93,.93]:s.pipe(cream,x,y,1.3,.049,1.28)
 for x in [-.96,.96]:
  for y in [-.9,0,.9]:s.pipe(cream,x,y,1.3,.05,1.28)
 s.box(green,0,0,2.6,2.33,2.33,.15)
 s.box(steel,0,0,1.39,2.04,2.1,.12)
 s.box(lit(),0,-.98,2.33,.9,.03,.11)
 s.pipe(iron,.8,.8,2.6,.02,1.47)
 return s

def shelter():
 s=Site('shelter',4.7,1.6)
 s.box(steel,0,0,2.65,4.75,1.72,.13,.06)
 s.box(red,0,-.79,2.56,4.66,.15,.23)
 s.box(lit(),0,-.54,2.54,2.5,.06,.06)
 for x in [-2.1,2.1]:
  s.pipe(iron,x,.49,0,.076,2.65)
  s.rod(iron,(x,.49,1.86),(x,-.68,2.6),.048)
 for x in [-1,1]:s.pipe(iron,x,0,0,.065,.53)
 s.box(0x52606b,0,0,.54,3.6,.52,.1)
 for i in range(3):s.box(0x626f7c,0,.33,.7+i*.1,3.61,.12,.07)
 s.box(blue,0,.53,2,4.21,.08,1.14)
 for i in range(6):s.box(cream,-.32,.468,2.36-i*.133,2.7,.024,.036)
 s.box(gold,1.56,.46,1.99,.5,.06,.76)
 return s

def fountain():
 s=Site('fountain',7,7)
 s.pipe(ground,0,0,0,3.5,.52,32)
 s.pipe(glass(0x4b8090),0,0,.52,3.24,.04,32)
 s.pipe(steel,0,0,.5,.94,.6,16,.71)
 for j in range(3):
  p=lambda i:(1.3*cos(tau*i/24+j*2)*sin(tau*i/24),1.3*sin(tau*i/24+j*2)*sin(tau*i/24),2.7+1.74*cos(tau*i/24))
  for i in range(24):s.rod(glass(0xac783b),p(i),p(i+1),.14)
 return s

def stacks():
 s=Site('stacks',3.4,2.2)
 for y in [-.6,.6]:
  for z in [.11,.39,.67]:
   for i in range(6):s.box(wood,(i-2.5)*.54,y,z,.17,1.04,.25)
   for yy in [-.44,-.18,.18,.44]:s.box(0xb59267,0,y+yy,z+.15,3.18,.18,.05)
 for x in (-.89,0,.89):
  s.pipe(blue,x,0,.85,.39,1,12)
  for h in [.87,1.12,1.57,1.84]:s.pipe(iron,x,0,h,.41,.049,12)
 return s

def signalbox():
 s=Site('signalbox',1.6,.8)
 s.box(ground,0,0,.19,1.65,.86,.38)
 s.box(0x5a7567,0,0,.89,1.42,.66,1.29,.06)
 for x in [-.34,.34]:
  s.box(0x648275,x,-.36,.9,.63,.04,1.16)
  s.box(iron,x+.18,-.41,.86,.07,.04,.25)
  for i in range(6):s.box(iron,x,-.39,1.4-i*.049,.42,.03,.018)
  s.box(orange,x,-.39,.56,.32,.03,.19)
 return s
