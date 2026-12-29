"""Individual trades and reusable fixtures, run from market.py."""
from random import uniform as u, choice as pick
P=pi/2
blue='305676'; wine='7d1b3b'; lime='a2ad41'; amber='e2812c'; ivory='fff5d1'; white='deeeee'; rubber='27262b'
silver='a6b8bc'; jade='247269'; brass='dcab43'

def egg(col,x,y,z,w,d,h,m=0,n=8,rot=(0,0,0)):
    lathe(col,x,y,z,[(-.94,.31),(-.47,.89),(.31,1),(.89,.48)],m,n,rot,(w,d,h))

def ring(col,x,y,z,r,t,m=1,n=16,rot=(P,0,0)):
    lathe(col,x,y,z,[(-t,r-t),(-t,r+t),(t,r+t),(t,r-t)],m,n,rot)

def hoops(col,x,y,z,r,t,m=1,n=16,angle=0):
    points=[(x+r*cos(a*tau/n)*cos(angle),y+r*cos(a*tau/n)*sin(angle),z+r*sin(a*tau/n)) for a in range(n)]
    path(col,points+[points[0]],t,m,4)

def rack(x,y,w,z=.39,n=5,h=.424,d=.39,c=wood,divs=1):
    for i in range(divs+1):box(c,x+w*(i/divs-.5),y,z+n*h*.5,.052,d+.03,n*h+.11)
    for i in range(n+1):box(c,x,y,z+i*h,w,d,.033)
    box(iron,x,y+d*.5,z+n*h*.5,w,.027,n*h)

def panel(x,y,w,h,z=.08,c=wood):
    box(c,x,y,z+h/2,w,.63,h,0,.009)
    box('b7a892',x,y,z+h,w+.045,.69,.047,0,.006)
    box(iron,x,y-.322,z+.079,w-.034,.034,.114)
    for i in [-1,1]:
        box(cream,x+i*(w/2-.065),y-.319,z+.5*h,.015,.014,.78*h)
    for t in [.171,h-.11]:box(cream,x,y-.322,z+t,w-.131,.011,.015)

def display(x,y,w,h=.71,z=.43,d=.69,c=silver):
    for a in [-1,1]:
        for b in [-1,1]:
            box(c,x+a*w/2,y+b*d/2,z+h*.5,.032,.032,h,1)
        box(c,x,y+a*d/2,z+h,w,.025,.034,1)
        box('aee2e9',x+a*w/2,y,z+h*.5,.014,d,h,2)
    box('aee2e9',x,y-d/2,z+h*.5,w,.015,h,2)
    box('bde5ee',x,y,z+h,w,d,.011,2)
    box(c,x,y,z,w,d,.034,1)
    box(ivory,x,y-.31,z+h-.035,w-.07,.018,.019,3)

def packages(x,y,z,w,n,h,d=.18,colors=palette,label=True):
    for i in range(n):
        xx=x+w*((i+.5)/n-.5)
        hh=h*u(.58,1)
        col=pick(colors)
        box(col,xx,y,z+.5*hh,w/n-.008,d,hh)
        if label:box(cream if col!=cream else blue,xx,y-d*.503,z+hh*.48,w/n-.018,.007,hh*.28)

def mirror(x,y,z,w,h):
    box('a1754e',x,y,z,w+.09,.066,h+.09,0,.009)
    box('abc7c6',x,y-.045,z,w,.043,h,1)
    for i in [0,.064]:box(white,x+i,y-.076,z,.023,.013,h*.65,1,0,(0,.42,0))

def stoolseat(x,y,c,h=.435):
    cyl(c,x,y,h+.06,.165,.052,0,14)
    cyl(silver,x,y,.08+h*.5,.034,h)
    cyl(iron,x,y,.114,.178,.053,1,12)

def textile(x,y,z,w,d,n):
    for i in range(n):
        xx=x+u(-.018,.018)
        box(pick(palette),xx,y,z+.033+i*.066,w,d,.063)
        box(gold,xx+w*.3,y-d*.5-.005,z+.033+i*.066,.026,.016,.053,1)

def cloth(x,y,w,h,c):
    # pleats between the folded border and a narrow rail
    for i in range(6):
        depth=y+(.025 if i%2 else 0)
        xx=x+((i+.5)/6-.5)*w
        box(c,xx,depth,2.486-h*.5,w/6+.006,.039,h,0,0,(0,0,.13*(-1)**i))
        for dz in [.055,.117]:
            box(brass,xx,depth-.027,2.486-h+dz,w/6+.002,.014,.022,1)
    box(gold,x,y-.027,2.444,w+.01,.064,.016,1)

def dummy(x,y,c):
    cyl(iron,x,y,.119,.193,.051)
    cyl(steel,x,y,.56,.019,.91)
    lathe(c,x,y,.869,[(0,.166),(.153,.18),(.344,.124),(.532,.178),(.627,.201),(.683,.135),(.71,.066),(.778,.059)],0,14,scale=(1.11,.76,1))
    cyl(wood,x,y,1.666,.049,.077,1,9)
    lathe(gold,x,y,1.194,[(0,.134),(.04,.134)],1,14,scale=(1.11,.77,1))

def tailor():
    shell(wine,'bc6038',2,'e9d9ca')
    table(-.47,.498,2.63,.841,.74)
    stoolseat(-.31,1.34,teal)
    for x in [-1.161,.109]:
        # cast iron treadle body, hand wheel, needle, pin and spool
        box(ebony,x,.442,.843,.581,.257,.041,1,.007)
        box(ebony,x+.126,.451,.948,.143,.149,.241,1,.026)
        box(ebony,x-.014,.453,1.065,.435,.118,.1,1,.021)
        box(ebony,x-.213,.453,1.011,.082,.1,.15,1,.012)
        box(brass,x,.39,1.065,.288,.012,.017,1)
        cyl(steel,x-.215,.45,.894,.006,.079)
        hoops(iron,x+.244,.447,1.047,.116,.015,1,14,P)
        rod(iron,(x+.196,.451,1.048),(x+.267,.451,1.048),.024)
        cyl(red,x+.093,.444,1.143,.023,.076,0)
        cyl(steel,x+.093,.444,1.161,.004,.092)
        path(cream,[(x-.17,.38,.854),(x-.064,.127,.855),(x-.06,.044,.843),(x-.05,.032,.467)],.015,0,4)
        for i in range(8):box(iron,x-.05,.016,.487+i*.04,.013,.009,.006)
    mirror(1.902,2.751,1.33,1.127,1.749)
    rack(-.718,2.557,3.479,.297,4,.536,.441,wood,3)
    for i in range(6):
        for j in range(4):textile(-2.154+i*.569,2.527,.32+j*.536,.509,.42,random.randint(4,7))
    rod(steel,(-2.614,-.078,2.481),(2.528,-.078,2.481),.017)
    for i in range(4):cloth(-2.342+i*.355,-.087,.355,1.026+.185*cos(i),[amber,wine,jade,red][i])
    dummy(1.43,.221,wine);dummy(2.184,.543,'118990')

