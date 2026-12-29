"""Build both compact Blender prop catalogues. Run once for curb, once for workshop."""
import bpy, json, sys, math
from pathlib import Path
from mathutils import Vector
from array import array
args=sys.argv[sys.argv.index('--')+1:]
kit=args[0]
assert kit in ('curb','workshop')
base=Path(__file__).resolve().parent
output=base.parent/'public/models'/kit
output.mkdir(parents=True,exist_ok=True)
sys.path[:0]=[str(base/kit),str(base/'architecture')]
if kit=='curb':
 from models import items
else:
 import yard
 items=[m for fn in [yard.mills,yard.docks,yard.depot,yard.construction,yard.fishing] for m in fn()]
assert len(items)==len(set(m.name for m in items))==45
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
image=bpy.data.images.load(str(base/('curb/enamel.jpg' if kit=='curb' else 'architecture/grain.jpg')))
image.pack()
mat=bpy.data.materials.new('Paint and enamel')
mat.use_nodes=True
nodes=mat.node_tree.nodes
bs=nodes.get('Principled BSDF')
bs.inputs['Roughness'].default_value=.71
tex=nodes.new('ShaderNodeTexImage')
tex.image=image
tex.location=(-680,100)
tint=nodes.new('ShaderNodeVertexColor')
tint.layer_name='Tint'
tint.location=(-680,420)
multiply=nodes.new('ShaderNodeMixRGB')
multiply.blend_type='MULTIPLY'
multiply.inputs[0].default_value=1
multiply.location=(-330,210)
link=mat.node_tree.links.new
link(tint.outputs[0],multiply.inputs[1]);link(tex.outputs[0],multiply.inputs[2])
link(multiply.outputs[0],bs.inputs['Base Color'])
objects=[];catalog=[]
for m in items:
 mesh=bpy.data.meshes.new(m.name)
 low=[min(v[j] for v in m.v) for j in range(3)]
 high=[max(v[j] for v in m.v) for j in range(3)]
 width,depth,height=[b-a for a,b in zip(low,high)]
 center=Vector(((low[0]+high[0])*.5,(low[1]+high[1])*.5,low[2]))
 mesh.from_pydata([Vector(v)-center for v in m.v],[],m.f)
 assert not mesh.validate(),m.name
 mesh.update()
 mesh.materials.append(mat)
 mesh.uv_layers.new(name='Surface')
 mesh.color_attributes.new(name='Tint',type='BYTE_COLOR',domain='CORNER')
 colour=mesh.color_attributes['Tint']
 mesh.color_attributes.active_color=colour
 mesh.color_attributes.render_color_index=0
 uv=array('f');paint=array('f')
 for face,(rgb,slot) in zip(mesh.polygons,m.palette):
  a,b,c=map(abs,face.normal)
  i,j=(0,1) if c>max(a,b) else (1,2) if a>b else (0,2)
  for corner,index in enumerate(face.vertices):
   v=m.v[index]
   if kit=='curb' and slot:
    row,col=divmod(slot-1,2)
    u,t=((0,0),(1,0),(1,1),(0,1))[corner]
    uv.extend(((col+.005+u*.99)/2,1-(row+.995-t*.99)/8))
   elif kit=='curb':
    uv.extend((v[i]*.34,.07+.105*math.sin(v[j]*2.1)*.48))
   else:uv.extend((v[i]*.66,v[j]*.66))
   paint.extend([((rgb>>n)&255)/255 for n in [16,8,0]]+[1])
 mesh.uv_layers.active.data.foreach_set('uv',uv)
 colour.data.foreach_set('color_srgb',paint)
 mesh.update()
 obj=bpy.data.objects.new(m.name,mesh)
 scene.collection.objects.link(obj)
 objects.append(obj)
 catalog.append(dict(name=m.name,description=m.description,areas=m.areas,w=round(width,3),d=round(depth,3),h=round(height,3),tris=len(mesh.loop_triangles)))
bpy.context.view_layer.objects.active=objects[0]
for obj in objects:obj.select_set(True)
bpy.context.view_layer.update()
glb=output/(kit+'.glb')
bpy.ops.export_scene.gltf(filepath=str(glb),export_format='GLB',export_vertex_color='ACTIVE',use_selection=True,export_animations=False,export_image_format='JPEG',export_jpeg_quality=86)
# Arrange the editable collection as a regular contact sheet in the .blend only.
for i,obj in enumerate(objects):obj.location=((i%9-4)*6,(i//9-2)*4,0)
bpy.ops.wm.save_as_mainfile(filepath=str(base/kit/(kit+'.blend')),compress=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(glb))
scene=bpy.context.scene
for info in catalog:
 obj=scene.objects[info['name']]
 assert obj.data.uv_layers and obj.data.color_attributes,info['name']
 assert len(obj.data.loop_triangles)==info['tris'],info['name']
 assert all(abs(d-info[k])<.002 for d,k in zip(obj.dimensions,'wdh')),info
(output/'index.json').write_text(json.dumps(catalog,indent=1))
print('Verified',kit,len(catalog),sum(i['tris'] for i in catalog),glb.stat().st_size)
if len(args)<2:quit()
out=Path(args[1]).resolve();out.mkdir(parents=True,exist_ok=True)
scene.render.engine='CYCLES';scene.cycles.samples=2;scene.cycles.use_denoising=False;scene.cycles.max_bounces=1
scene.world=bpy.data.worlds.new('Sky');scene.world.color=(.49,.56,.64)
bpy.ops.object.light_add(type='SUN',location=(0,-2,9))
sun=bpy.context.object;sun.data.energy=3.2;sun.rotation_euler=Vector((.35,.65,-1)).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add();cam=scene.camera=bpy.context.object
cam.data.type='ORTHO';cam.data.ortho_scale=43
scene.render.resolution_x=1944;scene.render.resolution_y=1080;scene.render.resolution_percentage=100
for j,view in enumerate([(5,-12,6),(-8,11,7)]):
 cam.location=Vector(view)*3;cam.rotation_euler=(-cam.location).to_track_quat('-Z','Y').to_euler()
 for i,info in enumerate(catalog):
  ob=scene.objects[info['name']]
  ob.scale*=3.6/max(info['w'],info['d'],info['h'])
  ob.location=cam.rotation_euler.to_matrix()@Vector(((i%9-4)*4.7,(2-i//9)*4.65,0))-Vector((0,0,info['h']*ob.scale.z*.5))
 scene.render.filepath=str(out/f'{kit}-{j}.png')
 bpy.ops.render.render(write_still=True)
 for info in catalog:scene.objects[info['name']].scale=(1,1,1)
