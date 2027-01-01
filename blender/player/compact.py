"""Prepare the switchable mesh. The live skeleton and textures belong to driver.glb."""
import json
import struct
import sys
from pathlib import Path

folder = Path(sys.argv[1]) if len(sys.argv) > 1 else Path('.')
data = (folder / 'driver-lod1.glb').read_bytes()
size = struct.unpack_from('<I', data, 12)[0]
doc = json.loads(data[20:20+size])
blob = data[28+size:]
# gltfpack emits the Basis images before its contiguous Meshopt streams.
images = doc.pop('images')
assert sorted(i['bufferView'] for i in images) == list(range(len(images)))
views = doc['bufferViews'] = doc['bufferViews'][len(images):]
offset = min(v['extensions']['EXT_meshopt_compression']['byteOffset'] for v in views)
for v in views:
    ext = v['extensions']['EXT_meshopt_compression']
    assert v['buffer'] == 1 and ext['buffer'] == 0
    ext['byteOffset'] -= offset
for a in doc['accessors']:
    a['bufferView'] -= len(images)
    assert a['bufferView'] >= 0
blob = blob[offset:]
doc['buffers'][0]['byteLength'] = len(blob)
for k in ['samplers', 'textures']:
    doc.pop(k, None)
doc['materials'] = [{'name': m['name']} for m in doc['materials']]
doc['extensionsUsed'] = doc['extensionsRequired'] = ['KHR_mesh_quantization','EXT_meshopt_compression']
header = json.dumps(doc,separators=(',',':')).encode()
header += b' ' * (-len(header) % 4)
blob += b'\0' * (-len(blob) % 4)
out = struct.pack('<4s4I',b'glTF',2,28+len(header)+len(blob),len(header),0x4E4F534A)
out += header + struct.pack('<2I',len(blob),0x004E4942) + blob
(folder / 'driver-mesh.glb').write_bytes(out)
