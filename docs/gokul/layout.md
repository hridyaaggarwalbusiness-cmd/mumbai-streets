# Gokuldham survey

The supplied HTML is archived unchanged under blueprint/. Run `python tools/gokul/extract.py docs/gokul/blueprint/Gokuldham-Entrance.html` with Playwright and system Chromium to reproduce the survey and walkable floor function. The runtime uses the measurements and floor queries only. The meshes in the supplied document stay in the archive.

One unit is 30 mm. East is +X, south is +Z. The main floor at 1 becomes zero metres relative to the footpath. The 53-unit nominal eye height gives 1.59 m and the 100-unit residential pitch gives 3 m. Use the transformed bay coordinates and landing bounds, including the varying scale across B Wing. All 77 presets and Orbit, Walk and Fly were photographed for comparison. The reference file hash is recorded in public/society/society-layout.json.

The independent Blender material study uses a bevelled interlocking paver with a Cycles high-to-low bake. Source and inspection render are in blender/society/materials/. Packed roughness, pigment, AO, height and normals are delivered to the game as KTX2 textures.
