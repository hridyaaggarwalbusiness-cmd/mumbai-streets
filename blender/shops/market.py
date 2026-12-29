"""Original market frontage kit. Run blender -b -t 2 -P blender/shops/market.py -- chai --render"""
import bpy,bmesh,sys,json,struct,random,math
from math import sin,cos,pi,tau
from mathutils import Vector,Euler
from pathlib import Path
HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[1]
OUT=ROOT/'public/models/shops'
OUT.mkdir(parents=True,exist_ok=True)
PROOF=ROOT.parent/'evidence/shops'
PROOF.mkdir(parents=True,exist_ok=True)
sys.path.insert(0,str(HERE))
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
bpy.context.preferences.filepaths.save_version=0

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version=0
    s=bpy.context.scene
    s.render.engine='CYCLES'
    s.cycles.samples=5
    s.cycles.max_bounces=3
    s.cycles.use_denoising=False
    s.render.resolution_percentage=100
    s.render.resolution_x=840
    s.render.resolution_y=512
    s.world=bpy.data.worlds.new('Mumbai afternoon')
    s.world.color=(.44,.55,.64)
    s.view_settings.view_transform='AgX'
    return s

def bake():
    """Bake a shared layered porous finish, then pack into the source .blend."""
    s=reset()
    bpy.ops.mesh.primitive_plane_add()
    p=bpy.context.object
    m=bpy.data.materials.new('Fading and salt deposits')
    m.use_nodes=True
    p.data.materials.append(m)
    n=m.node_tree.nodes
    link=m.node_tree.links.new
    uv=n.new('ShaderNodeTexCoord')
    mix=n.new('ShaderNodeMixRGB')
    mix.inputs[0].default_value=.5
    for i,k in enumerate((4,80)):
        noise=n.new('ShaderNodeTexNoise')
        link(uv.outputs['UV'],noise.inputs['Vector'])
        noise.inputs['Scale'].default_value=k
        noise.inputs['Detail'].default_value=6
        noise.inputs['Roughness'].default_value=.69
        link(noise.outputs[0],mix.inputs[i+1])
    ramp=n.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position=.375
    ramp.color_ramp.elements[0].color=(.21,.18,.17,1)
    ramp.color_ramp.elements[1].position=.56
    link(mix.outputs[0],ramp.inputs[0])
    emit=n.new('ShaderNodeEmission')
    link(ramp.outputs[0],emit.inputs[0])
    link(emit.outputs[0],n['Material Output'].inputs[0])
    im=bpy.data.images.new('Monsoon',256,256,alpha=False)
    dest=n.new('ShaderNodeTexImage')
    dest.image=im
    n.active=dest
    s.cycles.samples=1
    bpy.ops.object.bake(type='EMIT',margin=1)
    im.filepath_raw=str(HERE/'monsoon.jpg')
    im.file_format='JPEG'
    im.save()

def lin(c):
    return tuple(((int(c[i:i+2],16)/255+.055)/1.055)**2.4 for i in [0,2,4])

def material(name,rough,metal=0,alpha=1):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    m.use_backface_culling=name!='Glass'
    n=m.node_tree.nodes
    link=m.node_tree.links.new
    bs=n.get('Principled BSDF')
    bs.inputs['Roughness'].default_value=rough
    bs.inputs['Metallic'].default_value=metal
    bs.inputs['Alpha'].default_value=alpha
    vert=n.new('ShaderNodeVertexColor')
    vert.layer_name='Dye'
    vert.location=(-700,230)
    color=vert.outputs[0]
    if name=='Weathered':
        img=n.new('ShaderNodeTexImage')
        img.image=finish
        img.location=(-720,-80)
        mix=n.new('ShaderNodeMixRGB')
        mix.blend_type='MULTIPLY'
        mix.inputs[0].default_value=1
        mix.location=(-330,180)
        link(img.outputs[0],mix.inputs[1])
        link(color,mix.inputs[2])
        color=mix.outputs[0]
    if name=='Tube':
        bs.inputs['Emission Color'].default_value=(1,.7,.36,1)
        bs.inputs['Emission Strength'].default_value=2.8
    link(color,bs.inputs['Base Color'])
    return m

# group geometry by optical response, with paint colours in a byte attribute
def part(col,verts,faces,m=0,bevel=0):
    vs,fs,colors=parts.setdefault((m,bevel),([],[],[]))
    i=len(vs)
    vs.extend(verts)
    fs.extend(tuple(i+j for j in f) for f in faces)
    tone=lin(col)
    for x,y,z in verts:
        # indirect shadow in the recess, lower edge damp
        value=min(1.0,max(.54,1.05-.19*y))*min(1,.65+z*1.6)
        colors.append(tuple(v*value for v in tone)+(1,))

