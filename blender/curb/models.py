"""Metre-scale pavement library. Each disconnected shell can be edited using Select Linked."""
from stone import Site, shaded, centres, tau, sin, cos, pi
black=0x23272a
iron=0x464948
nickel=0xb7c5be
steel=0x737e7c
glass=0x395c67
rock=0xb1a99c
white=0xfff3d8
red=0xcf392d
yellow=0xffbe30
orange=0xf48429
blue=0x176ca8
aqua=0x138d93
green=0x237558
leaf=0x749038
pink=0xd74764
earth=0xa84930
wood=0x7f4a2b
cane=0xd89a54
gold=0xc89043
S=(-1,1)
all_areas=range(1,13)
markets=[1,2,3,6,7,10]
homes=[1,3,6,7,11,12]
parks=[3,4,5,9,11,12]
trade=[2,6,8,10,11]
transit=[1,2,3,4,6,8,9,10,11,12]
items=[]

def start(name,areas,description):
    global m,b,p,r,f,u
    m=Site(name,0,0)
    m.description=description
    m.areas=list(areas)
    items.append(m)
    b,p,r,f,u=m.box,m.pipe,m.rod,m.front,m.r.uniform
def label(i,x,y,z,w,h,c=iron):
    b(c,x,y,z,w+.04,.056,h+.04,.012)
    f((0xffffff,i+1),x,y-.03,z-h*.5,w,h)
def bar(c,x1,x2,y,z,t=.025):
    r(c,(x1,y,z),(x2,y,z),t,7)
def ball(c,x,y,z,s,h=1):
    p(c,x,y,z-s*h,s*.55,s*h,6,s)
    p(c,x,y,z,s,s*h,6,s*.46)
def pot(c,x,y,z,s,h):
    p(c,x,y,z,s*.78,h,9,s)
    p(shaded(c,1.22),x,y,z+h*.92,s*1.05,h*.12,9)
    p(black,x,y,z+h,s*.87,h*.05,9)
def wheel(x,y,z,t):
    r(black,(x,y-.037,z),(x,y+.037,z),t,16)
    for i in S:
        v=y+i*.04
        r(steel,(x,v,z),(x,v+i*.008,z),t*.83,14)
        r(black,(x,v+i*.009,z),(x,v+i*.013,z),t*.71,14)
        for j in range(4):
            a=j*pi/4; dx=cos(a)*t*.74; dz=sin(a)*t*.74
            r(nickel,(x-dx,v+i*.019,z-dz),(x+dx,v+i*.019,z+dz),.011,4)
    r(iron,(x,y-.09,z),(x,y+.09,z),.046,7)
def table(w=2,d=.89,c=wood,z=.85):
    for i in S:
        for j in S:b(c,i*(w/2-.11),j*(d/2-.09),z/2,.075,.079,z)
        b(shaded(c,.81),0,i*(d/2-.09),z*.74,w-.1,.07,.14)
    b(c,0,0,z-.045,w,d,.09,.035)
def canopy(c=blue,h=2.14,w=2.4):
    for i in S:
        for j in S:
            p(steel,i*(w/2-.25),j*.39,.75,.027,h-.75,6)
    for i,x in enumerate(centres(0,w,9)):
        col=c if i%2==0 else white
        def ring(z):return [(x+dx,y,z+.09*y) for dx,y in ((-w/18,-.78),(w/18,-.78),(w/18,.72),(-w/18,.72))]
        m.loft(col,ring(h),ring(h+.04))
        b(col,x,-.77,h-.117,w/9,.032,.127)
        for j in (-1,0,1):
            m.disk(col,x+j*w/27,-.789,h-.18,w/54,8)
def umbrella(c,x,y):
    p(iron,x,y,0,.032,2.48,7)
    for i in range(12):
        a,beta=i*tau/12,(i+1)*tau/12
        col=c if i%2 else yellow
        def point(t,z):return (x+.93*cos(t),y+.93*sin(t),z)
        m.loft(col,[point(a,2.01),point(beta,2.01),(x,y,2.4)],
                   [point(a,2.04),point(beta,2.04),(x,y,2.43)])
        m.panel(col,point(a,1.89),point(beta,1.89),point(beta,2.02),point(a,2.02))
def basket(x,y,z,c):
    pot(cane,x,y,z,.26,.25)
    for j in range(6):
        a=j*tau/6
        ball(shaded(c,u(.78,1.12)),x+.148*cos(a),y+.148*sin(a),z+u(.264,.302),.093)
    ball(c,x,y,z+.39,.115)
def foliage(x,y,z,s):
    for j in range(15):
        a=tau*j/7; l=s*u(.52,1.1)
        def pt(k,t,h):return(x+l*k*cos(a+t),y+l*k*sin(a+t),z+l*h)
        col=[leaf,green,0xabc04e][j%3]
        q=[pt(0,0,0),pt(.5,-.24,.71),pt(1,0,u(.35,1.55)),pt(.5,.24,.71)]
        m.panel(col,*q);m.panel(shaded(col,.85),*q[::-1])

