# Playing as Arjun

Stop with no fare or negotiation in progress. Press **F** to step out. Walk back beside the driver's opening, then press **F** to climb in. If the opening is blocked, move to the opposite side. With the auto parked, use **P** → **Find my auto**. The gold destination marks the vehicle. Close to it, the distance is straight-line distance.

| On foot | Action |
|---|---|
| WASD or arrows | Walk relative to the camera. Use S to back up. |
| Mouse or swipe | Orbit horizontally or look up and down. Drag to continue at the screen edge. |
| Alt / Shift | Walk slowly / jog and accelerate to a sprint |
| Ctrl / Space | Crouch / jump |
| E | Use the nearby object, sit down or get up |
| V / C / Q | Toggle first person / change following distance / switch shoulders |
| I / P | Open the bag / use the phone. Esc closes either. |
| G / 7 / 8 / 9 | Map / sun / fog / rain |
| L / Shift+C | Cycle presets / toggle Cinema |
| F2 / F3 / H | Diagnostics / frame rate / interface |

On foot, the touch pad follows the angle and strength of the swipe. Release it to slow to a stop. Touch devices have a movement pad, camera swipe, action buttons and a tappable interaction hint. While driving, the original vehicle controls apply. A legacy **T** shortcut also works beside the vehicle.

## A walking tour

1. Before taking a fare, use the map's society visit button. Stop with space either side. Once on foot, go to Abdul's counter or to a bench. A ₹15 lime soda is an expense in the existing shift ledger. The bag count is stored separately on this browser. The ledger's export and import format is unchanged.
2. Walk along the passage, visit the garden and ring the temple bell. The gates need clearance on both sides. The office entrance opens on approach.
3. Cross the courtyard. Climb the exposed Gada or clubhouse stairs. At a wing entrance or the gallery, press E to visit a balcony. Walk toward either end and press E to change bays or floors. Press E in the centre to return to the original landing. All 19 locations are reachable this way. The links between bays are shortcuts. The previous Y shortcut cycles the surveyed balcony viewpoints.
4. Check the scooter and other tagged parked vehicles. These are inspection interactions. Only the player's auto can be driven.

## Implementation

The existing vehicle, camera and passenger controllers keep ownership of the cab. The walking state stores world coordinates in metres. Society anchors, stair proxies and the older survey use a scale of 0.03 metres per unit. A fixed 90 Hz collision step shares nearby traffic and streaming lot data. The parked auto is still considered by traffic. Hailing and fuel consumption stop while on foot.

The [Blender driver source](../blender/player/README.md) describes the seven skinned parts and maps. Devices with limited memory or CPU cores load the 14,448-triangle mesh directly. Other devices can switch between 54,696 and 14,448 triangles without resetting animation or loading another texture set. Play Low uses the lighter geometry in third person. Play switches at a distance with separate thresholds for moving closer and farther away. High and Cinema keep the detailed model on those devices. Cached retargeted tracks, an additive breathing layer, gait blending and procedural corrections drive the skeleton. The jump has a verified motion capture source. Five other clips are licensed animation takes, with no confirmed capture method. Sitting, reaching, crouching, stairs and cab entry use procedural poses. The two staircases have ray targets at the surveyed tread centres. The character casts into the sun map, with local projected shadows based on rig joints and nearby lamps. The latter approximate occlusion across discontinuities. In the courtyard, Play Low caches static building shadows and projects character and cab contact shadows separately. Moving between floors, opening doors, or leaving the court invalidates the cache. Default Play can lower the preset after three slow frame-rate samples. L pins your selection, and U toggles adaptive rendering. Sound effects are synthesised on the first user gesture.

## Repeating the checks

Build with npm and serve dist on port 4221. Run from the repository root with Chromium and Playwright installed. The Python tests use a fresh profile.

```sh
npm test
python tests/city_assets.py
node blender/player/motion/check.mjs
node blender/player/motion/check.mjs public/player/driver-lod1.glb
node tests/player_access.mjs
node tests/player_boarding.mjs
node tests/player_boarding.mjs public/player/driver-lod1.glb
node tests/player_contact.mjs
node tests/player_contact.mjs public/player/driver-lod1.glb
python tests/society_lod.py
python tests/player_release.py test-output/integration
python tests/player_checks.py test-output/player
python tests/society_checks.py test-output/paths
python tests/city_rides.py --url http://127.0.0.1:4221/ --output test-output/fares --rides 6
python tests/player_views.py test-output/review 640
python tests/player_session.py test-output/controls
python tests/player_detail.py test-output/detail
python tests/player_profile.py test-output/bench 4
```

The recordings sample the actual WebGL game at fixed simulation intervals and encode silent video at 10 frames per second. The review camera uses controlled locations and views. The controls video uses normal camera behaviour. Neither video measures rendering speed. Only the benchmark times completed frames, including a GPU readback. For devices with hardware acceleration, repeat with longer runs in the target browser.
