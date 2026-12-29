"""Build and verify the editable Blender / GLB library. See README.md."""
import bpy,sys,json,math
from pathlib import Path
from mathutils import Vector
from array import array
import argparse
HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[1]
OUT=ROOT/'public/models/architecture'
sys.path.insert(0,str(HERE))
from housing import building
cli=argparse.ArgumentParser()
cli.add_argument('names',nargs='+')
cli.add_argument('--render',type=Path)
cli.add_argument('--size',type=int,default=416)
cli.add_argument('--samples',type=int,default=3)
cli.add_argument('--render-only',action='store_true')
cli.add_argument("--faces",type=Path)
args=cli.parse_args(sys.argv[sys.argv.index('--')+1:])
OUT.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
tex=bpy.data.images.load(str(HERE/'grain.jpg'))
tex.pack()
tex.use_fake_user=True

def material(name,rough,reflect,lit):
    m=bpy.data.materials.new(name); m.use_nodes=True
    m.use_backface_culling=True
    t=m.node_tree
    bs=t.nodes.get("Principled BSDF")
    bs.inputs['Roughness'].default_value=rough
    bs.inputs['Metallic'].default_value=reflect
    col=t.nodes.new('ShaderNodeVertexColor'); col.layer_name='Tint'
    col.location=(-760,120)
    if not reflect and not lit:
        img=t.nodes.new('ShaderNodeTexImage'); img.image=tex; img.location=(-780,-130)
        mul=t.nodes.new('ShaderNodeMixRGB'); mul.blend_type='MULTIPLY'; mul.location=(-390,100)
        mul.inputs[0].default_value=1
        t.links.new(col.outputs[0],mul.inputs[1]); t.links.new(img.outputs[0],mul.inputs[2])
        t.links.new(mul.outputs[0],bs.inputs['Base Color'])
    else:t.links.new(col.outputs[0],bs.inputs['Base Color'])
    if lit:
        bs.inputs['Emission Color'].default_value=(1,.55,.184,1)
        bs.inputs['Emission Strength'].default_value=.74
    return m
materials=[material('Mineral wash',.834,0,False),material('Smoked glass',.244,.51,False),
           material('Incandescent',.52,0,True)]
for mat in materials:mat.use_fake_user=True

def cook(m):
    g=bpy.data.meshes.new(m.name)
    g.from_pydata(m.v,[],m.f)
    assert not g.validate(verbose=True), m.name
    g.update()
    for a in materials:g.materials.append(a)
    tint=g.color_attributes.new(name='Tint',type='BYTE_COLOR',domain='CORNER')
    g.color_attributes.active_color=tint
    g.color_attributes.render_color_index=0
    g.uv_layers.new(name="Masonry")
    uv=g.uv_layers["Masonry"]
    tint=g.color_attributes["Tint"]
    colors=array('f'); coords=array('f')
    rgb=[c/255 for c in range(256)]
    for p,(color,slot) in zip(g.polygons,m.palette):
        p.material_index=slot
        x,y,z=map(abs,p.normal)
        a,b=(0,1) if z>max(x,y) else (1,2) if x>y else (0,2)
        c=tuple(rgb[(color>>i)&255] for i in [16,8,0])
        for idx in p.vertices:
            v=m.v[idx]
            coords.extend((v[a]/5.44,v[b]/5.44))
            colors.extend((*c,1.0))
    uv.data.foreach_set('uv',coords)
    tint.data.foreach_set('color_srgb',colors)
    g.update()
    o=bpy.data.objects.new(m.name,g)
    scene.collection.objects.link(o)
    o['frontage']=m.w; o['depth']=m.d; o['service']='street faces Blender -Y'
    o.select_set(True); bpy.context.view_layer.objects.active=o
    bpy.context.view_layer.update()
    return o

def export(o):
    path=OUT/(o.name+'.glb')
    from pack import pack
    pack(o,path)
    return path

def light():
    world=scene.world=bpy.data.worlds.new('Morning')
    world.use_nodes=True
    world.node_tree.nodes['Background'].inputs['Color'].default_value=(.58,.72,.89,1)
    world.node_tree.nodes['Background'].inputs['Strength'].default_value=.82
    scene.render.engine='CYCLES'
    scene.cycles.device='CPU'
    scene.cycles.samples=args.samples; scene.cycles.use_denoising=False
    scene.cycles.max_bounces=2
    scene.render.threads_mode='FIXED'; scene.render.threads=1
    scene.render.resolution_percentage=100
    scene.render.resolution_x=args.size; scene.render.resolution_y=args.size
    scene.view_settings.view_transform='AgX'
    scene.view_settings.look='AgX - Medium High Contrast'
    bpy.ops.object.light_add(type='SUN',location=(-7,-9,16))
    sun=bpy.context.object; sun.data.energy=3.9; sun.data.angle=.08
    sun.data.color=(1,.86,.65)
    sun.rotation_euler=Vector((.48,.71,-.76)).to_track_quat('-Z','Y').to_euler()
    bpy.ops.object.camera_add()
    cam=scene.camera=bpy.context.object
    cam.data.type='ORTHO'
    bpy.ops.object.select_all(action='DESELECT')

