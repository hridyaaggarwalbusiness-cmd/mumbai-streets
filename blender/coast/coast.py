"""Blender 4.3.2. Generate, inspect, export and round-trip street coastal materials.
blender -b --factory-startup -t 1 --python blender/coast/coast.py -- [render_directory]
"""
import bpy, bmesh, json, math, random, sys
from pathlib import Path
from mathutils import Vector, Matrix
from math import cos, sin, tau
src = Path(__file__).resolve().parent
prod = src.parents[1] / "public/models/coast"
out = Path(sys.argv[sys.argv.index('--') + 1]).resolve() if '--' in sys.argv else src.parents[1] / "test-output/coast"
out.mkdir(parents=True,exist_ok=True)
prod.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=4
scene.cycles.use_denoising=False
scene.render.resolution_x=980
scene.render.resolution_y=525
scene.render.resolution_percentage=100
scene.render.threads_mode='FIXED'
scene.render.threads=1
scene.world=bpy.data.worlds.new('Overcast')
scene.world.color=(.53,.64,.73)
rng=random.Random(8454)
def rgb(hexvalue):
    return tuple((int(hexvalue[i:i+2],16)/255.)**2.2 for i in [0,2,4])+(1.0,)
def common():
    # Tileable ambient grime shared across the coastal materials.
    image=bpy.data.images.new("Rain streaks",width=128,height=128)
    texels=[]
    for y in range(128):
        for x in range(128):
            stain=.98-.055*rng.random()-.031*sin(x/128*12*tau)**2-.18*(sin(x/128*41*tau)**24)*(.5+.5*cos(y/128*2*tau))
            texels.extend([stain,stain*.992,stain*.976,1])
    image.pixels[:]=texels
    image.pack()
    m=bpy.data.materials.new('Salt patina and rough coastal surfaces')
    m.use_nodes=True
    nodes=m.node_tree.nodes
    link=m.node_tree.links.new
    p=nodes.get('Principled BSDF')
    p.inputs['Roughness'].default_value=.71
    p.inputs['Metallic'].default_value=.075
    color=nodes.new('ShaderNodeVertexColor')
    color.layer_name='Finish'
    tex=nodes.new("ShaderNodeTexImage")
    tex.image=image
    mix=nodes.new('ShaderNodeMixRGB')
    mix.blend_type='MULTIPLY'
    mix.inputs[0].default_value=1
    color.location=(-680,180)
    tex.location=(-730,-80)
    mix.location=(-330,120)
    link(tex.outputs[0],mix.inputs[1])
    link(color.outputs[0],mix.inputs[2])
    link(mix.outputs[0],p.inputs['Base Color'])
    return m
finish=common()

class Build:
    def __init__(self,name):
        self.name=name
        self.faces=[]
        self.verts=[]
        self.colors=[]
    def section(self,rings,color):
        n=len(rings[0])
        k=len(self.verts)
        self.faces.append(tuple(range(k+n-1,k-1,-1)))
        for i,ring in enumerate(rings):
            if i:
                for j in range(n):self.faces.append((k-n+j,k-n+(j+1)%n,k+(j+1)%n,k+j))
            self.verts.extend(ring)
            self.colors.extend([rgb(color)]*n)
            k+=n
        self.faces.append(tuple(range(k-n,k)))
    def shaft(self,x,y,profile,c,n=8):
        self.section([[(x+r*cos(i*tau/n),y+r*sin(i*tau/n),z) for i in range(n)]for z,r in profile],c)
    def strut(self,a,b,r,c,n=6):
        v=Vector(b)-Vector(a)
        m=v.to_track_quat('Z','Y').to_matrix()
        self.section([[Vector(p)+m@Vector((r*cos(i*tau/n),r*sin(i*tau/n),0))for i in range(n)] for p in (a,b)],c)
    def box(self,x,y,z,width,depth,h,c,ch=.0):
        a=width/2
        b=depth/2
        corners=[(-a,-b),(a,-b),(a,b),(-a,b)]
        if ch:
            d=min(a*.64,b*.64,ch)
            corners=[(-a+d,-b),(a-d,-b),(a,-b+d),(a,b-d),(a-d,b),(-a+d,b),(-a,b-d),(-a,-b+d)]
        self.section([[(x+u,y+v,w)for u,v in corners]for w in (z-h/2,z+h/2)],c)
    def create(self,x):
        mesh=bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.verts,[],self.faces)
        mesh.update()
        bm=bmesh.new()
        bm.from_mesh(mesh)
        bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
        bm.to_mesh(mesh)
        bm.free()
        uv=mesh.uv_layers.new(name="Planar projection")
        color=mesh.color_attributes.new(name='Finish',type='BYTE_COLOR',domain='POINT')
        for i,c in enumerate(self.colors):color.data[i].color=c
        for face in mesh.polygons:
            axis=max(range(3),key=lambda i:abs(face.normal[i]))
            for idx in face.loop_indices:
                p=mesh.vertices[mesh.loops[idx].vertex_index].co
                uv.data[idx].uv=(p[1 if axis==0 else 0]/2.35, p[1 if axis==2 else 2]/2.35)
        mesh.materials.append(finish)
        ob=bpy.data.objects.new(self.name,mesh)
        bpy.context.collection.objects.link(ob)
        ob.location.x=x
        ob['origin']='centre of foot'
        return ob

