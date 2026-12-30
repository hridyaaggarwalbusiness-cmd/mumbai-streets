# Gulmohar Gully city integration

The map is north up. Use metres, +X east, +Y up, +Z south, origin at centre of 5000 m square. Road graphs and planning data use [x,z]. Game legacy z variable is -worldZ. Heading zero north, positive clockwise. Road samples carry {x,z,y} where y is road top. Graph edges {id,a,b,points,length,width,kind,name,oneway} connect node IDs, points in a to b order. Nodes {id,x,y,z,edges} list incident edge IDs. Driver forward (sin heading, -cos heading), right (cos heading, sin heading). Traffic keeps left.

Use Three r152 and Vite. Production GLB at public/models/<category>/<id>.glb with corresponding editable sources in blender/<category>. Metres, Blender Z up, converted glTF Y up. Face Blender -Y (GLB +Z). Floor at 0. Footprint centred at origin except shop fronts which extend into +Y in Blender with sill at Y=0. Lower-case filenames. Use UVs, PBR, shared materials, optimized combined meshes, embedded textures or common atlases, avoid per-object draw calls. Aim for <15k tris/ordinary model, <80k landmark, <2k prop. Prefer a handful of primitives per object. Simplify distant geometry, cache and dispose on eviction. Budget 33 ms/frame at 30 FPS, 128/256 m cells under test. Keep Blender rendering to two threads total during concurrent tasks.

District codes 1–12 in the order of the supplied reference panels. Core loop integration belongs to main coordinator. Test through HTTP on loopback, #still for deterministic ticks.

## Runtime

Vite uses index.html and src/main.js. It emits the city ES modules and loads the original driving systems together through the virtual:driver plugin in vite.config.js. The plugin preserves their shared state and builds the local GLB catalogue at compile time. New model IDs need a fresh build. Only the game and deployment assets belong in dist. The release contains no Blender executable, model generators, credentials or remote CDN dependencies.

- **Motion and routing** — src/city/network.js resamples the input polylines to at most 8 m and indexes them in 32 m cells. Separate height profiles distinguish ordinary roads at 2 m, flyover at 19 m, Sea Link up to 21 m and raised bridges. A 1.3 m vertical tolerance rejects unrelated decks. The renderer, lane queries, passenger bays and driver share the same arclength. Coincident samples are skipped. The small graph permits a Floyd–Warshall distance table, with partial first and last edges handled separately on every route. Direction is per traversal.
- **Driving and traffic** — src/game.js advances x, z, heading, steering and speed. The legal driving envelope uses road widths, player clearance and widened ends. The nearby traffic pool in src/city/commuters.js samples lanes, traffic phases and approach gaps. Vehicle contact uses both sets of oriented axes. The envelope excludes most fixed scenery. This does not give each individual prop a collision mesh.
- **Passenger jobs** — public/city/stops.json stores ID, district, coordinates, edge, arclength, category, access, side, service radius, demand and interaction. The dashboard ranks CNG stops by routed length and can pass the closest stop directly to the map when the cab is free. The pickup and delivery kerb is on the left for the arrival direction. src/routes.js seeds passenger offers, selects a destination and calculates journey length. src/hailers.js uses a stable shift sample and rain to determine availability. Some metadata is reserved for future businesses. src/shift.js, riders, fare, mood, ledger and shiftUI handle service and saves. src/city/atlas.js uses the same graph to update the route when the driver takes a different road.
- **Streaming** — the graph, broad terrain, railway and base road batches are resident. Building placements come in 512 m JSON tiles. The forward prefetch point is 75 m ahead. The default grouping is 128 m, with 256 m available through ?cell=256 for comparison. Tile names prefix the cell ID to handle rounded positions at boundaries. Buildings begin as instanced shells with baked elevations. A queue of up to five GLB loads replaces nearby shells and then the shop displays. The loader retains active references and releases unused geometry, images, textures and materials after 8.5 seconds when over 46 models. The threshold is a soft target.
- **Scenery** — roads use 256 m base and 128 m detail cells. The railway follows the supplied centreline, with two opposing six-car services at a rail height of 10 m. Canopies use close meshes, crossed atlas views and survey silhouettes. Civil, curb and workshop kits use shared instances. The latter two prefetch by nearby cells and then remain cached. The ground shader samples a shared 2048² mask calculated from placed footprint, sun and canopy geometry. This is generated entirely from game data. Near the cab, live shadows dominate. Directional shading fades in fog and shuts off at night. The mask streams asynchronously with a neutral fallback.
- **Diagnostics** — F2 displays the latest renderer and streaming statistics. The dedicated #still URL exposes a deterministic G test interface with the same physics, scene, renderer and controls. G.top uses an orthographic camera with reduced scenery, no HUD, no fog, no sky and no live shadows. The colour buffer is captured before returning to the normal view. The map overlay is drawn separately in tests/city_views.py. Neither the navigation canvas nor an aerial source is used as the overhead render.

## Offline asset preparation

