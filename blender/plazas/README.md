# Landmark forecourts

The 21 designs in `plazas.blend` are arranged for editing. Each mesh faces
Blender −Y with a floor-level pivot. The GLB keeps every item at its origin
so Three.js can instance it. The material uses a shared UV sheet of original
Marathi and English signs plus a worn paint swatch multiplied by per-corner
tints. The lettering uses Noto Sans Devanagari Bold and DejaVu Sans Bold.

The release includes 118 fixtures, four parked vehicles and 44 pedestrian positions at the twelve
landmarks. Each row of `sites.json` stores a name, world X and Z in metres,
and a rotation in radians about Three.js Y. The game supplies the people.

## Rebuild

Run these commands from the repository root. Blender 4.3.2, Shapely 2,
Pillow with complex text support, and the two fonts above were used.
The existing packed plate image is enough unless changing the sign designs.

```sh
python blender/plazas/paint.py
blender -b --factory-startup -t 1 --python-exit-code 1 -P blender/plazas/build.py -- test-output/plazas
python tools/pack_props.py
python tools/frontage.py
python blender/plazas/place.py
node blender/plazas/smoke.mjs
```

The Blender step regenerates the blend from the procedural model source,
exports to `public/models/plazas`, imports that GLB, checks dimensions,
triangle counts, UVs and tints, and renders two contact sheets. Omit the
last two arguments to skip rendering.

Regenerate placements after changing the fronts, city lots, furniture or
coastal planting. The compiler checks oriented footprints against existing
buildings, furniture and trees. It uses the paved areas from
`tools/frontage.py`, which account for roads, railway and water. A 5.9 m
central corridor reserves the pedestrian route and edging. Props fill
the aprons while leaving the ride network unchanged.

The Node smoke test visits every placement in all weather modes and
quality settings with the real GLTFLoader, stubbing image decoding and
Canvas. Reported triangle and batch counts cover the fixtures and
contact decals. They exclude people, parked vehicles, shadows and any reflection passes.
