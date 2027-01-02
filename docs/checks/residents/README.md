# Gulmohar Gully character review

The comparison uses the original society at fca7be7 and the character build at f682f28. The earlier 45abbc1 checkpoint used dense morph buffers. All measurements are for the whole game unless stated otherwise. Architecture, AI, flat assignments and global quality settings are unchanged. All 357 files fetched from the Firebase Hosting release matched the production directory byte for byte.

## Courtyard frames

**30 FPS was not reached with software rendering.** The environment exposed only SwiftShader. The hardware test rejected it. These results cannot predict sustained performance on a phone or desktop GPU.

Each cell reports before / after. The FPS figure is 1,000 divided by mean milliseconds. The remaining columns give means over six samples.

| Preset | Frame ms | FPS | Draw calls | Triangles | JS heap MiB | Textures | Geometries |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Low | 1434 / 1250 | 0.70 / 0.80 | 235 / 235 | 323,564 / 337,459 | 213 / 352 | 86 / 95 | 364 / 364 |
| Medium | 2276 / 2017 | 0.44 / 0.50 | 278 / 278 | 601,305 / 616,352 | 215 / 323 | 87 / 97 | 371 / 371 |
| High | 2748 / 2729 | 0.36 / 0.37 | 292 / 292 | 657,786 / 672,833 | 217 / 327 | 87 / 97 | 389 / 389 |
| Cinema | 6499 / 5950 | 0.15 / 0.17 | 646 / 646 | 1,008,614 / 1,023,661 | 243 / 349 | 102 / 112 | 649 / 649 |

Chromium 156.0.8078.79 used a 640 × 360 viewport in the existing on-foot courtyard scene. Each run loaded all 30 rigs, used the same random seed and visited the presets in the same order. Three warmups preceded each group of six synchronized draws. Each draw includes four 1/45 s updates and a one-pixel WebGL readback. These are short, separate runs and are sensitive to host load, garbage collection and differences in background residents. The raw files include the active names and actual buffer sizes. JavaScript heap excludes GPU allocations.

To reproduce, serve production builds on separate ports. Run tests/resident_profile.py from the newer checkout with each port and an empty output directory. For hardware timings use tests/life_gpu.py with both ports, an output JSON path and --residents. This requires a physical GPU and checks both the shop and courtyard.

## Rig and memory checks

The 20 GLBs total 12.04 MiB plus 5.28 MiB of shared KTX2 maps. The triangle ranges from LOD 0 through 3 are 48,674–56,842, 21,096–21,100, 8,013–8,030, 2,563–2,619. Each mesh has 54 joints and seven relative morph channels. The remaining ten supporting characters keep their earlier assets.

WebGL2 now stores nonzero displacements and a pair of 16-bit values per vertex. The arrays total 4,423,084 bytes. Equivalent dense XYZ plus RGBA32F staging arrays for these meshes would need at least 115,174,892 bytes. This calculation excludes padding, loading transients, ordinary vertex data and GPU copies. The WebGL1 fallback retains the original Three.js path. The rig test compares every CPU vertex before and after packing at seven distinct simultaneous weights, checks joint weights and extreme poses, and exercises LOD switching in both directions.

A 24-visit run on the optimized renderer loaded all 30 rigs. It preceded the last neckline mask adjustment. The six-day navigation test used 324,000 updates with 30 agents and a fixed 64 MiB WASM heap. That test runs without graphics.

## Visual review

| Resident | Before | After |
| --- | --- | --- |
| Jethalal | ![Original Jethalal](Jethalal-before.jpg) | ![Updated Jethalal](Jethalal-after.jpg) |
| Bhide | ![Original Bhide](Bhide-before.jpg) | ![Updated Bhide](Bhide-after.jpg) |

The [reference notes](../../resident-references.md) cover 61 supplied images. Front and side close-ups use a 1 m horizontal offset and a tight lens. Full-body and wider views use 3 m and 8 m. Review passes addressed visible teeth, hairline spikes, overextended sleeves, garment clipping and Bhide’s standing collar. The Vite production renderer generated the inspection poses. The cast views and dialogue recording were captured before the last small Bhide neckline mask adjustment. The individual Bhide views include that adjustment. The silent recordings advance by 4/45 s per frame and show the same input sequence.

These are fitted, stylized likenesses. Hair and fabric edges, gaze, hand contacts and clothing intersections during movement remain visible limitations. The topology uses the source edge loops and automatic simplification. The project still needs art review and sustained hardware tests.
