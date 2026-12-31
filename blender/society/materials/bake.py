"""Model a seamless 2 m sample and project the bevels and occlusion onto one UV quad."""
from pathlib import Path
from random import Random
import sys
import bpy
import numpy as np

root=Path(__file__).resolve().parent
cache=Path(sys.argv[sys.argv.index('--')+1]).resolve()
cache.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.use_denoising=False
scene.cycles.samples=4
scene.world=bpy.data.worlds.new('Neutral')
scene.world.color=(1.,1.,1.)
scene.render.bake.use_selected_to_active=True
scene.render.bake.cage_extrusion=.028
scene.render.bake.max_ray_distance=.034
scene.render.bake.margin=2
scene.render.bake.normal_space='TANGENT'
scene.render.bake.use_clear=True
# Vertical sides of a pair of interlocking casts. Adjacent columns share
# the same winding edge offset, leaving 4 mm for the bedding mortar.
points=[];faces=[];pigments=[]
edge=[(0.,0.),(0.,.17),(.184,.285),(.184,.715),(0.,.83),(0.,1.)]
for j in range(-1,11):
    for i in range(-1,11):
        r=Random((j%10)*10+i%10)
        height=.0148+r.uniform(-.0012,.0012)
        pigment=r.uniform(.69,.98)
        heat=r.uniform(.72,1.)
        drift=.006 if r.random()<.042 else 0.
        footprint=[(u*(-1)**i,v) for u,v in edge]+[(1-u*(-1)**i,v) for u,v in reversed(edge)]
        a=len(points); n=len(footprint)
        for z in (-.003,height):
            for k,(u,v) in enumerate(footprint):
                x=.2*i+.198*u+.001+r.uniform(-.00045,.00045)
                y=.2*j+.196*v+.002+r.uniform(-.00045,.00045)
                points.append((x,y,z-(drift if k==4 and z>0 else 0.)))
        faces.extend([tuple(range(a,a+n)),tuple(reversed(range(a+n,a+n*2)))])
        for k in range(n):
            q=(k+1)%n
            faces.append((a+k,a+n+k,a+n+q,a+q))
        pigments.extend([(pigment,heat)]*(n+2))
# Recessed mortar backing covers the selected-to-active ray domain.
k=len(points)
points.extend([(-.2,-.2,.001),(2.2,-.2,.001),(2.2,2.2,.001),(-.2,2.2,.001)])
faces.append((k,k+1,k+2,k+3))
pigments.append((.39,.54))
mesh=bpy.data.meshes.new('Relief')
mesh.from_pydata(points,[],faces)
mesh.update()
attrs=mesh.color_attributes.new(name='Height and variation',type='FLOAT_COLOR',domain='CORNER')
for face,(tone,heat) in zip(mesh.polygons,pigments):
    for ix in face.loop_indices:
        z=points[mesh.loops[ix].vertex_index][2]
        attrs.data[ix].color=(max(0,z/.017),tone,heat,1)
casts=bpy.data.objects.new('Interlocking pavers • 144 casts including margin',mesh)
scene.collection.objects.link(casts)
fillet=casts.modifiers.new('2.8 mm rounded arris','BEVEL')
fillet.segments=4
fillet.width=.0028
fillet.use_clamp_overlap=False
fillet.harden_normals=True
casts.modifiers.new('Preserve flat tops','WEIGHTED_NORMAL')
material=bpy.data.materials.new('Terrazzo mix')
material.use_nodes=True
nodes=material.node_tree.nodes
link=material.node_tree.links.new
attr=nodes.new('ShaderNodeVertexColor')
attr.layer_name='Height and variation'
emission=nodes.new('ShaderNodeEmission')
link(attr.outputs[0],emission.inputs[0])
link(emission.outputs[0],nodes.get('Material Output').inputs[0])
mesh.materials.append(material)
bpy.ops.mesh.primitive_plane_add(size=2,location=(1,1,0))
low=bpy.context.object
low.name='Receiving quad • 2 m'
receive=bpy.data.materials.new('Pavement bake')
receive.use_nodes=True
low.data.materials.append(receive)
nodes=receive.node_tree.nodes
target=nodes.new('ShaderNodeTexImage')
nodes.active=target
casts.select_set(True)
low.select_set(True)
bpy.context.view_layer.objects.active=low
bpy.context.view_layer.update()
bpy.ops.wm.save_as_mainfile(filepath=str(root/'paver.blend'),compress=True)
for mode in ('NORMAL','AO','EMIT'):
    size=1024 if mode!='AO' else 512
    image=bpy.data.images.new(mode,width=size,height=size,alpha=False)
    image.colorspace_settings.name='Non-Color'
    target.image=image
    result=bpy.ops.object.bake(type=mode)
    assert 'FINISHED' in result
    data=np.empty(size*size*4,dtype=np.float32)
    image.pixels.foreach_get(data)
    data=data.reshape((size,size,4))[:,:,:3]
    print(mode,'means',data.mean(axis=(0,1)),'range',data.min(),data.max(),flush=True)
    assert data.max()-data.min()>.1,mode
    image.filepath_raw=str(cache/(mode+'.png'))
    image.file_format='PNG'
    image.save()
