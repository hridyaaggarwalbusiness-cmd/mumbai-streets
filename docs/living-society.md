# Living Gokuldham

Use the map’s society visit, then press **F** to walk as Arjun. A new society save starts at 5 pm. Look for cricket near the mosaic, the group outside the shop and Bhide at the scooter. A simulation hour takes 90 seconds of play. Weather and lighting still follow the original game controls.

| Control | Action |
| --- | --- |
| J or the dialogue button | Talk to a nearby resident |
| 1, 2, 3 | Chat, offer help or arrange a pickup when offered |
| Esc | End the conversation |
| B in the society auto | Sound the horn when there is no fare |
| E on the Gada landing | Enter the shared home through the existing staircase door |
| E near the inside of that door | Return to the landing |

To complete a message, speak to the person named in the reply. When a resident books a trip, return to the auto and follow the route to Manik Tailors. Stop on the left, then use the existing fare controls. Pickup starts on the road. The resident uses the same rig at the kerb and aboard the auto.

## World and persistence

The survey defines geometry and anchors. The household registry in `src/life/places.js` owns flat assignments. B101, B102, B103 and B104 refer to the same object. One set of room walls, openings and furniture bounds is shared by the scene, Arjun's collision controller and the offline bake. The living room, kitchen, study and bedroom connect internally. Other flats use lobby and balcony locations with private time offscreen. A101 and A102 use the two first-floor A bays. Supporting residents occupy spare upper bays. Pinku visits through the entrance.

The simulation keeps a separate local browser save under `gulmohar.society.v1`. It stores the clock, positions, neighbour relationships, trust, visit counts, reputation and a pending message. The shift ledger, exports and Arjun's bag retain their own formats. A reload evaluates current schedules again. The game clock stops when play stops. A pending lift belongs to the live shift.

## Resident art

The twenty identities from the [reference notes](resident-references.md) use individually fitted MakeHuman HM08 meshes. The ten supporting residents keep their original GLBs. Both sets share the original schedules, collision system, room assignments, navigation and vehicle interactions. The only new inputs from the main loop are the renderer for texture format selection and the camera for projected size.

The [Blender production notes](../blender/residents/README.md) list the exact upstream revision, asset pack checksum and commands. Each of the new skins uses one mesh and one atlas material. It streams on demand. The shared 4096 square colour atlas uses 512 square face tiles for eight skin sources. Two smaller shared maps carry tangent-space detail and ambient occlusion, roughness and metalness. The principal facial UV region is sampled at approximately its native density in the source. Shape, colour and garment variation are embedded in each GLB. The shader adds a warm grazing-angle term for skin. This is an approximation.

All four LODs use one vertex buffer and one rig per character. The three reduced index sets are Meshopt encoded and decoded into the buffer when that character loads. The controller switches at approximately 345, 158 and 61 vertical pixels of projected height, with 10% hysteresis each way. It keeps the existing animation update intervals and conservative skinned culling sphere. This saves vertex processing and triangles at distance. Loaded identities retain their vertex buffers. On WebGL2 the loader compacts the seven relative morph targets. Each vertex addresses a range of nonzero displacements in one floating-point texture per rig. CPU vertex queries use the same offsets for ray tests. Each character has its own uniform values while sharing a material program and three surface maps. WebGL1 uses the original Three.js path.

The runtime adapts the existing poses to 54 bones including separate eye joints and 30 finger joints. Five expression targets and two knee corrections use GPU morphing. Shared rest, stride and speaking curves blend across chest and shoulders. Foot contact locks the forward component during stance within a slip tolerance. The existing two-link stair solve handles vertical reach. Neither the motion nor the faces are motion-captured. Clothing follows the skeleton. Automatic simplification and fitted garment panels can leave visible intersections.

## Reproduction

Run from the repository root with Node 22.12+ or 24, npm and Blender 4.3.2.

