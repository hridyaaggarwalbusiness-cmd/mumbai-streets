"""Decoder-free packing for the Blender static prop kits. Run after GLB export."""
from pathlib import Path
from struct import pack, unpack_from
import json
import numpy as np

ROOT=Path(__file__).resolve().parents[1]/'public/models'

def compact(path):
    raw=path.read_bytes()
    size=unpack_from('<I',raw,12)[0]
    doc=json.loads(raw[20:20+size])
    if 'KHR_mesh_quantization' in doc.get('extensionsUsed',[]):return
    blocks=[]
    for view in doc['bufferViews']:
        start=28+size+view.get('byteOffset',0)
        blocks.append(raw[start:start+view['byteLength']])
    visited=set()
    for node in doc['nodes']:
        assert set(node)=={'name','mesh'}
        mesh=doc['meshes'][node['mesh']]
        assert len(mesh['primitives'])==1
        for name,index in mesh['primitives'][0]['attributes'].items():
            a=doc['accessors'][index]
            i=a['bufferView']
            if i in visited:
                assert name!='POSITION'
                continue
            visited.add(i)
            view=doc['bufferViews'][i]
            assert not a.get('byteOffset') and not view.get('byteStride')
            source=np.frombuffer(blocks[i],dtype={5126:'<f4',5123:'<u2'}[a['componentType']]).reshape(a['count'],-1)
            if name=='NORMAL':
                vals=np.rint(source*127).astype('i1')
                assert np.abs(source-vals/127.).max()<.004
                vals=np.pad(vals,((0,0),(0,1)))
                typ=5120
            elif name=='COLOR_0':
                assert a['normalized'] and source.dtype==np.uint16
                vals=np.rint(source/257.).astype('u1')
                typ=5121
            elif name=='TEXCOORD_0' and source.min()>=0 and source.max()<=1:
                vals=np.rint(source*65535).astype('<u2')
                typ=5123
            elif name=='POSITION' and path.stem in ('curb','workshop','plazas'):
                # These instances compose their pose with the GLB node transform.
                # Keep coast and civil positions in metres for wind and pier scaling.
                radius=float(np.abs(source).max())
                vals=np.rint(source.astype(float)*(32767/radius)).astype('<i2')
                assert np.abs(source-vals*(radius/32767)).max()<.0004
                node['scale']=[radius]*3
                a.update(min=vals.min(axis=0).tolist(),max=vals.max(axis=0).tolist())
                vals=np.pad(vals,((0,0),(0,1)))
                typ=5122
            else:continue
            blocks[i]=vals.tobytes()
            a.update(componentType=typ,normalized=True)
            view['byteStride']=vals.strides[0]
    binary=bytearray()
    for v,block in zip(doc['bufferViews'],blocks):
        v.update(byteOffset=len(binary),byteLength=len(block))
        binary.extend(block)
        binary.extend(bytes(-len(binary)%4))
    doc['buffers'][0]['byteLength']=len(binary)
    doc['extensionsUsed']=doc['extensionsRequired']=['KHR_mesh_quantization']
    desc=json.dumps(doc,separators=(',',':')).encode()
    desc+=b' '*(-len(desc)%4)
    glb=pack('<4sIII4s',b'glTF',2,28+len(desc)+len(binary),len(desc),b'JSON')+desc+pack('<I4s',len(binary),b'BIN\0')+binary
    assert len(glb)<len(raw)
    print(path.stem,len(raw),'->',len(glb))
    path.write_bytes(glb)

if __name__=='__main__':
    for kit in ('plazas/plazas','curb/curb','workshop/workshop','infrastructure/civil','coast/coast'):
        compact(ROOT/(kit+'.glb'))
