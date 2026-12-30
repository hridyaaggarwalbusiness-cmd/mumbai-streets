"""Blender 4.3. Run blender -b --factory-startup --python-exit-code 1 -P blender/finery/build.py."""
from pathlib import Path
from math import cos, sin, tau, pi
from mathutils import Vector
from random import Random
import bpy

base=Path(__file__).resolve().parent
output=base.parents[1]/'public/models/finery/finery.glb'
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
rng=Random(332)
objects=[]
paint=bpy.data.materials.new('Enamel and foliage')
paint.use_nodes=True
nodes=paint.node_tree.nodes
tint=nodes.new('ShaderNodeVertexColor')
tint.layer_name='Tint'
tint.location=(-490,350)
bs=nodes.get('Principled BSDF')
bs.inputs['Roughness'].default_value=.69
paint.node_tree.links.new(tint.outputs[0],bs.inputs['Base Color'])
points,faces,colors=[],[],[]

def polygon(c,*verts):
    n=len(points)
    for v in verts:
        x,y,z=v
        points.append((x,-z,y))
    faces.append(tuple(range(n,len(points))))
    colors.append(c)

def box(c,x,y,z,w,h,d):
    square=[(-1,-1),(1,-1),(1,1),(-1,1)]
    a,b=[[(x+i*w/2,y+j*h/2,z+k*d/2) for i,j in square] for k in (-1,1)]
    polygon(c,*a[::-1])
    polygon(c,*b)
    for i in range(4):
        polygon(c,a[i-1],a[i],b[i],b[i-1])

def stem(c,a,b,r,k=6,end=None):
    a,b=Vector(a),Vector(b)
    n=(b-a).normalized()
    x=n.orthogonal().normalized()
    y=n.cross(x)
    rays=[x*cos(t*tau/k)+y*sin(t*tau/k) for t in range(k)]
    for i in range(k):
        u,v=rays[i-1],rays[i]
        polygon(c,a+r*u,a+r*v,b+(end or r)*v,b+(end or r)*u)

def bead(c,p,r,h=None):
    x,y,z=p
    h=h or r
    ring=[(x+r*cos(i*tau/5),y,z+r*sin(i*tau/5)) for i in range(5)]
    for i in range(5):
        polygon(c,ring[i],ring[i-1],(x,y+h,z))
        polygon(c,ring[i-1],ring[i],(x,y-h,z))

def leaf(c,origin,angle,r,y):
    x=Vector((cos(angle),0,sin(angle)))
    z=Vector((-x.z,0,x.x))
    o=Vector(origin)
    tip=o+x*r+Vector((0,y,0))
    m=(o+tip)*.5
    ridge=m+Vector((0,r*.19,.005))
    for s in [-1,1]:
        v=m+z*s*max(.026,r*.255)
        polygon(c,o,v,ridge)
        polygon(c,ridge,v,tip)

def finish(name):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(points,[],faces)
    assert not mesh.validate()
    mesh.update()
    mesh.materials.append(paint)
    colour=mesh.color_attributes.new(name='Tint',type='BYTE_COLOR',domain='CORNER')
    mesh.color_attributes.active_color=colour
    for face,c in zip(mesh.polygons,colors):
        rgb=[(c>>shift&255)/255 for shift in (16,8,0)]
        for i in face.loop_indices:
            colour.data[i].color_srgb=(*rgb,1)
    mesh.calc_loop_triangles()
    obj=bpy.data.objects.new(name,mesh)
    bpy.context.scene.collection.objects.link(obj)
    objects.append((obj,len(mesh.loop_triangles)))
    points.clear()
    faces.clear()
    colors.clear()

iron=0x322d2b
brass=0xb77939
greens=(0x184422,0x395922,0x596c29,0x7d9539,0x2e5731)
# A hooked railing planter with a trailing bougainvillea.
for s in (-1,1):
    x=.44*s
    for a,b in [((x,.07,-.09),(x,.07,.09)),((x,.07,.09),(x,-.37,.09)),
                ((x,-.37,.09),(x,-.37,.43)),((x,-.37,.43),(x,-.25,.43))]:
        stem(iron,a,b,.018)
box(0x9d4a2c,0,-.246,.255,1.29,.21,.30)
box(0xcb784c,0,-.122,.255,1.34,.06,.34)
box(0x472720,0,-.089,.255,1.29,.012,.29)
for i in range(13):
    x=rng.uniform(-.62,.62)
    a=(x,-.08,.24)
    b=(x+rng.uniform(-.12,.12),rng.uniform(.095,.46),rng.uniform(.13,.45))
    stem(0x544426,a,b,.009,4,.003)
    for j in range(8):
        o=Vector(a).lerp(Vector(b),(j+1)/8)
        leaf(rng.choice(greens),o,j*2.401,rng.uniform(.09,.25),rng.uniform(-.075,.128))
    for j in range(3):
        bead(rng.choice((0xe24467,0xdd1761,0xff88a0,0xaf1b4f)),
             [v+rng.uniform(-.065,.065) for v in b],rng.uniform(.035,.067))