- `npm ci` installs the pinned navigation packages and gltfpack. The MIT wrapper runs independently of Three.js r152. The build keeps the WASM module in a separate asynchronous chunk.
- `npm run nav` rebuilds the tiled mesh and checks all balcony endpoints plus the main activity destinations. It uses the existing walkable floor, surveyed rails, public stairs and the shared home plan. Exposed flights are continuous surfaces with the player's discrete tread sampler for feet. The survey omits enclosed stairs, so residents use hidden Detour links between those lobbies and balcony bays.
- `bash blender/life/build.sh Jethalal Bhide` regenerates the pilot pair. Install the character sources first. Omit the names to rebuild both resident sets. The source photographs are excluded from the game.
- `npm test`, `npm run test:life` and the three Node tests for player access, boarding and contacts cover traffic, navigation, crowd separation, the full local day and the original player systems.
- Run `npm run build` and serve dist locally on port 4221. With Python Playwright and Chromium installed, run `python tests/life_play.py`, `python tests/player_checks.py test-output/player` and `python tests/society_checks.py test-output/society`.
- `python tests/life_profile.py 4221 test-output/after.json 30` uses the existing production #still harness and SwiftShader. Use 2 for the pilot. Run the same script against a separately built base checkout for comparison. The harness waits for nearby rigs, warms four draws, then takes 18 GPU-synchronized samples per view.
- `python tests/life_reel.py test-output/reel` captures the game with HUD using keyboard and movement controls. FFmpeg encodes four 1/45-second updates per video frame. The shots use staged starting positions. Playback rate is independent of the rendering computer's speed.

- `node tests/resident_assets.mjs` validates all 20 full and reduced ranges, skin weights, bind-pose scale, deformed coordinates, facial channels and hysteresis.
- `python tests/resident_cast.py test-output/cast` inspects five groups at rest and speaking on the production renderer at port 4221. These are staged inspection views.
- `python tests/resident_profile.py 4221 test-output/profile` captures every preset on the same courtyard walk. Use a separate production build of fca7be7 and a different port for the baseline. Use the same test script for both.

- `python tests/life_gpu.py 4210 4221 test-output/resident-gpu.json --residents` compares two 30-resident builds at the court and shop for every graphics preset. The test rejects a software renderer.

See the [resident comparisons and frame samples](checks/residents/README.md).

## Earlier review notes for the original rigs

The first in-game review led to fixes for stripped garment UVs, trouser intersections, missing contact shadows, absent equipment and players turning away from the pitch. The second led to corrected skin and cloth UV bands, more space between shop customers, bat and ball timing, facing the carrom board and more distinct home furnishings. A close camera test also caught an incorrect culling sphere on quantized skins. The sphere now accounts for the GLB transform.

The characters are stylized procedural models. Hair is sculpted geometry and expressions use bones. Cricket, washing and carrom are timed activity animations. No ball or cloth physics is simulated. Doors with private interiors use thresholds, and work and school take place offscreen. Stress testing on a hardware GPU, long-session memory profiling and a production character art pass remain open.

See the [production build measurements and raw samples](checks/life/README.md).

## Original character detail and stability checks

The second Blender pass adds independent brow, gaze, mouth and hand joints. The eyes move within the blink rig. Gesture weight drives wrist turns, and props attach to the right palm. The sari hem follows a partial thigh influence. Facial articulation follows speaking states with pauses and has no voice track.

The Blender build now runs detail.mjs after gltfpack. Meshoptimizer generates a reduced index list against the same vertices and stores it compressed in each GLB. The second range replaces the first beyond 8.5 metres and reverts below 7 metres to avoid rapid switches. The cast totals 164,336 triangles at full detail and 45,897 at distance, before frustum culling. A failed resident download can retry after 15 simulation seconds.

Additional checks from the repository root, using an original production build on localhost port 4210 and this branch on port 4221

- `node --expose-gc tests/life_soak.mjs` simulates six game days with 324,000 updates. It measures the AI and navigation heaps, including time away from the society. It does not draw frames.
- `python tests/life_rigs.py` loads all 30 skins, checks the two index ranges, validates joint transforms and samples renderer allocations across 24 visits.
- `python tests/life_compare.py 4210 4221 comparison.json` interleaves warm samples between builds on the same software renderer. Each pair alternates which build draws first.
- `python tests/life_gpu.py 4210 4221 hardware.json` requires Chromium with a GPU. It checks the renderer, then measures 450 animation frame intervals after 90 warmups at 960 × 540 per view. Frame intervals include display refresh limits. The test fails on software rendering and checks both the 30 FPS target and the 10% mean interval budget.
