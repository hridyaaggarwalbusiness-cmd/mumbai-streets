# Mumbai Streets passenger simulator

## Scope
Add continuous kerbside hailing, negotiation, boarding, fare tracking, payment, exit and driver shifts to the existing offline 600 m game. Preserve the street, main cameras, driving, weather and quality modes. Keep one HTML download. See [weather history](docs/weather.md).

## Checkpoints
- Matched 960×540 Play samples are in docs/qa. CPU-only software rendering averaged 0.41, 0.53 and 0.40 FPS empty and 0.45, 0.40 and 0.30 FPS with three riders across SUN, FOG and RAIN. The original had no passenger seats in service. Twelve-trip accounting and movement samples are in independent.log.
- Final release candidate 74d051b passed steering, restart, all three weather restoration checks, animated rain, and 12 independently driven journeys. Savings closed at ₹1,213 over two shifts with each fare paid once.
- Round 4 decouples traffic from camera culling, queues following vehicles, limits joint reach, moves side-view prompts, shows locked pricing, enlarges the meter point and reduces passenger skinning updates. All passenger regressions passed after fixes.
- Round 3 fixes keep the canopy upright until folding, brace the hand on the doorway, lift the case above the knee, reflect the actual cab shell in the mirror, keep the same side through the ride, compact boarding controls and improve nearby rain reflections.
- Round 3 captured in Chromium. Review flagged the rain canopy, rear mirror backdrop, contact at the step, overlaid controls and night lighting.
- Round 2 adjusted the queue, a fold-out step, rain canopy clearance, passenger glances and the UPI placard. Short-street fare rates are visible. Fuel use now scales with distance, load and acceleration at two pump locations. Added passenger browser regressions.
- Round 1 reviewed 25 screenshots and recorded footage. Adjusted the service-side camera selection, elbow and lap targets, driver turn and cash transfer, warm reflected light and dashboard legibility. Verified the previous integration checkpoint at b8b57e3.
- Integrated all seven passenger modules into the original game, including the physical meter, animation and dashboard. The first browser review is underway.
- Added hailing, routes, rider rig and shift controller. These modules remain unbundled until the other systems are connected. The playable HTML still matches the pre-passenger backup.
- Verified original build e4b20cc, backed up as branch backup/pre-passengers-e4b20cc. Captured all nine camera and weather combinations before source edits.
- Defined the shared ride state and seven [module interfaces](docs/passenger-interfaces.md). The route is a straight street with reverse and no turnaround. Use forward trips, safe stop zones and a return to the start between runs.
- Running offline Chromium with CPU-only SwiftShader. Pre-upgrade at 960×540, eight frames per sample in Play, measured 0.45 FPS SUN, 0.47 FOG, 0.36 RAIN. No GPU is available to confirm 30 FPS on an ordinary laptop.

## Validation
See [validation and limitations](docs/validation.md). Four review rounds and 12 independent journeys are complete. The 30 FPS laptop target is unverified.
