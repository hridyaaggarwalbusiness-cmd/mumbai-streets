"""Blender 4.3.2. Generate, inspect, export and round-trip street hardware.
blender -b --factory-startup -t 1 --python blender/infrastructure/civil.py -- [render_directory]
"""
import bpy, bmesh, json, math, random, sys
from pathlib import Path
from mathutils import Vector, Matrix
from math import cos, sin, tau
src = Path(__file__).resolve().parent
prod = src.parents[1] / "public/models/infrastructure"
out = Path(sys.argv[sys.argv.index('--') + 1]).resolve() if '--' in sys.argv else src.parents[1] / "test-output/civil"
out.mkdir(parents=True,exist_ok=True)
prod.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=12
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
    # Tileable ambient grime shared across all five instanced Blender meshes.
    image=bpy.data.images.new("Rain streaks",width=128,height=128)
    texels=[]
    for y in range(128):
        for x in range(128):
            stain=.98-.055*rng.random()-.031*sin(x/128*12*tau)**2-.18*(sin(x/128*41*tau)**24)*(.5+.5*cos(y/128*2*tau))
            texels.extend([stain,stain*.992,stain*.976,1])
    image.pixels[:]=texels
    image.pack()
    m=bpy.data.materials.new('Paint over metal and cast aggregate')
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

concrete='ad9e88'; copper='b68b48'; steel='686762'; iron='373f3c'; shade='6c5c50'; white='fff2c5'
pieces=[]
pier=Build('pier')
pier.box(0,0,.29,3.8,3.5,.58,'786e66',.3)
pier.box(0,0,.72,3.54,3.14,.47,'9b907c',.29)
# Formwork joints, tie-down sleeves, drainage pipes and crosshead bearings.
for i in range(5):
    pier.box(0,0,.92+(i+.5)*1.246,2.72,2.39,1.241,['ae9f89','b2a391','b3a28a'][i%3],.33)
    pier.box(0,0,.92+i*1.246,2.69,2.36,.025,'7a7165',.32)
for sign in (-1,1):
    pier.box(.62*sign,-1.192,4.12,.068,.025,6.04,'857861')
    pier.strut((1.46*sign,0,.86),(1.46*sign,0,7.13),.101,'686560')
    pier.strut((1.46*sign,0,7.13),(5.6*sign,0,9.35),.112,'656561')
    for z in [1.1,3.2,5.3,7.12]:
        pier.box(1.49*sign,0,z,.34,.27,.083,'836546')
    for j in [1,2]:
        pier.box(sign*j*2.72,0,9.58,1.27,1.67,.34,'746d65',.073)
        pier.box(sign*j*2.72,0,9.84,1.06,1.43,.32,'443e38',.06)
pier.section([[(-x,-y,z),(x,-y,z),(x,y,z),(-x,y,z)]for x,y,z in [(1.36,1.18,7.11),(3.16,1.27,8.44),(6.37,1.32,8.89),(6.37,1.32,9.49)]],concrete)
pier.box(0,0,9.42,12.94,2.81,.21,'c1b19a',.08)
pieces.append(pier.create(-4.1))

def foot(a):
    a.box(0,0,.13,.45,.45,.26,concrete,.047)
    a.box(0,0,.296,.343,.343,.075,iron,.029)
    for x in [-.125,.125]:
        for y in [-.125,.125]:a.shaft(x,y,[(.33,.028),(.36,.028)],steel,6)
lamp=Build('lamp')
foot(lamp)
lamp.shaft(0,0,[(.33,.125),(.8,.125),(.87,.084),(7.8,.048)],steel)
lamp.box(0,-.119,.62,.128,.046,.31,iron,.01)
for z in [.95,1.42,2.1]:lamp.shaft(0,0,[(z,.089),(z+.14,.089)],'e6b032')
for a,b in [((0,0,7.7),(.32,0,8.08)),((.32,0,8.08),(.76,0,8.29)),((.76,0,8.29),(2.43,0,8.44)),((0,0,7.25),(.8,0,8.26))]:
    lamp.strut(a,b,.044,steel)
lamp.box(2.36,0,8.43,.96,.38,.12,iron,.12)
lamp.box(2.36,0,8.339,.84,.31,.07,white,.1)
lamp.box(2.36,0,8.526,.6,.23,.084,'868683',.09)
pieces.append(lamp.create(2.97))

heritage=Build('heritage')
foot(heritage)
heritage.shaft(0,0,[(.32,.16),(.4,.146),(.48,.122),(.96,.115),(1.14,.081),(4.3,.067),(4.43,.13),(4.55,.106),(4.81,.044)],'274441',10)
for h,r in [(.44,.136),(1.03,.12),(1.14,.093),(4.01,.092),(4.34,.142),(4.61,.106)]:
    heritage.shaft(0,0,[(h,r),(h+.058,r)],copper)
