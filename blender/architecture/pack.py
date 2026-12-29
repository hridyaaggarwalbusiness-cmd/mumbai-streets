"""Pack static Blender meshes into three PBR classes with decoder-free quantization.

The Blender Debian 4.3 add-on crashes in primitive_split on some repeated exports.
This writer reads Blender's triangulated, face-varying data and verifies the result
with Blender's independent glTF importer in library.py.
"""
import json, math, struct
from pathlib import Path
from collections import defaultdict
from mathutils import Vector

def pack(o,path):
    mesh=o.data
    mesh.calc_loop_triangles()
    tint=mesh.color_attributes['Tint'].data
    uv=mesh.uv_layers['Masonry'].data
    quant=2**math.floor(math.log2(32767/max(abs(v) for p in mesh.vertices for v in p.co)))
    data=bytearray()
    views=[]; acc=[]; prim=[]; materials=[]
    def chunk(raw,**options):
        data.extend(b'\0'*(-len(data)%4))
        views.append(dict(buffer=0,byteOffset=len(data),byteLength=len(raw),**options))
        data.extend(raw)
        return len(views)-1
    def accessor(buf,typ,component,n,**kw):
        acc.append(dict(bufferView=buf,componentType=component,type=typ,count=n,**kw))
        return len(acc)-1
    bins=defaultdict(list)
    for t in mesh.loop_triangles:
        bins[t.material_index].append(t)
    for slot,triangles in sorted(bins.items()):
        table={}; idx=[]; pos=[]; normals=[]; coords=[]; colors=[]
        for t in triangles:
            nv=mesh.polygons[t.polygon_index].normal
            normal=tuple(round(127*x) for x in (nv.x,nv.z,-nv.y))
            for k in t.loops:
                v=mesh.vertices[mesh.loops[k].vertex_index].co
                p=tuple(round(quant*x) for x in (v.x,v.z,-v.y))
                tex=tuple(uv[k].uv)
                color=tuple(round(x*255) for x in tint[k].color)
                key=(p,normal,tex,color)
                if key not in table:
                    table[key]=len(pos)
                    pos.append(p); normals.append(normal); coords.append((tex[0],1-tex[1])); colors.append(color)
                idx.append(table[key])
        n=len(pos)
        def view(items,fmt,size):
            pack_one=struct.Struct('<'+fmt).pack
            return chunk(b''.join(pack_one(*v) for v in items),byteStride=size,target=34962)
        attrs=dict(POSITION=accessor(view(pos,'3hx x',8),'VEC3',5122,n,
                                     min=list(map(min,zip(*pos))),max=list(map(max,zip(*pos)))),
                   NORMAL=accessor(view(normals,'3bx',4),'VEC3',5120,n,normalized=True),
                   TEXCOORD_0=accessor(view(coords,'2f',8),'VEC2',5126,n),
                   COLOR_0=accessor(view(colors,'4B',4),'VEC4',5121,n,normalized=True))
        big=n>=65535
        indices=chunk(struct.pack('<'+str(len(idx))+('I' if big else 'H'),*idx),target=34963)
        prim.append(dict(attributes=attrs,material=len(materials),
                         indices=accessor(indices,'SCALAR',5125 if big else 5123,len(idx))))
        mat=mesh.materials[slot]
        bs=mat.node_tree.nodes.get('Principled BSDF')
        pbr=dict(metallicFactor=round(bs.inputs['Metallic'].default_value,3),
                 roughnessFactor=round(bs.inputs['Roughness'].default_value,3))
        entry=dict(name=mat.name,pbrMetallicRoughness=pbr)
        if slot==0:pbr['baseColorTexture']=dict(index=0)
        if slot==2:entry['emissiveFactor']=[.74,.407,.13616]
        materials.append(entry)
    image=chunk(Path(__file__).with_name('grain.jpg').read_bytes())
    data.extend(b'\0'*(-len(data)%4))
    doc=dict(asset=dict(version='2.0',generator='Gulmohar Gully | Blender 4.3.2'),
             extensionsUsed=['KHR_mesh_quantization'],extensionsRequired=['KHR_mesh_quantization'],
             scene=0,scenes=[dict(nodes=[0])],
             nodes=[dict(name=o.name,mesh=0,scale=[1/quant]*3,extras=dict(width=o['frontage'],depth=o['depth']))],
             meshes=[dict(name=o.name,primitives=prim)],materials=materials,
             textures=[dict(source=0)],images=[dict(bufferView=image,mimeType='image/jpeg',name='Masonry')],
             buffers=[dict(byteLength=len(data))],bufferViews=views,accessors=acc)
    raw=json.dumps(doc,separators=(',',':')).encode()
    raw+=b' '*(-len(raw)%4)
    out=struct.pack('<4sIII4s',b'glTF',2,28+len(raw)+len(data),len(raw),b'JSON')
    path.write_bytes(out+raw+struct.pack('<I4s',len(data),b'BIN\x00')+data)
