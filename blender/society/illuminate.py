"""Cosine sky-visibility, diffuse bounce and occluded night-spill atlas.
blender -b --factory-startup -t 2 -P blender/society/illuminate.py
"""
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from math import pi,sin,cos,sqrt
from pathlib import Path
import bpy
import numpy as np
base=Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
for key in ('entrance','garden','cd','a','b','court'):
    with bpy.data.libraries.load(str(base/(key+'.blend'))) as (src,dst):
        dst.objects=[o for o in src.objects if '__' in o and '__0__' not in o and
            not any(w in o for w in ['gateWest','gateEast','officeDoor','__glass','__bottle','__paving','__light','mosaic'])]
    for obj in dst.objects:
        bpy.context.scene.collection.objects.link(obj)
geo=[];polys=[];tone=[]
for o in bpy.context.scene.objects:
    if o.type!='MESH':continue
    m=o.data;org=len(geo)
    geo.extend(v.co.copy() for v in m.vertices)
    col=m.color_attributes.get('Tint')
    for f in m.polygons:
        polys.append([i+org for i in f.vertices])
        tone.append(sum(col.data[f.loop_start].color[:3])/3 if col else .42)
tree=BVHTree.FromPolygons(geo,polys)
W,H=512,320
buf=np.ones((H,W,4),dtype='f')
lights=[(353,1343,91,1.15,0),(353,190,70,.52,0),(-64,308,56,1.25,0),(353,766,87,.4,0),(473,1456,82,.2,1.1),(477,1570,82,.21,.95),(570,1516,75,.08,.85),(2028,533,93,.56,0),(2077,702,73,1.1,0),(2110,899,62,.83,0),(1290,343,61,.82,0),(1518,322,87,1,0),(726,341,76,1,0),(624,1115,69,1,0),(1175,1066,68,1,.22),(1470,1031,76,.57,.31),(1810,1075,80,1,0),(1711,310,63,.76,0)]
lamps=[(Vector((.03*x,-.03*z,.03*y)),a,b) for x,z,y,a,b in lights]
N=12
hemi=[Vector((cos(j*2.4)*sqrt((j+.5)/N),sin(j*2.4)*sqrt((j+.5)/N),sqrt(1-(j+.5)/N))) for j in range(N)]
for j in range(H):
    for i in range(W):
        p=Vector((-.0-6.4+(i+.5)*.15,-4.5-(j+.5)*.15,.105))
        ao=0;bounce=0
        for ray in hemi:
            _,normal,index,d=tree.ray_cast(p,ray,6)
            if d is not None:
                ao+=1/(1+d*1.6)
                bounce+=tone[index]*max(.05,-normal.dot(ray))/(1+d*.32)
        warm=cool=0
        for light,yellow,blue in lamps:
            delta=light-p
            d=delta.length
            if d>6.6: continue
            if tree.ray_cast(p,delta,max(.01,d-.31))[0] is not None: continue
            strength=(1-(d/6.6)**2)**2*delta.z/(d+.1)
            warm+=strength*yellow;cool+=strength*blue
        buf[j,i,:]=(max(.15,1-ao/N),min(1,warm),min(1,cool),min(1,.5+.5*bounce/N))
img=bpy.data.images.new('Diffuse visibility',width=W,height=H,alpha=True)
img.colorspace_settings.name='Non-Color'
img.alpha_mode='CHANNEL_PACKED'
img.pixels.foreach_set(buf.ravel())
img.filepath_raw=str(base.parents[1]/'public/society/textures/court-light.png')
img.file_format='PNG'
img.save()
print('Mean and maximum by channel',buf.mean((0,1)),buf.max((0,1)))
