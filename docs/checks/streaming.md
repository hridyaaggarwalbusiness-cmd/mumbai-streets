# Street rendering probe

Headless Chromium on a shared host limited to the equivalent of four CPU cores. ANGLE used the SwiftShader CPU renderer. The timings include a synchronous one-pixel WebGL readback after each frame, so these rates cannot establish hardware GPU frame rates.

## Parked chase view

Production bundle over local HTTP at 640 × 360, fixed presets and clear daytime. The 128 m run preceded the 256 m run in separate contexts of one browser. The tested bundle was `index-DZKPSguS.js`. Ready time runs from navigation to the game test API becoming available. First-frame time includes startup, partial model loading and the first readback. Five model requests were still pending on both first frames. Each site then waited for assets, discarded one warmup and measured three draws with a 1/30 second simulation update per draw.

FPS is 1000 divided by mean frame milliseconds. The 1% low uses the mean duration of the slowest 1% of frames rounded up. With only three frames this gives the single worst frame and is statistically unreliable. The last measured frame supplied the main-view draw counts, triangles and JS heap size. CPU scheduling varied throughout the run.

- 128 m cells. Ready 31.52 s. First frame 61.74 s. Chromium 156.0.8078.79.
- 256 m cells. Ready 15.68 s. First frame 48.29 s. Chromium 156.0.8078.79.

| Street | Quality | Cell m | Mean ms | Median ms | FPS | 1% low FPS | Calls | Triangles | Visible cells | JS MiB |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Neem Colony | Low | 128 | 3188.1 | 3005.4 | 0.314 | 0.221 | 201 | 223,665 | 47 | 89.6 |
| Neem Colony | Medium | 128 | 6345.3 | 6604.9 | 0.158 | 0.144 | 231 | 264,730 | 85 | 95.1 |
| Crescent Drive | Low | 128 | 3436.3 | 2939.6 | 0.291 | 0.197 | 166 | 189,093 | 37 | 103.0 |
| Crescent Drive | Medium | 128 | 3197.2 | 2825.6 | 0.313 | 0.220 | 158 | 206,488 | 90 | 100.4 |
| Gulmohar Market | Low | 128 | 2476.9 | 2402.6 | 0.404 | 0.308 | 218 | 237,344 | 50 | 103.9 |
| Gulmohar Market | Medium | 128 | 1745.4 | 1775.0 | 0.573 | 0.535 | 283 | 286,570 | 128 | 114.0 |
| Neem Colony | Low | 256 | 4841.8 | 4203.0 | 0.207 | 0.151 | 191 | 227,061 | 16 | 88.4 |
| Neem Colony | Medium | 256 | 8762.5 | 8710.1 | 0.114 | 0.099 | 207 | 267,550 | 27 | 93.4 |
| Crescent Drive | Low | 256 | 2577.4 | 2662.6 | 0.388 | 0.296 | 167 | 192,033 | 15 | 99.6 |
| Crescent Drive | Medium | 256 | 1784.7 | 1701.0 | 0.560 | 0.462 | 159 | 209,428 | 31 | 98.4 |
| Gulmohar Market | Low | 256 | 1998.5 | 1907.3 | 0.500 | 0.410 | 208 | 240,488 | 19 | 101.5 |
| Gulmohar Market | Medium | 256 | 2902.4 | 2696.4 | 0.345 | 0.277 | 259 | 292,318 | 41 | 110.9 |

Across all 18 timed draws per cell size, the 128 m run averaged 3,398.2 ms with a median of 2,882.6 ms. The 256 m run averaged 3,811.2 ms with a median of 2,679.5 ms. The slowest frames correspond to 0.144 and 0.099 FPS respectively. The larger cells reduced mean main-view draw calls from 209.5 to 198.5 and increased mean triangles from 234,648 to 238,146. Changing CPU load and very short samples make the timing comparison inconclusive.

## Delayed assets and streaming

The 480 × 270 test delayed 5 architecture GLB requests through the first readback. The scene had 1,513 building instances in visible batches and 0 detailed buildings. Counts describe the scene before frustum culling.

After release, the same view had 28 detailed buildings and 0 pending model requests.

Free driving covered 13.63 km across 42 sampled road segments. The pilot recorded 47 contacts and required one repositioning. The pilot used 30 Hz driving inputs with passenger work off. City, road, rail and terrain streaming advanced approximately twice per simulated second. Every 30 simulated seconds, streaming caught up with pending assets. The harness drew a fenced frame at each five-minute checkpoint. Cache expiry ran on real time. Chrome collected garbage before each heap reading. The JS heap excludes much of the native and GPU memory. These snapshots cannot establish leak-free continuous rendering.

The initial drive in `first-drive.json` accumulated odometer distance without reaching new edges after the first five minutes. The repeated test in `stream.json` kept the same pilot and repositioned the vehicle by 15 waypoints after 30 seconds without reaching a new waypoint. The 13.63 km excludes this jump.

| Simulation minutes | Distance km | JS heap after GC MiB | Backing storage MiB | Models | City tiles | Road detail cells | Geometries | Textures |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 0 | 0.00 | 25.0 | 65.9 | 31 | 14 | 4 | 279 | 56 |
| 5 | 2.15 | 27.0 | 73.5 | 55 | 14 | 10 | 382 | 64 |
| 10 | 3.94 | 27.8 | 77.1 | 70 | 19 | 12 | 459 | 67 |
| 15 | 6.64 | 28.3 | 75.2 | 67 | 20 | 9 | 548 | 81 |
| 20 | 8.97 | 28.6 | 72.1 | 56 | 22 | 11 | 539 | 70 |
| 25 | 11.19 | 27.5 | 71.1 | 53 | 20 | 9 | 586 | 72 |
| 30 | 13.63 | 26.5 | 76.3 | 73 | 11 | 8 | 584 | 75 |

## Reproduction

Serve the built game on localhost port 4194. Run the commands from the project directory, substituting the path to the accompanying pilot script from commit `1e8c314`. The original run used the shared CPU host while other work was in progress.

```sh
python tests/city_performance.py --frames 3 --warmup 1
python tests/city_performance.py --mode stream --width 480 --pilot /path/to/performance/pilot-1e8c314.js
```
