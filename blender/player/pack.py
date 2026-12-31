"""Embed compressed Basis images in Blender's GLB then compress geometry."""
from pathlib import Path
import json,struct,sys
d=Path('raw.glb').read_bytes();size=struct.unpack_from('<I',d,12)[0]
j=json.loads(d[20:20+size]);payload=bytearray(d[28+size:])
j['asset']['copyright']='Derived from Microsoft Rocketbox under MIT license, Copyright (c) 2020 Microsoft'
for key in ('extensionsUsed','extensionsRequired'):
 j.setdefault(key,[]).append('KHR_texture_basisu')
for i in j['images']:
 img=Path(i['name']+'.ktx2').read_bytes()
 j['bufferViews'][i['bufferView']]={'buffer':0,'byteOffset':len(payload),'byteLength':len(img)}
 i['mimeType']='image/ktx2';payload+=img;payload+=bytes(-len(payload)%4)
for t in j['textures']:
 t['extensions']={'KHR_texture_basisu':{'source':t.pop('source')}}
for m in j['materials']:
 if m['name']=='hair':m.update(alphaMode='MASK',alphaCutoff=.37)
 else:m['doubleSided']=False
j['buffers'][0]['byteLength']=len(payload)
b=json.dumps(j).encode();b+=b' '*(-len(b)%4)
Path('tex.glb').write_bytes(struct.pack('<4sIII4s',b'glTF',2,len(b)+len(payload)+28,len(b),b'JSON')+b+struct.pack('<I4s',len(payload),b'BIN\0')+payload)
