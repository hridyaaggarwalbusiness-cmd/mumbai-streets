# Performance budget

The goal is 33.3 ms per frame on an ordinary laptop and 16.7 ms on capable hardware. A representative GPU was unavailable. On the shared CPU renderer, this build is too slow for real-time driving. The laptop targets remain unverified.

## Cinematic edition · 89969f3

[Raw samples](docs/checks/cinema/performance.json) · [Optics](docs/checks/cinema/optics.json) · [Cinema frames](docs/checks/cinema/film.json)

The software-rendered run averaged **0.41 FPS**, compared with 0.82 FPS in the previous recorded run. Both runs used Chromium and SwiftShader, 640 × 360, chase view, clear weather, 128 m cells and a synchronous pixel readback. Each of the three locations was sampled on Low and Medium with one warmup and five timed frames. These are separate runs on shared CPU infrastructure. The difference includes host variability and extra rendering work. It does not predict hardware GPU frame rates.

Mean main-view calls increased from 250.5 to 253.5 and triangles from 243,840 to 278,049. Counts exclude the additional rendering passes. Frame time includes them. On local HTTP this session reached game setup in 15.85 s and finished the first synchronous frame at 51.52 s. The distribution contains 295 files totalling 61.58 MB. Initial response bodies accounted for 24.63 MB.

| Location | Quality | Mean frame time | Main draws | Main triangles |
|---|---|---:|---:|---:|
| Neem Colony | Low | 2,754 ms | 223 | 209,242 |
| Neem Colony | Medium | 2,011 ms | 297 | 312,382 |
| Crescent Drive | Low | 1,219 ms | 162 | 196,608 |
| Crescent Drive | Medium | 2,375 ms | 204 | 251,427 |
| Gulmohar Market | Low | 2,004 ms | 277 | 304,033 |
| Gulmohar Market | Medium | 4,279 ms | 358 | 394,603 |

## Hosted graphics and traffic build · 3bbe282

[Full samples](docs/checks/city-upgrade/performance.json) · [Streaming](docs/checks/city-upgrade/stream.json) · [Reflection checks](docs/checks/city-upgrade/optics.json)

Chromium 156.0.8078.79 used ANGLE SwiftShader, a CPU renderer. The machine has no available graphics device. The six cases used 640 × 360, Chase, clear weather, 128 m cells, a 1/30 s simulation step and a synchronous pixel readback. For each case, one warmup was followed by five timed frames. No other browser tests were active during this run. This short, stationary sample captures costs across presets and locations. It cannot verify sustained driving on a laptop.

The setup took 10.06 s with 19.47 MB of response bodies on local HTTP. The first fenced frame finished at 30.11 s. The final bundle contains 279 files and 54,267,688 bytes. On the same test protocol the previous recorded build reached 0.78 FPS. The current build reached **0.82 FPS** over 30 measured frames, with 1,218.6 ms mean, 1,113.1 ms median and 2,691.4 ms worst. Software rendering remains below real-time speed. Increased material and reflection costs and variable CPU contention make it unsafe to infer an FPS gain from mesh reductions.

Mean main-view calls went from 272.7 to 250.5, and triangles from 293,770 to 243,840. That is 8.1% fewer calls and 17.0% fewer triangles. Time includes all passes. The counts exclude mirrors, shadow maps and the postprocess. Separately the 960 × 540 opening chase capture after loading local assets went from 377 calls and 392,882 triangles to 314 calls and 301,437 triangles.

| District | Quality | Mean ms | FPS | Calls | Triangles | JS heap MiB |
|---|---|---:|---:|---:|---:|---:|
| Neem Colony | Low | 1363.3 | 0.73 | 222 | 181,072 | 101.0 |
| Neem Colony | Medium | 1337.3 | 0.75 | 292 | 273,922 | 111.6 |
| Crescent Drive | Low | 844.3 | 1.18 | 161 | 168,438 | 113.7 |
| Crescent Drive | Medium | 1195.6 | 0.84 | 199 | 214,567 | 110.6 |
| Gulmohar Market | Low | 1021.5 | 0.98 | 276 | 275,863 | 124.0 |
| Gulmohar Market | Medium | 1549.6 | 0.65 | 353 | 349,181 | 120.9 |

The measured hardware targets remain open. On a laptop with hardware acceleration, repeat with `--hardware --cells 128 --warmup 10 --frames 100`, verify the browser renderer, and test the wet coast in the driver view before setting a frame-rate expectation. Use F2 to monitor frame history and L to select a lower preset.

## Previous production sample


Chromium 156.0.8078.79, ANGLE SwiftShader Vulkan software rendering, WebGL 2, 640 × 360, clear daytime chase view. [Recorded measurements](docs/checks/release-browser.json) for index-BSGFuZIX.js. The dynamic clock was stopped. Each timed draw advanced the simulation by 1/30 s, rendered the scene and read one WebGL pixel synchronously. The main-view counts exclude additional passes, although the timings include them. Each sample discarded one warmup and measured five frames. The reported 1% low with this sample size is simply the rate of the slowest frame, with high uncertainty.

