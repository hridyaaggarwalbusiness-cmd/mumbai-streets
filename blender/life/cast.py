# blender -b -t 2 -P blender/life/cast.py -- [name ...]
# Measurements in cm. The artist inputs are stature, build, skin, top, bottom,
# hair, wardrobe, facial breadth and signature details, in reference folder order.
import bpy, sys, os
from math import sin, cos, pi, exp
from collections import defaultdict
cast = """
Bhide 169 1.03 bd805d a22038 fdeed8 recede kurta 1.01 spectacles,tilak
Abdul 171 .98 ad7051 f58138 444e68 cap shirt .96 print
Anjali 166 .86 e2a47e 128eb3 243a71 bun tunic .91 bindi
Babita 169 .91 f0b693 0f969d 2c3d5d waves blouse .94 studs
Champaklal 164 .84 be835e ffb572 fff4d8 gandhi kurta .92 spectacles,grey
Daya 161 .92 d79260 239756 bc173f bun sari .94 bindi,print
Gogi 129 .78 c38059 f9d343 325998 patka child .98 stripe
Goli 139 1.18 bc7853 ec3044 334465 bowl child 1.14 print
Hathi 180 1.63 bf825c f8d82d 392939 bowl shirt 1.21 braces
Jethalal 170 1.17 c98758 168acf 233343 part shirt 1.08 tash,stripe
Komal 164 1.39 cf916b f6992b b52348 fringe tunic 1.12 bindi,print
Iyer 174 1.04 895139 dc423f 342e38 curl shirt 1.02 specs,vibhuti
Madhavi 160 1.00 cf8964 b52b5c 135044 bun sari .98 bindi
Pinku 142 .82 ab6849 b33244 203657 part child .94 tie
Popatlal 174 .82 c48861 9eb841 343044 part shirt .94 tash,specs,vest
Roshan 164 .99 d79878 d3253f 313448 waves tunic .96 studs
Sodhi 184 1.21 af704c e34824 203953 pagri shirt 1.04 beard,print
Sonu 137 .74 cd865c 139960 3d2849 tails child .93 studs
Taarak 176 1.05 c98a5f b71e3c 343549 part shirt .98 tash,polo
Tapu 138 .79 d49262 f8c839 459fcf mop child .96 hood
Farah 165 .96 b88062 7255af e8cab5 waves tunic 1.05 print
Vivek 183 .94 a36944 4e8b5c 322939 curl shirt .98 specs
Lata 158 1.1 c78d69 843896 ffb644 bun sari .98 bindi,grey
Dev 178 1.16 a46841 367990 43415a recede shirt 1.1 beard
Renu 168 .87 d79673 d36a3b 66293d fringe tunic .9 stripe
Salim 171 1.04 965c45 e9e1d2 4e5559 cap kurta 1.04 tash,grey
Nisha 162 1.01 b06841 168d86 b54134 bun sari .94 bindi,print
Ravi 170 .99 bf7f54 853655 314044 mop shirt 1.08 polo
Mira 172 .9 e3a47e 863f87 503f55 waves blouse 1.01 specs
Vinod 164 1.15 b57b5a c26930 f2ebd9 recede kurta .94 tash
"""
def shade(col,f):
    return tuple(((int(col[i:i+2],16)/255)**2.2)*f for i in (0,2,4))+(1,)
