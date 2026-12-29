"""Quantize known static Blender mesh streams. No runtime decoder required."""
import numpy as np
import json,struct

def pack(raw,doc,offset):
    blob=raw[offset+8:]
    attrs={}
    for primitive in doc['meshes'][0]['primitives']:
        for name,index in primitive['attributes'].items():
            accessor=doc['accessors'][index]
            attrs[accessor['bufferView']]=(name,accessor)
    doc['nodes'][0]['scale']=[4]*3
    doc.setdefault('extensionsUsed',[]).extend(['KHR_mesh_quantization','KHR_texture_transform'])
    doc.setdefault('extensionsRequired',[]).extend(['KHR_mesh_quantization','KHR_texture_transform'])
    for m in doc['materials']:
        info=m['pbrMetallicRoughness'].get('baseColorTexture')
        if info:info['extensions']={'KHR_texture_transform':{'scale':[4,4]}}
    out=bytearray()
    for i,v in enumerate(doc['bufferViews']):
        start=v['byteOffset']
        data=blob[start:start+v['byteLength']]
        if i in attrs:
            attr,a=attrs[i]
            assert 'byteStride' not in v
            if a['componentType']==5123 and attr=='COLOR_0':
                floats=np.frombuffer(data,dtype='<u2').reshape(a['count'],-1)[:,:3]/65535
                a['type']='VEC3'
            else:
                assert a['componentType']==5126
                floats=np.frombuffer(data,dtype='<f4').reshape(a['count'],-1)
            if attr in ('POSITION','TEXCOORD_0'):
                assert abs(floats).max()<=4
                ints=np.rint(floats*8191.75).astype('<i2')
                a['componentType']=5122
            elif attr=='NORMAL':
                ints=np.rint(floats*127).astype('i1')
                a['componentType']=5120
            elif attr=='COLOR_0':
                ints=np.rint(floats*255).astype('u1')
                a['componentType']=5121
            else:raise ValueError(attr)
            a['normalized']=True
            if 'min' in a:
                a['min']=ints.min(axis=0).tolist()
                a['max']=ints.max(axis=0).tolist()
            if ints.shape[1]==3:
                ints=np.pad(ints,((0,0),(0,1)))
                v['byteStride']=ints.strides[0]
            data=ints.tobytes()
        v.update(byteOffset=len(out),byteLength=len(data))
        out.extend(data)
        out.extend(b'\0'*(-len(out)%4))
    doc['buffers'][0]['byteLength']=len(out)
    js=json.dumps(doc,separators=(',',':')).encode()
    js+=b' '*(-len(js)%4)
    return raw[:8]+struct.pack('<II',28+len(js)+len(out),len(js))+b'JSON'+js+struct.pack('<I',len(out))+b'BIN\0'+out
