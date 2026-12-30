# Cinematic rendering

## Try a shot

Stop on Neem Colony's shop street, select chase with **1** and toggle Cinema with **C**. Drag to move around the auto, then scroll to frame the front wheel or the canvas straps. Double-click to reset. Press **H** to hide the instruments, **7**, **8** or **9** for sun, fog or rain, and **V** to start and stop a silent recording. The camera returns to chase when the auto gets moving.

## Where the detail goes

The player vehicle has a curved fabric hood spanning the roof bows, a gathered canvas skirt, window seals, tie-downs, rolled mudguards, a double-sided front hub, tyre blocks, lamp rims and raised brightwork. These parts follow the car and the steering assembly. The download includes a Blender collection of flowering balcony boxes, torans, service meters and strung lights. The renderer instances those four meshes on nearby facades. The maximum placement radius is 23 m on Medium, 34 m on High and 46 m on Cinema. Low skips this layer.

The visual upgrade preserves the approved city graph and all driving and fare rules. Distant buildings still use the city facade atlas. The original character meshes and much of the background traffic remain stylized.

## Surface response

Five CC0 scans provide base colour, OpenGL normal, ambient occlusion and roughness data. Asphalt uses a 2048-pixel normal map and base colour. Paving and plaster use 2048-pixel base colour. The other channels are 1024 pixels square. The renderer decodes colour as sRGB and treats the data maps as linear. Occlusion and roughness share a single texture. Road UVs follow world coordinates, concrete projects onto the dominant face plane, and plaster uses existing building UVs. Scanned leather supplies the nap on the vinyl, seats and dashboard.

A log-encoded upper hemisphere aligns the scanned sky with the shadow-casting sun. The auto uses clear-coated paint and the current district's reflection probe. Wet roads and the sea keep their separate planar captures. District reflections and the street irradiance bake are approximations, so moving objects only appear in some reflections.

## Grading and cost

The GPU samples 96 scene points with a centre-weighted logarithmic meter. It reduces the influence of the sky and isolated bright lamps. Exposure changes smoothly as the vehicle moves. Camera cuts, weather changes and deterministic test captures reset the meter. The tone curve uses separate daylight, morning fog and night palettes. Highlights roll off towards white. A depth check masks glare when a building hides the sun.

Medium and higher settings isolate highlights and blur them in two directions at reduced resolution. Cinema also uses depth-based lens blur, contact shading, scattering, four-sample antialiasing and a 3072-pixel shadow map. Low keeps the tone curve and meter. Production draws do not read pixels back to the CPU. The regression tests read them to check exposure and measure frame time.

## Reproduce the result

Run the following from the project root to rebuild the new assets. Precompiled files are included. Only the first command needs network access. The texture importer uses ImageMagick 7 and Blender 4.3. See [the credits](../CREDITS.txt) for the photographs and licence.

```sh
python tools/light/scans.py
blender -b --factory-startup --python-exit-code 1 -P blender/finery/build.py
python tools/registry.py
python tests/city_assets.py
npm test
npm run build
python -m http.server 4173 --bind 127.0.0.1 --directory dist
```

In a second terminal, with Playwright installed and Chromium available, run the following checks. The film test counts all triangles attached to the player group, including the driver, interior and weather parts. The main-view counts include visible geometry across the city and exclude other passes.

```sh
python tests/city_film.py
python tests/city_optics.py
python tests/city_cameras.py --url http://127.0.0.1:4173/
python tests/city_rides.py --url http://127.0.0.1:4173/
python tests/city_fuel.py --url http://127.0.0.1:4173/
python tests/city_performance.py --url http://127.0.0.1:4173/ --cells 128 --frames 5 --warmup 1
```