def create(row):
    name,h,w,skin,top,lower,hair,style,breadth,tags=row.split()
    h,w,breadth=float(h),float(w),float(breadth)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    child=style=='child'
    girl=style in ('tunic','sari','blouse') or name=='Sonu'
    sari=style=='sari'
    long=style in ('kurta','tunic')
    black='211823' if 'grey' not in tags else '86807c'
    trim='ffc24d'; ivory='fff4d7'; shoe='372733'
    V,F,C,U=[],[],[],[]
    weights=defaultdict(list)
    bones={}
    def bone(k,parent,x,y,z=0): bones[k]=(parent,(x/100,-z/100,y/100))
    def loft(b,col,rings,n=12,tex=0,warp=None):
        base=len(V)
        for j,r in enumerate(rings):
            y,rx,rz,x,z=r
            for i in range(n+1):
                a=2*pi*(i/n-.5)
                u,v=x+rx*sin(a),z+rz*cos(a)
                light=.94+.06*cos(a)
                if warp:u,y1,v,light=warp(u,y,v,a,light)
                else:y1=y
                weights[b].append(len(V))
                V.append((u/100,-v/100,y1/100))
                C.append(shade(col,light))
                U.append((i/n*.98+.01, (tex+.04+.92*j/(len(rings)-1))/4))
                if i and j:
                    k=len(V)-1
                    F.append((k-n-2,k-n-1,k,k-1))
        F.append(tuple(base+i for i in reversed(range(n))))
        F.append(tuple(len(V)-1-n+i for i in range(n)))
    def ball(b,col,x,y,z,a,d,c,n=9,m=6,warp=None):
        loft(b,col,[(y+d*sin(t),a*cos(t),c*cos(t),x,z) for t in [(j/m-.5)*3.08 for j in range(m+1)]],n,warp=warp)
    def line(b,col,p,q,r,n=6):
        from mathutils import Vector
        a,c=Vector(p),Vector(q)
        normal=(c-a).normalized()
        side=normal.orthogonal().normalized()
        up=normal.cross(side)
        start=len(V)
        for end in [a,c]:
            for i in range(n):
                t=i*2*pi/n
                x,y,z=end+r*(cos(t)*side+sin(t)*up)
                weights[b].append(len(V));V.append((x/100,-z/100,y/100))
                C.append(shade(col,1));U.append((.5,.1))
        for i in range(n):
            j=(i+1)%n; F.append(tuple(start+k for k in [i,j,j+n,i+n]))
    def strip(b,col,points,r):
        for p,q in zip(points,points[1:]):line(b,col,p,q,r)
    leg=h*(.484 if child else .508); chest=h-29; neck=h-22
    bone('hips',None,0,leg);bone('spine','hips',0,leg+5);bone('head','spine',0,neck)
    waist=15*w; depth=11*w; arm=17*w+(0 if girl else 1.7); size=10 if child else 11
    if w>1.28: depth*=1.16
    texture=2 if 'print' in tags else 3 if 'stripe' in tags else 1
    def fabric(x,y,z,a,f):
        wave=sin(14*a+.09*y)+.3*sin(.83*y+7*a)
        return x+.28*wave,y,z+.26*wave,f*(.94+.06*wave)
    def torso(b,col,rows,tex=1):
        loft(b,col,[(y,rx,rz,0,z) for y,rx,rz,z in rows],24,tex,fabric)
    bottom=leg-17 if long else leg-4 if child or girl else leg+2
    torso('hips',lower,[(leg-7,waist*.87,depth*.88,0),(leg,waist,depth,0),(leg+6,waist*.89,depth*.87,0)])
    if sari:
        torso('hips',top,[(8,20*w,16,0),(14,20*w,16,0),(leg*.5,18*w,14,0),(leg,waist*1.13,depth+2,0),(leg+10,waist,depth+1,0)],texture)
        torso('hips',trim,[(9,20*w+.3,16.4,0),(12,20*w+.3,16.4,0)])
    color=lower if sari else top
    stomach=depth*(1.22 if w>1.1 else 1.05)
    torso('spine',color,[(bottom,waist*1.19,depth+1.9,0),(leg+10,waist*(.99 if girl else 1.06),depth+1,0),((chest+leg)/2,waist*(.95 if girl else 1.11),stomach,1),(chest-10,arm,depth+1,1),(chest-4,arm*1.07,depth,0),(chest+2,arm*.9,depth*.78,0),(chest+5,6,6,0)],texture)
    loft('spine',skin,[(chest+3,5.7,5.8,0,0),(neck+5,5.2,5.2,0,0)])
    if not girl:
        loft('spine',lower if 'hood' in tags else top,[(chest+2,8,8,0,0),(chest+7,6.2,6.5,0,0)],16,1)
        if style=='shirt':
            for s in (-1,1):
                strip('spine',top,[(s*6,chest+4,4.5),(s*6.8,chest-3,depth-.36),(s*2.1,chest+1,8.1)],1.64)
        if not child or 'tie' in tags:
            for j in range(5):
                t=(j+1)/6
                ball('spine',ivory,0,chest-t*30,depth+2.2+.9*t,.44,.44,.45,6,4)
        if 'tie' in tags:line('spine',lower,(0,chest+3,9),(0,chest-24,depth+3),2)
        if 'polo' in tags:
            for j,c in enumerate([ivory,'263351']):
                y=chest-8-6*j
                torso('spine',c,[(y-5,arm*1.03,depth+1.9,1),(y,arm*1.06,depth+1.8,1)])
    if sari:
        def drape(x,y,z,a,f):return x,y+x*.86,z,f
        for offset,c in [(0,top),(7,trim),(-7,trim)]:
            loft('spine',c,[(chest-17+offset+j,arm*1.05,depth+3.5,1,1) for j in ([-7,0,7] if not offset else [-.8,.8])],32,texture,drape)
    for side,s in [('L',1),('R',-1)]:
        x=s*waist*.54; knee=leg*.52
        thigh='thigh'+side; shin='shin'+side; foot='foot'+side
        bone(thigh,'hips',x,leg);bone(shin,thigh,x,knee);bone(foot,shin,x,7)
        def limb(b,col,x,rows,tex=1):loft(b,col,[(y,r,r*1.07,x,z) for y,r,z in rows],12,tex)
        if not sari:
            limb(thigh,lower,x,[(knee-2,5.9*w,0),(knee+3,6.2*w,0),(leg-12,7.9*w,0),(leg+3,7.3*w,0)])
            limb(shin,lower,x,[(6,5.6*w,0),(10,5.8*w,0),(14,5.4*w,0),(knee*.66,6.15*w,-1),(knee+3,5.85*w,0)])
        loft(foot,shoe,[(0,5,11,x,4),(2,5.6,11.8,x,4),(5,5.5,11,x,4),(9,4.7,6,x,0)])
        loft(foot,'dad1bc' if child else '221a22',[(.1,5.5,11.7,x,4),(1.6,5.8,12,x,4)])
        upper='arm'+side; fore='elbow'+side
        ax=s*(arm+1.55); elbow=chest-h*.164; wrist=elbow-h*.148
        bone(upper,'spine',ax,chest-2);bone(fore,upper,ax,elbow)
        limb(upper,color,ax,[(elbow+3,5*w,0),(elbow+7,5.4*w,0),(chest-6,6.35*w,0),(chest-1,5.75*w,0),(chest+1,4.35*w,0),(chest+2.4,1.85*w,0)],texture)
        limb(upper,skin if not long else color,ax,[(elbow-2,3.8*w,0),(elbow+6,4.2*w,0)])
        limb(fore,skin if not long else color,ax,[(wrist,2.8*w,1),(elbow-7,4*w,0),(elbow+2,3.85*w,0)])
        hand='hand'+side
        bone(hand,fore,ax,wrist,1)
        ball(hand,skin,ax,wrist-3,1,2.37*w,5.4*w,3.65*w)
        for j,length in enumerate((2.55,3.26,3.62,3.15)):
            ball(hand,skin,ax-s,wrist-(5.9+length)*w,1+(j-1.5)*1.52*w,1.02*w,length*w,.79*w,6,4)
        ball(hand,skin,ax-s*1.6,wrist-4,4,1.3,3.5,1.6)
        if girl or name in ['Bhide','Sodhi']:
            limb(fore,trim if girl else '535054',ax,[(wrist+1,3.35*w,1),(wrist+3,3.45*w,1)])
        if 'braces' in tags or 'vest' in tags:
            strip('spine',lower,[(s*arm*.6,chest+3,6),(s*arm*.61,chest-8,depth+1),(s*arm*.52,leg+7,depth+1)],1.5 if 'braces' in tags else 4)
    # Sculpt the jaw, cheek planes and eye sockets on a single continuous shell.
    width=8.35*breadth
    H=h-size
    jaw=.74 if girl else min(.91,.74+.38*(w-.8))
    # Nose projection, alar width, brow arch and half mouth width.
    nose,flare,arch,mouth={
        'Bhide':(1.13,.96,.22,2.45),'Jethalal':(1.03,1.18,.08,2.82),
        'Hathi':(1.04,1.23,.16,2.96),'Popatlal':(1.21,.86,.38,2.28),
        'Daya':(.94,.91,.46,2.74),'Taarak':(1.14,1.02,.28,2.69),
        'Champaklal':(1.17,1.03,-.09,2.36),'Iyer':(1.02,1.14,.11,2.47),
        'Abdul':(1.13,.92,.31,2.48),'Sodhi':(1.08,1.06,.24,2.8),
    }.get(name,(.79 if child else .96,breadth*.94,.32 if girl else .15,2.52*breadth))
    def sculpt(x,y,z,a,f):
        def bump(u,v,r):return exp(-((abs(x)-u)**2+(y-H-v)**2)/r)
        eye=bump(3.4,.3,3.8); cheek=bump(4,-2.2,7); brow=bump(3.5,2,4)
        if z>3:
            z+=.65*cheek+.45*brow-.68*eye+.38*bump(0,-5,7)
            # Subtle nasolabial folds, philtrum and chin pad.
            fold=bump(1.72-(y-H+3)*.5,-4.45,1.45)
            z+=.32*bump(0,-7.6,5)-.19*fold-.11*bump(0,-4,.38)
            f-=fold*(.027 if child else .1)
            f+=.045*cheek-.16*eye-.06*bump(0,-3,8)
        return x,y,z,f
    loft('head',skin,[(H+t*size/11,a*width,d,0,z) for t,a,d,z in [
       (-10,.3,3.8,4),(-9,jaw*.65,6.3,2.6),(-7,jaw,7.55,1.65),(-5,(jaw+.99)*.5,8.25,1.15),
       (-3,.97,9.1,.45),(-1,1,9.36,.25),(0,.99,9.52,.2),(1,.98,9.52,.15),
       (2,.98,9.72,.1),(4,.98,9.57,0),(6,.93,9.2,-.2),(8,.77,7.9,-.3),(10,.47,5,-.4),(11,.1,1,-.4)]],32,warp=sculpt)
    loft('head',skin,[(H+j,a*flare,d*nose,0,z) for j,a,d,z in [(-3.2,1.08,1.05,10),(-2.55,1.66,1.53,10.24),(-1.8,1.18,1.69,10.32),(.7,.83,.95,9.54),(2,.8,.6,9.3)]])
    bone('blink','head',0,H+.15,9)
    bone('lip','head',0,H-5.09,9)
    lip='a64341' if girl else '8b483a'
    bone('gaze','blink',0,H+.15,9.4)
    bone('voice','head',0,H-4.94,9.68)
    ball('voice','541f23',0,H-4.94,9.68,mouth*.86,.58,.17,12)
    ball('lip',lip,0,H-5.18,9.55,mouth*.86,.39,.45,14)
    for s in [-1,1]:
        ex=s*3.36*breadth
        ball('head',skin,s*width,H-1,.1,1.26,2.47,1.7)
        ball('head','995143',s*(width+.24),H-1,1.27,.65,1.36,.6)
        ball('head','663d36',s*.93*flare,H-2.8,10.24+.98*nose,.35,.21,.26)
        ball('blink','f6e7d9',ex,H+.18,8.84,1.45,.75 if child else .56,.64,12)
        ball('gaze','452721',ex,H+.15,9.34,.68,.63,.25)
        ball('gaze','180f16',ex,H+.14,9.53,.41,.46,.14)
        ball('gaze','fffaf1',ex-.17,H+.33,9.67,.13,.12,.08,5,4)
        brow='browL' if s>0 else 'browR'
        bone(brow,'head',ex,H+1.84,9.67)
        strip(brow,black,[(s*1.64,H+1.67,9.95),(ex,H+1.97+arch,9.69),(s*4.51*breadth,H+2+arch,9.18),(s*5.63*breadth,H+1.76,8.4)],.24 if girl else .34)
        # Lid margin and tear line follow the animated blink.
        strip('blink',black,[(ex-s*1.33,H+.31,9.31),(ex,H+(.89 if child else .72),9.45),(ex+s*1.43,H+.39,8.91)],.102)
        strip('head',skin,[(ex-s*1.06,H-.32,9.3),(ex,H-.52,9.16),(ex+s*1.22,H-.18,8.9)],.16)
        if 'grey' in tags:
            for offset in (3.1,3.97):
                strip('head','af795d',[(0,H+offset,9.78),(s*2,H+offset+.08,9.54),(s*3.8,H+offset,8.84)],.067)
        strip('head',lip,[(0,H-4.76,9.77),(s*1.14,H-4.74,9.7),(s*mouth,H-4.54,9.36)],.28)
        if 'spec' in tags:
            c='8c652f' if 'specs' in tags else '302531'
            contour=[]
            for j in range(17):
                a=j*pi/8
                curve=lambda v: v if name=='Popatlal' else (1 if v>=0 else -1)*abs(v)**.58
                contour.append((ex+2.96*curve(cos(a)),H+.15+1.96*curve(sin(a)),10.38-.55*s*cos(a)))
            strip('head',c,contour,.215)
            line('head',c,(s*6.3,H+.42,9.81),(s*width,H+.5,.55),.21)
            line('head',c,(0,H+.53,10.89),(s*.77,H+.47,10.83),.21)
        if 'tash' in tags or 'beard' in tags:
            strip('head',black,[(0,H-3.58,10.1),(s*1.65,H-3.71,10.05),(s*3.41,H-4.34,9.07)],.66)
        if girl:
            ball('head',trim,s*width,H-3.55,1,.54,1,.56,8)
    if 'bindi' in tags or 'tilak' in tags:ball('head','ae1428',0,H+3.32,9.85,.41,.51 if girl else .93,.32)
    if 'vibhuti' in tags:line('head',ivory,(-1.6,H+3.4,9.9),(1.6,H+3.4,9.9),.29)
    if 'beard' in tags:ball('head',black,0,H-8,4.7,width*.95,5.74,5.61,16)
    def locks(x,y,z,a,f):return x,y+.54*sin(3*a),z,f*(.97+.08*cos(19*a))
    for s in [-1,1]:
        ball('head',black,s*(width-1.1),H+3,-1,1.72,5.5,6.55,10,8,locks)
    ball('head',black,0,H+2,-5.55,width*.98,8.54,5,16,9,locks)
    if hair=='recede':
        ball('head',black,0,H+8.2,-3,width*.97,3.45,8.18,20,8,locks)
    if hair!='recede':
        ball('head',black,0,H+7.77,-.48,width+1,4.77,10.76,22,8,locks)
        if hair in ('bowl','mop','part','fringe','curl','waves'):
            n=9 if hair=='curl' else 5
            for j in range(n):
                u=2*j/(n-1)-1
                ball('head',black,u*width*.76,H+(5.7 if hair in ('mop','bowl','fringe') else 7.47)+sin(j*2)*.78,7-u*u*2.5,width*.41,2.93,3.77,10,7,locks)
    if hair in ('waves','tails','fringe'):
        for s in [-1,1]:
            ball('head',black,s*width,H-6,-4.23,3.07,14.56,4.9,12,10,locks)
            if hair=='tails':ball('head',top,s*width,H-3.5,-4.1,3.37,1.16,5.18)
    if hair=='bun':ball('head',black,0,H+1,-10.12,6.58,5.4,5.4,12,8)
    if hair in ('gandhi','cap','pagri','patka'):
        c={'gandhi':'fffaec','cap':'324b74','pagri':'dc1649','patka':'584193'}[hair]
        hat=[(4,1.08,10.55),(6,1.16,11.46),(11,1.13,10.7),(14,.87,9),(14.56,.26,3)]
        if hair=='cap':hat=[(4,1.1,10.9),(7,1.15,11.24),(10,1.04,9.82),(12,.75,7),(13,.36,4),(13.5,.12,1)]
        loft('head',c,[(H+y,a*width,d,0,0) for y,a,d in hat],22)
        if hair=='cap':ball('head',c,0,H+4.4,10,9,.65,7,16)
        if hair=='patka':ball('head',c,0,H+14.6,4,4.4,3.95,4.13)
        if hair=='pagri':
            for j in range(5):
                def fold(x,y,z,a,f):return x,y+(-1)**j*x*.47,z,f
                ball('head',c,0,H+6+j*1.42,.24,11+j*.19,2.45,11.66,20,6,fold)
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(V,[],F);mesh.update()
    uv=mesh.uv_layers.new(name='Weave')
    for l in mesh.loops:uv.data[l.index].uv=U[l.vertex_index]
    attr=mesh.color_attributes.new(name='Color',type='BYTE_COLOR',domain='POINT')
    for i,c in enumerate(C):attr.data[i].color=c
    for p in mesh.polygons:p.use_smooth=True
    obj=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(obj)
    mat=bpy.data.materials.new('ClothAndSkin');mat.use_nodes=True
    bs=mat.node_tree.nodes.get('Principled BSDF');bs.inputs['Roughness'].default_value=.67
    mat.node_tree.links.new(mat.node_tree.nodes.new('ShaderNodeVertexColor').outputs[0],bs.inputs['Base Color'])
    mesh.materials.append(mat)
    data=bpy.data.armatures.new('Neighbour')
    rig=bpy.data.objects.new('Rig',data);bpy.context.collection.objects.link(rig)
    bpy.context.view_layer.objects.active=rig
    bpy.ops.object.mode_set(mode='EDIT')
    for k,(parent,pos) in bones.items():
        b=data.edit_bones.new(k);b.head=pos;b.tail=(pos[0],pos[1],pos[2]+.03)
        if parent:b.parent=data.edit_bones[parent]
    bpy.ops.object.mode_set(mode='OBJECT')
    for k,indices in weights.items():obj.vertex_groups.new(name=k).add(indices,1,'REPLACE')
    # Blend each side of the sari into the stride, keeping its waistband fixed.
    if sari:
        for side in ('L','R'):obj.vertex_groups.new(name='thigh'+side)
        for i in weights['hips']:
            x,_,height=V[i]
            if height>leg*.01:continue
            side='L' if x>0 else 'R'
            mix=min(.43,abs(x)*4)*min(1,(leg*.01-height)*3)
            obj.vertex_groups['hips'].add([i],1-mix,'REPLACE')
            obj.vertex_groups['thigh'+side].add([i],mix,'REPLACE')
    obj.parent=rig;obj.modifiers.new('Skin','ARMATURE').object=rig
    bpy.ops.export_scene.gltf(filepath=os.path.abspath('public/life/'+name+'.glb'),export_animations=False,export_yup=True,export_tangents=False)
names=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
for row in cast.strip().splitlines():
    if not names or row.split()[0] in names:create(row)
