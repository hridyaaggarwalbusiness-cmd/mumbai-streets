"""Render a one-bay architectural proof before building the production surfaces."""
from pathlib import Path
from math import sin, cos, pi
from mathutils import Vector
import bpy

root=Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=12
scene.cycles.max_bounces=4
scene.cycles.use_denoising=False
scene.render.resolution_x=600
scene.render.resolution_y=480
scene.render.resolution_percentage=100
scene.world=bpy.data.worlds.new('Skylight')
scene.world.color=(.28,.34,.46)

def paint(name,rgb,rough=.72,metal=0):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    bs=m.node_tree.nodes['Principled BSDF']
    bs.inputs['Base Color'].default_value=(*rgb,1)
    bs.inputs['Roughness'].default_value=rough
    bs.inputs['Metallic'].default_value=metal
    return m

lime=paint('Ivory cornice',(.93,.82,.68))
render=paint('Painted stucco',(.3,.62,.7))
iron=paint('Blued steel',(.037,.055,.068),.37,.65)
wood=paint('Polished teak',(.24,.092,.04),.43)
brick=paint('Salmon pavers',(.57,.175,.103))
dark=paint('Mortar',(.125,.112,.099))
glass=paint('Transom glass',(.075,.122,.135),.13,.52)

def box(m,x,y,z,w,d,h,b=.009):
    bpy.ops.mesh.primitive_cube_add(location=(x,y,z),size=1)
    o=bpy.context.object
    o.dimensions=(w,d,h)
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    o.data.materials.append(m)
    if b:
        edge=o.modifiers.new('Soft arris','BEVEL')
        edge.width=b
        edge.segments=3
        edge.harden_normals=True
        o.modifiers.new('Weighted faces','WEIGHTED_NORMAL')
    return o

wall=box(render,0,0,1.8,5,.3,3.6,0)
hole=box(dark,0,0,1.48,1.86,.5,2.52,0)
cut=wall.modifiers.new('Reveal','BOOLEAN')
cut.operation='DIFFERENCE'
cut.object=hole
hole.hide_render=True
hole.display_type='WIRE'
box(dark,0,.76,1.5,2.25,.08,3)
box(lime,0,-.35,.23,3.62,1.65,.19,.022)
box(lime,0,-.24,3.25,4.12,1.36,.18,.021)
box(wood,0,.02,1.52,1.78,.09,2.41)
for x in (-.46,.46):
    for z in (.7,1.55,2.28):
        box(glass if z>2 else wood,x,-.042,z,.71,.063,.45,.027)
    for z in (.31,2.7):
        box(lime,x,-.155,z,1.18,.19,.18)
    box(lime,x*2.17,-.18,1.53,.16,.16,2.3)
for x in (-1.67,1.67):
    box(lime,x,-.89,1.71,.19,.19,2.81,.024)
    for z in (.43,3.03):
        box(lime,x,-.89,z,.29,.29,.22)
for z in (.43,1.23):
    box(iron,0,-.96,z,3.22,.056,.049)
for j in range(9):
    x=(j-4)*.368
    box(iron,x,-.96,.828,.02,.02,.79)
    for s in (-1,1):
        cr=bpy.data.curves.new('Curled scroll','CURVE')
        cr.dimensions='3D'
        cr.bevel_depth=.009
        cr.bevel_resolution=2
        line=cr.splines.new('POLY')
        line.points.add(39)
        for i,p in enumerate(line.points):
            t=i/39
            p.co=(x+s*(.089+.089*cos(3*pi*t)*(1-.68*t)),-.96,
                  .83+.28*sin(3*pi*t)*(1-.68*t),1.)
        obj=bpy.data.objects.new('Scroll',cr)
        scene.collection.objects.link(obj)
        cr.materials.append(iron)
box(dark,0,-1,-.025,8,4,.05)
for j in range(9):
    for i in range(-8,9):
        box(brick,(i+.5*(j%2))*.412,-.18-.3*j,.037,.405,.293,.074)
bpy.ops.object.light_add(type='SUN',location=(4,-5,7))
sun=bpy.context.object
sun.rotation_euler=(Vector((0,0,0))-sun.location).to_track_quat('-Z','Y').to_euler()
sun.data.energy=4.2
sun.data.angle=.08
sun.data.color=(1,.815,.66)
bpy.ops.object.camera_add(location=(2.39,-6.7,2.38))
cam=bpy.context.object
cam.data.lens=42
cam.rotation_euler=(Vector((0,-.4,1.58))-cam.location).to_track_quat('-Z','Y').to_euler()
scene.camera=cam
scene.render.filepath='//inspection.jpg'
scene.render.image_settings.file_format='JPEG'
scene.render.image_settings.quality=92
bpy.ops.wm.save_as_mainfile(filepath=str(root/'inspection.blend'),compress=True)
bpy.ops.render.render(write_still=True)
