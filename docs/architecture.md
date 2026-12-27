# Project map

## Runtime

The template in `src/shell.html` holds the interface, embedded asset decoder and async startup. The build assembles the scripts below in one scope so file URLs work without a module loader, fetch calls or local server. The module order is defined in `tools/build.py`. The generated page is deterministic.

| Source | Responsibility |
| --- | --- |
| core.js | Geometry and material caches, seeded randomness, textures, static mesh batching |
| auto.js | Hero vehicle shell, tires, painted trim and posed driver |
| cockpit.js | Driver instruments, live mirror, controls, hands and marigolds |
| buildings.js | Upper-floor facades, balconies, rooftop details, laundry and utility hardware |
| road.js | Asphalt, pavements, drainage, tree mesh and foliage |
| shops.js | Sign atlas, shops, stock, awnings, vendors’ carts and produce |
| traffic.js | Bus, goods truck, scooters and motorbikes |
| people.js | Rocketbox mesh decoder, walk cycle, cow, pigeon bodies and wings |
| lighting.js | Sun and sky, environment, depth, grading and focus |
| world.js | Street construction, placement and reusable geometry |
| game.js | Keyboard input, vehicle physics, camera tracking, culling, UI and capture |

## Space and motion

Units are metres. Y points up, the player travels toward negative Z, and route distance increases from 0 to 600. Road edges are at X = ±5.5. Pavements are 0.15 m above the street. A shop is 6 m wide with a local frontage facing +Z. Two fit under one residential bay. Blocks are 24 m long. Extra blocks before the start and after the finish support the cameras and mirror.

`update(dt)` advances the simulation. `draw()` places actors, updates the chosen camera, renders the rear view when needed, draws the scene into a color and depth target, and runs the final shader. Play adapts its render size to recent throughput. Cinema enables multisampling and the extra screen-space lighting and focus passes. The HTML interface sits above the WebGL canvas so it is excluded from recordings.

## Asset pipeline

Images are embedded as base64 in the HTML. The IMG and BIN dictionaries are separate, so the crowd image and crowd mesh can share a stem. The image keys come from the filename before the first dot. The compact little-endian meshes are decoded in people.js (crowd), auto.js (seated driver), and road.js (trunk and foliage anchors). Each mesh uses the associated atlas in assets. Keep the texture coordinates and atlas in sync when replacing models. The sign generator in tools/board-paint.js paints the source canvas for boards.jpg. The checked-in atlas keeps the Hindi text independent of installed fonts during gameplay.

## Checks

The private test entry point is the local HTML with the fragment `#still`. It suppresses the automatic clock. The test harness sends keyboard events and calls `G.update(dt)` to advance deterministic steps. `G.shot(view, distance, cinema)` renders the same scene and returns the canvas as a PNG data URL. There is no network or remote-control service.