def medical():
    shell('15816b','387b74',0,'f1eee1')
    panel(-.534,.45,3.26,.371,c='339897')
    display(-.534,.445,3.26)
    for x in [-1.394,.34]:
        packages(x,.442,.47,1.38,8,.22,.32)
        box(white,x,.433,.768,1.52,.488,.023)
        packages(x,.31,.79,1.38,11,.25,.25)
    # illuminated wall cabinets and cold storage 
    for x in [-1.547,.328]:
        rack(x,2.529,1.806,.312,7,.315,.438,white,2)
        for j in range(7):
            packages(x,2.463,.333+j*.315,1.706,14,.279,.228,[white,ivory,red,blue,'87c1c2'])
        box('bbe7ec',x,2.268,1.389,1.77,.012,2.208,2)
        for zz in [1.044,2.456]:box(white,x,2.285,zz,1.76,.016,.02,3)
    box(white,1.995,2.176,1.161,1.129,.894,2.131,0,.028)
    box('25525d',1.995,1.719,1.176,.998,.041,1.657,1)
    for i in range(5):packages(1.99,1.658,.465+i*.285,.902,5,.258,.098)
    box('90bfcb',1.995,1.55,1.173,1.034,.02,1.629,2)
    rod(silver,(1.515,1.503,.873),(1.515,1.503,1.419),.03)
    # pharmacy cross, POS terminal and scanner
    box('24895d',2.154,-.006,1.965,.805,.179,.803,0,.021)
    box(white,2.154,-.104,1.965,.605,.023,.196,3)
    box(white,2.154,-.11,1.965,.198,.032,.608,3)
    box(iron,.598,.493,1.397,.467,.102,.309,0,.014)
    box(silver,.598,.493,1.226,.053,.057,.164,1)
    box(ebony,.597,.442,1.176,.245,.187,.053)

def tire(x,y,z,r=.306,alloy=False):
    lathe(rubber,x,y,z,[(-.11,.8*r),(-.085,r),(.085,r),(.11,.8*r)],0,18,(P,0,0))
    cyl(iron if not alloy else steel,x,y-.111,z,r*.722,.026,1,18,(P,0,0))
    cyl(rubber,x,y-.133,z,r*.65,.024,0,16,(P,0,0))
    if alloy:
        for i in range(6):
            a=i*pi/3
            rod(steel,(x,y-.154,z),(x+r*.69*cos(a),y-.154,z+r*.69*sin(a)),.019)
        cyl(iron,x,y-.146,z,r*.212,.057,1,14,(P,0,0))

def mechanic():
    shell('736353','596f7b',3,'a29786')
    for i in range(16):
        x,y=u(-2.3,2.3),u(.184,2.29)
        lathe('453e37',x,y,.082+i*.0001,[(0,.1),(.001,.178)],0,7,scale=(u(.5,1.38),u(.3,1.38),1))
    for i in range(5):
        lathe(ebony,-2.002,.622,.08+i*.18,[(0,.309),(.037,.352),(.147,.352),(.179,.309)],0,18)
    tire(-1.905,.139,.415,.325,True);tire(1.806,.5,.432,.345)
    rack(1.876,2.566,1.303,.211,5,.437,.463,iron)
    for i in range(5):
        for j in range(4):
            x=1.401+j*.314;z=.24+i*.437
            box(pick([red,blue,gold]),x,2.55,z+.14,.227,.236,.282)
            box(ivory,x,2.425,z+.156,.17,.021,.121)
            cyl(ebony,x-.065,2.533,z+.308,.044,.053,0,7)
    table(-.752,2.377,3.261,.693,.854,iron)
    box('764730',-.629,2.777,1.816,3.275,.087,1.331)
    for i in range(14):
        x=-2.07+i*.214;z=1.825+.13*cos(i)
        rod(steel,(x,2.671,z-.312),(x,2.671,z+.239),.024)
        hoops(silver,x,2.67,z+.28,.042,.014,1,7)
        box(red if i%2 else ebony,x,2.674,z-.253,.064,.05,.164)
    # stripped scooter with a missing seat, finned motor and front forks
    tire(-.661,.449,.323,.246,True);tire(.717,.449,.323,.246,True)
    path(silver,[(-.68,.417,.328),(-.49,.417,.634),(-.263,.417,.339),(.407,.417,.339),(.533,.417,.889)],.053)
    rod(steel,(.721,.309,.328),(.479,.309,1.063),.035)
    rod(iron,(.491,.085,1.077),(.491,.758,1.077),.032)
    box(red,-.547,.467,.623,.665,.372,.218,0,.057)
    egg(red,.576,.44,.825,.156,.167,.169)
    for i in range(5):box(steel,-.328,.249,.231+i*.047,.258,.171,.018,1)
    cyl(silver,-.524,.14,.351,.117,.13,1,14,(P,0,0))
    box(red,1.615,1.514,.459,1.267,.59,.763)
    for i in range(5):box(steel,1.615,1.203,.208+i*.121,1.106,.034,.029,1)

def chair(x,y,col):
    table(x,y,.369,.366,.421,col)
    for a in [-1,1]:box(col,x+a*.147,y+.148,.681,.045,.049,.517)
    for z in [.694,.832]:box(col,x,y+.15,z,.342,.042,.091)

