# City checks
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
