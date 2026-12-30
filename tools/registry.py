"""Read measured production geometry and link every GLB to its editable source."""
from pathlib import Path
from collections import Counter
import json,struct,hashlib
root=Path(__file__).resolve().parents[1]
def path(p):return p.relative_to(root).as_posix()
def read(p):return json.loads((root/p).read_text())
def size(p):return dict(path=path(p),bytes=p.stat().st_size,sha256=hashlib.sha256(p.read_bytes()).hexdigest())
def files(pattern):return sorted(root.glob(pattern))
arch=read('blender/architecture/manifest.json')
plan=read('CITY_PLAN.json')
sources=[p for p in files('blender/**/*.blend') if 'society' not in p.parts] # Society uses a separate streaming manifest.
modelList=[]
fixtures=Counter(a[0] for a in read('public/city/furniture.json'))
plazaSites=Counter(a[0] for a in read('public/models/plazas/sites.json'))
placements=Counter()
for tile in files('public/city/*_*.json'):
 for row in json.loads(tile.read_text()):placements[row[6]]+=1
for p in files('public/models/**/*.glb'):
 folder=p.parent.name
 if folder=='architecture':name=arch[p.stem]['source']
 elif folder=='rail':name='suburban.blend'
 else:name=p.with_suffix('.blend').name
 source=root/'blender'/folder/name
 if not source.exists():raise ValueError(str(source))
 data=p.read_bytes()
 magic,version,length,sz,kind=struct.unpack_from('<4sIII4s',data)
 assert (magic,version,kind)==(b'glTF',2,b'JSON') and length==len(data)
 doc=json.loads(data[20:20+sz])
 meshes=doc['meshes']
 primitives=[prim for mesh in meshes for prim in mesh['primitives']]
 def count(pr):return doc['accessors'][pr['indices'] if 'indices' in pr else pr['attributes']['POSITION']]['count']//3
 assert all(pr.get('mode',4)==4 for pr in primitives)
 assert all('uri' not in image for image in doc.get('images',[]))
 item=dict(**size(p),source=path(source),meshes=len(meshes),triangles=sum(map(count,primitives)),primitives=len(primitives),materials=len(doc.get('materials',[])),embeddedImages=len(doc.get('images',[])),extensions=doc.get('extensionsUsed',[]))
 if folder=='architecture':item.update(metres=arch[p.stem]['dimensions'],compiledLots=placements[p.stem])
 if folder in ['curb','workshop']:
  item['items']=read('public/models/'+folder+'/index.json')
  for obj in item['items']:
   obj['placements']=fixtures[folder+'/'+obj['name']]
   assert obj['placements']>0 and any(n.get('name')==obj['name'] for n in doc['nodes'])
  assert sum(o['tris'] for o in item['items'])==item['triangles']
 elif folder=='plazas':
  item['forecourt']=read('public/models/plazas/index.json')
  for design in item['forecourt']:
   design['placements']=plazaSites[design['name']]
   assert design['placements']>0 and any(n.get('name')==design['name'] for n in doc['nodes'])
  assert sum(o['tris'] for o in item['forecourt'])==item['triangles']
 elif len(meshes)>1:item['nodes']=[n.get('name') for n in doc['nodes']]
 modelList.append(item)
assert set(path(p) for p in sources)==set(m['source'] for m in modelList)
textures=[p for pattern in ['assets/*','public/models/**/*','blender/**/*','public/city/*'] for p in files(pattern) if p.suffix in ('.jpg','.png','.webp','.bin') and p.name!='boards.jpg']
def license(p):
 if p.name.startswith('scan-'):return 'Poly Haven • CC0, see CREDITS.txt'
 if p.name in ('plaster.jpg','grain.jpg'):return 'Poly Haven Worn Plaster Wall • CC0, see CREDITS.txt'
 if p.name=='signs.webp':return 'Original lettering using Noto Sans Devanagari and DejaVu, see CREDITS.txt'
 if p.parent.name!='assets':return 'Original for Gulmohar Gully'
 if p.stem in ('crowd','crowdMask','seated'):return 'Microsoft Rocketbox • MIT, see CREDITS.txt'
 if p.stem in ('leaf','timber','gulmohar','asphaltNormal','roadway'):return 'CC0 sources, see CREDITS.txt'
 return 'Inherited game asset, see CREDITS.txt'
total=dict(glb=len(modelList),editableBlends=len(sources),fileBytes=sum(o['bytes'] for o in modelList),meshTriangles=sum(o['triangles'] for o in modelList),newPropDesigns=len(fixtures),newPropSites=sum(fixtures.values()))
total.update(forecourtDesigns=len(plazaSites)-3,forecourtSites=sum(plazaSites.values())-plazaSites['person']-plazaSites['bus']-plazaSites['truck'],
             forecourtPedestrians=plazaSites['person'],forecourtVehicles=plazaSites['bus']+plazaSites['truck'])
metadata=[size(root/f'public/models/{kit}/sites.json') for kit in ['light','plazas']]
db=dict(summary=total,siteData=metadata,lightingTools=[path(p) for p in files('tools/light/*') if p.suffix in ('.py','.cpp')],plan=dict(**size(root/'CITY_PLAN.json'),name=plan['CITY_PLAN']['name']),rights='Original models and procedural art made for this project. No third-party licence granted here. Component and inherited asset notices in CREDITS.txt.',optimization='Triangle counts sum unique GLB meshes before reuse. They are not per-frame statistics. Quantized models list extensions per file. Runtime uses distance culling, shared materials, batched prop instances and baked facade and canopy atlases.',sources=[size(p) for p in sources],generators=[path(p) for p in files('blender/**/*.py')],texturesAndBuffers=[dict(**size(p),rights=license(p)) for p in textures],production=modelList)
(root/'ASSET_REGISTRY.json').write_text(json.dumps(db,ensure_ascii=False,indent=2)+'\n')
print(total)
