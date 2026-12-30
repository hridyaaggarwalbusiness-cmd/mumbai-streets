"""blender -b --factory-startup -t 2 --python-exit-code 1 -P blender/society/build.py -- entrance a b cd garden court"""
import sys,json,os,subprocess,importlib,tempfile
from pathlib import Path
import bpy

HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE))
from kit import Kit
out=HERE.parents[1]/'public/society'
pack=os.environ.get('GLTFPACK','gltfpack')
for item in sys.argv[sys.argv.index('--')+1:]:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version=0
    k=Kit()
    module=importlib.import_module(item)
    module.build(k)
    k.assemble()
    if hasattr(module,'finish'):module.finish()
    bpy.ops.wm.save_as_mainfile(filepath=str(HERE/(item+'.blend')),compress=True)
    with tempfile.TemporaryDirectory() as temp:
        src=str(Path(temp)/'raw.glb')
        bpy.ops.export_scene.gltf(filepath=src,export_format='GLB',export_vertex_color='ACTIVE',
            export_apply=True,export_animations=False,export_cameras=False,export_lights=False)
        subprocess.run([pack,'-i',src,'-o',str(out/(item+'.glb')),'-cc','-kv','-kn','-km','-noq'],check=True)
    def rounded(row):
        return [round(v,4) if isinstance(v,float) else v for v in row]
    data=dict(signs=list(map(rounded,k.signs)),instances=list(map(rounded,k.instances)))
    (out/(item+'.json')).write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')))