def render(o):
    cam=scene.camera
    centre=sum((Vector(v) for v in o.bound_box), Vector())/8
    for side,vec in enumerate([(.435,-1,.33),(-.71,-1,.64)]):
        direction=Vector(vec).normalized()
        cam.location=centre+direction*o.dimensions.length*2
        quat=(-direction).to_track_quat('-Z','Y')
        cam.rotation_euler=quat.to_euler()
        span=max(max(abs(a.x),abs(a.y)) for a in
                 (quat.inverted()@(p.co-centre) for p in o.data.vertices))
        cam.data.ortho_scale=span*2.14
        scene.render.filepath=str(args.render/f'{o.name}-{side}.png')
        bpy.ops.render.render(write_still=True)

def verify(path,meta):
    old=set(scene.objects)
    bpy.ops.import_scene.gltf(filepath=str(path))
    meshes=[a for a in scene.objects if a not in old and a.type=='MESH']
    assert len(meshes)==1, path
    obj=meshes[0]; g=obj.data
    assert len(g.uv_layers)>0 and len(g.color_attributes)>0, path
    assert any(n.type=='TEX_IMAGE' for m in g.materials for n in m.node_tree.nodes),path
    assert all(abs(a-b)<.008 for a,b in zip(obj.dimensions,meta['dimensions'])),path
    assert all(math.isfinite(i) for p in g.vertices for i in p.co),path
    meta['tris']=len(g.loop_triangles)
    meta['draws']=len(g.materials)
    meta['bytes']=path.stat().st_size
    for a in list(scene.objects):
        if a not in old:bpy.data.objects.remove(a,do_unlink=True)

def model(name):
    if name.startswith(('home','arcade')):return building(int(name[-2:]),name.startswith('arcade'))
    if name.startswith(('works','tower')) and name[-2:].isdigit():
        import commercial
        return getattr(commercial,name[:-2])(int(name[-2:]))
    import landmarks
    if hasattr(landmarks,name):return getattr(landmarks,name)()
    import infrastructure
    return getattr(infrastructure,name)()

if args.render: args.render.mkdir(parents=True,exist_ok=True)
light()
registry=HERE/'manifest.json'
index={}
for group in args.names:
    names=([f'{group}{i+1:02}' for i in range({'home':20,'arcade':15,'works':10,'tower':10}[group])]
           if group in ('home','arcade','works','tower') else group.split(','))
    src=HERE/(group+'.blend')
    for i,name in enumerate(names):
        m=model(name)
        o=cook(m)
        if args.render:render(o)
        if args.faces:
            from facades import render_faces
            render_faces(scene,o,m,args.faces)
        if not args.render_only:
            path=export(o)
            meta=dict(id=name,plot=[m.w,m.d],dimensions=[round(t,3) for t in o.dimensions],
                      height=round(max(v[2] for v in m.v),3),source=f'{name if "," in group else group}.blend')
            verify(path,meta)
            index[name]=meta
            print('VERIFIED',meta,flush=True)
        o.select_set(False)
        o.location.x=i*40
        o.hide_render=True
        if ',' in group:
            o.location.x=0
            o.hide_render=False
            if not args.render_only:
                bpy.ops.wm.save_as_mainfile(filepath=str(HERE/(name+'.blend')),compress=True)
            bpy.data.objects.remove(o,do_unlink=True)
    if ',' not in group:
        for o in scene.objects:
            if o.type=='MESH':o.hide_render=False
        if not args.render_only:bpy.ops.wm.save_as_mainfile(filepath=str(src),compress=True)
        for o in list(scene.objects):
            if o.type=='MESH':bpy.data.objects.remove(o,do_unlink=True)
if index:
    # Keep other groups intact and expose only the completed index to Vite.
    import os
    current=json.loads(registry.read_text()) if registry.exists() else {}
    current.update(index)
    staging=registry.with_suffix(f'.{os.getpid()}.tmp')
    staging.write_text(json.dumps(dict(sorted(current.items())),indent=2)+'\n')
    staging.replace(registry)
