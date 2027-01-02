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

## Reproduction

Run from the repository root with Node 22.12+ or 24, npm and Blender 4.3.2.

- `npm ci` installs the pinned navigation packages and gltfpack. The MIT wrapper runs independently of Three.js r152. The build keeps the WASM module in a separate asynchronous chunk.
- `npm run nav` rebuilds the tiled mesh and checks all balcony endpoints plus the main activity destinations. It uses the existing walkable floor, surveyed rails, public stairs and the shared home plan. Exposed flights are continuous surfaces with the player's discrete tread sampler for feet. The survey omits enclosed stairs, so residents use hidden Detour links between those lobbies and balcony bays.
- `bash blender/life/build.sh Bhide Abdul` regenerates the pilot pair. Omit the names to rebuild every GLB. The cast script contains the measurements and palette decisions from the supplied references. Source photographs are excluded from the game. The runtime adds the shared fabric atlas and blends procedural motion on a common skeleton.
- `npm test`, `npm run test:life` and the three Node tests for player access, boarding and contacts cover traffic, navigation, crowd separation, the full local day and the original player systems.
- Run `npm run build` and serve dist locally on port 4221. With Python Playwright and Chromium installed, run `python tests/life_play.py`, `python tests/player_checks.py test-output/player` and `python tests/society_checks.py test-output/society`.
- `python tests/life_profile.py 4221 test-output/after.json 30` uses the existing production #still harness and SwiftShader. Use 2 for the pilot. Run the same script against a separately built base checkout for comparison. The harness waits for nearby rigs, warms four draws, then takes 18 GPU-synchronized samples per view.
- `python tests/life_reel.py test-output/reel` captures the game with HUD using keyboard and movement controls. FFmpeg encodes four 1/45-second updates per video frame. The shots use staged starting positions. Playback rate is independent of the rendering computer's speed.

## Review notes

The first in-game review led to fixes for stripped garment UVs, trouser intersections, missing contact shadows, absent equipment and players turning away from the pitch. The second led to corrected skin and cloth UV bands, more space between shop customers, bat and ball timing, facing the carrom board and more distinct home furnishings. A close camera test also caught an incorrect culling sphere on quantized skins. The sphere now accounts for the GLB transform.

The characters are stylized procedural models. Hair is sculpted geometry and expressions use bones. Cricket, washing and carrom are timed activity animations. No ball or cloth physics is simulated. Doors with private interiors use thresholds, and work and school take place offscreen. Stress testing on a hardware GPU, long-session memory profiling and a production character art pass remain open.

See the [production build measurements and raw samples](checks/life/README.md).
