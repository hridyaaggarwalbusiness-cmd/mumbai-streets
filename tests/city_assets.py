"""Audit exported city content, landmark access and registry digests without a browser."""
from collections import Counter
from pathlib import Path
from math import dist
from PIL import Image
import json
import hashlib

ROOT = Path(__file__).resolve().parents[1]

def read(path):
    return json.loads((ROOT / path).read_text())

registry = read('ASSET_REGISTRY.json')
plan = read('CITY_PLAN.json')
for item in [registry['plan'], *registry['production'], *registry['sources'], *registry['texturesAndBuffers'], *registry['siteData']]:
    path = ROOT / item['path']
    assert path.stat().st_size == item['bytes'], path
    assert hashlib.sha256(path.read_bytes()).hexdigest() == item['sha256'], path

models = {i['path'] for i in registry['production']}
assert {str(p.relative_to(ROOT)) for p in ROOT.glob('public/models/**/*.glb')} == models
assert {i['source'] for i in registry['production']} == {i['path'] for i in registry['sources']}
tiles = read('public/city/tiles.json')
paths = [f'public/city/{a}_{b}.json' for a, b in tiles]
assert len(set(paths)) == len(paths)
assert set(paths) == {str(p.relative_to(ROOT)) for p in ROOT.glob('public/city/*_*.json')}
lots = [lot for path in paths for lot in read(path)]
shops = read('public/city/shops.json')
assert len(shops) == 30
for name in shops:
    assert f'public/models/shops/{name}.glb' in models
for x,z,angle,w,d,h,name,district,seed,tenants in lots:
    assert 1 <= district <= 12
    assert name == 'court' or f'public/models/architecture/{name}.glb' in models, name
    assert all(0 <= n < len(shops) for n in tenants or []), tenants
fixtures = Counter(row[0] for row in read('public/city/furniture.json'))
assert fixtures == Counter({
    Path(model['path']).stem+'/'+piece['name']:piece['placements']
    for model in registry['production'] for piece in model.get('items',[])
})
plazas=Counter(row[0] for row in read('public/models/plazas/sites.json'))
assert plazas.pop('person')==44
assert plazas.pop('bus')==plazas.pop('truck')==2
assert plazas==Counter({design['name']:design['placements'] for model in registry['production']
                        for design in model.get('forecourt',[])})
atlas=ROOT/'public/models/light'
assert Image.open(atlas/'bounce.webp').size==(2048,2048)
assert Image.open(atlas/'wear.webp').mode=='RGBA'
for name in ['trim','paving','plaster','tar']:
    for layer in ['n','r']:
        assert Image.open(atlas/f'{name}-{layer}.webp').size==(512,512)
for name in ['asphalt','brick','lime','cement','hide']:
    for layer in 'cnr':
        pixels=2048 if name=='asphalt' and layer=='n' or name in ('asphalt','brick','lime') and layer=='c' else 1024
        with Image.open(atlas/f'scan-{name}-{layer}.webp') as scan:
            assert scan.size==(pixels,pixels) and scan.mode=='RGB'
assert Image.open(atlas/'scan-sky.webp').size==(2048,512)
probes=read('public/models/light/sites.json')
assert len(probes)==12
for i,(xy,landmark) in enumerate(zip(probes,plan['LANDMARKS']),1):
    if i==5:
        assert xy in plan['ROADS']['edges'][7]['points']
    else:
        assert xy==landmark['approach_xz_m']
    with Image.open(atlas/f'probe-{i}.webp') as image:
        assert image.size==(512,256) and image.getextrema()[0][1]>image.getextrema()[0][0]
stops = read('public/city/stops.json')
assert len(stops) == len({s['id'] for s in stops})
assert len([s for s in stops if s['landmark']]) == len(plan['LANDMARKS']) == 12
clearance = {'society':18,'mill':21,'chapel':6}
report = []
for i, building in enumerate(plan['LANDMARKS'],1):
    stop, = (s for s in stops if s['landmark'] == i)
    lot, = (p for p in lots if p[6] == stop['category'])
    assert stop['name'] == building['name'] and stop['district'] == lot[7] == i
    assert stop['edge'] == building['edge']
    delta = dist(building['anchor_xz_m'],lot[:2])
    error = dist(building['approach_xz_m'],[stop['x'],stop['z']])
    assert error < .02 and delta <= clearance.get(lot[6],0) + .02, stop['name']
    report.append(dict(district=i,name=stop['name'],stops=sum(s['district']==i for s in stops),
                       edge=stop['edge'],approachErrorM=round(error,3),footprintOffsetM=round(delta,2)))
print(json.dumps(dict(modelFiles=len(models),tiles=len(tiles),lots=len(lots),propSites=fixtures.total(),
                      forecourtSites=plazas.total(),probes=len(probes),stops=len(stops),districts=report),indent=2))