Use a separate working tree for generation. Scripts replace generated files, including edited .blend files. Keep a commit of manual changes first. Blender 4.3.2, Python 3.11+, Shapely 2.2.0, NumPy, Pillow, Chromium and Playwright were used. The city sign renderer uses Noto Sans Devanagari Bold under /usr/share/fonts/truetype/noto and DejaVu Sans and Serif. Run from the root. Check the [shop](blender/shops/README.md), [rail](blender/rail/README.md) and [coast](blender/coast/README.md) instructions for the remaining source libraries and baked sheets.

```sh
mkdir -p test-output/faces test-output/buildings
python blender/architecture/texture.py
blender -b --factory-startup -t 1 --python-exit-code 1 -P blender/architecture/library.py -- home arcade tower works market station society naral crescent mill chapel wharf campus depot rise creek hospital cng thela container excavator kiosk shelter fountain stacks signalbox --render test-output/buildings --faces test-output/faces
python blender/architecture/atlas.py test-output/faces
python blender/architecture/check.py
blender -b --factory-startup -t 1 --python-exit-code 1 -P blender/infrastructure/civil.py -- test-output/civil
blender -b --factory-startup -t 1 --python-exit-code 1 -P blender/furniture.py -- curb test-output/curb
blender -b --factory-startup -t 1 --python-exit-code 1 -P blender/furniture.py -- workshop test-output/workshop
```

Compile after exporting the models. City seed 522082 and furniture seed 565383 keep placement fixed. The terrain step needs the final tiles. The furnishing script imports tools/frontage.py to clip the public walks and relies on the original indexed order of lots. The last two steps verify registry coverage and reference integrity.

```sh
python tools/city.py
python blender/coast/terrain.py
python tools/dress.py
python tools/occlusion.py
python tools/registry.py
python tests/city_assets.py
npm test
npm run build
```

Browser test commands are in [TEST_RESULTS.md](TEST_RESULTS.md). The rail, shop, coast, architecture and civil kits use different pivots, so retain the local transforms and mesh names when editing.

## Street lighting and materials

The offline lighting stage in `tools/light` rasterizes the compiled lots, roads and planting into a 3,072 × 3,072 height field over 5,120 m. A cosine-weighted 32-ray hemisphere integrates skylight and one diffuse bounce with sun visibility at street level. The filtered 2,048 × 2,048 light field is sampled in world space on paved surfaces and lower façades. Ambient occlusion and canopy masks come from `tools/occlusion.py`. High and Cinema add depth-based contact shading. The direct sun and nearby moving shadows run in the browser.

Twelve equirectangular probes use the same field. The seafront probe sits beside the promenade. A generation check prevents late arrivals from replacing the active district. Glass uses incidence-dependent Fresnel weighting. Both live mirrors use `src/city/planar.js`, with a clipped reflected camera and a world-to-clip matrix. The sea uses a horizontal plane, and rain uses the tangent at the current road contact, including the slope. The road and the water have separate render targets. Distance to shore, orientation, movement, preset and time determine when to recapture. The postprocess applies aerial haze, a warm highlight and cool shadow balance, and a fitted filmic curve before sRGB output.

`src/city/surfaces.js` owns a shared texture cache. Asphalt, pavers, cast trim and limewash use tangent-space normals and roughness maps. The four trim bands wrap around instanced geometry. Cracks, patches and tyre marks use a four-cell decal sheet. Near buildings use Blender meshes, intermediate façades add galleries and cornices, and distant shells use a baked atlas. Shadows use low-cost block envelopes outside the near tier. Batches for trees, urban fixtures, castings and plaza furniture upload the current instance range. The foliage tier uses cutout sprays on Blender branches and an atlas for distant canopies. Static road fixtures reserve space around poles before generating street trees.

## Rebuilding the new assets

All required baked outputs are committed. After changing the input city or its assets, use Blender 4.3.2, Python with NumPy, Pillow and Shapely 2.1 or later, and a C++17 compiler. See [plaza sources](blender/plazas/README.md) for authoring and reimport. From the project root run the following after the original architecture and planting exports.

```sh
python tools/frontage.py
python blender/plazas/place.py
python tools/pack_props.py
python tools/light/materials.py
python tools/light/bake.py
python tools/registry.py
python tests/city_assets.py
node blender/plazas/smoke.mjs
npm test
npm run build
```

The prop packer preserves image data, node names, indices and world dimensions. It quantizes compatible attributes before shipping. It keeps positions in metres for meshes whose shaders or assembly logic read local positions directly. The kit loader composes node scale for the other assets. Repeating the packing step on a packed kit is safe. The five libraries together shrink by 3,931,996 bytes.

## Vehicle priority

A shared approach cache uses the built road cross-sections, traffic lights and stop lines. Vehicles follow the lane around curves, reserve a junction before turning, hold behind a queue and yield to approaching or stationary autos. An opposing vehicle on the common section of Station slip holds incoming traffic outside the deck. Steering and collision detection still run during pilot drives. See `tests/traffic.mjs` for isolated checks at several time steps.