def restaurant():
    shell('713d2a',wine,0,'be976f')
    panel(-1.247,2.165,2.474,.89,c=wood)
    for i in range(4):
        x=-2.146+i*.58
        pot(x,2.16,.995,.206,.232)
        rod(iron,(x,2.151,1.224),(x+.11,2.169,1.576),.014)
    for i in range(10):
        box('bc784e',-1.254,1.829,.187+i*.074,2.396,.044,.039)
    box(steel,-1.226,2.157,2.432,2.64,.895,.157,1,.025)
    box(steel,-1.226,2.35,2.718,1.716,.535,.527,1)
    box(wood,1.24,2.758,1.669,2.311,.14,1.365)
    box('283631',1.24,2.67,1.669,2.22,.051,1.278)
    for x in [.729,1.781]:
        for i in range(7):
            box(ivory,x-.101,2.628,1.18+i*.143,u(.439,.619),.016,.018)
            box(gold,x+.321,2.625,1.18+i*.143,.102,.016,.036)
    for x in [-1.49,1.423]:
        table(x,.638,1.143,.701,.735,'d4a879')
        for b in [-1,1]:
            chair(x+b*.332,1.294,wine)
            stoolseat(x+b*.318,.138,red)
            cyl(steel,x+b*.277,.585,.836,.18,.018,1,14)
            cyl(silver,x+b*.27,.857,.902,.042,.167)
        for j in [-1,1]:cyl(red if j==1 else white,x+j*.051,.816,.904,.032,.162,0)
        rod(ebony,(x,.664,3.059),(x,.664,2.235),.011)
        lathe('a95b33',x,.664,2.171,[(0,.236),(.12,.146),(.195,.052)],1,16)
        egg(ivory,x,.664,2.161,.071,.071,.073,3)

def tray(x,y,z,w,d,c=wood):
    box(c,x,y,z,w,d,.048)
    for a in [-1,1]:
        box(c,x+a*(w*.5-.017),y,z+.086,.035,d,.153)
        for i in range(2):box(c,x,y+a*(d*.5-.018),z+.048+i*.078,w,.032,.064)

