import bpy,sys,os,numpy as np
from mathutils import Matrix
bpy.ops.wm.read_factory_settings(use_empty=True)
v='08'
bpy.ops.import_scene.fbx(filepath=os.path.abspath(f'Assets/Avatars/Adults/Male_Adult_{v}/Export/Male_Adult_{v}_facial.fbx'),use_anim=False,use_image_search=False)
rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
mesh=next(o for o in bpy.context.scene.objects if o.type=='MESH')
for b in rig.data.bones:b.name=b.name.replace(' ','_')
rig.name='Arjun';mesh.name='Driver'
for b in rig.pose.bones:b.matrix_basis=Matrix.Identity(4)
for key in list(mesh.data.shape_keys.key_blocks)[1:]:
 if key.name not in ['AU_45_Blink','AA_VI_10_aa','AA_VI_13_O','AA_VI_12_I','AU_01_InnerBrowRaiser','HB_07_MouthSmile']:mesh.shape_key_remove(key)
rig.scale*=.977
rig.location.z-=.01969
bpy.context.view_layer.update()
import bmesh
bm=bmesh.new();bm.from_mesh(mesh.data)
bmesh.ops.subdivide_edges(bm,edges=list(bm.edges),cuts=1,use_grid_fill=True)
# Allocate the second subdivision pass to projected silhouettes and high strain zones.
def detail(edge):
 x,y,z=edge.verts[0].co
 return (z>155 and y<-6.3 and z<174 and abs(x)<6.5) or (89<z<139 and abs(x)<20)
bmesh.ops.subdivide_edges(bm,edges=[e for e in bm.edges if detail(e)],cuts=1,use_grid_fill=True)
bm.to_mesh(mesh.data);bm.free()
data=mesh.data
p=np.array([v.co for v in data.vertices])
x,y,z=p.T
def gaussian(t):return np.exp(-t*t)
# Smooth the inserted loops while retaining eyelid and lip closure for all visemes.
edges=np.array([e.vertices[:] for e in data.edges])
a,b=np.r_[edges[:,0],edges[:,1]],np.r_[edges[:,1],edges[:,0]]
def relax(pts):
 return np.array([np.bincount(a,axis[b])/np.bincount(a) for axis in pts.T]).T
delta=(relax(p)-p)*np.where(z>154,.26,.38)[:,None]
# Refine nose, zygomatic arch, jaw and lips, taper below the chin.
delta[:,0]+=x*(.13*gaussian((z-165)/1.7)*gaussian((y+13.5)/2.3)-.048*gaussian((z-159)/3)*gaussian(y/13))
delta[:,1]-=.11*gaussian((z-161.5)/1.04)*gaussian(x/2)*gaussian((y+13)/1.5)
delta[:,1]-=.17*gaussian((z-166.3)/1.1)*gaussian((abs(x)-5)/1.6)*gaussian((y+9)/2.6)
# Asymmetric brush and taper.
t=np.clip((z-173)/8,0,1)
delta[:,0]+=t*t*1.28
delta[:,1]-=t*1.17*gaussian((y+8)/5)
delta[:,2]+=t*(.48*gaussian((x+2.1)/4)*gaussian((y+8)/6)+.2*np.sin(x*2.-y*.26))
# Compressive folds at waist, underarm and hem.
norm=np.array([v.normal for v in data.vertices])
waist=gaussian((z-104)/12)*gaussian((abs(x)-11)/9)
sleeve=gaussian((abs(x)-39)/7)*gaussian((z-125)/9)
knee=gaussian((z-44)/10)
offset=waist*(.29*np.sin(1.23*z+.51*x)+.16*np.sin(1.92*z-.65*x))
offset+=sleeve*.31*np.sin(abs(x)*1.1-z*1.16+y*.18)
offset+=knee*.23*np.sin(1.45*z+.91*x)
delta+=offset[:,None]*norm
for key in data.shape_keys.key_blocks:
 points=np.empty(len(p)*3,dtype='f')
 key.data.foreach_get('co',points)
 key.data.foreach_set('co',(points+delta.flatten()).astype('f'))