# Low-overdraw broadleaf clumps and coconut fronds. Each frond has folded
# leaflets with broken tips to catch light at different angles in the wind.
pieces=[]
def lump(g,p,r,c,n=6,noise=.12):
    x,y,z=p;rx,ry,rz=r
    rings=[]
    for level,k in [(-.94,.29),(-.3,.92),(.44,.90),(.93,.39)]:
        ring=[]
        for i in range(n):
            a=i*tau/n+.38*level
            q=rng.uniform(1-noise,1+noise)
            ring.append((x+rx*k*cos(a)*q,y+ry*k*sin(a)*q,z+rz*(level+.16*(rng.random()-.5))))
        rings.append(ring)
    g.section(rings,c)
def palm(k):
    a=Build('coconut'+str(k))
    h=[9,6,12][k];lean=[1.2,-.74,1.56][k]
    rings=[]
    for j in range(14):
        f=j/13
        rad=(.175-.065*f)*(.87 if j in (1,3,7,10) else 1.04)+(j==0)*.13
        rings.append([(lean*sin(f*1.89)+rad*cos(i*tau/7),rad*sin(i*tau/7),h*f) for i in range(7)])
    a.section(rings,'8d7155')
    centre=Vector((lean*sin(1.89),0,h))
    for j in range([16,14,17][k]):
        angle=j*2.399
        out=Vector((cos(angle),sin(angle),0));right=Vector((-out.y,out.x,0))
        tilt=j/16
        extent=(3.55-.98*tilt)*rng.uniform(.91,1.07)
        rise=1.15+tilt*3.0
        colors=['6f873a','809840','5f7d34','879f49','567435','a1af52'] if j>1 else ['a68b50','888144']
        def mid(t):return centre+out*(extent*t)+Vector((0,0,rise*t-2.75*t*t))
        for n in range(5):
            a.strut(mid(n/5),mid((n+1)/5),.024,'9a994d',3)
        col=rng.choice(colors)
        for sign in (-1,1):
            for l in range(9):
                t=(l+1)/10
                width=(.20+.38*sin(m.pi*t))*rng.uniform(.68,1.19)
                tip=mid(t)+right*(sign*width)+out*(.28+.31*t)-Vector((0,0,.1+.51*width))
                points=[mid(t-.08),mid(t+.034),tip+out*(.09 if t<.87 else .035),tip-out*.051]
                # folded blade has a bottom and top face with opposing normals
                a.section([points,[v+Vector((0,0,.003))for v in points]],rng.choice(colors) if l%3==0 else col)
    for j in range(6):
        lump(a,centre+Vector((cos(j)*.25,sin(j)*.25,-.21-.24*(j%2))),(.16,.15,.21),'a29547',5)
    return a
m=math
for k in range(3):pieces.append(palm(k).create(-31+k*7))
def tree(k):
    a=Build(['mangrove','banyan','neem','gulmohar','shrub','rainTree','grove'][k])
    h=[3.3,8,7.4,7,1.25,10,5.6][k]
    choice=[['547d34','3c6b30','638130','466934'],['3e6a27','587337','567b39','728541'],['638734','769447','64843a','8b983e'],['587537','799042','5c7735','548339'],['96a454','7e9d3a','849847','799c45'],['347042','50783d','648239','739537'],['587e39','639137','6b8d42','517638']][k]
    spread=h*[.59,.72,.41,.68,.85,.51,.57][k]
    if k!=4:
        a.shaft(0,0,[(-.35,.05*h),(.31*h,.035*h),(.62*h,.011*h)],'634c37',7)
    n=7 if k!=4 else 3
    for i in range(n):
        angle=2.399*i
        o=Vector((cos(angle),sin(angle),0))
        x,y,z=o*(spread*rng.uniform(.37,.81))+Vector((0,0,h*rng.uniform(.55,.82)))
        if k!=4:
            a.strut((0,0,.32*h),(x,y,z),h*.017,'66523b',5)
        if k in (0,1):a.strut((0,0,h*.28),(.32*x,.32*y,-.21),h*.012,'66523b',4)
        size=spread*(.55 if k!=2 else .68)
        lump(a,(x,y,z),(size,size*.95,size*.74),rng.choice(choice),6,.26)
        if k!=4:
            lump(a,(x*1.2,y*1.2,z+size*.39),(size*.67,size*.72,size*.53),rng.choice(choice),5,.25)
        if k==3:
            for j in range(4):lump(a,(x+cos(i+j)*1.35,y+sin(i+j)*1.35,z+size*.62),(.95,.87,.64),rng.choice(['c74121','dc6326','b73d24','ee6e2b']),4)
    lump(a,(0,0,h*.84),(spread*.61,spread*.66,spread*.35),rng.choice(choice),6)
    if k==1:
        for i in range(13):
            angle=2.399*i
            x=cos(angle)*2.55;y=sin(angle)*2.55
            a.strut((x,y,h*.71),(x-.09,y,rng.uniform(.04,3.11)),.04,'856445',4)
    return a
