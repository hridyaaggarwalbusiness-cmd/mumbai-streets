# Gokuldham performance and play tests

## Rendering

Build `4b460c3` on Chromium 156.0.8078.79 under Linux Xvfb. ANGLE reported Mesa llvmpipe LLVM 19.1.7, 256 bits, OpenGL 4.5. The cloud machine exposed an AMD EPYC 9V74 with a four-core CPU quota and used software rendering. No representative laptop or mobile GPU was available.

| Play, 640 × 360 | Mean FPS | Slowest 1% FPS | Mean ms | Main pass calls · mean / peak | Triangles · mean / peak | JS heap MiB · mean |
|---|---:|---:|---:|---:|---:|---:|
| Sun | 0.564 | 0.365 | 1,773 | 214 / 231 | 687,417 / 715,965 | 192.6 |
| Fog | 0.565 | 0.384 | 1,770 | 201 / 220 | 661,539 / 706,759 | 186.6 |
| Rain | 0.460 | 0.310 | 2,173 | 220 / 238 | 701,219 / 743,416 | 185.3 |

**The 30 FPS target was missed here.** The measured main camera stayed within the target draw and triangle counts on this drive. Some static views exceed 250 calls, including the 307-call counter on Play High. The frame timings include additional passes such as reflections, shadows and post-processing. Three.js resets the geometry counters for each pass. The heap estimate excludes GPU resources and native memory.

The test recreated the same approach in the existing game using the chase camera, throttle and normal physics. Each run began at local (342, 1630), accelerated through the gate and covered about 20.2 m, ending near (342, 958). It sampled 24 synchronized draws over 3.2 seconds of simulation per weather after two warm-up frames. Each frame included six 1/45 s physics steps and a one-pixel WebGL readback. The readback forces completion and makes this a conservative throughput test. The slowest 1% is only **one frame** in a sample this small. It is not a stable estimate for a long session.

First synchronized draws were 18.82 s for initial Sun, 2.33 s entering Fog and 13.92 s entering Rain. These include rendering, texture uploads, pipeline warm-up and first-use costs. Shader-only stalls could not be separated. The still harness bypasses idle precompilation. There is no evidence for hitch-free switching on other hardware. The benchmark captured all three cameras, Sun after switching back from Rain, and Cinema. Cinema has only a still capture. No Cinema throughput is claimed.

[Every timed frame](verification/performance.json) · [Chase](verification/chase.jpg) · [Side](verification/side.jpg) · [Driver](verification/driver.jpg) · [Sun again](verification/restored.jpg) · [Cinema](verification/cinema.jpg)

## Driving, controls and resource lifecycle

* Two controlled trips began in the Local 01 carriageway, turned through the gate and passage, stopped in the court and reversed back out. Each of ten parking approaches also started from a nearby test position.
* The closed gate, passage wall, two staircases, scooter, shop and C lobby stopped the vehicle. The map shortcut and mosaic destination worked. The walking tests followed the floor from a parked cab through the shop, temple garden, office and both external stair runs. Both upper landings reached the planned height of 106 units. Cycling Y visited 19 unique balcony stops.
* Three unload and reload cycles returned the society group count to 0 and back to 60 with empty error lists. The route's JS heap ended near 186 MiB. Texture counts rose from 61 to 64 and geometry counts from 301 to 360 as city and weather resources streamed. These checks do not rule out long-session leaks. The first approach can show silhouettes and low-resolution substitutes during load.
* Six passenger runs drove about 14.67 km with 12 passengers and four district crossings. There were no restagings or cancellations. One run logged a collision. Cash, simulated UPI, tips, bonuses, fuel, reputation and saved progress were exercised. The reloaded savings were ₹1,612.
* The road tests checked 187 edges, 104 junctions, 174,533 samples and traffic regressions. The static audit checked the existing city registry separately from the society asset manifest.

[Drive traces and walking](verification/play.json) · [Fares and save](verification/journeys/summary.json) · [Roads](verification/network.log) · [City assets](verification/city-assets.log) · [Survey frame costs](final/run.log)

## Reproduction

Serve the Vite production directory on localhost port 4221. The Python scripts need Playwright and system Chromium. Set DISPLAY to a live X display, LIBGL_ALWAYS_SOFTWARE=1 and SOCIETY_MESA=1 to use the same Mesa path. Leave these variables unset to use headless SwiftShader.

```sh
npm test
python tests/city_assets.py
python tools/gokul/manifest.py
python tests/society_checks.py test-output/society
python tests/society_profile.py test-output/society 24
python tests/society_views.py test-output/views --width 960 --quality 2
python tests/city_rides.py --url http://127.0.0.1:4221/ --output test-output/rides --rides 6
python tests/society_release.py http://127.0.0.1:4221/ test-output/ui
```

## Final launch check

The normal UI run exposed a shortcut guard that rejected a fresh game because the unbooked party outside Manik Tailors was waving. The release fixes that guard. Active negotiations and fares remain protected, and the party is cleared on visiting the society. The renderer, assets and driving physics are unchanged from the timed build. The full society movement checks ran again after the fix, including a first-frame hailer regression.

Chromium opened the regular page without the test harness, pressed G, selected Visit Gokuldham Society, fetched all six models, walked, entered the first balcony, returned to the cab, selected the driver camera and reopened the map. There were no page, console or HTTP errors. [Visit result](verification/ui/visit.json) · [Balcony](verification/ui/balcony.jpg) · [Driver](verification/ui/driver.jpg) · [Map](verification/ui/map.jpg)
