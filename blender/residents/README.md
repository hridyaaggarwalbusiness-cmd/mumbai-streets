# Society character sources

Use the project root for these commands. The build takes the directory named by MH_SOURCE, defaulting to test-output/mh. It expects the following two subdirectories.

* mpfb2 is a checkout of https://github.com/makehumancommunity/mpfb2 at 9c4e3d58dda3e4b300818143049d997345bae2f9. Only data under src/mpfb/data is used.
* makehuman_system_assets contains the unpacked [CC0 system pack](https://files.makehumancommunity.org/asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip). Verify b542127a8e25547c7c29c19f2d1d2adb9a664c80396ecd694095dbc8028a0107 before extraction.

Use Blender 4.3.2, Node 24 with npm ci, Python 3.12 with numpy, scipy, Pillow and Basis Universal CLI 1.16.4 on PATH. Raw exports stay in test-output/residents.

1. First bake tangent-space folds with blender -b -t 2 --python-exit-code 1 -P blender/residents/bake.py. Run python blender/residents/atlas.py to rebuild the three shared textures.
2. Run bash blender/residents/build.sh Jethalal Bhide to fit the pilots, subdivide, export, compress and simplify. No arguments selects every design in people.py.
3. Run node tests/resident_assets.mjs Jethalal Bhide for index bounds, LOD hysteresis, weight and pose checks.
4. Build with npm run build and serve dist at port 4221. Run python tests/resident_views.py 4221 test-output/pilots to capture staged production-canvas views. Set GESTURES=1 to compare three moments per framing.

UVs and PBR maps are shared by the game. A raw GLB viewer shows the vertex tint without the shared surface. The ten supporting roles use the original pipeline. Do not run the original generator over the new designs.