data.vertices.foreach_set('co',np.asarray(p+delta,dtype='f').flatten())
data.update()

for p in mesh.data.polygons:p.use_smooth=True
for m,k in zip(mesh.data.materials,['body','head','hair']):
 m.name=k;m.use_nodes=True
 nodes=m.node_tree.nodes;nodes.clear();link=m.node_tree.links.new
 def node(kind,x,y):
  n=nodes.new('ShaderNode'+kind);n.location=x,y;return n
 def img(f,x,y):
  t=node('TexImage',x,y);t.image=bpy.data.images.load(os.path.abspath(k+f+'.png'))
  if f in ('Normal','ORM'):t.image.colorspace_settings.name='Non-Color'
  return t
 bs=node('BsdfPrincipled',0,0)
 link(bs.outputs[0],node('OutputMaterial',370,0).inputs[0])
 col=img('' if k=='hair' else 'Color',-720,270)
 link(col.outputs[0],bs.inputs['Base Color'])
 if k=='hair':
  m.blend_method='CLIP';m.alpha_threshold=.36
  link(col.outputs[1],bs.inputs['Alpha'])
 else:
  normal=node('NormalMap',-310,-470)
  link(img('Normal',-720,-470).outputs[0],normal.inputs['Color'])
  link(normal.outputs[0],bs.inputs['Normal'])
  sep=node('SeparateColor',-310,-120)
  link(img('ORM',-720,-120).outputs[0],sep.inputs[0])
  link(sep.outputs[1],bs.inputs['Roughness'])
  link(sep.outputs[2],bs.inputs['Metallic'])
  g=bpy.data.node_groups.get('glTF Material Output')
  if not g:
   g=bpy.data.node_groups.new('glTF Material Output','ShaderNodeTree')
   g.interface.new_socket(name='Occlusion',in_out='INPUT',socket_type='NodeSocketFloat')
  occ=node('Group',-290,130);occ.node_tree=g
  link(sep.outputs[0],occ.inputs[0])
bpy.context.view_layer.update()
# Keep UV maps shared across independent clothing and body parts.
for idx,name in [(0,'Jeans'),(0,'Shoes'),(0,'Skin_Hands'),(1,'Eyes_Cornea')]:
 material=mesh.data.materials[idx].copy()
 material.name=name
 mesh.data.materials.append(material)
mesh.data.materials[0].name='Shirt'
mesh.data.materials[1].name='Skin_Head'
eye=mesh.data.materials[-1].node_tree.nodes.get('Principled BSDF')
eye.inputs['Coat Weight'].default_value=.94
eye.inputs['Coat Roughness'].default_value=.08
for poly in data.polygons:
 if poly.material_index==2:continue
 uv=np.mean([data.uv_layers.active.data[l].uv for l in poly.loop_indices],axis=0)
 u,v=uv[0]*640,640-uv[1]*640
 if poly.material_index==1:
  if v>546 and 128<u<218:poly.material_index=6
  continue
 x,y,z=poly.center
 if z<18 and v>440:poly.material_index=4
 elif v<279 and abs(u-320)>126:poly.material_index=3
 elif v>465 and abs(x)>43:poly.material_index=5
bpy.ops.object.select_all(action='DESELECT')
mesh.select_set(True)
bpy.context.view_layer.objects.active=mesh
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.mesh.separate(type='MATERIAL')
bpy.ops.object.mode_set(mode='OBJECT')
for obj in list(bpy.context.scene.objects):
 if obj.type!='MESH':continue
 obj.name='Arjun_'+obj.data.materials[0].name
 obj.data.name=obj.name
 if obj.name!='Arjun_Skin_Head':obj.shape_key_clear()
 print('PART',obj.name,len(obj.data.vertices),len(obj.data.polygons))

for i in list(bpy.data.images):
 if i.filepath.endswith(".tga"):bpy.data.images.remove(i)
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('driver.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=os.path.abspath('raw.glb'),export_animations=False,export_yup=True,export_tangents=True,export_morph_normal=True)