for k in range(7):pieces.append(tree(k).create(-11+k*6))
# Four interlocking, tapered concrete legs.
a=Build('breaker')
for x,y,z in ((0,0,1),(0,.9428,-.3333),(.8165,-.4714,-.3333),(-.8165,-.4714,-.3333)):
    q=Vector((x,y,z));matrix=q.to_track_quat('Z','Y').to_matrix()
    a.section([[q*t+matrix@Vector((r*cos(i*tau/7),r*sin(i*tau/7),0)) for i in range(7)] for t,r in [(-.14,.42),(.85,.295),(.97,.258)]],'a49784')
pieces.append(a.create(31))
for j in range(2):
    a=Build('trawler'+str(j));navy='254864';red='ca5c30';cream='f5dc9f'
    def hull(lo,hi,scale,col):
        a.section([[(x*r,y*r,z+.43*abs(x/5.4)**3) for x,y in [(-5,-.89),(-3,-1.27),(1.6,-1.3),(4.1,-.79),(5.56,.0),(4.1,.79),(1.6,1.3),(-3,1.27),(-5,.89)]]for z,r in [(lo,scale),(hi,scale+(hi-lo)*.14)]],col)
    hull(-.62,.43,.80,navy);hull(.42,.63,.95,'12859b' if j else '288bc5');hull(.62,.69,.98,cream);hull(.68,.82,.99,red)
    a.box(-1,0,1.22,2.14,1.92,1.08,'cc8854' if j else 'd3ab74',.08)
    a.box(-1,0,2.01,2.02,1.81,.68,'395863',.04)
    for x in [-2.03,-1.42,-.84,.02]:
        for y in [-.91,.91]:a.box(x,y,2.01,.11,.085,.73,cream)
    a.box(-1,0,2.42,2.45,2.12,.18,'4aabb1' if j else '4789ac',.09)
    a.shaft(.64,0,[(.81,.055),(5.84,.036)],'8b5523')
    a.strut((.64,0,5.31),(-1.91,0,2.5),.013,'362d27',4)
    a.strut((.64,0,4.04),(4.75,0,1.17),.026,'342f26',4)
    a.strut((.64,0,4.33),(3.04,0,3.22),.041,'8e5520',6)
    a.box(.18,0,5.39,.96,.07,.64,'ed7c23')
    for side in [-1,1]:
        for n in range(7):
            x=n*1.35-4.45
            a.strut((x,side*1.13,.83),(x,side*1.13,1.31),.023,cream,5)
        a.strut((-4.45,side*1.13,1.29),(3.65,side*1.13,1.29),.032,cream,5)
        for n in range(4):lump(a,(n*1.8-3.7,side*1.29,.52),(.22,.15,.24),'24272a',6)
        a.box(-3.55,.55*side,1.19,1.37,.86,.63,'4c8c83',.065)
    pieces.append(a.create(37+12*j))
camera=bpy.data.objects.new('Survey',bpy.data.cameras.new('Survey lens'))
scene.collection.objects.link(camera)
scene.camera=camera
camera.data.type='ORTHO'
camera.data.ortho_scale=74
sun=bpy.data.objects.new('Morning sun',bpy.data.lights.new('Morning sun','SUN'))
sun.data.energy=2.9
sun.rotation_euler=(.61,.29,.42)
scene.collection.objects.link(sun)
bpy.ops.mesh.primitive_plane_add(size=125,location=(0,0,-.32))
ground=bpy.context.object
ground.name='Reference floor'
for i,location in enumerate([(7,-34,13),(-14,32,8)]):
    camera.location=location
    camera.rotation_euler=(Vector((0,0,4.93))-camera.location).to_track_quat('-Z','Y').to_euler()
    scene.render.filepath=str(out/f'coast-{i}.png')
    bpy.ops.render.render(write_still=True)
bpy.ops.object.select_all(action='DESELECT')
for ob in pieces:ob.select_set(True)
bpy.context.view_layer.objects.active=pieces[0]
bpy.ops.wm.save_as_mainfile(filepath=str(src/'coast.blend'),compress=True)
for ob in pieces:ob.location.x=0
path=str(prod/'coast.glb')
bpy.ops.export_scene.gltf(filepath=path,export_format='GLB',export_vertex_color='ACTIVE',use_selection=True,export_animations=False)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=path)
result={}
for ob in bpy.context.scene.objects:
    if ob.type!='MESH':continue
    assert ob.data.uv_layers and ob.data.color_attributes
    mesh=ob.data
    result[ob.name]=dict(meters=[round(d,4)for d in ob.dimensions],triangles=len(mesh.loop_triangles),uv=len(ob.data.uv_layers),materials=len(ob.material_slots))
assert len(result)==len(pieces)
print(result)
(src/'manifest.json').write_text(json.dumps(result,indent=2)+'\n')