- The test interface was ready at 9.37 s. The first draw finished at 19.56 s. Five model requests were still pending. The browser reported 57 completed same-origin responses with 18,564,319 bytes of encoded response bodies on local HTTP at readiness. The measured build contained 250 files totalling 54,932,865 bytes. The later CNG dashboard revision brings the download package to 54,933,098 bytes before compression. Network speed, caching and shader compilation change these measurements.
- Across 30 timed draws, the mean was 1,287.4 ms, median 1,260.0 ms and worst 2,078.7 ms. Overall throughput was 0.78 FPS. The six site and quality combinations ranged from 0.54 to 1.22 FPS.
- Settle time is the interval from moving the test camera and auto to a stop and requesting a preset through resolution of the nearby asset queue. Later samples can reuse previously loaded models. These measurements cannot predict continuous frame pacing after a district transition.

| Place | Preset | Settle ms | Mean ms | Median ms | FPS | 1% low | Calls | Triangles | Cells | Detailed lots | Textures | JS MiB |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Neem Colony | Low | 203.3 | 1329.6 | 1265.3 | 0.75 | 0.60 | 261 | 267,088 | 47 | 10 | 61 | 125.1 |
| Neem Colony | Medium | 145.6 | 1859.4 | 1827.5 | 0.54 | 0.48 | 301 | 317,179 | 85 | 21 | 62 | 104.4 |
| Crescent Drive | Low | 212.9 | 911.1 | 884.0 | 1.10 | 0.79 | 167 | 199,351 | 37 | 9 | 74 | 119.0 |
| Crescent Drive | Medium | 212.3 | 822.3 | 729.8 | 1.22 | 0.85 | 236 | 270,518 | 90 | 19 | 80 | 110.3 |
| Gulmohar Market | Low | 182.8 | 1331.5 | 1399.3 | 0.75 | 0.61 | 290 | 314,960 | 50 | 11 | 86 | 126.2 |
| Gulmohar Market | Medium | 99.6 | 1470.7 | 1436.1 | 0.68 | 0.58 | 381 | 393,526 | 128 | 32 | 88 | 118.1 |

## Streaming, loading and memory

The earlier [128 m and 256 m comparison](docs/checks/streaming.md) retained 128 m cells for finer spatial control and slightly fewer triangles on average. The CPU timings were inconclusive. A separate test withheld five building requests. 1,513 instances in the visible fallback batches covered the initial neighbourhood. Once released, 28 detailed models appeared and the queue cleared.

The memory run advanced 54,000 physics steps over 30 simulated minutes, updated world streaming about twice per simulated second and drew a frame every five simulated minutes. It travelled 13.63 km with one reposition and 47 contacts. After forced collection, JavaScript heap changed from 25.0 to 26.5 MiB, peaking at 28.6 MiB among the samples. Backing storage rose from 65.9 to 76.3 MiB. Native and GPU allocations were not fully observed. This was an earlier build. Neither this test nor the short production sample establishes leak-free extended play.

## Budget decisions and follow-up

- Low, Medium and High cap Play width at 960, 1,366 and 1,920 pixels before adaptive scaling. Cinema permits up to twice the device-independent width. The shadow atlas sizes are 512, 1,280, 2,048 and 3,072. U toggles adaptive resolution during Play. F2 shows the live instrumentation.
- Normal visibility radii are 420, 720, 990 and 1,350 m. The corresponding full shop distances are 24, 37, 52 and 70 m. Nearby landmark detail can extend to 310 m. Landmark visibility, building atlas and instanced trees provide context while detail loads.
- The stored GLB library is 45,150,912 bytes. Mesh triangle counts in [the registry](ASSET_REGISTRY.json) count each exported mesh once before instancing. GPU memory varies with the number of active models and expanded textures.
- The next hardware run should log 100 or more frames per site and preset with the actual GPU name, sample continuous driving and rainy-night reflections, then profile loading and garbage collection. Prioritize repeated near-shop draws, startup work and material switches. Retain the detailed cab, live mirror and nearby counters when reducing cost.

## Original 600 m build

The unmodified scene used 960 × 540 Play mode and the same software renderer, with three timed frames after two warmups. The viewport and scene differ from the city sample.

| Weather | Occupancy | FPS | Slowest ms |
|---|---|---:|---:|
| Sun | 0 | 0.199 | 6186.4 |
| Fog | 0 | 0.205 | 5417.4 |
| Night rain | 0 | 0.187 | 5589.6 |
| Sun | 3 | 0.232 | 4407.2 |
| Fog | 3 | 0.173 | 7469.2 |
| Night rain | 3 | 0.199 | 5235.6 |
