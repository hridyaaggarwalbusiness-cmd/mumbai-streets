# Resident detail and performance review

The production builds compare the original dev/playable-driver at 20acc77 with dev/living-gokuldham at 096ea61. Chromium ran Play Low at 480 × 270 with SwiftShader CPU rendering. In each view the two pages took turns drawing, alternating order each pair. Each page drew four warmups and 24 timed samples. Each sample covers four 1/45-second updates, one draw and a synchronous one-pixel readback. The FPS column reports 1000 divided by the mean sample time.

| View | Base ms | Full cast ms | Mean change | Base FPS | Full cast FPS |
|---|---:|---:|---:|---:|---:|
| court | 410.35 | 408.32 | -0.5% | 2.44 | 2.45 |
| shop | 619.07 | 634.70 | +2.5% | 1.62 | 1.58 |

These are warm measurements. Results vary with host load, streaming and the residents present. Before baking the new distance meshes, a separate sequential run recorded 438.94 → 496.71 ms in the courtyard and 631.31 → 714.43 ms at the shop. That run used 18 samples per view. Its raw data is included for context. The measurement methods differ, so the timing difference between runs cannot be attributed solely to the geometry change. Neither software-rendered build hit 30 FPS. The hardware check found SwiftShader and stopped. Physical GPU frame rates remain unknown.

## Stability and visuals

- The six-day simulation ran 324,000 updates with a fixed seed. On each day the observer moved among five society stops and a distant point, repeating the circuit 20 times. The navigation WASM heap stayed at 64 MiB. Post-collection JS heap grew from 8.82 to 9.21 MB, including an expanding save with social relationships. This is accelerated simulation time and does not cover continuous GPU use.
- Each of the 30 Blender rigs passed the joint and drawing range checks. The distance meshes use 45,897 triangles across the cast compared with 164,336 up close. This saving applies only to resident geometry.
- With all rigs preloaded, 24 browser visits kept the pool at 30. Renderer counts ended at 91 textures and 324 geometries. Counts rose as resources loaded. The last five readings were identical. This does not rule out leaks over extended play.
- Browser checks covered Bhide’s message to Abdul, walking through the shared Gada home, returning to the society, the horn and boarding Taarak. The accompanying Bhide recording uses the rebuilt facial rig before the final distance and prop changes. It uses staged starting positions and fixed simulation steps. Playback speed is independent of measured FPS.

See the [reproduction guide](../../../living-society.md) and the JSON and text logs in this directory.
