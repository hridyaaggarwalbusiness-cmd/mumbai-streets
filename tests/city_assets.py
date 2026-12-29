"""Audit exported city content, landmark access and registry digests without a browser."""
from collections import Counter
from pathlib import Path
from math import dist
import json
import hashlib

ROOT = Path(__file__).resolve().parents[1]

def read(path):
    return json.loads((ROOT / path).read_text())

registry = read('ASSET_REGISTRY.json')
plan = read('CITY_PLAN.json')
for item in [registry['plan'], *registry['production'], *registry['sources'], *registry['texturesAndBuffers']]:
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
                      stops=len(stops),districts=report),indent=2))