for x in (-.4,-.21,.3):
    for i in range(11):
        leaf(rng.choice(greens),(x+.056*sin(i),-.105-i*.052,.437),.32+i*2.36,.124,-.126)
finish('bougainvillea')

# Mango leaves and alternating orange, yellow and vermilion flower knots.
for s in [-1,1]:
    # Anchor the garland to a pair of diagonal struts above the shop.
    stem(iron,(s*2.67,.031,-1.16),(s*2.64,0,0),.014)
    stem(iron,(s*2.67,-.42,-1.16),(s*2.64,0,-.072),.012)
for j in range(2):
    for i in range(21):
        x=-2.64+(j+i/20)*2.64
        y=-.21*sin(pi*i/20)
        o=(x,y,0)
        if i:
            stem(0xbc6b27,previous,o,.025,4)
        previous=o
        if i==20 and j==0:
            continue
        col=(0xfab427,0xf67513,0xd4481a,0xffc02d)[(i//2)%4]
        # Ruffled petals around a darker centre, alternating the pose.
        centre=Vector(o)
        normal=Vector((0,-.5,.866))
        ring=[centre+Vector((cos(k*pi/6+i),.866*sin(k*pi/6+i),.5*sin(k*pi/6+i)))*
              (.067 if k%2 else .083) for k in range(12)]
        for k in range(12):
            polygon(col,ring[k-1],ring[k],centre+normal*.061)
            polygon(col,ring[k],ring[k-1],centre-normal*.049)
        if i%2==0:
            leaf(rng.choice(greens),o,rng.uniform(.26,2.86),.088,-rng.uniform(.135,.239))
        if i%5==0:
            stem(brass,o,(x,y-.167,0),.009,4)
            stem(brass,(x,y-.116,0),(x,y-.192,0),.017,7,.052)
            bead(0xffcb55,(x,y-.2,0),.016)
finish('toran')

# Tensioned street cable carrying glazed porcelain sockets and warm bulbs.
bulb=0xffedb4
for i in range(24):
    def cord(j):return ((j/24-.5)*11.96,-.32*sin(j*pi/24),.043*sin(j*pi/12))
    a,b=cord(i),cord(i+1)
    stem(iron,a,b,.011,4)
    if i%3==1:
        x,y,z=a
        stem(iron,a,(x,y-.106,z),.012,5)
        stem(0x3d443d,(x,y-.105,z),(x,y-.178,z),.035,7,.047)
        stem(0x926536,(x,y-.17,z),(x,y-.206,z),.044,8,.094)
        bead(bulb,(x,y-.22,z),.057,.074)
for s in (-1,1):
    stem(iron,(s*5.98,0,0),(s*5.88,-.06,-1.19),.018,6)
finish('festoons')

# Service panel with bolted cover, five ceramic fuses, dial, copper conduit.
box(0x47443c,0,.02,.06,.325,.487,.16)
box(0x718579,0,.02,.143,.306,.46,.026)
box(0x353938,0,.094,.163,.19,.132,.02)
box(0xbac8ad,0,.113,.177,.154,.065,.009)
for j in range(5):
    x=(j-2)*.044
    box(0xd5bc92,x,-.084,.18,.032,.068,.034)
    box(iron,x,-.088,.202,.023,.027,.016)
for s in (-1,1):
    x=.107*s
    stem(iron,(x,.235,.056),(x,.843,.056),.016)
    for y in (.285,.781):
        stem(0x8c765b,(x,y,.056),(x,y+.025,.056),.024)
    for j in range(8):
        def at(k):return (x+s*.044*sin(k*pi/8),-.213-.034*k,.085*sin(k*pi/8)+.051)
        stem(iron,at(j),at(j+1),.01,4)
finish('meter')

output.parent.mkdir(parents=True,exist_ok=True)
bpy.ops.export_scene.gltf(filepath=str(output),export_format='GLB',export_vertex_color='ACTIVE',export_animations=False)
for i,(obj,count) in enumerate(objects):
    obj.location.y=i*1.8
bpy.ops.wm.save_as_mainfile(filepath=str(base/'finery.blend'),compress=True)
expected={o.name:cnt for o,cnt in objects}
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(output))
for name,cnt in expected.items():
    mesh=bpy.context.scene.objects[name].data
    mesh.calc_loop_triangles()
    assert len(mesh.loop_triangles)==cnt and mesh.color_attributes
print('Reimported triangles',expected)
