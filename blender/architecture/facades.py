"""Two orthographic views per building for the alpha-tested mid-distance atlas."""
import bpy
from mathutils import Vector
from pathlib import Path

def render_faces(scene,obj,m,dest):
    dest.mkdir(parents=True,exist_ok=True)
    scene.render.film_transparent=True
    scene.render.image_settings.color_mode='RGBA'
    scene.render.image_settings.file_format='PNG'
    scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value=1.09
    scene.view_settings.look='AgX - Medium High Contrast'
    scene.view_settings.exposure=.55
    lo=[min(v[i] for v in obj.bound_box) for i in range(3)]
    hi=[max(v[i] for v in obj.bound_box) for i in range(3)]
    cam=scene.camera
    centre=sum((Vector(v) for v in obj.bound_box),Vector())/8
    for i,vec in enumerate([(0,-1,0),(1,0,0)]):
        direction=Vector(vec)
        cam.location=centre+direction*obj.dimensions.length*2
        cam.rotation_euler=(-direction).to_track_quat('-Z','Y').to_euler()
        w=hi[i]-lo[i]; h=hi[2]-lo[2]
        scene.render.pixel_aspect_x=max(1,w/h)
        scene.render.pixel_aspect_y=max(1,h/w)
        cam.data.ortho_scale=max(w,h)*1.006
        scene.render.filepath=str(dest/f'{obj.name}-{i}.png')
        bpy.ops.render.render(write_still=True)