def box(col,x,y,z,w,d,h,m=0,bev=0,rot=(0,0,0)):
    mx=Euler(rot).to_matrix()
    vertices=[mx@Vector((a*w/2,b*d/2,c*h/2))+Vector((x,y,z)) for c in [-1,1] for b in [-1,1] for a in [-1,1]]
    part(col,vertices,[(2,3,1,0),(4,5,7,6),(0,1,5,4),(1,3,7,5),(3,2,6,7),(2,0,4,6)],m,bev)

def lathe(col,x,y,z,profile,m=1,n=12,rot=(0,0,0),scale=(1,1,1)):
    mx=Euler(rot).to_matrix()
    verts=[mx@Vector((r*cos(tau*i/n)*scale[0],r*sin(tau*i/n)*scale[1],h*scale[2]))+Vector((x,y,z)) for h,r in profile for i in range(n)]
    end=len(verts)
    faces=[tuple(reversed(range(n))),tuple(range(end-n,end))]
    for j in range(0,end-n,n):
        faces.extend((j+i,j+(i+1)%n,j+n+(i+1)%n,j+n+i) for i in range(n))
    part(col,verts,faces,m)

def cyl(col,x,y,z,r,h,m=1,n=12,rot=(0,0,0)):
    lathe(col,x,y,z,[(-h/2,r),(h/2,r)],m,n,rot)

def rod(col,a,b,r=.01,m=1,n=6):
    v=Vector(b)-Vector(a)
    cyl(col,*((Vector(a)+Vector(b))/2),r,v.length,m,n,v.to_track_quat('Z','Y').to_euler())

def path(col,ps,r=.01,m=1,n=6):
    for a,b in zip(ps,ps[1:]):rod(col,a,b,r,m,n)

def build():
    for (m,bevel),(vs,fs,colors) in parts.items():
        mat=mats[m]
        me=bpy.data.meshes.new(mat.name)
        me.from_pydata(vs,[],fs)
        me.materials.append(mat)
        me.update()
        ca=me.color_attributes.new(name='Dye',type='BYTE_COLOR',domain='POINT')
        for v,c in zip(ca.data,colors):v.color=c
        bm=bmesh.new()
        bm.from_mesh(me)
        if bevel:
            bmesh.ops.bevel(bm,geom=list(bm.edges),offset=bevel,segments=1,affect='EDGES',clamp_overlap=True)
        bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
        uv=bm.loops.layers.uv.new('UVMap')
        for f in bm.faces:
            axis=max(range(3),key=lambda i:abs(f.normal[i]))
            for l in f.loops:
                p=l.vert.co
                l[uv].uv=(p[(axis+1)%3]*.72,p[(axis+2)%3]*.72)
        bm.to_mesh(me)
        bm.free()
        ob=bpy.data.objects.new(mat.name,me)
        bpy.context.collection.objects.link(ob)
        ob.select_set(True)
        bpy.context.view_layer.objects.active=ob
    bpy.ops.object.join()
    bpy.context.object.name=shop
    bpy.context.object.data.name=shop
    return bpy.context.object

iron='34302b'; ebony='191b1e'; cream='f2e0b4'; steel='cfd2d0'; wood='805039'; gold='e9b950'; red='b33223'; teal='246661'; green='46813c'
palette=[red,gold,teal,'bf7a42','7c2545','38668d','d98436','5d7754','a8435c',cream]

def shell(trim,shade,style=1,wall='d7c39e'):
    box('aba298',0,1.41,.04,5.6,3.18,.08)
    box(wall,0,2.94,1.6,5.55,.12,3.1)
    box('a79277',0,1.5,3.09,5.6,3,.12)
    for a in [-1,1]:
        box(wall,a*2.72,1.49,1.57,.16,2.99,3.14)
        box(trim,a*2.7,.02,1.34,.19,.19,2.66,0,.009)
        box(steel,a*2.59,-.03,1.34,.038,.055,2.63,1)
        box(iron,a*2.7,-.08,.24,.2,.03,.32)
    box(trim,0,-.002,2.9,5.6,.14,.5,0,.009)
    box(iron,0,.05,2.595,5.24,.15,.12,1)
    for x in [-1.38,1.38]:
        box(iron,x,.91,2.72,1.23,.12,.07,1)
        box(cream,x,.91,2.664,1.2,.077,.053,3)
        for a in [-.52,.52]:rod(iron,(x+a,.91,2.76),(x+a,.91,3.06))
    if not style:return
    run=(.77,1.06,.89,1.16)[style%4]
    drop=(.21,.32,.24,.38)[style%4]
    width=5.36
    n=18 if style%2 else 12
    for j in range(n):
        x=width*((j+.5)/n-.5)
        col=shade if j%2 or style%3==0 else cream
        deep=drop+.04*cos(x)
        # sewn sloping canvas with individually draped hem
        box(col,x,-run/2-.04,2.606-deep/2,width/n,(run*run+deep*deep)**.5,.019,0,0,(math.atan(deep/run),0,0))
        box(col,x,-run-.04,2.552-deep,width/n,.02,.128)
        box(cream,x,-run-.054,2.506-deep,width/n,.01,.011)
    rod(iron,(-2.7,-run,2.56-drop),(2.7,-run,2.56-drop),.019)
    for a in (-2.55,2.55):
        rod(iron,(a,-run,2.56-drop),(a,0,1.87),.014)

