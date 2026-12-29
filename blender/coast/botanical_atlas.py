"""Bake creeks and palms into cutout cards for the far midground."""
import bpy,json,sys
from mathutils import Vector
from pathlib import Path
src=Path(__file__).resolve().parent
dest=src.parents[1]/'public/models/coast'
bpy.ops.wm.open_mainfile(filepath=str(src/'coast.blend'))
sc=bpy.context.scene
sc.render.film_transparent=True
sc.render.image_settings.file_format='PNG'
sc.render.image_settings.color_mode='RGBA'
sc.render.resolution_x=192;sc.render.resolution_y=256;sc.cycles.samples=3
sc.render.resolution_percentage=100
camera=sc.camera
sc.view_settings.view_transform='Standard'
sc.world.color=(.73,.79,.84)
models=json.loads((dest/'terrain.json').read_text())['models'][:10]
atlas=bpy.data.images.new('Creek billboards',width=192*5,height=256*2,alpha=True)
import numpy as np
pixels=np.zeros((2*256,192*5,4),dtype=np.float32)
dims={}
for i,name in enumerate(models):
    for o in sc.objects:o.hide_render=o.type=='MESH'and o.name!=name
    obj=sc.objects[name];x=obj.location.x
    h=max(obj.dimensions.z,obj.dimensions.x/.75)*1.06
    camera.data.ortho_scale=h
    z=obj.dimensions.z*.47
    camera.location=(x,-33,z)
    camera.rotation_euler=(Vector((x,0,z))-camera.location).to_track_quat('-Z','Y').to_euler()
    p=Path(sys.argv[sys.argv.index('--')+1]).resolve()/(name+'.png')
    sc.render.filepath=str(p)
    bpy.ops.render.render(write_still=True)
    img=bpy.data.images.load(str(p))
    a=np.asarray(img.pixels[:]).reshape(256,192,4)
    pixels[256*(1-i//5):256*(2-i//5),192*(i%5):192*(i%5+1),:]=a
    dims[name]=[round(h,3),round(z,3)]
atlas.pixels[:]=pixels.flatten()
atlas.filepath_raw=str(dest/'canopy.png');atlas.file_format='PNG';atlas.save()
(dest/'canopy.json').write_text(json.dumps(dims))
