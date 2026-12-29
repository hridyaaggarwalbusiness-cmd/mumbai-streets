# Coastal scenery

From the repository root, with Blender 4.3.2, Python, NumPy and Shapely 2.1 or newer installed, run

```sh
mkdir -p test-output/coast
blender -b --factory-startup -t 1 --python blender/coast/coast.py -- test-output/coast
python blender/coast/terrain.py
blender -b --factory-startup -t 1 --python blender/coast/botanical_atlas.py -- test-output/coast
```

The first step builds 13 original procedural models, renders two inspection views, saves the editable .blend file, exports the GLB and reimports it to validate geometry, UVs and PBR materials. It uses the project's infrastructure script's mesh and surface helpers. The Cycles atlas is an orthographic projection of the ten vegetation models. The remaining meshes are two trawlers and a concrete wave breaker.

The terrain generator follows CITY_PLAN.json and generates a 5 m hill mesh with clearance margins outside driving surfaces. The three heights are 44, 70 and 89 metres above sea level. The road at the third peak requires a cut into the hillside and shifts the high point away from the centre. The tunnel sits beneath the second heightfield. Terrain outside the grid continues across land at turning areas. Vertical dock faces, promenade surf, palms and mangroves use the approved coastline and triangulated ground. Trees become crossed cutouts in the distance and cheap overhead silhouettes on the survey map. Broadleaf crowns are deliberately simplified, and the lighting and silhouette change at the LOD boundary.
