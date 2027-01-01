# City checks

## Cinematic edition · 89969f3

[Hosted build](https://mummbaistreets.web.app/) · [Live file checks](docs/checks/cinema/live.json) · [Close-ups](docs/reviews/cinema.jpg) · [All cameras](docs/reviews/cinema-weather.jpg)

Firebase Hosting serves `index-BZXOjzRR.js`. The local staging server and all 295 production responses matched the 61,575,340-byte distribution. The deployment was limited to Hosting. The approved coordinate data is unchanged.

- **Driving**. The [browser pilot](docs/checks/cinema/summary.json) finished 20 paid trips with 37 passengers. It drove 44.64 km including 15 trips across districts. It recorded two traffic contacts, no cancellations and no recoveries. The 446-stop CNG test passed at all six pumps.
- **Cameras**. Normal startup, the Central Station waypoint, pause and all nine camera and weather combinations passed with no recorded browser or download errors.
- **Lighting**. The [optics check](docs/checks/cinema/optics.json) exercised all four quality settings, the inland street, Sea Link and wet coastline. Every view loaded the five scan sets and sky, selected its district probe and passed the WebGL error check.
- **Cinema**. The [four 1280 × 720 captures](docs/checks/cinema/film.json) checked the HDR exposure buffer, sky occlusion in fog and rain, seven clear-coated groups and the four local ornament batches. The player assembly includes 62,572 triangles, including the driver and interior. This count is independent of the rest of the city.
- **Source assets**. The Blender reimport retained all four meshes and vertex colours. The registry audit covers 118 GLBs, 63 Blender files and the packed surface maps. The network and traffic suites passed.

See [rendering notes](docs/film.md) for the test commands and [performance](PERFORMANCE_BUDGET.md) for the measurement limits.

## Live city upgrade · 3bbe282

[Open the hosted game](https://mummbaistreets.web.app/) · [Production assets](docs/checks/city-upgrade/live.json) · [Approaches](docs/reviews/districts.jpg) · [Cameras](docs/reviews/weather.jpg)

The release bundle is `index-01X6JbzE.js`. Two production builds were byte-identical. All 279 files (54,267,688 bytes before HTTP compression) matched the local staging server, then the Firebase HTTPS responses. The bare homepage also matched. Only Hosting was deployed. The source and test reports live on `dev/gulmohar-city`. Main and the backup retain the original street.

### Gameplay and layout

- The uploaded coordinate file matches the repository copy byte for byte. The 5 × 5 km planning square includes the bay, lake and creek. There are 187 two-way edges with 87.218 km of centerlines, 104 junctions with at least three approaches, 56 signal-controlled junctions and 446 routed destinations. The Node checks covered 174,533 contact samples, 892 lane offsets and 198,916 ordered stop pairs. The traffic checks include multiple simulation rates, Local 03, signal release, vehicle contact and the shared Station slip.
- The [browser pilot](docs/checks/city-upgrade/coverage.json) drove 87.085 km across every individual road. It started at the forward end of each edge and passed all 187 on the first attempt. Contact events fell from 51 to four. West slip accounted for three and Local 04 for one. This test stages a separate start for every road.
- All [20 paid rides](docs/checks/city-upgrade/journeys.json) reached their destinations without repositioning on a paid leg. The pilot staged pickups between jobs and drove 44.64 km with 37 passengers on the paid legs. Fifteen jobs crossed districts. Two contacts and 18 clean trips compare with 30 and six previously. Traffic timing affects which passengers are available, so the two sets of rides differ. The [ledger](docs/checks/city-upgrade/summary.json) shows ₹1,392 cash, ₹1,678 UPI, ₹120 bonuses, ₹246 expenses and ₹3,444 closing savings including the initial ₹500. The ₹72 in tips is included in payments. Average rating was 4.15. The account survived reload.
- The same test reversed across a streaming boundary, crossed a deck and the road beneath it at 19 m and 2 m, drove through a narrow gully, switched cameras and modes, paused and used the map. Two routes between common ends used the Sea Link and the coastal roads. A separate dashboard check on 06e8508 verified nearest-pump routing from all 446 locations to six CNG stops.
- The final browser loaded the normal page and selected Central Station at 2,832 m. All nine camera and weather captures passed. The citywide and twelve district north-up captures came from the playable renderer. Overlays use the supplied road, shoreline, rail and anchor coordinates. No browser errors or failed resource requests were recorded in those passes. The footprint adjustments for three landmarks are listed in [the geography audit](docs/checks/geography.json).
- The two silent time-lapses in the evidence archive were captured with the 06e8508 traffic and lighting build before final entrance changes. One follows a 5.51 km drive across the city with a reverse manoeuvre and one contact. The other shows an opening fare to Central Station through drop-off and exit. They hold sampled browser frames and cannot demonstrate frame rate.

The [optical pass check](docs/checks/city-upgrade/optics.json) read back four actual frames. Inland High stayed dry with both captures off. Sea Link Low captured only water. Wet coast Medium captured both planes. Inland rainy Cinema captured the road alone. All four had the assigned district probe and light field loaded and a healthy WebGL context.

### Streaming and follow-up assessment

The [delayed-loading test](docs/checks/city-upgrade/stream.json) held four architecture requests, rendered 1,517 fallback instances, then restored 20 visible building-wall meshes with no pending model requests. The first version of this check counted a locally generated open court as a downloaded building. The revised test measures the actual imported wall material. The subsequent simulation advanced 54,000 steps over 30 game minutes. It sampled the renderer and forced garbage collection every five minutes. It covered 14.75 km across 49 road IDs with one contact. After 30 seconds without reaching another waypoint between Crescent Drive and Local 02, the test driver skipped 15 waypoints once. No paid fare used this recovery. Collected JavaScript heap readings ranged from 30.88 to 34.95 MiB, ending at 34.41 MiB. This excludes GPU memory and continuous rendering.

An independent reviewer scored the integrated build **6/10** using all 12 views, the map, weather captures, performance measurements and driving records. The reviewer did not personally drive. They flagged uniform path geometry, the bright market slab, unstructured station passengers, repeated Neem Colony props, a tree intersecting a promenade lamp, identical plaza ornaments, freight in rows, distant depot activity, repeated excavators and abrupt creek slopes. The following pass added differentiated paving and path widths, market steps, queue spacing, lamp clearance checks, altered freight placement, campus and depot buses and loading trucks. The final screenshots reflect these edits. No higher score has been assigned. See [remaining issues](KNOWN_ISSUES.md) and [measured timing](PERFORMANCE_BUDGET.md).

### Reproduction

With a production server running on port 4173 and the Python packages in `tests/requirements.txt` installed, run the following from the project root. Chromium and FFmpeg must be available for browser tests and time-lapses.

```sh
npm test
python tests/city_assets.py
node blender/plazas/smoke.mjs
python tests/city_views.py --url http://127.0.0.1:4173/ --maps --look --only 0,1,2,3,4,5,6,7,8,9,10,11,12 --width 960
python tests/city_cameras.py --url http://127.0.0.1:4173/
python tests/city_optics.py --url http://127.0.0.1:4173/
python tests/city_fuel.py --url http://127.0.0.1:4173/
python tests/city_rides.py --url http://127.0.0.1:4173/
python tests/city_rides.py --url http://127.0.0.1:4173/ --coverage
python tests/city_performance.py --url http://127.0.0.1:4173/ --mode stream --cells 128 --width 480 --minutes 30
python tests/city_performance.py --url http://127.0.0.1:4173/ --cells 128 --frames 5 --warmup 1
```

## Earlier build history

Baseline nine screenshots at 960 × 540 via the original #still interface. See docs/before.jpg. Weather 7 through 9 by row and camera 1 through 3 by column. The browser environment blocks file URLs so the unchanged game was served on loopback.

First integration passed node tests/network.mjs for 174,533 half-metre contact probes, both lane offsets of all 446 stops and 198,916 ordered stop pairs including self routes. Maximum road grade 8.94%. This is a geometric and routing check. Three camera captures on Local 01, Neem Colony, showed excessive distance simplification, uneven shadows and some repetitive frontages.

## Independent review 1 · architecture

The reviewer saw corridor-like shopping rows, weak contact shadows, milky sweet-counter glass, templated awnings and signs, tree pits in the walking path, identical bays, unfinished exterior stairs, thin ground floors, exaggerated office towers and isolated industrial stacks. The review used the game cameras and model renders. Model changes include corrected steps and landings, lift cores, stronger tower bases, connected mill equipment, covered hospital entry and multiple arcade treatments. The browser now uses lower glass opacity with single-sided glazing. The new side capture shows trays behind the glass. Changing every shop bay and refining structural detailing remain open.

## Independent review 2 · Neem Colony

The reviewer inspected all six benchmark views and the opening journey. Problems included empty corner lots, plain distant floors, a poorly visible station entrance, consecutive duplicate tailors, matching signs, continuous balconies, oversized junctions, repeated shop mixes, flat night lighting and stacked pigeons. The follow-up browser views in docs/reviews/neem.jpg show the new tenant mix and lettering. The side camera sees the sweets and toy shops. The updated stop frontage has an open court, fruit carts, people and shared model references. Intersections and visible vacant ground need further work. The earlier recording predates the station clearance.

## Independent review 3 · roads and terrain

The reviewer found houses without interior lanes, weak distant entrances, uncontrolled Sea Link landings, a vague Station Road merge, support poles crossing road signs, wide undivided bridge lanes, rectangular hill bases in the creek, long bridge abutments, monotonous tunnel interiors and identical dead ends. The updated mesh drops unraised hill faces, including where the hillside met the creek. Both Sea Link landings have signal logic and markings. The sign support sits behind the face and arrows use the next connected road. Ridge Tunnel gained drainage and emergency equipment.

After refining oriented vehicle contact, turning paths and lane offsets, the Chromium pilot traversed all 187 individual edges with two retries. Total steered distance was 87.087 km. The centreline distance is 87.218 km. The graph has 56 signal-controlled junctions. These checks do not establish every vehicle combination or a collision-free network. Further work includes pedestrian access inside blocks, landings, merges, long abutments, lane separation and terminus identities. A trial in which traffic centred itself for turns caused nine pilot recoveries in 20 rides. Retaining lane separation reduced this. See the later passenger run.

## Independent review 4 · geography and district identity

The reviewer saw the entire approach series, overhead maps and Sea Link footage. Their concerns were Naral Point's inland anchor, wide Koli Street, an empty market corner, station crowds, repetitive towers, the inland Crescent stop, industrial yard similarity, a campus distant from the lake, ungraded Creek Hills streets and the Sea Link skyline. The JSON specifies those positions and widths. We kept them, including Local 02 at Crescent, and inspected a separate promenade view on edge 7. The revised city adds 213 surveyed open courts with equipment, carts and shelters. Neighbourhood signs, shared taxi and bus meshes, local commercial tenants and mouse look make the sites more legible. See the early market and Neem Colony follow-up in docs/reviews/courts.jpg. These changes do not bring every approach to the density or fidelity of the photographic panels.

The final traffic revision and test pilot completed 20 out of 20 rides without repositioning after the pickup. One required reversing and passing a stopped vehicle. The run covered 44.769 km and 35 passengers, including 16 interdistrict rides. It recorded 30 impacts, 6 clean rides and ₹3,370 in savings. Browser reload preserved the settled account. Mid-ride state is transient. See docs/checks/journeys.json.

## Independent review 5 · rendering and weather

The reviewer found missing rainy-night reflections, little shop lighting below signs, cardboard-like mid-distance façades, faceted trees, bare plots, footpath obstacles, thin crowds, short shadow range, overly dense fog and repeated sidewalk finishes. Oblique clipping now removes the underside of the ground from the mirror pass. See docs/reviews/wet-road.jpg, earlier game above, corrected image below. Warm shop spill, reduced sign glare and softer traffic fog were checked in all nine camera and weather combinations in docs/reviews/weather.jpg.

The first Creek Hills landmark inspection also exposed five building centres covered by a hillside. After reserving foundation pads and a path to the landing, no lot centres sit under elevated terrain. The three peaks retain 44, 70 and 89 m heights. Their sampled maxima moved to [−1375, −2180], [−220, −2265] and [1210, −2300] to clear buildings and roads. The supplied design coordinates are unchanged.

## Independent review 6 · city, trips and performance

The sixth reviewer scored the build **5/10** before the final two prop packs. They inspected the two gameplay time-lapses, district and weather views, passenger ledger and rendering measurements. They praised the auto, Marathi shops and cockpit in rain. Their priorities were the empty plane at Crescent Drive's end, unoccupied yards, repeated façades, oversized intersections, weak Sea Link skyline, identical buses and scooters, faceted vegetation and slopes, an intrusive fare panel, low automated driving ratings and unverified GPU performance. This score is retained without an invented post-fix uplift.

Follow-up work added 90 Blender prop designs at 4,135 surveyed sites, paved approaches to the 12 landmarks and 309 perimeter scenery plots behind the boundary turnarounds. None of those additional plots contributes to the distance measurement. The fare card is shorter and shows the cause and size of a satisfaction penalty for 2.8 seconds. A fresh 20-journey production regression reproduced the recorded totals and logged no browser errors. Six reviews took place across the development builds. Several used the same captures or interim recordings. The project does not have six distinct contemporaneous playthrough recordings or full sign-off for each review.

## Pre-release rerun

Production Chromium reproduced the journey ledger and verified all 187 road segments, with one retry this time. On edge 172, Local 03, the pilot finished 24.14 m short on its first approach. From the other direction it finished within 1 m. The new placement lookup keeps the world spatial index in sync when shuffling the order of decoration, leaving 4,108 sites. All 90 designs remain represented.

## Production acceptance

The district renders, edge drives, time-lapses and performance sample used index-BSGFuZIX.js. The final index-CMQYdUAW.js also includes the CNG dashboard revision described below. The same 250 files were served through the private preview and checked byte for byte against dist. This is a static hosting check. That older local check preceded Firebase deployment. Main stayed unchanged.

| Check | Result | Interpretation |
|---|---|---|
| Source plan | Byte-identical to the supplied revision | Centrelines and railway follow the submitted points. Render meshes resample curves and skip repeated points. |
| Road graph | 117 connected nodes, 104 junctions of degree 3 or higher, 56 signals, 13 ends | A drawn crossing at a different height is not a junction. Every possible turn has not been driven. |
| Route table | 446 stops, 892 lane offsets, 198,916 ordered pairs including self pairs | All routes are finite. Six bays also have refuelling service. Named entrances do not all have bespoke models. |
| Edge-by-edge driver | All 187 segments passed, 186 on the first attempt | 87.218 km of unique plan centrelines. The successful attempts steered 87.087 km. Each drive starts on its edge and must finish within 4 m after covering at least the edge length minus 12 m. Traffic stays active. |
| Alternate paths | 2,840.74 m by Sea Link and 3,374.23 m by the coast | Two separate drives to the same landing, both within 3.2 m. |
| Height, control and UI checks | Crossed on edges 130 and 40 at 19 m and 2 m respectively | Also tested a gully kerb, reverse across a 128 m boundary, pause, full map, three cameras, Play and Cinema state and changing weather during rides. |
| Passenger regression | 20 payments for 35 people, 16 cross-district rides, 44.769 km | The pilot staged empty starts between fares. It used 30 Hz driving input with live traffic, no position resets during paid legs and one reverse manoeuvre. Trips originated in all 12 districts. |
| Ledger | ₹1,716 cash + ₹1,289 UPI including ₹22 tips, ₹120 bonuses, ₹255 fuel | ₹500 opening savings became ₹3,370. Repeated settlement did not double-credit. Reload preserved the settled ledger. Six rides were collision-free. |
| Assets | 61 editable Blender files linked to all 116 GLBs | Verified digests, file references, tile lists, 30 shop IDs, 4,108 prop sites and their per-design counts. See [geography](docs/checks/geography.json). |
| Real page | Opened the game without test mode and selected Central Station | All 12 buttons were present. The chosen route read 2,832 m from spawn. A separate capture pass exercised all nine weather and camera pairs. |

See the [trip ledger](docs/checks/journey-ledger.json), [shift totals](docs/checks/journeys.json), [edge log](docs/checks/coverage.json) and [road totals](docs/checks/road-coverage.json). No browser exception, failed HTTP response or console error was logged in these successful runs. Console warnings were not counted as errors. Automated physics ticks are faster than rendered play and cannot establish a real GPU frame rate.

### Dashboard revision

The final dashboard replaces an old single-street direction with a CNG waypoint action. The test clicked the dashboard button in a production Chromium context, selected Neem Colony from the spawn point and separately checked the shortest pump route from each of the 446 stops. All six pumps returned within the 5 m service threshold on their own bays. The test moved to each location directly. The independent 20-journey regression re-ran without changes to the ledger or the recorded driving results.

### Map review and evidence

The overview and the 12 local frames use the playable WebGL scene. The centre survey is 5,000 m wide. Local surveys are square views centred on the supplied anchors and can include extra land beyond the boundary. Both raw frames and coordinate comparisons are in the evidence archive. All 12 approach locations agree within 0.02 m. The three shifted footprints and the summit changes are documented in [known issues](KNOWN_ISSUES.md). Final checks caught a shadow stretching past the northern and southern edge of the game. A guard band now fades the baked field outside the playable square. Repeated captures checked those edges. District capture and correction occurred in batches on the connected world, including a revisit to each district.

The evidence includes a silent time-lapse of the first family's ride and a second 5.50 km north-to-south drive. The former has 20 rendered views including boarding, the fare, payment and exit. The latter has 24. They hold each sampled frame for about two thirds of a second. Their display cadence is independent of the computer's render time.

### Reproduction

Use a fresh isolated profile. Install the packages listed in tests/requirements.txt, Chromium and FFmpeg. The default executable path is /usr/bin/chromium. Run the server and tests in separate terminals.

```sh
npm ci
npm test
python tests/city_assets.py
npm run build
python -m http.server 4179 --bind 127.0.0.1 --directory dist
```

```sh
python tests/city_fuel.py
python tests/city_rides.py
python tests/city_rides.py --coverage
python tests/city_rides.py --movie
python tests/city_rides.py --coast
python tests/city_cameras.py --url http://127.0.0.1:4179/
python tests/city_views.py --url http://127.0.0.1:4179/ --maps --look --only 0,1,3,2,7,4,6,5,8,9,10,11,12 --width 1024
python tests/city_performance.py --url http://127.0.0.1:4179/ --cells 128 --frames 5 --warmup 1
python tools/package_web.py --check-url http://127.0.0.1:4179/
```

For the evidence gallery, place the original nine captures under test-output/before as 71.png through 93.png. Put the report files at the root, the renderer results under profile and run `python tools/gallery.py test-output`. The old 600 m tests and docs/validation.md remain historical.

## Playable driver

See the [driver verification report](docs/player/review.md) for the three character review rounds, control and traversal checks, saved-account checks, six-trip passenger regression, corrected close-ups, remaining limitations and final benchmark. The cloud renderer missed the 30 FPS target.