def table(x,y,w,d,h=.82,col=wood,z=.08):
    box(col,x,y,z+h-.025,w,d,.05,0,.009)
    for a in [-1,1]:
        for b in [-1,1]:box(col,x+a*(w*.5-.055),y+b*(d*.5-.055),z+h*.5-.025,.06,.06,h-.05)
    box(col,x,y-d*.5+.075,z+h-.1,w-.08,.045,.114)

def stool(x,y,col,z=.08):
    lathe(col,x,y,z,[(.398,.173),(.457,.168),(.466,.15)],0)
    for i in range(4):
        a=(i+.5)*pi/2
        rod(col,(x+.2*cos(a),y+.2*sin(a),z),(x+.136*cos(a),y+.136*sin(a),z+.409),.031,0,5)
    cyl(col,x,y,z+.406,.156,.045,0)

def pot(x,y,z,r=.153,h=.174):
    lathe(steel,x,y,z,[(0,r*.84),(.021,r),(h-.018,r),(h-.01,r+.014),(h,r+.012),(h,r-.012),(h-.03,r-.014)],1,16)
    cyl('bd7548',x,y,z+h-.011,r-.011,.012,0,16)
    for a in [-1,1]:
        box(ebony,x+a*(r+.036),y,z+h-.054,.102,.069,.028,0,.006)

