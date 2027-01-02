# Gulmohar Gully

Drive a Mumbai auto through a connected coastal city. The 5 × 5 km planning area contains 87.218 km of road centrelines, 12 districts and 446 routed stops. This is a development build. See [known issues](KNOWN_ISSUES.md) and [test results](TEST_RESULTS.md) for current visual and performance limits.

## Play

[Play Gulmohar Gully on Firebase](https://mummbaistreets.web.app/) · [District views](docs/reviews/districts.jpg) · [Cinema stills](docs/reviews/cinema.jpg) · [Cameras and weather](docs/reviews/cinema-weather.jpg)

Use a desktop browser with WebGL 2 and hardware acceleration. On the hosted version, wait for the Neem Colony street to appear. An empty auto starts on duty with ₹500 and a three-litre tank on a new save. Traffic keeps left.

1. Tap **W** to pull forward about 18 m. Brake with **S** by the family at Manik Tailors. Release **S** when stopped to avoid reversing.
2. Pull within about 2 m at less than 2 km/h. The first group wants Central Station, about 2.81 km away. Accept with **E**, decline with **Q** or press **N** to negotiate. Use **J** and **K** to change the offer, then **B** to submit.
3. Use **3** to watch boarding. Wait for the door to clear. Switch to **2** to see the meter, mirror and wiper. Follow the gold route, then stop on the left beside the destination. Wait for payment and exit.
4. Press **Tab** to review the shift, refuel or export a save. For free driving, open **G**, choose one of the 12 landmarks or click the map to select a nearby stop. Green dots mark CNG. Choose **Tab → Route to CNG** to find the nearest pump by road. The passenger route takes priority during a fare.

## Explore on foot

Stop without an active fare and press **F**. Use WASD, the mouse, Shift to sprint, Ctrl to crouch, Space to jump and **E** to interact. Press **P** to locate your parked auto. Return to its driver opening and press **F** to drive again. See the [walking tour, controls and verification instructions](docs/driver-notes.md).

## Living Gokuldham

In the society, press **J** beside a neighbour to talk. Press **E** at the Gada staircase door to visit the shared home. See [society controls, asset rebuilds and tests](docs/living-society.md).

## Cinematic lighting

For a close shot, stop, press **1** and **C**, then drag and scroll over the game. Press **H** to hide the instruments. Press **9** for wet streets and illuminated signs, **8** for morning mist or **7** for sun. **V** records silent video on supported browsers.

Exposure adjusts to the scene. Low uses the same tone curve and skips the bloom passes and balcony ornaments. Cinema adds finer shadows, depth of field, ambient occlusion, sun scattering and multisampling. See the [rendering notes](docs/film.md) for controls, asset sources and repeatable tests.

## Controls

| Key | Action |
| --- | --- |
| W / ↑ | Accelerate |
| A / D or ← / → | Steer |
| S / ↓ | Brake, then reverse |
| 1 / 2 / 3 | Chase, driver, side |
| Drag in chase view / double-click | Look around / recentre |
| Scroll in chase view when stopped | Zoom in or out. Driving restores chase. |
| 7 / 8 / 9 | Sun, winter fog, night rain |
| G / click minimap | Open the city map and pause |
| E / Q / X | Accept, decline, cancel safely when stopped |
| N / J / K / B | Negotiate, reduce, increase, submit |
| I / M | Toggle pickup hints or exterior meter |
| Tab / Esc | Shift dashboard or close map |
| L / C | Cycle Low, Medium, High, Cinema / toggle Cinema |
| U / F2 | Adaptive resolution / performance panel |
| V | Start or stop silent recording in supported browsers |
| F | Leave or enter the parked auto |
| F3 / H | Toggle FPS or interface |
| P / R | Pause / reset to Neem Colony |

A reset during a trip can count as a cancellation. Boarding, payment and departure are protected. Use Low and chase view first on slower devices.

## Fares and money

A metered ride starts at ₹25 and adds ₹5 per 100 m of route progress, rounded to the nearest rupee. Reversing or retracing a section cannot increase the distance charge. The first five seconds of a qualifying stop are free, followed by ₹2 per 30 accumulated seconds. Rain adds 15% and night adds 10%, rounded together. A suitcase adds ₹5. Pricing uses the weather when the request starts. Fixed fares include all charges.

Cash and UPI are simulated. Shift totals include tips and challenge rewards. Net profit subtracts fuel at ₹100 per litre. Refuel while stopped within 5 m of a CNG stop or pay an extra ₹25 for delivery. End shift to record the day, then start a new shift to keep savings, fuel and reputation.

Completed accounts use browser storage under `mumbai-streets.driver.v1`. Reloading discards a trip in progress. Export a backup before changing browsers or hostnames. Import a trusted save when free of a ride.

## Run the source

Use Node.js 22.12 or newer. The committed models, textures and city tiles are ready to serve.

```sh
npm ci
npm test
npm run dev
```

For a production check, run `npm run build` and `npm run preview`. Serve the **contents of dist** together at the same URL prefix over HTTP or HTTPS. The downloaded web ZIP already contains this directory's contents. For a local test, extract it and run `python -m http.server 8080 --bind 127.0.0.1` in that directory, then open http://127.0.0.1:8080/. Opening index.html from the filesystem blocks asset requests in common browsers. The hosted game requires no player-side tools.

## Continuing development

Read [the plan](MASTER_PLAN.md), [progress](DEVELOPMENT_PROGRESS.md), [engine and asset workflow](ARCHITECTURE.md), [visual standards](VISUAL_STANDARDS.md) and [performance](PERFORMANCE_BUDGET.md). [Registry](ASSET_REGISTRY.json) maps GLBs to editable Blender files. [Credits](CREDITS.txt) includes inherited assets. The original 600 m build is at `backup/pre-city-4ffa637`. Its historical progress notes, legacy standalone browser tests, shell template and unimported street modules describe that version.