start('chai_tapri',markets,'Canvas chai counter with gas stove, kettle, tea jars and tumblers')
table(c=aqua)
canopy(red)
label(0,0,-.47,.616,1.37,.33)
b(steel,-.53,0,.91,.65,.53,.12,.06)
p(iron,-.53,0,.97,.21,.06)
p(nickel,-.53,0,1.03,.22,.24,12,.157)
p(iron,-.53,0,1.27,.16,.048,10,.05)
r(nickel,(-.66,0,1.11),(-.9,0,1.35),.065,end=.037)
for i in S:r(black,(-.53+i*.18,0,1.17),(-.53+i*.135,0,1.48),.021)
bar(black,-.665,-.395,0,1.48)
for i in range(4):
    p(white,.1+i*.149,-.24,.85,.042,.111,8,.054)
    p(wood,.1+i*.149,-.24,.961,.043,.004,7)
for i,t in enumerate([.38,.23,.32]):
    p([cane,earth,gold][i],.14+.273*i,.17,.85,.119,t,9)
    p(red,.14+.273*i,.17,.85+t,.127,.05,9)
p(red,-.58,0,0,.19,.52,10)
p(iron,-.58,0,.52,.09,.085)

start('sugarcane_press',markets,'Flywheel cane crusher with feed chute, fresh stalks and catch bowl')
table(1.9,c=green)
b(green,-.32,0,1.17,.62,.56,.65,.07)
wheel(-.38,-.35,1.26,.41)
for z in (1.22,1.39):bar(nickel,-.03,.37,0,z,.08)
b(steel,.21,0,1.12,.49,.37,.05)
pot(nickel,.46,0,.85,.17,.18)
for j in range(9):
    x=.72+u(-.11,.11); y=u(-.12,.12)
    r([leaf,gold][j%2],(x,y,.85),(x+u(-.23,.41),y,u(1.82,2.37)),.036)
label(1,.15,-.48,.59,1.34,.29)

start('coconut_cart',[1,2,3,4,5,7,9,12],'Green coconut handcart with striped parasol and push handles')
b(blue,0,0,.73,1.98,.94,.14,.038)
umbrella(green,-.14,0)
for i in S:
    wheel(-.25,i*.52,.342,.342)
    p(iron,.81,i*.32,0,.03,.7,6)
    bar(wood,.81,1.47,i*.32,.716,.041)
    b(wood,0,i*.45,.85,1.96,.05,.18)
