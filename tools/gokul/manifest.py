"""Check the blueprint digest, GLB index ranges and shipped texture headers."""
from collections import Counter
from pathlib import Path
from hashlib import sha256
import struct
import json

root = Path(__file__).resolve().parents[2]
assets = root / "public" / "society"
doc = root / "docs" / "gokul"
survey = json.loads((assets/"society-layout.json").read_text())
source = doc / "blueprint" / "Gokuldham-Entrance.html"
assert sha256(source.read_bytes()).hexdigest() == survey["sha256"]

def record(p):
    a = p.read_bytes()
    return dict(path=p.relative_to(root).as_posix(), bytes=len(a), sha256=sha256(a).hexdigest())

report = dict(blueprint=record(source), survey=record(assets/"society-layout.json"),
              shells=[], textures=[], decoding=[], files=0, bytes=0)
for key in ("entrance", "a", "b", "cd", "court", "garden"):
    folder = root / "blender" / "society"
    file = assets/(key+".glb")
    data = file.read_bytes()
    magic,ver,length,size,chunk = struct.unpack_from("<4sIII4s", data)
    assert (magic,ver,length,chunk)==(b"glTF",2,len(data),b"JSON")
    gltf = json.loads(data[20:20+size])
    assert "EXT_meshopt_compression" in gltf["extensionsRequired"]
    assert not any("uri" in buf for buf in gltf["buffers"])
    triangles = Counter()
    for node in gltf["nodes"]:
        if "mesh" not in node:
            continue
        level = int(node["name"].split("__")[1])
        assert 0 <= level <= 3
        for prim in gltf["meshes"][node["mesh"]]["primitives"]:
            assert {"POSITION","NORMAL","TEXCOORD_0","COLOR_0"} <= set(prim["attributes"])
            assert prim.get("mode",4)==4
            indices = gltf["accessors"][prim["indices"]]["count"]
            assert indices%3 == 0
            for lod in range(level+1):
                triangles[lod] += indices//3
    extra = assets/(key+".json")
    meta = json.loads(extra.read_text())
    report["shells"].append(dict(model=record(file), source=record(folder/(key+".blend")),
        script=record(folder/(key+".py")), compression=gltf["extensionsRequired"],
        cumulativeMeshTriangles=[triangles[i] for i in range(4)],
        signage=len(meta["signs"]), instances=Counter(i[2] for i in meta["instances"]),
        metadata=record(extra)))
for file in sorted((assets/"textures").rglob("*")):
    if not file.is_file():
        continue
    if file.parent.name=="basis":
        report["decoding"].append(record(file))
        continue
    item = record(file)
    if file.suffix==".ktx2":
        data = file.read_bytes()
        assert data.startswith(b"\xABKTX 20\xBB\r\n\x1A\n")
        width,height = struct.unpack_from("<2I",data,20)
        levels, = struct.unpack_from("<I",data,40)
        assert min(width,height)>=1024 and levels>=11
        item.update(width=width,height=height,mipLevels=levels)
    report["textures"].append(item)
shipped = [p for p in assets.rglob("*") if p.is_file()]
report.update(files=len(shipped),bytes=sum(p.stat().st_size for p in shipped))
(doc/"manifest.json").write_text(json.dumps(report,indent=2)+"\n")
print(report["files"],report["bytes"],"bytes")
for s in report["shells"]:
    print(s["model"]["path"],s["cumulativeMeshTriangles"],sum(s["instances"].values()))