def chai():
    shell(teal,'b34d26')
    table(0,.264,3.67,.73,.875)
    for i in range(32):
        box(random.choice([teal,'336964','285b56','497770']),-1.76+i*.113,-.1,.48,.109,.053,.757)
    for h in [.154,.818]:box(wood,0,-.136,h,3.69,.043,.055)
    for x in [-1.77,1.77,0]:
        box('b38b59',x,-.153,.48,.045,.029,.717)
    box(steel,0,.25,.97,3.72,.805,.035,1,.006)
    box(steel,1.018,.25,1.046,.99,.51,.12,1,.012)
    for x in [.7,1.301]:
        cyl(iron,x,.25,1.119,.134,.03)
        cyl('5689d5',x,.25,1.14,.094,.02)
        cyl(ebony,x,-.03,1.042,.033,.053,0,10,(pi/2,0,0))
    pot(.7,.25,1.151)
    rod(wood,(.65,.285,1.31),(.55,.35,1.584),.013)
    x,y,z=1.301,.25,1.152
    lathe(steel,x,y,z,[(0,.117),(.025,.139),(.103,.14),(.169,.1),(.188,.094),(.194,.11),(.206,.099),(.222,.061)],1,20)
    cyl(ebony,x,y,z+.239,.027,.048)
    path(iron,[(x+.125*cos(i*pi/8),y,z+.155+.188*sin(i*pi/8)) for i in range(9)],.014)
    path(steel,[(x-.1,y-.019,z+.066),(x-.177,y-.02,z+.119),(x-.203,y-.025,z+.187),(x-.246,y-.028,z+.209)],.026)
    for i in range(3):
        x=-1.55+.259*i
        h=.33+i*.04
        lathe('e3f5ef',x,.193,.99,[(0,.086),(.029,.105),(h-.061,.105),(h-.04,.084),(h,.084)],2,14)
        cyl(red,x,.193,1+h,.092,.037,0,14)
        for j in range([9,7,12][i]):cyl(['bf8744','9d5f2d','edaf54'][i],x,.193,1.016+j*.024,.079,.019,0,9)
    for i in range(9):
        x=-.655+.114*(i%3);y=.092+.12*(i//3)
        lathe('cce4db',x,y,.99,[(0,.026),(.089,.041),(.096,.042),(.097,.036),(.078,.033)],2,8)
        cyl('c17d4b',x,y,1.025,.028,.066,0,8)
    for x in [-2.2,-1.627]:
        lathe(steel,x,1.35,.08,[(0,.208),(.045,.214),(.574,.214),(.675,.133),(.733,.133),(.753,.159),(.78,.149)],1,16)
        box(iron,x,1.35,.88,.122,.054,.04)
    for x in [-1.64,-.897,1.053,1.704]:
        stool(x,-.468,red if x<1.45 else '255c9b',0)
    for i in range(4):
        box(wood,-.86,2.6,.56+i*.43,3.36,.47,.05)
        for j in range(12):
            x=-2.383+j*.276
            h=random.uniform(.16,.32)
            col=random.choice(palette)
            cyl(col,x,2.565,.59+i*.43+h*.5,.097,h,0,8)
            cyl(cream,x,2.565,.59+i*.43+h*.52,.098,.067,0,8)
            cyl(steel,x,2.565,.604+i*.43+h,.101,.029,1,8)
    for x in [-2.536,.809,-.86]:box(wood,x,2.601,1.3,.053,.474,2.415)
    box(wood,1.831,2.8,1.6,1.335,.08,1.465)
    box('24372e',1.831,2.753,1.6,1.26,.02,1.389)
    for i in range(6):
        box(cream,1.701,2.739,2.135-i*.206,.745,.011,.016)
        box(gold,2.263,2.739,2.135-i*.206,.142,.011,.037)

def studio(s,name):
    bpy.ops.object.camera_add()
    cam=bpy.context.object
    s.camera=cam
    cam.data.lens=43
    for pos,power,sz in [((-3,-4,6),650,4),((3,-2,3),220,2),((0,1,2.53),115,2)]:
        bpy.ops.object.light_add(type='AREA',location=pos)
        l=bpy.context.object
        l.data.energy=power
        l.data.size=sz
        l.rotation_euler=(Vector((0,.65,1.31))-l.location).to_track_quat('-Z','Y').to_euler()
        l.data.color=(1,.76,.52)
    for i,pos in enumerate([(-3,-7.4,2.037),(2.91,-5.2,1.66)]):
        cam.location=pos
        cam.rotation_euler=(Vector((0,.51,1.49))-cam.location).to_track_quat('-Z','Y').to_euler()
        s.render.filepath=str(PROOF/f'{name}-{i}.png')
        bpy.ops.render.render(write_still=True)

from pack import pack

def export(s,name):
    obj=build()
    dest=OUT/f'{name}.glb'
    bpy.ops.wm.save_as_mainfile(filepath=str(HERE/f'{name}.blend'),compress=True)
    bpy.ops.export_scene.gltf(filepath=str(dest),export_format='GLB',use_selection=True,
        export_vertex_color='ACTIVE',export_image_format='JPEG',export_jpeg_quality=78,
        export_animations=False,export_yup=True,export_copyright='Gulmohar Gully | Original')
    raw=dest.read_bytes()
    size=struct.unpack_from('<I',raw,12)[0]
    doc=json.loads(raw[20:20+size])
    for mat in doc['materials']:
        if mat['name']=='Glass':mat['alphaMode']='BLEND'
    dest.write_bytes(pack(raw,doc,20+size))
    if '--render' in args:studio(s,name)
    reset()
    bpy.ops.import_scene.gltf(filepath=str(dest))
    meshes=[o for o in bpy.context.scene.objects if o.type=='MESH']
    assert meshes and all(o.data.uv_layers and o.data.color_attributes for o in meshes)
    assert doc.get('images') and any('baseColorTexture' in m['pbrMetallicRoughness'] for m in doc['materials'])
    tris=sum(len(o.data.loop_triangles) for o in meshes)
    print('SHOP VERIFIED',name,tris,dest.stat().st_size,flush=True)

if not (HERE/'monsoon.jpg').exists() or '--bake' in args:bake()
if (HERE/'trades.py').exists():exec((HERE/'trades.py').read_text())
for shop in [x for x in args if not x.startswith('-')] or ['chai']:
    s=reset()
    if shop!="chai":
        s.cycles.samples=3
        s.render.resolution_percentage=62
    random.seed(shop)
    finish=bpy.data.images.load(str(HERE/'monsoon.jpg'))
    finish.pack()
    parts={}
    mats=[material('Weathered',.81),material('Alloy',.31,.59),material('Glass',.18,.14,.3),material('Tube',.42)]
    globals()[shop]()
    export(s,shop)