for d in (-1,1):
    x=d*.64
    heritage.strut((0,0,4.2),(x,0,4.2),.044,iron)
    heritage.strut((0,0,3.79),(x,0,4.2),.035,iron)
    heritage.shaft(x,0,[(4.13,.053),(4.26,.22),(4.32,.20)],iron)
    heritage.shaft(x,0,[(4.32,.147),(4.75,.215)],white)
    for i in range(4):
        u,v=cos(i*tau/4),sin(i*tau/4)
        heritage.strut((x+u*.15,v*.15,4.31),(x+u*.224,v*.224,4.78),.018,iron,5)
    heritage.shaft(x,0,[(4.74,.275),(4.81,.252),(4.92,.095),(5,.036)],'334b45')
    heritage.shaft(x,0,[(4.99,.052),(5.09,.012)],copper)
pieces.append(heritage.create(6.66))

utility=Build('power')
utility.box(0,0,.32,.44,.4,.64,'716962',.032)
utility.box(0,0,3.8,.227,.197,7.58,'a49a89',.031)
utility.box(0,-.176,2.41,.306,.207,.53,'546a6b')
utility.box(0,-.279,2.41,.243,.013,.413,'787762')
for i in range(6):utility.box(0,-.292,2.28+i*.037,.172,.017,.013,iron)
for h in [6.02,7.12]:
    utility.box(0,0,h,1.42,.11,.089,iron)
    for x in [-.58,-.32,.32,.58]:
        utility.shaft(x,0,[(h,.032),(h+.17,.032)],steel,5)
        utility.shaft(x,0,[(h+.103,.064),(h+.14,.064),(h+.166,.041),(h+.2,.046)],'473b32',6)
utility.strut((0,0,4.6),(.93,0,4.99),.041,iron)
utility.box(.99,0,5.01,.5,.27,.13,steel,.072)
utility.box(.99,0,4.928,.43,.25,.044,white,.06)
pieces.append(utility.create(8.67))

bench=Build('bench')
for d in (-.74,.74):
    for y in [-.211,.211]:
        bench.strut((d,y,.01),(d,y*.81,.44),.039,iron)
        bench.box(d,y,.027,.144,.13,.054,'504e4a')
    bench.strut((d,.17,.41),(d,.291,.98),.032,iron)
    bench.box(d,0,.403,.09,.55,.067,iron)
    bench.strut((d,-.179,.37),(d,-.179,.644),.028,iron)
    bench.strut((d,-.179,.634),(d,.234,.634),.045,iron)
for i in range(5):
    bench.box(0,-.22+i*.106,.47,1.81,.095,.06,['8d5138','9d5e42','91573c'][i%3],.012)
for i in range(3):
    bench.box(0,.18+i*.027,.67+i*.133,1.81,.057,.116,['8c5839','965c39','7c4a34'][i],.012)
pieces.append(bench.create(4.62))

camera=bpy.data.objects.new('Survey',bpy.data.cameras.new('Survey lens'))
scene.collection.objects.link(camera)
scene.camera=camera
camera.data.type='ORTHO'
camera.data.ortho_scale=23
sun=bpy.data.objects.new('Morning sun',bpy.data.lights.new('Morning sun','SUN'))
sun.data.energy=2.9
sun.rotation_euler=(.61,.29,.42)
scene.collection.objects.link(sun)
bpy.ops.mesh.primitive_plane_add(size=95,location=(0,0,-.01))
ground=bpy.context.object
ground.name='Reference floor'
for i,location in enumerate([(7,-34,13),(-14,32,8)]):
    camera.location=location
    camera.rotation_euler=(Vector((0,0,4.93))-camera.location).to_track_quat('-Z','Y').to_euler()
    scene.render.filepath=str(out/f'hardware-{i}.png')
    bpy.ops.render.render(write_still=True)
bpy.ops.object.select_all(action='DESELECT')
for ob in pieces:ob.select_set(True)
bpy.context.view_layer.objects.active=pieces[0]
bpy.ops.wm.save_as_mainfile(filepath=str(src/'civil.blend'),compress=True)
for ob in pieces:ob.location.x=0
path=str(prod/'civil.glb')
bpy.ops.export_scene.gltf(filepath=path,export_format='GLB',export_vertex_color='ACTIVE',use_selection=True,export_animations=False)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=path)
result={}
for ob in bpy.context.scene.objects:
    if ob.type!='MESH':continue
    assert ob.data.uv_layers and ob.data.color_attributes
    mesh=ob.data
    result[ob.name]=dict(meters=[round(d,4)for d in ob.dimensions],triangles=len(mesh.loop_triangles),uv=len(ob.data.uv_layers),materials=len(ob.material_slots))
assert len(result)==5
print(result)
(src/'manifest.json').write_text(json.dumps(result,indent=2)+'\n')
