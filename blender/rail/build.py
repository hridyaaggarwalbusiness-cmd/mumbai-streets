"""Run blender --background --factory-startup -t 1 -P blender/rail/build.py"""
import bpy,math,sys,json
from pathlib import Path
from array import array
from mathutils import Vector
HERE=Path(__file__).resolve().parent
LIB=HERE.parent/'architecture'
OUT=HERE.parents[1]/'public/models/rail'
OUT.mkdir(parents=True,exist_ok=True)
sys.path[:0]=[str(HERE),str(LIB)]
from suburban import car,platform,bridge,stairs
from pack import pack
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
tex=bpy.data.images.load(str(LIB/'grain.jpg'));tex.pack()

def surface(name,reflect,rough,wash=False,lit=False):
    m=bpy.data.materials.new(name); m.use_nodes=True
    tree=m.node_tree
    p=tree.nodes.get('Principled BSDF')
    p.inputs['Roughness'].default_value=rough
    p.inputs['Metallic'].default_value=reflect
    tint=tree.nodes.new('ShaderNodeVertexColor');tint.layer_name='Tint';tint.location=(-820,140)
    if wash:
        im=tree.nodes.new('ShaderNodeTexImage');im.image=tex;im.location=(-820,-110)
        mix=tree.nodes.new('ShaderNodeMixRGB');mix.blend_type='MULTIPLY';mix.location=(-395,110)
        mix.inputs[0].default_value=1
        tree.links.new(tint.outputs[0],mix.inputs[1]);tree.links.new(im.outputs[0],mix.inputs[2])
        tree.links.new(mix.outputs[0],p.inputs['Base Color'])
    else:tree.links.new(tint.outputs[0],p.inputs['Base Color'])
    if lit:
        p.inputs['Emission Color'].default_value=(1,.55,.184,1)
        p.inputs['Emission Strength'].default_value=.74
    return m
paints=[surface('Painted metal',.19,.62,True),surface('Tinted glazing',.59,.22),surface('Amber',.1,.28,lit=True)]
def mesh(src):
    g=bpy.data.meshes.new(src.name)
    g.from_pydata(src.v,[],src.f)
    assert not g.validate(verbose=True)
    g.update()
    for mat in paints:g.materials.append(mat)
    g.uv_layers.new(name='Masonry')
    tint=g.color_attributes.new(name='Tint',type='BYTE_COLOR',domain='CORNER')
    g.color_attributes.active_color=tint
    g.color_attributes.render_color_index=0
    rgb=array('f');uv=array('f')
    for f,(col,slot) in zip(g.polygons,src.palette):
        f.material_index=slot
        x,y,z=map(abs,f.normal)
        a,b=(0,1) if z>max(x,y) else (1,2) if x>y else (0,2)
        rgba=tuple((col>>i&255)/255 for i in [16,8,0])+(1.,)
        for idx in f.vertices:
            v=src.v[idx];rgb.extend(rgba);uv.extend((v[a]/6.51,v[b]/6.51))
    g.uv_layers['Masonry'].data.foreach_set('uv',uv)
    g.color_attributes['Tint'].data.foreach_set('color_srgb',rgb)
    g.update()
    o=bpy.data.objects.new(src.name,g);scene.collection.objects.link(o)
    o['frontage']=src.w;o['depth']=src.d
    bpy.context.view_layer.update()
    return o
world=scene.world=bpy.data.worlds.new('Dawn')
world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.58,.72,.89,1)
scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=4;scene.cycles.use_denoising=False
scene.render.threads_mode='FIXED';scene.render.threads=1;scene.cycles.max_bounces=2
scene.render.resolution_percentage=100;scene.render.resolution_x=560;scene.render.resolution_y=376
scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast'
bpy.ops.object.light_add(type='SUN',location=(-5,-6,19))
sun=bpy.context.object;sun.data.energy=3.6;sun.data.angle=.14
sun.data.color=(1,.91,.76);sun.rotation_euler=Vector((.5,.42,-.58)).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add();cam=scene.camera=bpy.context.object;cam.data.type='ORTHO'
def render(o):
    if '--' not in sys.argv:return
    folder=Path(sys.argv[sys.argv.index('--')+1]);folder.mkdir(parents=True,exist_ok=True)
    centre=sum(map(Vector,o.bound_box),Vector())/8
    for i,look in enumerate([(-.71,-1,.32),(.39,-1,.58)]):
        direction=Vector(look).normalized();cam.location=centre+direction*o.dimensions.length*2
        rot=(-direction).to_track_quat('-Z','Y');cam.rotation_euler=rot.to_euler()
        span=max(max(abs(a.x),abs(a.y)*1.5) for a in (rot.inverted()@(p.co-centre) for p in o.data.vertices))
        cam.data.ortho_scale=2.15*span
        scene.render.filepath=str(folder/f'{o.name}-{i}.png')
        bpy.ops.render.render(write_still=True)
index={}
for i,src in enumerate([car(True),car(False),platform(),bridge(),stairs()]):
    o=mesh(src);dest=OUT/(o.name+'.glb');pack(o,dest)
    old=set(scene.objects)
    bpy.ops.import_scene.gltf(filepath=str(dest))
    reloaded=[q for q in scene.objects if q not in old and q.type=='MESH']
    assert len(reloaded)==1
    q=reloaded[0];g=q.data
    assert g.uv_layers and g.color_attributes
    assert all(abs(a-b)<.009 for a,b in zip(o.dimensions,q.dimensions))
    assert all(math.isfinite(c) for v in g.vertices for c in v.co)
    index[o.name]=dict(id=o.name,source='suburban.blend',dimensions=list(map(lambda n:round(n,3),o.dimensions)),tris=len(g.loop_triangles),draws=len(g.materials),bytes=dest.stat().st_size)
    print('VERIFIED',index[o.name],flush=True)
    for q in list(scene.objects):
        if q not in old:bpy.data.objects.remove(q,do_unlink=True)
    render(o)
    o.location.x=i*14
    o.hide_render=True
for o in scene.objects:o.hide_render=False
bpy.ops.wm.save_as_mainfile(filepath=str(HERE/'suburban.blend'),compress=True)
(HERE/'manifest.json').write_text(json.dumps(index,indent=2)+'\n')
