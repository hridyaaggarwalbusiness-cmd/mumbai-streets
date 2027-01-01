# Gokuldham Society · Neem Colony

[Explore the game](https://mummbaistreets.web.app/) · [Final location sheet](final/board.jpg) · [Sun](final/21-sun.jpg) · [Fog](final/22-fog.jpg) · [Rain](final/23-rain.jpg) · [Performance and gameplay](performance.md)

The gate opens onto Local 01 at 87 m along city road 168, 90 m behind the starting auto. The apartment wings, shop and garden stream into the same Three.js scene as the city. The map also lists ten destinations with an approach through the private drive.

| Action | Controls |
|---|---|
| Visit from free drive | Press **G**, then choose **Visit Gokuldham Society**. A passing wave does not commit you to a ride. Finish any active fare or negotiation first. |
| Drive | W and S accelerate and brake or reverse. A and D steer. Arrow keys work too. Turn right into the courtyard from the passage. |
| Walk | Park without passengers, press **F**, then walk with WASD or arrows. Mouse or swipe to look around. E uses nearby objects. Return to the driver opening and press F to drive. See the [walking tour](../driver-notes.md). |
| Balcony access | While walking, **Y** cycles 19 surveyed positions. Move within a balcony, look across the court and cycle past the last position to return downstairs. The two exterior stairs can also be walked directly. |
| Gate | **O** opens or closes the leaves while the player and auto are clear of the gate. The office door opens as the walker approaches. |
| Camera, weather, display | **1 / 2 / 3** change the vehicle view. **7 / 8 / 9** select Sun, Fog or Rain. **C** switches between Play and Cinema. **L** cycles quality, **U** toggles adaptive resolution and **F2** opens frame statistics. |

## Survey and construction

The [unchanged reference](blueprint/Gokuldham-Entrance.html) is archived for comparison. [Layout notes](layout.md), [publisher photo references](references.md) and the [machine-readable survey](../../public/society/society-layout.json) document the dimensions, transformed plan, entrance anchors and source limits. The survey captured 77 presets plus Orbit, Fly and Walk. The scale is 30 mm per unit. A 100-unit storey measures 3 m. The game imports the survey and floor queries. It does not render the archived HTML.

The six [Blender modules](../../blender/society/) contain separate mesh layers for the store and gates, A, B, C/D, garden and temple, and court including the scooter, mural, office and clubhouse. Editable compressed .blend files accompany the generation scripts. Some details such as products, signs and smaller leaves use the adjoining instance lists and runtime atlases. These do not all appear in the standalone .blend files.

The [asset audit](manifest.json) verifies the SHA-256 of the supplied HTML, checks indexed triangle geometry, normals, UVs, colour channels, compression and mip levels, and inventories each GLB. All six use Meshopt. The 21 society files total 25,979,214 bytes before HTTP compression, including the transcoder. Blender source files stay outside the public directory.

* **Geometry and lighting** — Openings use separate jambs, lintels, arch returns and recessed panes. Bevels, shaped mouldings and swept ironwork are authored in Blender. The [Cycles inspection](../../blender/society/materials/inspection.jpg) precedes the material bake. The high-to-low paver relief and AO plus the baked cosine-weighted ground visibility, bounce and lamp spill field complement the existing city lighting. The lighting field covers the ground, not a full interior global illumination solution.
* **Materials** — Baked normal, height, AO, pigment, roughness and trim data are packed into four KTX2 sheets. The shader layers close-up grain and weathering, parallax on pavers, triplanar stone sampling, Fresnel and district probes. Rain shares the existing planar pass with the road. The camera uses an ACES fit at the society. Play High uses a short screen-space contact pass and Cinema adds more AO samples, MSAA and higher-resolution shadows.
* **Streaming** — Two asynchronous loading workers, merged buffers with four cumulative detail ranges, hysteresis, frustum culling, shared materials, instanced stock, cached shadows and a release radius beyond the load radius. Geometry, instanced buffers and owned textures are released when the area unloads. City lots and furniture occupying the site are excluded. A shorter neighbouring apartment model preserves the view of the pediment. No public road, district or landmark was moved.
* **Scope** — The apartment façades and exterior access are present. Y is guided access to balcony floors. There is no full indoor traversal from each lobby to each flat. No new resident or story system is included. The historic finish, some household assignments and the shrine are interpretations. New product names and scooter registration are fictional. The two requested video tours were inaccessible and direct photo sources cover multiple periods.

## Review record

| Checkpoint | Independent realism score | Change record |
|---|---:|---|
| 1 | 3.0 | [Geometry, light atlas and planting](round1/review.md) |
| 2 | 4.0 | [Courtyard sightlines and batching](round2/review.md) |
| 3 | 5.0 | [Paving, awnings and occlusion](round3/review.md) |
| 4 | 5.0 | [Roof, D Wing and clubhouse](round4/review.md) |
| 5 | 5.4 | [Gate, rain, perimeter and household details](round5/review.md) |
| Final verification by reviewer 5 | **6.2/10** | [23 corrected captures](final/board.jpg) |

Five fresh reviewers assessed the five sets of 23 images. The fifth reviewer then compared the final rerender to the preceding set. The scene remains stylized. Some shadows still have straight edges, window panels can look opaque and repeated railings, products and plants remain visible. The reviewer also identified sparse neighbouring plots from above, angular vegetation and overly uniform reflection in some wet areas. Corrections improved these issues to varying degrees. Photorealism, an exact 2015–2017 match and 30 FPS on consumer hardware are unverified.

## Build and reproduce

Use Node with the repository lockfile. Run `npm ci` and `npm run build`, then serve `dist` over HTTP. For the packaged web archive, extract it and run `python -m http.server 8080` from its root, then open http://localhost:8080/. Opening the HTML directly from disk prevents normal module and asset requests.

To regenerate the models, install Blender 4.3.2 and gltfpack and put the latter on PATH or set GLTFPACK to its executable. Run from the repository root.

```sh
blender -b --factory-startup -t 2 --python-exit-code 1 -P blender/society/build.py -- entrance a b cd garden court
blender -b --factory-startup -t 2 --python-exit-code 1 -P blender/society/illuminate.py
blender -b --factory-startup -t 2 --python-exit-code 1 -P blender/society/materials/bake.py -- /tmp/paver
python blender/society/materials/pack.py /tmp/paver "$(command -v basisu)"
python tools/gokul/manifest.py
npm run build
```

The inspection scene and baked sources are committed. The packer needs NumPy, Pillow and the Basis Universal encoder. Re-running the build can change binary digests. See [measurement instructions](performance.md) and [credits](../../CREDITS.txt).

## Hosted release

Firebase Hosting on [mummbaistreets.web.app](https://mummbaistreets.web.app/) serves the browser build of [71f524e](https://github.com/hridyaaggarwalbusiness-cmd/mumbai-streets/commit/71f524e9c701e4d711476606e69362d87af6ed19). All 316 hosted files matched the tested distribution byte for byte, including the default homepage. The hosting-only deployment left the database unchanged.

[File verification](verification/live.json) · [Live UI test](verification/online/visit.json) · [Live map](verification/online/map.jpg) · [First balcony](verification/online/balcony.jpg) · [Driver view](verification/online/driver.jpg)