for j in range(17):
    ball(shaded(leaf,u(.8,1.32)),(j%6-2.45)*.302,(j//6-1)*.275,u(.9,1),.154,1.19)
label(2,.19,-.494,.797,1.36,.238)

start('bhaji_market',markets,'Vegetable trestle with tomatoes, aubergines, limes and weighing pan')
table(2.59,1.02,c=wood,z=.66)
canopy(green,2.16,2.92)
label(3,0,-.525,.45,1.34,.3)
for j,c in enumerate([red,0x723f6b,leaf,yellow]):
    basket(-1+j*.55,-.16,.66,c)
    b([green,blue][j%2],-1+j*.55,.29,.86,.49,.344,.4,.027)
    for z in (.8,.95,1.05):b(iron,-1+j*.55,.11,z,.405,.024,.03)
p(blue,1,-.04,.66,.15,.32,8,.104)
p(nickel,1,-.04,.98,.12,.14,9,.255)

start('flower_seller',[1,2,3,7,9,12],'Garland rail with looped marigolds and wicker flower baskets')
table(1.83,z=.51)
for i in S:p(wood,i*.8,.23,0,.035,1.97,6)
bar(wood,-.93,.93,.23,1.91,.042)
for j,x in enumerate(centres(0,1.62,4)):
    for k in range(13):
        t=pi*k/12
        ball([orange,white,yellow,pink][(j+(k%4==2))%4],x-.155*cos(t),.23,1.89-(.59+.08*j)*sin(t),.073,1.46)
for i,c in enumerate([pink,yellow,orange]):basket(-.57+i*.57,-.14,.51,c)

start('vada_pav',markets,'Snack kiosk with display case, buns, griddle and chutney pots')
table(2.28,c=red)
canopy(orange,2.34,2.52)
label(4,0,-.77,2,1.53,.34)
b(glass,-.45,.32,1.24,1.22,.06,.78)
for i in S:
    for j in S:p(nickel,-.45+i*.56,j*.28,.85,.024,.8,5)
for z in (.87,1.25,1.65):
    b(nickel,-.45,0,z,1.25,.736,.052,.022)
    if z<1.6:
        for k in range(5):ball(cane,-.91+.23*k,-.136,z+.104,.106,.79)
b(steel,.67,0,.94,.74,.65,.18,.027)
p(black,.67,0,1.03,.243,.12,12,.34)
for i in range(2):pot([red,green][i],.32+i*.2,-.347,1.03,.087,.16)

start('fish_baskets',[1,7,8],'Fish market platform with silver catch, wicker trays and ice box')
table(2.3,1.06,z=.36)
for x in (-.68,.111):
    pot(cane,x,0,.36,.39,.27)
    for j in range(5):
        y=j*.114-.228
        r(nickel,(x-.205,y,.67),(x+.184,y,.685),.064,6,.022)
        r(steel,(x+.184,y,.685),(x+.298,y,.734),.019,5,.058)
        ball(black,x-.18,y-.052,.702,.018)
b(blue,.842,0,.59,.512,.84,.47,.034)
b(white,.842,0,.86,.54,.87,.093,.035)

start('paper_stand',[1,2,3,4,6,9,11],'Angled newspaper rack with a Marathi masthead and folded papers')
for i in S:
    for j in S:r(iron,(i*.74,j*.47,.013),(i*.74,0,1.85),.032)
for j in range(4):
    z=.22+j*.348; y=-.395+j*.084
    b(wood,0,y,z,1.57,.253,.049)
    for i,x in enumerate(centres(0,1.5,5)):
        b([white,rock,0xf3cbab][(i+j)%3],x,y,z+.185,.262,.108,.33)
        f([blue,red,green][(i+j)%3],x,y-.056,z+.247,.225,.06)
        for h in (.075,.125,.175):f(iron,x,y-.056,z+h,.177,.015)
label(5,0,-.067,1.677,1.65,.374)

start('pot_seller',[1,3,6,7,12],'Clay water vessels in a two level street display')
b(0xab8256,0,0,.025,2.24,1.42,.05)
b(wood,0,.332,.202,2.05,.57,.306)
for j in range(9):
    x=(j%5-2)*.444+(.17 if j>4 else 0)
    y=.338 if j>4 else -.317; z=.355 if j>4 else .05
    c=shaded(earth,u(.76,1.39))
    ball(c,x,y,z+.217,.21,1.065)
    pot(c,x,y,z+.4,.122,.103)
    p(white,x,y,z+.27,.203,.025,9,.193)

start('sewing_table',homes,'Foot treadle sewing machine with belt, handwheel and folded saris')
table(1.54,.74,c=wood)
b(iron,-.185,0,.887,.713,.39,.067,.028)
b(black,.068,0,1.053,.16,.23,.318,.031)
b(black,-.194,0,1.238,.674,.206,.153,.062)
p(black,-.447,0,1.028,.076,.225)
p(nickel,-.447,0,.922,.011,.13,6)
bar(gold,.128,.26,0,1.234)
r(iron,(.21,0,1.234),(.28,0,1.234),.143,14)
for j in S:r(black,(.24,j*.133,1.234),(.24,j*.105,.219),.012)
b(iron,0,0,.188,.627,.31,.054)
for j in range(4):b([blue,pink,yellow,aqua][j],.545,-.05,.896+.089*j,.36,.574,.089,.039)

# Pedestrian spaces
start('colony_bench',all_areas,'Timber slat bench with shaped cast iron arms and splayed feet')
for i in S:
    x=i*.813
    for j in S:r(green,(x,j*.303,.017),(x,j*.174,.43),.046,6)
    r(green,(x,-.31,.418),(x,.28,.418),.046)
    r(green,(x,.158,.407),(x,.33,1.06),.037)
    r(green,(x,-.222,.424),(x,-.246,.708),.022)
    r(green,(x,-.284,.7),(x,.245,.7),.029)
for j in range(5):b(wood,0,-.24+j*.108,.482,1.96,.097,.048,.016)
for j in range(3):b([wood,cane,wood][j],0,.186+.041*j,.665+.147*j,1.98,.058,.125,.013)

start('promenade_seat',[4,5,7,9,11],'Cantilevered stone sea walk seat with blue tile inlay')
for i in S:
    b(rock,i*.854,0,.204,.29,.69,.407,.048)
    b(iron,i*.854,0,.397,.208,.56,.042)
b(white,0,0,.489,2.62,.746,.15,.071)
for j,x in enumerate(centres(0,2.43,22)):
    b([blue,aqua][j%2],x,-.376,.492,.099,.011,.077)
for y in (-.23,0,.23):b(rock,0,y,.569,2.51,.015,.015)

start('park_swing',[3,9,11,12],'Two suspended rubber seats in a braced tubular play frame')
for i in S:
    for j in S:
        r(aqua,(i*1.496,j*.817,.021),(i*1.386,0,2.427),.059,8)
        p(rock,i*1.496,j*.817,0,.107,.139,8)
    r(red,(i*1.431,-.45,1.114),(i*1.431,.45,1.114),.037)
    for j in S:
        x=i*.653+j*.23
        p(steel,x,0,.488,.018,1.923,5)
        bar(black,x-.06,x+.06,0,2.421,.087)
    b(black,i*.653,0,.481,.569,.331,.062,.032)
bar(yellow,-1.56,1.56,0,2.41,.07)

start('drinking_fountain',[1,2,3,4,5,6,8,9,10,12],'Public drinking water point with paired taps and a grated basin')
b(rock,0,0,.082,1.673,.955,.165,.074)
b(white,0,.207,.848,1.435,.462,1.524,.064)
b(blue,0,.208,1.621,1.55,.566,.091,.049)
label(6,0,-.053,1.378,1.22,.265,blue)
b(steel,0,-.19,.629,1.442,.548,.154,.054)
b(iron,0,-.22,.711,1.327,.356,.023,.034)
for x in centres(0,1.23,14):b(nickel,x,-.229,.731,.041,.318,.017)
for i in S:
    x=i*.338
    r(nickel,(x,-.015,1.051),(x,-.236,1.051),.036)
    p(nickel,x,-.214,.958,.023,.183,6)
    bar(blue,x-.072,x+.072,-.214,1.143,.021)

start('waste_pair',all_areas,'Green and blue pivot bins in a shared frame with hinged hoods')
for x in (-.676,0,.676):
    p(iron,x,0,0,.034,1.241,6)
    b(steel,x,0,.039,.114,.48,.078)
bar(steel,-.695,.695,0,1.199,.041)
for i,c in [(-1,green),(1,blue)]:
    x=i*.343
    p(c,x,0,.196,.214,.616,9,.289)
    p(shaded(c,.72),x,0,.79,.296,.057,9)
    p(c,x,0,.844,.303,.231,9,.172)
    b(black,x,-.242,.929,.324,.057,.123,.027)
    for j in range(3):
        f(white,x,-.286+j*.006,.656-j*.058,.158-.021*j,.023)

start('bottle_cage',[2,4,5,9,11],'Bottle collection cage with circular opening and clear recycling emblem')
b(green,0,0,.107,.942,.753,.214,.043)
for x in centres(0,.925,9):
    for y in (-.337,.337):p(steel,x,y,.185,.013,.89,5)
for i in S:
    for y in centres(0,.613,5):p(steel,i*.455,y,.185,.013,.89,5)
for z in (.476,.755,1.065):
    for i in S:
        bar(iron,-.458,.458,i*.339,z,.021)
        r(iron,(i*.451,-.34,z),(i*.451,.34,z),.021)
for j in range(13):
    x=u(-.34,.34);y=u(-.201,.201)
    p([blue,aqua,nickel][j%3],x,y,.209,.069,u(.28,.647),6)
b(green,0,0,1.246,.943,.755,.355,.06)
m.disk(black,0,-.382,1.244,.121)
for j in range(3):
    def recycle(t):return (.132*cos(t),-.402,.714+.132*sin(t))
    t=j*tau/3+pi/2
    r(yellow,recycle(t),recycle(t+tau/3),.017,5)
    r(yellow,recycle(t+1.47),recycle(t+tau/3),.048,5,.003)

start('bicycle_rack',[2,3,4,5,6,9,10,11],'Five stainless inverted U stands with base rails')
for i in S:b(iron,0,i*.319,.034,2.931,.107,.066,.018)
for x in centres(0,2.842,5):
    for i in S:
        p(steel,x,i*.316,.032,.036,.669,7)
        r(nickel,(x,i*.316,.699),(x,i*.214,.828),.033)
    r(nickel,(x,-.216,.823),(x,.216,.823),.033)
    r(iron,(x,-.31,.339),(x,.31,.339),.022)

start('tree_guard',[1,3,4,5,6,9,11,12],'Steel tree guard with flared hoop rim and sapling')
p(rock,0,0,0,.519,.132,12)
p(wood,0,0,.13,.426,.02,12)
for j in range(12):
    a=j*tau/12
    def ring(t,s,z):return (cos(t)*s,sin(t)*s,z)
    r(green,ring(a,.409,.097),ring(a,.471,1.46),.019,5)
    for z in (.297,1.03,1.449):
        s=.403+.045*z
        r(green,ring(a,s,z),ring(a+tau/12,s,z),.023,5)
p(wood,0,0,.144,.063,1.622,7,.025)
foliage(0,0,1.572,.815)

start('tulsi_planter',homes,'Terracotta tulsi pedestal with stepped lime trim and a lamp recess')
for i,(z,w,h) in enumerate([(0,.72,.114),(.104,.617,.116),(.22,.469,.41),(.63,.611,.096),(.726,.674,.229),(.955,.721,.066)]):
    b([earth,white][i%2],0,0,z+h/2,w,w,h,.029)
b(wood,0,0,1.024,.62,.62,.027)
f(wood,0,-.236,.317,.263,.19)
m.disk(wood,0,-.237,.507,.132)
b(white,0,-.262,.319,.318,.123,.042)
pot(gold,0,-.265,.34,.061,.051)
foliage(0,0,1.025,.455)

start('chain_posts',[2,4,5,8,9,10,11],'Black and yellow cast bollards connected with low sagging chains')
for x in (-1.43,0,1.43):
    p(iron,x,0,0,.138,.136,9,.097)
    p(black,x,0,.136,.082,.63,9,.064)
    for z in (.433,.593):p(yellow,x,0,z,.081,.075,9)
    ball(iron,x,0,.778,.088)
for i in S:
    def link(t):return(i*1.43*t,0,.681-.37*sin(pi*t))
    for j in range(10):r(iron,link(j/10),link((j+1)/10),.021,5)

# Public utilities
start('pillar_post',[1,2,3,4,5,6,7,9,11],'Scarlet postbox with domed rain cap, slot and collection card')
p(iron,0,0,0,.307,.172,14,.266)
p(red,0,0,.172,.238,1.043,14)
for z in (.206,.768,1.176):p(shaded(red,.79),0,0,z,.253,.036,14)
p(red,0,0,1.215,.314,.076,14,.312)
p(red,0,0,1.291,.309,.143,14,.085)
ball(red,0,0,1.458,.057)
b(black,0,-.239,.938,.359,.058,.069,.016)
b(red,0,-.252,.994,.412,.12,.043,.016)
label(7,0,-.226,1.105,.345,.119,red)
b(white,0,-.228,.579,.22,.02,.249)
for j in range(5):f(iron,0,-.241,.523+j*.031,.147,.012)

start('fire_hydrant',all_areas,'Red fire standpipe with twin hose connections and bolt flange')
p(rock,0,0,0,.263,.092,10)
p(iron,0,0,.092,.182,.071,10)
p(red,0,0,.163,.115,.552,10)
for j in range(7):
    a=tau*j/7
    p(steel,.152*sin(a),.152*cos(a),.16,.022,.028,5)
for i in S:
    bar(red,0,i*.245,0,.517,.079)
    bar(gold,i*.214,i*.284,0,.517,.104)
    bar(iron,i*.284,i*.313,0,.517,.051)
p(red,0,0,.714,.151,.069,10)
p(red,0,0,.783,.142,.093,10,.062)
p(iron,0,0,.876,.039,.053,6)

start('power_cabinet',all_areas,'Electrical feeder pillar with louvres, warning triangle and conduits')
b(rock,0,0,.131,1.447,.647,.262,.054)
b(0x687d6b,0,0,.895,1.187,.541,1.265,.047)
b(iron,0,0,1.549,1.297,.63,.077,.039)
for i in S:
    x=i*.277
    b(0x96a692,x,-.282,.911,.536,.044,1.093,.016)
    b(black,i*.091,-.34,.901,.031,.047,.159)
    for z in (.487,.543,.601,1.341,1.395):b(iron,x,-.318,z,.383,.032,.023)
    p(steel,i*.669,0,.255,.037,.527,7)
    bar(steel,i*.67,i*.562,0,.779,.037)
m.panel(yellow,(.149,-.313,.921),(.431,-.313,.921),(.29,-.313,1.165))
m.panel(black,(.287,-.317,.969),(.336,-.317,1.081),(.271,-.317,1.081))

start('meter_bank',homes,'Open wiring board carrying six electricity meters and ceramic insulators')
for i in S:b(iron,i*.609,0,.927,.068,.118,1.854)
b(wood,0,0,1.202,1.31,.127,1.154)
b(steel,0,0,1.866,1.48,.513,.083,.025)
for j in range(6):
    x=(j%3-1)*.407; z=.95+j//3*.54
    b(steel,x,-.14,z,.342,.211,.366,.033)
    m.disk(black,x,-.25,z+.041,.108,12)
    m.disk(white,x,-.252,z+.041,.083,12)
    f(black,x,-.253,z+.038,.106,.028)
    for i in S:p(black,x+i*.084,-.128,z-.351,.015,.19,5)
    if j<3:p(white,x,0,1.899,.057,.124,7)

start('water_pump',[1,3,6,7,8,10,12],'Cast iron hand pump on a concrete apron with an enamel bucket')
b(rock,0,0,.067,1.856,.945,.134,.081)
p(iron,.057,0,.134,.195,.091,9)
p(green,.057,0,.223,.123,.875,9,.086)
p(iron,.057,0,1.091,.154,.077)
p(green,.057,0,1.157,.089,.251,9)
bar(green,-.492,.051,0,.916,.056)
p(green,-.454,0,.806,.053,.114,8)
r(iron,(.03,0,1.376),(.495,0,1.293),.039)
r(iron,(.495,0,1.293),(.954,0,.867),.037)
r(black,(.954,0,.867),(1.107,0,.735),.044)
r(steel,(.057,-.144,1.36),(.057,.144,1.36),.059,8)
pot(blue,-.449,0,.134,.208,.39)

start('water_tank',[3,6,7,8,10,11,12],'Ribbed domestic storage cistern on masonry with downpipe and tap')
m.tank(0,0,0,.69)
r(nickel,(0,-.655,.53),(0,-.92,.53),.041)
p(gold,0,-.89,.421,.024,.213,6)
bar(red,-.09,.09,-.89,.635)

# Transit, pedestrian wayfinding and municipal services
start('help_booth',[1,2,4,5,9,10],'Public help desk with glazed wings, opening and route files')
b(rock,0,0,.093,2.328,1.49,.186,.066)
b(0x344766,0,0,.575,2.09,1.294,.789,.036)
b(white,0,0,1,2.195,1.448,.122,.037)
b(glass,0,.595,1.607,2.096,.078,1.126)
for i in S:
    b(glass,i*.989,0,1.598,.11,1.153,1.13)
    for j in S:b(white,i*.99,j*.576,1.591,.103,.126,1.148)
for j,c in enumerate([cane,rock,red,white,blue]):
    b(c,-.803+j*.086,.22,1.29,.082,.36,.462)
b(blue,0,0,2.291,2.408,1.655,.36,.056)
label(8,0,-.814,2.289,1.73,.312,blue)
b(red,0,-.65,.711,2.013,.026,.124)

def pole(h,c=iron,x=0):
    b(rock,x,0,.096,.391,.377,.192,.045)
    p(c,x,0,.192,.065,h-.192,8)
    for j in range(5):p([black,yellow][j%2],x,0,.203+.181*j,.069,.178,8)
def bus(y,z):
    b(white,0,y,z,.538,.053,.528,.033)
    f(glass,0,y-.03,z-.004,.457,.19)
    f(blue,0,y-.03,z+.208,.357,.033)
    for i in S:
        m.disk(yellow,i*.171,y-.031,z-.166,.044,8)
        b(black,i*.184,y,z-.287,.092,.04,.081)
start('bus_stop',transit,'City bus pennant with front silhouette, stop plate and timetable')
pole(3.074,red)
b(red,0,-.093,2.733,.823,.086,.817,.071)
bus(-.147,2.77)
label(9,0,-.089,2.209,1.021,.221,red)
b(white,0,-.092,1.572,.469,.074,.632,.023)
for j in range(10):f([red,iron,iron][j%3],0,-.131,1.343+j*.052,.342,.013)

start('rickshaw_queue',[1,2,3,6,7,9,10,11,12],'Auto queue roundel with three wheeler silhouette and boarding rail')
pole(2.862)
r(blue,(0,0,2.534),(0,-.105,2.534),.442,20)
m.disk(white,0,-.108,2.534,.384)
for i in S:m.disk(black,i*.195,-.124,2.373,.068,10)
f(black,0,-.114,2.387,.496,.128)
f(yellow,-.067,-.114,2.516,.363,.185)
f(glass,-.04,-.119,2.519,.272,.143)
m.panel(black,(.089,-.119,2.507),(.251,-.119,2.507),(.114,-.119,2.704))
label(10,0,-.082,1.968,1.173,.258)
for i in S:
    p(steel,i*1.147,0,0,.043,.893,7)
    for z in (.556,.891):bar(steel,i*.042,i*1.147,0,z,.039)

start('taxi_rank',[1,2,4,5,6,8,10],'Black and yellow cab rank blade with chequered band')
pole(2.831,black,-.565)
b(black,0,-.092,2.53,1.568,.093,.72,.066)
label(11,0,-.153,2.61,1.466,.447,black)
for j in range(2):
    for x in range(10):f(yellow,-.674+.139*x+j*.069,-.146,2.197+j*.072,.068,.071)

start('no_parking',all_areas,'Red and blue parking restriction disc on a striped standard')
pole(2.608)
r(red,(0,0,2.263),(0,-.105,2.263),.418,24)
m.disk(blue,0,-.109,2.263,.338,24)
r(red,(-.26,-.126,2.523),(.26,-.126,2.003),.043,6)
for j in range(3):b(white,0,-.064,1.214+.063*j,.094,.017,.029)

start('crossing_sign',[1,2,3,4,5,6,9,10,11,12],'Red triangular pedestrian warning with a walking figure and zebra lines')
pole(2.773)
def triangle(y,l):return [(-l,y,2.301-.56*l),(l,y,2.301-.56*l),(0,y,2.301+1.172*l)]
m.loft(red,triangle(-.061,.564),triangle(-.124,.564))
m.panel(white,*triangle(-.128,.439))
m.disk(black,.023,-.133,2.589,.052,9)
for a,z,t,v in [(0,2.521,-.041,2.315),(-.041,2.315,-.154,2.169),(-.041,2.315,.123,2.168),(-.011,2.475,.124,2.346),(-.011,2.475,-.149,2.37)]:
    r(black,(a,-.151,z),(t,-.151,v),.023,5)
for x in centres(0,.631,5):f(black,x,-.131,2.101,.084,.034)

start('street_clock',[1,2,4,5,9],'Heritage pedestrian clock with two faces, moulded base and finial')
for z,t,h,v in [(0,.293,.194,.269),(.194,.244,.498,.155),(.692,.188,.114,.168),(.806,.104,1.563,.084),(2.369,.122,.186,.247)]:
    p(green,0,0,z,t,h,12,v)
for z in (.276,.776,2.369):p(gold,0,0,z,.244 if z<.79 else .139,.042,10)
m.clock(0,.081,3.112,.604)
r(green,(0,.081,3.112),(0,.146,3.112),.551,20)
p(gold,0,0,3.695,.068,.183,8,.016)

start('station_board',[2],'Yellow station identification board in a two post steel frame')
for i in S:
    pole(2.573,iron,i*1.343)
    b(black,i*1.346,-.141,2.102,.094,.086,.932)
label(12,0,-.092,2.107,2.653,.773,black)
b(iron,0,-.095,2.528,2.959,.318,.083,.034)
bar(iron,-1.344,1.344,0,1.285,.047)

start('lane_board',[1],'Gulmohar road name enamel blade with double support brackets')
pole(2.672,green,-.941)
label(13,0,-.102,2.349,2.231,.515,green)
for z in (2.126,2.582):bar(green,-1.157,1.158,0,z,.036)
r(green,(-.932,0,1.677),(-.338,0,2.133),.035)

# Lanes, courtyards and compound boundaries
start('clothesline',homes,'Sagging washing rope with pleated saris, cloths, pegs and stripe borders')
def cord(x):return 2.021-.245*(1-(x/1.627)**2)
for i in S:
    p(wood,i*1.627,0,0,.049,2.123,7)
    b(rock,i*1.627,0,.093,.234,.319,.186,.037)
for j in range(12):
    x=-1.627+3.254*j/12
    r(black,(x,0,cord(x)),(x+3.254/12,0,cord(x+3.254/12)),.012,4)
for j,(x,w,h,c) in enumerate([(-1.054,.828,1.38,pink),(-.346,.421,.714,white),(.201,.509,.918,blue),(.995,.909,1.449,orange)]):
    def cloth(k,v):return(x+w*(k/8-.5),.054*(k%2)+v*.146,cord(x+w*(k/8-.5))-v*h)
    for k in range(8):
        for a,t,col in [(0,.855,c),(.855,.91,gold),(.91,1,c)]:
            q=[cloth(k,t),cloth(k+1,t),cloth(k+1,a),cloth(k,a)]
            m.panel(col,*q);m.panel(col,*q[::-1])
    for i in S:
        v=x+i*w*.367
        b(cane,v,0,cord(v)+.027,.046,.064,.132)

start('dhobi_tubs',[1,3,6,7,12],'Laundry trough, ridged washboard, water pail and folded linen')
b(rock,-.33,0,.197,1.524,1.069,.394,.062)
b(glass,-.33,0,.398,1.447,1,.032)
for i in S:
    b(rock,-.33,i*.498,.471,1.514,.092,.221)
    b(rock,-.33+i*.707,0,.471,.099,.929,.219)
for j in range(11):
    y=-.389+.077*j
    b([cane,wood][j%2],-.731,y,.449+j*.044,.42,.103,.08)
pot(aqua,.791,-.229,0,.261,.44)
for j in range(4):b([pink,yellow,white,blue][j],.714,.29,.061+.121*j,.493,.361,.12,.038)

start('milk_crates',[1,2,3,6,7,10],'Stacked ventilated dairy crates and two aluminium milk churns')
for j in range(5):
    x=-.84+.503*(j%2); z=.162+.323*(j//2)
    c=[blue,aqua,blue,green,aqua][j]
    b(c,x,0,z,.483,.501,.31,.026)
    for i in S:
        for v in centres(x,.377,6):b(black,v,i*.249,z,.031,.021,.166)
        b(c,x,i*.251,z+.124,.489,.042,.04)
for x,y in [(.197,-.107),(.671,.147)]:
    p(nickel,x,y,0,.214,.566,10)
    p(nickel,x,y,.566,.214,.121,10,.145)
    p(steel,x,y,.686,.168,.063,10)
    bar(iron,x-.249,x+.249,y,.501,.028)

start('mail_bank',[3,4,5,9,11,12],'Sheltered apartment letter boxes with brass pulls and resident cards')
for i in S:b(iron,i*.619,0,.886,.079,.13,1.772)
b(green,0,0,1.15,1.378,.381,1.036,.034)
b(wood,0,0,1.739,1.659,.651,.096,.034)
for j in range(12):
    x=(j%3-1)*.43; z=.789+j//3*.242
    b(shaded(aqua,u(.63,1)),x,-.206,z,.407,.062,.22,.017)
    f(black,x,-.239,z+.03,.304,.032)
    f(white,x-.027,-.241,z-.071,.193,.049)
    m.disk(gold,x+.131,-.241,z-.041,.026,8)

def piers():
    for i in S:
        x=i*1.611
        b(rock,x,0,1.061,.392,.48,2.122,.038)
        b(iron,x,0,.243,.447,.533,.486,.022)
        b(white,x,0,2.192,.497,.586,.143,.034)
        p(iron,x,0,2.259,.135,.072,8)
        ball(white,x,0,2.447,.148)
start('society_gate',[3,4,5,6,9,11,12],'Twin leaf wrought iron gate with spearheads, step plinths and globe lamps')
piers()
for i in S:
    for z in (.158,.442,1.432):
        b(green,i*.722,0,z,1.392,.081,.083)
    for x in centres(.719,1.372,8):
        h=2.059-.387*x
        p(green,i*x,0,.131,.021,h-.138,5)
        p(gold,i*x,0,h-.013,.049,.114,5,.002)
    r(green,(i*.024,0,2.02),(i*1.405,0,1.494),.031,5)
    b(iron,i*.709,0,.313,1.336,.049,.181)

start('guard_cabin',[2,3,4,6,8,9,10,11,12],'Compound watch cabin with a projecting rain hood, logbook and louvred door')
b(rock,0,0,.109,1.693,1.542,.218,.063)
b(white,0,0,.66,1.484,1.377,.89,.018)
b(blue,0,0,1.093,1.639,1.554,.076,.034)
b(glass,0,.631,1.648,1.489,.092,1.109)
for i in S:
    for j in S:b(blue,i*.688,j*.626,1.67,.11,.107,1.11)
    b(glass,i*.694,0,1.637,.064,1.191,1.036)
    b(nickel,i*.711,0,1.641,.075,.052,1.047)
b(blue,0,0,2.271,1.783,1.721,.191,.057)
b(white,0,0,2.401,1.909,1.878,.085,.058)
b(wood,0,-.443,1.187,1.386,.512,.096)
b(white,-.227,-.415,1.263,.486,.318,.061)
b(blue,0,.695,1.19,.833,.085,1.959)
for j in range(6):b(iron,0,.747,1.851-.085*j,.646,.022,.04)

start('rolling_barrier',[2,4,6,8,10,11],'Mobile barricade with caster wheels and striped warning board')
for i in S:
    for j in S:r(black,(i*1.047-.04,j*.338,.091),(i*1.047+.04,j*.338,.091),.091,8)
    b(yellow,i*1.047,0,.197,.118,.884,.094)
    p(yellow,i*1.047,0,.235,.044,1.24,7)
for z in (.313,1.463):bar(yellow,-1.089,1.089,0,z,.044)
b(yellow,0,0,1.013,2.029,.075,.459)
for x in centres(-.117,1.77,6):
    for i in S:m.panel(black,*[(x,i*.04,.797),(x+.136,i*.04,.797),(x+.346,i*.04,1.23),(x+.212,i*.04,1.23)][::-i])
for x in centres(0,1.871,9):p(yellow,x,0,.309,.018,.478,5)

start('lattice_wall',[1,3,5,6,7,9,12],'Porous brick compound screen with stepped openings and coping')
piers()
b(rock,0,0,.219,2.921,.324,.438)
for j in range(7):
    for x in centres(0,2.78,7+j%2):
        b(shaded(earth,u(.79,1.27)),x,0,.539+j*.199,.275,.217,.199,.012)
b(white,0,0,1.914,2.905,.36,.177,.021)

start('oil_drums',[6,8,10,11],'Wooden pallet of steel oil barrels with raised seams and filler caps')
for x in (-.874,0,.874):b(wood,x,0,.044,.116,1.361,.088)
for y in centres(0,1.358,8):b(cane,0,y,.117,2.09,.152,.061)
for j,c in enumerate([blue,red,iron,green,blue]):
    x=(j%3-1)*.67+(.309 if j>2 else 0)
    y=-.307 if j<3 else .318
    p(c,x,y,.148,.293,.884,12)
    for z in (.159,.436,.758,1.023):p(shaded(c,.711),x,y,z,.312,.032,12)
    p(steel,x+.181,y,1.034,.045,.032,7)

start('tyre_stack',[1,2,3,6,7,8,10,11],'Tyre service stack with open centres and freshly painted wheel rim')
def tyre(x,y,z):
    for j in range(14):
        def pt(k,i):return (x+i*cos(tau*k/14),y+i*sin(tau*k/14),z)
        face=[pt(j,.333),pt(j+1,.333),pt(j+1,.183),pt(j,.183)]
        m.loft(shaded(black,u(.76,1.09)),face,[(v,w,t+.186) for v,w,t in face])
    p(iron,x,y,z+.086,.337,.014,14)
for j in range(5):tyre(-.419+u(-.034,.034),0,j*.189)
for j in range(2):tyre(.36,.134,j*.189)
wheel(.361,-.331,.344,.344)
