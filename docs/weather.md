# Mumbai Streets weather

## Original requirements
Preserve the street, vehicle and all cameras. Add one cycle button and 7 for exact SUN restoration, 8 for a pale 7 AM winter fog with dim sun, headlights and two or three slow trucks, 9 for 8:30 PM after heavy rain. Include fine lamp-lit drops, road rings without white dots, black asphalt reflecting real shops, headlights, people holding umbrellas, windscreen drops and working wiper. Check rear lighting on grey figures. Target 30 FPS on an ordinary laptop and smooth switching. Capture original views, then three independent six-image review rounds and fix each set of five findings. Report measured rates honestly.

## Completed
- Round 3 changes include continuous wrist geometry, individual lit windows, kerbside chai cups, better truck and fog depth, vehicle edge reflections and a Play reflection rate limit. All six final views captured. Original SUN chase and driver frames still match pixel for pixel.
- Added tests/weather.py for exact SUN cycling across three cameras, button, shortcut, animation and live FPS checks. Passed in Chromium at 640×360, including exact restoration in all three cameras.
- Round 2 added curled fingers and wrists for adverse weather, staggered shop shutters, new curbside poses and parking, patchy wetness and layered mist. All six follow-up views rendered, SUN still pixel-identical.
- Round 1 addressed grip shading, repetitive shop lighting, animal and pedestrian placement, fog depth and headlight spill. Improved wiper clearance, streaks and rings. Both new SUN frames match the archived originals pixel for pixel at 960×540 in Play.
- Added 7–9 and a HUD button, lighting, real planar reflections, umbrellas, moving blade and refractive droplets. Captured all six first-round views.
- Added isolated convoy and rain renderers. Integrated and rendered.
- Confirmed main at 003ee0b and matched its offline HTML blob. Saved original chase and driver frames at 960×540 before edits.

## Live benchmark

Chromium with SwiftShader software WebGL, 960×540, chase view, Play, driving forward. Each sample counted 12 successive animation frames after warmup. Timing excludes screenshots and PNG encoding.

| Look | FPS | Key handler (ms) | Next frame (ms) |
| --- | ---: | ---: | ---: |
| SUN | 0.52 | 0.6 | 1768 |
| FOG | 0.47 | 0.8 | 1669 |
| RAIN | 0.45 | 0.4 | 2024 |
| SUN restored | 0.55 | 0.3 | 1995 |

## Known issues and remaining work

This CPU-only runner missed 30 FPS in every mode. No GPU device was available. Switching handlers returned quickly, but the next animation frame took 1.67–2.02 seconds. Smooth transitions and 30 FPS on an ordinary laptop still need a hardware test.

## Testing and deployment

- Verified the standalone build with `python tools/build.py --check`. Original driving checks and three-camera weather tests passed. After shader warmup, repeated all three camera cycles, keyboard, HUD button, animation, steering, reverse, pause, quality modes, 600 m finish and restart checks successfully. All six release screenshots matched the post-review captures byte for byte. Both SUN images matched the original baseline.
- The existing owner-only site is live at [Mumbai Streets](https://mumbai-streets-gulmohar.hridya-3747.chatgpt.site). Its HTML matches GitHub commit `f29205c`. Verified 25 GitHub file hashes covering source, vendor scripts, tests, the build script, documentation and HTML.
