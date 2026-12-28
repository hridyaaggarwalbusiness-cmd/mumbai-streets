# Passenger service

Run `python tools/build.py` from the repository root to bundle the game. Run it with `--check` to compare the checked-in HTML to a fresh build. The source modules share the game’s existing Three.js scene and private startup scope. No networking or package loader runs in the HTML.

## Ownership and timing

`game.js` advances driving, traffic and simulation time. `shift.js` owns the shared state S. S.z is forward progress in metres and corresponds to world −Z. S.x is lateral position. The auto’s curbside opening is at negative local X. S.distance is the actual distance moved this tick. S.clock and S.age are simulation seconds since startup and entry to the current state. Opening the dashboard freezes both.

| Module | Responsibility |
| --- | --- |
| hailers.js | Choose the next eligible group, guide approach and departure, keep one live party, and hand the last standing poses to the rider rig. |
| riders.js | Reuse three joint-weighted models, resolve entry steps, seat and payment poses, and reverse the sequence to exit. Flush only the most recent poses for drawing. |
| routes.js | Index 20 existing left-side shop locations, issue forward offers, position the marker and check the low-speed arrival hold. |
| fare.js | Keep a single price for the physical meter and optional HUD. Lock weather at request time. Freeze any agreed inclusive price. |
| mood.js | Schedule dialogue and reactions from measured motion, proximity and delay. Compute the final rating and tip. |
| ledger.js | Apply payment, change, bonuses, fuel and shifts. Persist the settled account and validate imported saves. |
| shiftUI.js | Render DOM panels, controls and subtitles, including mouse equivalents for driver actions. |

## Ride lifecycle

The normal path is AVAILABLE → REQUESTED → BOARDING → ON_TRIP → ARRIVED → PAYMENT → EXITING → COMPLETED → AVAILABLE. NEGOTIATING optionally follows REQUESTED. A rejection returns to AVAILABLE. Cancellation requires a safe stop and routes through EXITING. During boarding a cancellation finishes the entry sequence before letting the group step out.

The cab is locked during pickup, boarding, arrival, payment and exit. Phase timeouts provide a way out of a stalled animation. Payment is committed at the start of EXITING. Receipts are keyed by ride, and pending rides are discarded on reload. A day’s totals include bonuses, and cash and UPI already include tips.

## Verification

The driver plays by opening index.html directly. Automated tests use Playwright with Chromium and a special #still fragment that exposes a deterministic stepping API. The browser is offline. Tests can accept an optional `--chromium /path/to/browser` argument.

- `python tests/smoke.py` checks the existing driving controls and road endpoints.
- `python tests/weather.py` checks restoration of SUN in three views and changing rain frames.
- `python tests/passengers.py` checks payment, interruption, shift accounting and JSON transfers.
- `python tests/journeys.py` drives two shifts through twelve journeys and samples rider positions.
- `python tests/service_rate.py --frames 6` times matched chase-view frames with a WebGL readback after each render. Use `--html` for a different build.
