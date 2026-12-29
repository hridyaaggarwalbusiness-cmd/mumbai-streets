# Central suburban railway

Run from the checkout root with Blender 4.3.2.

```sh
blender --background --factory-startup -t 1 --python-exit-code 1 --python blender/rail/build.py -- test-output/rail
```

The optional final argument saves two Cycles views per asset. The script creates the editable `suburban.blend`, quantized `public/models/rail/*.glb` and a measured manifest. It checks the dimensions, UVs, tints and vertices after Blender reimport. The source uses the shared construction helpers, grain texture and decoder-free GLB writer in `blender/architecture`. The geometry is original. Each item remains independently editable in its source mesh by selecting linked shells.

The Blender origin of a train is the running rail between its bogies, with the cab facing −Y. The game maps the approved polyline to a twin broad-gauge track on a deck with rail heads at 10 m. The two six-car electric trains have opposing directions, with a 10 s scheduled station stop. Carriage doors are static. The west access bridge, stairs and ticket windows are scenery. These assets do not implement a playable rail service.