def vegetable():
    shell('446137','3f8954',4,'edd8ae')
    for j in range(3):
        yy=2.216-j*.501
        h=1.103-j*.304
        box(wood,0,yy,h*.5+.08,4.691,.528,h)
        for i in range(6):
            x=-1.927+i*.776
            tray(x,yy,h+.079,.767,.5,pick([blue,red,green,wood]))
            colors=[red,lime,'93224b',gold,'47732e',amber]
            for k in range(7):
                egg(colors[(i+j)%6],x-.243+.158*(k%4),yy+u(-.08,.08),h+.216+(k//4)*.097,.106,.097,.117,0,5)
    # two wheel produce handcart, slatted frame and balance
    for x in [-1.47,-.136]:
        for y in [-.377,.34]:
            hoops(ebony,x,y,.334 if y<0 else .407,.312,.019,0,14)
            for k in range(5):
                a=k*pi/5
                rod(steel,(x-.303*cos(a),y,.334-.298*sin(a)),(x+.303*cos(a),y,.334+.298*sin(a)),.006,1,3)
        rod(wood,(x,-.331,.317),(x,-.331,.782),.025)
    table(-.791,.021,2.211,.894,.677)
    for i in range(3):
        x=-1.513+i*.723
        tray(x,.016,.786,.703,.869,'bb8253')
        for j in range(17):
            xx=x-.238+.158*(j%4)+u(-.034,.034);yy=-.219+.157*(j//4)
            egg([red,lime,amber][i],xx,yy,.948+u(0,.106),.083,.085,.113,0,5)
    table(1.561,.349,1.214,.669,.674,teal)
    box(blue,1.513,.392,.861,.45,.386,.208,0,.014)
    cyl(steel,1.513,.392,.985,.228,.039,1,14)
    box(ebony,1.513,.183,.873,.316,.033,.076)
    box(lime,1.513,.162,.873,.18,.011,.036)
    for i in range(3):
        tray(2.291,.109,.18+i*.217,.608,.525,[green,blue,red][i])

def garland(x,y,z,length,colors,n=12):
    for i in range(n):
        r=.714*length/n
        egg(colors[i%len(colors)],x+.023*sin(i*.8),y,z-length*(i+.5)/n,r,r,r,0,5)

def bloom(x,y,z,r,c):
    lathe('32634a',x,y,z,[(0,.6*r),(.284,r),(.298,r*1.07)],0,8)
    for j in range(7):
        a=j*2.4
        xx=x+r*cos(a)*1.32;yy=y+r*sin(a)*1.32;zz=z+.393+u(0,.153)
        rod('3f672b',(x,y,z+.236),(xx,yy,zz),.016,0,3)
        egg(c,xx,yy,zz,.085,.084,.069,0,5)

def florist():
    shell('904759','b56a33',0,'eee1ce')
    for h,d in [(.52,.323),(1.031,1.657)]:
        table(0,d,4.537,.592,h,'936335')
        for j in range(8):
            bloom((j-3.5)*.558,d,h+.081,.143,['f9b914','dd6e13','d53c2e','dd6e13','ea9aa7',white,gold,'a5385e'][j])
    for i in range(8):
        x=(-2.41+.214*i) if i<4 else (1.8+.214*(i-4))
        garland(x,-.126,2.607,u(.622,1.403),[gold,amber,amber,red])
    for i in range(4):
        x=-2.61+i*1.296
        for j in range(17):
            a=j/16
            egg(gold if j%4 else red,x+a*1.296,-.131,2.582-.319*sin(pi*a),.069,.055,.064,0,4)

def sweets():
    shell('853229','b96031',2)
    panel(.175,.388,3.733,.251,c=wine)
    display(.175,.389,3.733,.956,.35,.651,brass)
    for i in range(3):
        h=.386+i*.296
        box(steel,.175,.388,h,3.678,.575,.023,1)
        for j in range(6):
            x=-1.367+j*.614
            col=[gold,ivory,red,'ca7934','8c4622','e7b36a'][(j+i)%6]
            box(silver,x,.392,h+.039,.569,.502,.056,1)
            for k in range(12):
                xx=x-.205+(k%4)*.137;yy=.213+.147*(k//4);zz=h+.119+u(-.012,.019)
                if (i+j)%3:box(col,xx,yy,zz,.124,.128,.1)
                else:egg(col,xx,yy,zz,.071,.069,.071,0,5)
    for x in [-1.294,1.294]:
        rack(x,2.554,2.399,.34,4,.535,.449,wood)
        for i in range(4):
            for j in range(4):
                col=pick([gold,red,cream,wine])
                for k in range(4):box(col,x-.863+j*.575,2.563,.423+i*.535+k*.108,.547,.376,.097)
    for x in [-2.29,2.331]:garland(x,-.027,2.559,1.157,[gold,gold,red])

def volumes(x,y,z,w,n):
    for j in range(n):
        xx=x+w*((j+.5)/n-.5)
        c=pick(palette+[wine,ivy,iron,cream])
        h=u(.21,.321)
        box(c,xx,y,z+h/2,w/n-.003,.232,h)
        box(gold if c!=cream else wine,xx,y-.12,z+h*.698,w/n-.017,.009,.012)

ivy='42604a'
def bookshop():
    shell(blue,'306370',3,'deb792')
    rack(-.375,2.573,4.153,.319,6,.362,.414,wood,3)
    for j in range(6):
        for k in range(3):volumes(-1.761+k*1.374,2.525,.341+j*.362,1.304,19)
    panel(-.104,.492,2.732,.789,c='6a3828')
    for x in [-1.139,-.74,-.193,.24,.962]:
        for j in range(random.randint(3,7)):
            xx=x+u(-.043,.045)
            box(pick(palette),xx,.437,.925+j*.067,.306,.48,.067)
            box(cream,xx,.43,.925+j*.067,.29,.486,.055)
    for x in [-2.039,2.037]:
        rack(x,.159,.841,.269,5,.374,.346,teal)
        for i in range(5):packages(x,.112,.289+i*.374,.765,3,.33,.144)

def bakery():
    shell('65412c','8a452a',1,'e6c493')
    display(-.715,.351,2.917,.897,.425,.63,iron)
    panel(-.715,.361,2.94,.318,c='96582f')
    for j in range(2):
        z=.469+j*.376
        box(steel,-.724,.36,z,2.844,.534,.038,1)
        for k in range(7):
            x=-1.91+k*.397
            if j:
                cyl(cream,x,.34,z+.084,.164,.124,0,11)
                cyl(wine,x,.34,z+.153,.16,.026,0,11)
                for a in range(4):egg(red,x+.101*cos(a*P),.341+.101*sin(a*P),z+.196,.033,.034,.034,0,5)
            else:
                for a in range(3):
                    egg('d69241',x,.203+a*.154,z+.088,.176,.084,.081,0,6)
    rack(.03,2.581,4.532,.316,4,.522,.465,'703c26',4)
    for i in range(4):
        for j in range(4):
            for k in range(4):
                x=-2.055+j*1.131+k*.245
                egg('c18039' if i%2 else 'df9c4f',x,2.482,.464+i*.522,.12,.246,.128,0,7)
    for x in [1.496,1.992]:
        lathe('ac7044',x,.351,.08,[(0,.178),(.661,.239),(.692,.247)],0,11)
        for j in range(5):
            egg('e3a150',x+u(-.174,.149),.325+u(-.1,.1),1.016,.069,.065,.478,0,7,(0,u(-.34,.343),0))

def bust(x,y,z,c):
    lathe(c,x,y,z,[(0,.125),(.085,.158),(.258,.208),(.32,.108),(.431,.064)],0,12,scale=(1,.648,1))
    points=[(x+i*.018,y-.086-.04*cos(i*.178),z+.144+i*i*.0024) for i in range(-8,9)]
    path(gold,points,.008,1,4)
    egg(brass,x,y-.138,z+.128,.027,.016,.043,1,6)

def jeweller():
    shell('392c2c',brass,0,'c5a07a')
    for a in [-1,1]:
        x=a*1.571
        panel(x,.387,1.923,.624,c=wine)
        display(x,.387,1.923,.554,.731,.617,brass)
        display(x,.387,1.923,.761,1.321,.609,brass)
        for j in range(4):
            bust(x+(j-1.5)*.468,.401,.754,ivory if j%2 else iron)
            bust(x+(j-1.5)*.468,.401,1.365,wine)
        rod(brass,(x-.908,-.015,2.089),(x-.908,-.015,2.624),.018)
        for j in range(4):box(gold,x,-.014,2.153+j*.109,1.89,.013,.025,1)
        mirror(x,2.741,1.69,1.665,1.711)
    panel(.062,2.037,3.576,.92,c='775238')

def sarees():
    shell('65243e','ab2648',4,'eee0cd')
    rack(.03,2.497,4.87,.351,4,.533,.544,'a26d43',4)
    for i in range(4):
        for j in range(8):textile(-2.131+j*.61,2.485,.384+i*.533,.517,.473,random.randint(4,7))
    table(-.157,.531,2.101,.931,.654)
    textile(-.475,.503,.741,.772,.776,5)
    textile(.324,.503,.741,.662,.793,4)
    for a in [-1,1]:
        for i in range(3):cloth(a*(2.329-i*.426),-.087,.426,u(1.075,1.934),pick([wine,jade,red,blue,gold]))
    rod(steel,(-2.536,-.075,2.482),(2.537,-.075,2.482),.019)
    dummy(-1.414,1.013,'c78339')

def shutter(x,w,c='74888d',h=2.472):
    n=round(h/.097)
    for k in range(n):
        box(c,x,-.054,2.58-(k+.5)*h/n,w,.109,h/n-.004,1,.008)
    box(iron,x,-.064,2.558-h,w,.135,.054,1)
    box(silver,x,-.145,2.579-h,.109,.051,.083,1)

def glazing(x,w,col=iron):
    for a in [-.5,0,.5]:box(col,x+a*w,-.049,1.324,.056,.091,2.495,1)
    for h in [.105,.778,2.511]:box(col,x,-.05,h,w,.091,.047,1)
    box('c1d9e8',x,-.048,1.329,w,.012,2.43,2)
    for k in range(int(w/.25)):box(ivory,x-.5*w+.133+k*.25,-.065,.904,.129,.01,.018)

def arcade(col):
    for center in [-1.713,0,1.713]:
        ps=[]
        for i in range(21):
            a=i*pi/20
            xx=center+.845*cos(a);h=1.976+.603*sin(a)
            ps.append((xx,-.14,h))
            if i<20:
                x2=center+.845*cos(a+pi/20)
                box(col,(xx+x2)/2,-.019,1.331+h/2,xx-x2+.002,.195,2.664-h,0)
        path(brass,ps,.021)
    for x in [-2.566,-.859,.859,2.566]:
        box(col,x,-.03,1.043,.117,.201,1.955,0,.011)
        for h in [.144,1.963]:box(brass,x,-.036,h,.184,.261,.052,1)

def barber():
    shell('213f57',wine,0,'d2dfdc')
    for x in [-1.43,.022,1.474]:
        mirror(x,2.803,1.773,1.143,1.321)
        for a in [-1,1]:box(ivory,x+a*.61,2.714,1.766,.039,.052,1.301,3)
        table(x,2.437,1.395,.663,.89,wood)
        for j in range(5):
            xx=x-.52+.143*j
            cyl(pick([ivory,blue,jade,red]),xx,2.383,1.064,.039,.192,0,8)
            cyl(ebony,xx,2.383,1.19,.016,.064,0,7)
        cyl(iron,x,1.131,.113,.36,.066)
        cyl(steel,x,1.131,.392,.097,.499)
        box(wine,x,1.08,.662,.622,.528,.157,0,.047)
        box(wine,x,.796,.912,.618,.146,.468,0,.035,(-.163,0,0))
        cyl(steel,x,.754,1.193,.032,.164)
        box(rubber,x,.733,1.278,.253,.132,.154,0,.035)
        for j in [-1,1]:
            rod(silver,(x+j*.305,1.229,.669),(x+j*.305,1.237,.845),.018)
            box(ebony,x+j*.308,1.084,.854,.086,.474,.08,0,.017)
    for x in [-2.414,2.414]:
        for i in range(12):cyl([blue,ivory,red,ivory][i%4],x,-.137,1.603+i*.077,.096,.076,0)
        for z in [1.544,2.523]:cyl(steel,x,-.137,z,.113,.064)
    glazing(-1.491,2.018,blue);glazing(1.491,2.018,blue)

def cycle(x,y,h,c):
    for xx in [-.553,.553]:
        hoops(rubber,x+xx,y,h+.337,.324,.018,0,16)
        hoops(steel,x+xx,y,h+.337,.294,.009,1,16)
        for k in range(6):
            a=k*pi/6
            rod(steel,(x+xx+.293*cos(a),y,h+.337+.293*sin(a)),(x+xx-.293*cos(a),y,h+.337-.293*sin(a)),.004,1,3)
    a=(x-.553,y,h+.337);b=(x-.158,y,h+.84);d=(x+.351,y,h+.815);e=(x-.016,y,h+.321);f=(x+.553,y,h+.337)
    path(c,[a,b,d,e,a],.026,0,7)
    rod(c,b,e,.028,0)
    rod(steel,d,f,.021)
    box(rubber,x-.158,y,h+.88,.275,.151,.055,0,.022)
    rod(steel,d,(x+.325,y,h+1.078),.018)
    rod(iron,(x+.325,y-.299,h+1.078),(x+.325,y+.291,h+1.078),.016)
    hoops(iron,x,y-.045,h+.316,.113,.012,1,9)
    rod(iron,(x-.117,y-.091,h+.31),(x+.12,y-.091,h+.415),.015)

def bicycle():
    shell('914530','8f372b',0,'c9b294')
    for j in [-1,1]:
        cycle(j*1.23,2.371,1.275,amber if j<0 else teal)
        for xx in [-.521,.521]:rod(steel,(j*1.23+xx,2.851,1.361),(j*1.23+xx,2.246,1.354),.021)
        cycle(j*1.23,.659,.08,red if j<0 else blue)
    for i in range(3):
        hoops(rubber,-.843+i*.831,.053,2.121,.348,.03,0,23)
        rod(steel,(-.843+i*.831,.053,2.465),(-.843+i*.831,.053,2.643),.008)

def hardware():
    shell('375972','41537a',3,'c4b496')
    shutter(-1.953,1.21,'5d676b')
    panel(.054,.388,2.465,.838,c='596461')
    for x in [-.835,-.373,.096,.545]:
        cyl(pick([red,amber,blue]),x,.344,1.089,.156,.311,0,11)
        cyl(steel,x,.344,1.252,.17,.028,1,11)
        cyl(cream,x,.344,1.092,.158,.08,0,11)
    rack(.068,2.542,4.537,.38,5,.432,.439,'58483a',3)
    for j in range(5):
        for i in range(3):packages(-1.426+1.487*i,2.509,.431+j*.432,1.366,5,.328,.286,[blue,red,gold,wood])
    for i in range(11):
        x=1.902+.129*(i%5)
        rod(steel if i%2 else ivory,(x,.211+.114*(i//5),.097),(x+.133,.298+.114*(i//5),u(1.424,2.224)),.047)
    for x in [-.843,-.392,.11,.558]:
        rod(wood,(x,.082,1.716),(x,.082,2.451),.028,0)
        box(iron,x,.082,2.394,.267,.094,.103,1,.011)
        rod(steel,(x,.082,2.406),(x,.082,2.619),.008)

def screen(x,y,z,w,h):
    box(ebony,x,y,z,w,.096,h,0,.012)
    box('214653',x,y-.058,z,w-.043,.025,h-.051,1)
    for i in range(6):
        box([blue,'2d6b78','218c84','98af81','e2bf74',amber][i],x+w*(i-2.5)*.126,y-.076,z+.059*sin(i),w*.113,.014,.267*h,1)
    box(silver,x,y-.052,z-h*.472,.086,.016,.012,1)

def electronics():
    shell('213743',blue,0,'667075')
    for z in [.79,1.862]:
        for x in [-1.619,0,1.619]:screen(x,2.726,z,1.496,.947)
    for x in [-1.479,1.479]:
        panel(x,.507,1.853,.677,c='4c595f')
        display(x,.519,1.847,.502,.83,.653)
        for i in range(6):
            xx=x-.716+i*.286
            col=pick([teal,red,wine,blue,silver])
            box(iron,xx,.541,1.051,.178,.064,.329,1,.015,(-.32,0,0))
            box(col,xx,.494,1.051,.148,.037,.272,1,0,(-.32,0,0))
        glazing(x,1.861)
        for i in range(2):
            xx=x-.436+i*.863
            box(ebony,xx,.481,1.392,.609,.351,.042)
            screen(xx,.642,1.594,.618,.353)

def spices():
    shell('805336','b87032',5,'dfbe90')
    rack(-.043,2.578,4.646,.371,4,.49,.459,'875333',3)
    for i in range(4):
        for k in range(9):
            x=-2.057+.503*k
            col=pick([red,gold,amber,wine,green,wood])
            cyl(col,x,2.581,.578+i*.49,.196,.36,0,9)
            cyl(cream,x,2.581,.589+i*.49,.201,.127,0,9)
            cyl(iron,x,2.581,.773+i*.49,.205,.036,1,9)
    for i in range(2):
        for j in range(7):
            x=-2.001+j*.663;y=.142+.697*i;h=.614+i*.35
            lathe('a97f4b',x,y,.08,[(0,.211),(.2,.277),(h-.116,.272),(h-.06,.318),(h,.293)],0,11)
            lathe(('d69913','b9391d','9b9049','e3c08a','7f3615','b99454','944627')[(i+j)%7],x,y,h+.068,[(0,.281),(u(.149,.245),.036)],0,11)
            box(ivory,x,y-.274,h-.181,.203,.021,.124)
    for i in range(6):
        garland(-2.331+i*.214,.047,2.535,u(.62,1.173),[red,'a73b23',red])

def shoe(x,y,z,c):
    box(cream,x,y,z+.035,.32,.145,.046,0,.015)
    box(c,x-.036,y,z+.087,.253,.132,.083,0,.021)
    box(c,x+.081,y,z+.108,.128,.133,.143,0,.023, (0,-.16,0))
    box(white,x-.033,y-.068,z+.093,.086,.013,.018,0,0,(0,-.31,0))

def footwear():
    shell('7b3435','7d3537',0,'c7b5a6')
    rack(0,2.534,4.673,.291,6,.363,.416,wood,2)
    for i in range(6):
        for j in range(2):
            packages(-1.151+j*2.339,2.481,.334+i*.363,2.136,6,.291,.311,[iron,red,blue])
    for x in [-1.459,1.459]:
        rack(x,.231,1.951,.354,5,.378,.43,iron)
        for i in range(5):
            for j in range(4):shoe(x-.726+j*.468,.191,.37+i*.378,pick([blue,red,iron,wood,'c48b53']))
    for x in [-.666,.666]:stoolseat(x,1.389,wine)

def fish():
    shell('315967','4182a5',2,'9fbdbb')
    panel(-.411,.494,3.521,.614,c='607977')
    for j in range(4):
        x=-1.69+.842*j
        tray(x,.488,.777,.804,.641,blue)
        for k in range(5):
            y=.267+k*.112
            egg(silver,x,y,.914,.261,.061,.084,1,7)
            lathe('4b6677',x+.225,y,.914,[(0,.013),(.129,.091)],1,5,(0,P,0),(.896,.382,1))
            egg(ebony,x-.152,y-.045,.949,.014,.013,.013,0,5)
    for k in range(5):tray(1.911,.665,.112+k*.195,1.03,.795,blue if k%2 else teal)
    for x in [-1.431,.956]:
        box(white,x,2.163,.603,1.796,.921,1.046,0,.017)
        box(steel,x,2.163,1.16,1.82,.96,.073,1)
        box(iron,x,1.649,1.078,.451,.117,.056)
    rod(iron,(-2.57,.26,2.499),(2.57,.26,2.499),.018)
    for i in range(13):
        x=-2.313+.36*i
        rod(steel,(x,.26,2.483),(x,.26,2.299),.008)
        egg('b9c7cb',x,.26,2.11,.089,.068,.238,1,7,(0,.13*sin(i),0))

def bear(x,y,z,c):
    for a in [-1,1]:
        egg(c,x+a*.123,y,z+.121,.09,.099,.088,0,5)
        egg(c,x+a*.119,y,z+.482,.065,.047,.069,0,5)
        egg(c,x+a*.139,y,z+.242,.059,.072,.12,0,5)
    egg(c,x,y,z+.201,.16,.119,.176,0,6)
    egg(c,x,y,z+.381,.17,.127,.135,0,7)
    egg(cream,x,y-.119,z+.335,.071,.045,.053,0,5)
    for a in [-1,1]:egg(ebony,x+a*.065,y-.12,z+.413,.015,.015,.017,0,5)

def toys():
    shell('c56131',red,0,'ebd88a')
    rack(0,2.523,4.664,.232,3,.737,.454,blue,3)
    for i in range(3):
        for j in range(3):packages(-1.553+j*1.556,2.507,.269+i*.737,1.456,4,.635,.363,palette)
    for j in [-1,1]:
        table(j*1.369,.363,2.05,.676,.736,blue)
        for i in range(4):bear(j*1.369-.72+.48*i,.354,.823,pick(['c18859','d8717f','ecc27c']))
        for k in range(5):
            x=j*1.442+.354*(k-2)
            y=.123;z=2.097+.12*cos(k)
            egg(pick([red,blue,amber,green]),x,y,z,.156,.148,.198,0,8)
            rod(cream,(x,y,z+.163),(x,y,2.643),.005)

def vase(x,y,z,c,r,h,n=10):
    lathe(c,x,y,z,[(0,r*.524),(h*.162,r*.864),(h*.451,r),(h*.773,r*.592),(h*.888,r*.487),(h*.953,r*.628),(h,r*.59),(h,r*.483),(h*.914,r*.46)],0,n)
    cyl(wood,x,y,z+h*.916,r*.433,.009,0,n)
    cyl(cream,x,y,z+h*.421,r*1.012,h*.044,0,n)

def pottery():
    shell('814832','a8562d',0,'deb88c')
    arcade('a2653c')
    rack(0,2.465,4.704,.202,3,.755,.518,wood,3)
    for i in range(3):
        for j in range(9):vase(-2.029+j*.51,2.417,.234+i*.755,pick(['af5633','bb6747','a6643b']),u(.166,.245),u(.48,.67),8)
    for i in range(3):
        for j in range(2):
            x=-1.711+1.711*i-.334+j*.668
            vase(x,.456,.081,'bb633e',.332,u(.691,.979),14)
            vase(x+.069,-.373,.013,'925039',.226,u(.414,.53))

def spectacles(x,y,z,r):
    for a in [-1,1]:
        hoops(brass,x+a*r*1.079,y,z,r,.009,1,10)
        cyl('9db8cc',x+a*r*1.079,y,z,.945*r,.01,2,10,(P,0,0))
    rod(iron,(x-.386*r,y,z+.23*r),(x+.386*r,y,z+.23*r),.011)

def optician():
    shell('224f57',teal,0,'dfdee4')
    for a in [-1,1]:
        x=a*1.509
        panel(x,.482,1.919,.62,c='336369')
        display(x,.483,1.907,1.498,.734)
        for i in range(4):
            z=.82+i*.334
            box(white,x,.47,z,1.823,.513,.027)
            for j in range(3):spectacles(x-.559+j*.553,.331,z+.107,.092)
        mirror(x,2.741,1.658,1.542,1.589)
        stoolseat(x,1.437,teal)
    spectacles(0,-.172,2.323,.228)
    for a in [-1,1]:rod(steel,(a*.245,-.173,2.504),(a*.245,-.173,2.657),.018)

def guitar(x,y,z,c):
    egg(c,x,y,z+.206,.202,.069,.22,0,8)
    egg(c,x,y,z+.389,.164,.075,.163,0,8)
    cyl(iron,x,y-.067,z+.324,.075,.016,0,12,(P,0,0))
    box(wood,x,y,z+.687,.059,.055,.527)
    box(iron,x,y-.02,z+.984,.094,.066,.175)
    for j in range(8):box(silver,x,y-.034,z+.511+j*.054,.06,.015,.009,1)
    box(ebony,x,y-.07,z+.129,.148,.018,.025)
    for a in [-1,1]:rod(steel,(x+a*.018,y-.083,z+.152),(x+a*.018,y-.049,z+1.012),.002)

def music():
    shell('532b23','73312d',0,'c48a59')
    box(wood,0,2.756,1.602,4.753,.12,1.83)
    for i in range(8):guitar(-2.015+i*.571,2.611,1.283,pick([amber,'ce6d2f',wine,iron]))
    table(.039,.496,2.182,.552,.724,iron)
    box(ebony,.039,.496,.952,1.71,.391,.223,0,.016)
    for i in range(32):
        x=-.725+i*.049
        box(white,x,.393,1.078,.045,.241,.023)
        if i%7 not in (2,6):box(ebony,x+.021,.436,1.105,.026,.138,.035)
    for a in [-1,1]:
        for i in range(2):
            x=a*1.751+(i-.5)*.407
            lathe('a06037',x,.393,.082,[(0,.146),(.184,.202),(.502,.173)],0,12)
            cyl(cream,x,.393,.608,.186,.054,0)
            cyl(ebony,x,.393,.637,.073,.01,0)
            for j in range(9):
                angle=tau*j/9
                rod(cream,(x+.154*cos(angle),.393+.154*sin(angle),.093),(x+.187*cos(angle),.393+.187*sin(angle),.618),.008,0,4)

def gifts():
    shell('96405d','b93765',1,'e4b3ac')
    rack(-.041,2.524,4.611,.42,4,.512,.42,ivory,4)
    for i in range(4):
        for j in range(4):packages(-1.758+j*1.147,2.516,.465+i*.512,1.023,3,.377,.299)
    for a in [-1,1]:
        table(a*1.372,.516,1.978,.837,.704,cream)
        for i in range(5):
            for k in range(3 if i%2 else 2):
                x=a*1.372+(i-2)*.372;y=.426;z=.93+.272*k
                box(pick(palette),x,y,z,.334,.332,.26,0,.006)
                box(brass,x,y,z,.067,.338,.265,1)
                box(brass,x,y,z,.338,.337,.034,1)
        for j in range(3):
            x=a*1.331+.374*(j-1)
            garland(x,.014,2.588,.611,[gold,wine,ivory],7)

def juice():
    shell('47772b',amber,3,'dfbe7b')
    panel(.196,.475,3.259,.782,c='d58728')
    for k in range(3):
        x=.991-.554*k
        lathe(iron,x,.409,.899,[(0,.142),(.204,.096)],1,10)
        lathe('c5eeea',x,.409,1.106,[(0,.087),(.366,.148)],2,10)
        lathe([gold,'e35521','92ad3f'][k],x,.409,1.116,[(0,.08),(.226,.115)],0,10)
        cyl(iron,x,.409,1.495,.143,.045,0,12)
        box(ebony,x,.294,1.016,.109,.057,.042)
    for x in [-2.008,2.218]:
        for k in range(5):
            z=.14+k*.296
            tray(x,.419,z,.683,.627,blue if k%2 else green)
            for j in range(9):egg(gold if k%2 else lime,x+(j%3-1)*.177,.404+(j//3-1)*.164,z+.123,.087,.089,.113,0,5)
    for k in range(4):
        x=-1.822+k*1.142
        for i in range(4):
            egg(green if i%2 else lime,x+.081*i,-.097,2.173+sin(i)*.108,.101,.091,.176,0,7,(0,-.318,0))
            rod(wood,(x+.081*i-.07,-.097,2.303+sin(i)*.108),(x,-.096,2.613),.01)
    for i in range(3):stool(-.871+i*.878,-.359,'426f3c',0)
    rack(0,2.515,4.659,.531,3,.615,.467,wood,3)
    for i in range(3):
        for j in range(3):packages(-1.55+j*1.55,2.477,.549+i*.615,1.395,5,.454,.251,[red,green,amber])

def suitcase(x,y,z,c,h=.691):
    box(c,x,y,z+.5*h,.486,.299,h,0,.053)
    for i in range(5):box(c,x+(i-2)*.075,y-.156,z+.481*h,.032,.027,h*.624,0,.009)
    for a in [-1,1]:
        cyl(iron,x+a*.163,y,z-.043,.048,.101,0,7,(P,0,0))
        rod(silver,(x+a*.089,y,z+h),(x+a*.089,y,z+h+.062),.018)
    box(iron,x,y,z+h+.063,.214,.054,.05,0,.011)

def luggage():
    shell('2b374b',blue,1,'c5bcb3')
    rack(0,2.415,4.624,.315,2,1.023,.548,iron,2)
    for i in range(2):
        for j in range(8):suitcase(-2.016+j*.578,2.352,.42+i*1.023,pick([wine,blue,teal,iron,'aa6237']))
    for a in [-1,1]:
        for i in range(3):suitcase(1.524*a+(i-1)*.596,.148,.17,pick([blue,wine,red,silver]),u(.616,.829))
        table(1.524*a,.911,1.935,.632,.971)
        for i in range(3):suitcase(1.524*a+(i-1)*.596,.894,1.146,pick([teal,wine,iron]),.556)

def laundry():
    shell('317c90','467c7e',0,'ccdadb')
    shutter(-2.005,1.127,'799198',1.5)
    for j in range(2):
        for i in range(4):
            x=-1.779+1.17*i;z=.64+1.143*j
            box(white,x,2.159,z,1.131,1.102,1.102,0,.023)
            cyl(silver,x,1.574,z-.065,.423,.128,1,17,(P,0,0))
            cyl('23333f',x,1.492,z-.065,.344,.051,1,17,(P,0,0))
            box(iron,x,1.594,z+.427,.648,.046,.128)
            for k in range(4):box(teal,x-.194+.134*k,1.56,z+.432,.076,.039,.052)
    panel(.511,.497,2.41,.78,c=teal)
    textile(.18,.467,.901,.694,.453,6)
    textile(1.068,.467,.901,.718,.486,4)
    for j in range(4):cloth(-1.091+j*.253,.385,.251,.894,pick([blue,ivory,white]))
    rod(steel,(-1.368,.341,2.479),(.015,.341,2.479),.018)

def clockface(x,y,z,r,shade):
    cyl(shade,x,y,z,r,.093,1,20,(P,0,0))
    cyl(ivory,x,y-.056,z,r*.889,.024,0,20,(P,0,0))
    for i in range(12):
        a=tau*i/12
        box(iron,x+r*.749*sin(a),y-.076,z+r*.749*cos(a),.019,.015,r*.134,0,0,(0,a,0))
    for j in range(2):
        a=u(0,tau)
        rod(iron,(x,y-.094,z),(x+r*(.418+.23*j)*cos(a),y-.094,z+r*(.418+.23*j)*sin(a)),.011)

def clock():
    shell('6d3828','7e3828',0,'a97d4f')
    arcade('512e23')
    for i in range(3):
        for j in range(6):clockface(-1.945+.778*j,2.718,.583+i*.779,.325,[iron,blue,red,brass][(i+j)%4])
    for a in [-1,1]:
        x=1.713*a
        box(wood,x,.476,1.18,1.016,.464,2.167,0,.027)
        clockface(x,.204,1.796,.417,brass)
        box(iron,x,.215,.817,.756,.086,.981)
        rod(brass,(x,.098,1.324),(x,.098,.663),.017)
        cyl(brass,x,.084,.652,.133,.041,1,15,(P,0,0))
        box('d8ece9',x,.056,.843,.74,.018,.953,2)
    panel(0,.488,1.391,.789,c=wood)

def sofa(x,y,c):
    box(wood,x,y,.284,1.988,.769,.264,0,.026)
    for a in [-1,1]:
        box(c,x+a*.446,y-.045,.499,.862,.595,.176,0,.043)
        box(c,x+a*.445,y+.308,.766,.866,.228,.749,0,.062,(-.133,0,0))
        box(c,x+a*.95,y,.537,.15,.836,.576,0,.041)
        for b in [-1,1]:cyl(wood,x+a*.824,y+b*.317,.124,.042,.138,0,7)
    box(gold,x-.599,y,.813,.45,.174,.453,0,.048,(-.31,.328,.251))

def furniture():
    shell('50341f','624325',0,'d1b492')
    for x in [-1.474,1.474]:
        box(wood,x,2.439,1.237,1.763,.716,2.32,0,.018)
        mirror(x,2.043,1.314,.685,1.879)
        for a in [-1,1]:
            box('b58455',x+a*.612,2.039,1.247,.378,.066,2.179,0,.012)
            box(brass,x+a*.471,1.994,1.214,.027,.051,.294,1)
    sofa(-1.173,.523,teal);sofa(1.174,.877,wine)
    table(.026,-.389,1.383,.626,.347,wood,.012)

def lighting():
    shell('2b373f',gold,0,'615036')
    glazing(-1.627,1.721,brass);glazing(1.627,1.721,brass)
    for j in range(3):
        for i in range(6):
            x=-2.04+i*.828;y=.363+j*.886;z=2.105-.335*j+u(-.221,.177)
            rod(iron,(x,y,z),(x,y,3.066),.009)
            if (i+j)%2:
                lathe(brass,x,y,z,[(0,.273),(.193,.091),(.253,.047)],1,12)
                egg(ivory,x,y,z-.013,.09,.085,.109,3)
            else:
                egg(ivory,x,y,z,.146,.145,.231,3)
                for a in [-.186,.186]:cyl(brass,x,y,z+a,.116,.051,1,11)
    for i in range(5):
        x=-1.981+i*.98
        cyl(steel,x,.969,.114,.201,.071,1,13)
        cyl(brass,x,.969,.526,.023,.829,1)
        lathe(cream,x,.969,.861,[(0,.256),(.313,.181)],0,11)
        egg(ivory,x,.969,.889,.077,.071,.098,3)
