# Playable driver verification

Three fresh reviewers inspected nine named stills and 119 simulation frames per round. They were asked to judge the character against modern realistic open-world games. Each recording sampled the production WebGL scene at controlled positions and nominal 10 Hz. A test camera tracked the actor with a 36 m far plane. This let reviewers compare specific actions without treating the CPU capture speed as an animation property. The actual player camera was checked separately.

## Round 1

1. Head visibility failed in the external camera when the ordinary camera hit an obstacle. Separate external review from the near-camera head mask, shift a blocked camera to eye height and sweep over seats and treads.
2. The jump resembled a standing pose. Add anticipation, flight tuck, arm movement and landing flexion.
3. Both shoes slid into the seat together. Stage alternating backward foot targets.
4. The torso caught the roofline. Move crouch onset outside the auto and brace before shifting weight.
5. Flat shoes lacked a clear stance phase. Introduce heel and toe rotation, side transfer, sole occlusion and splash contacts.

## Round 2

1. The stair ascent was too fast. Limit walking speed by measured riser spacing and raycast against 33 individual treads.
2. The pelvis moved over the bench before lowering. Keep the hips forward during foot placement, then transfer weight.
3. The run looked upright and overextended. Shorten forward reach, lean from the trunk and add alternating shoulder drive.
4. The launch height appeared excessive. Reduce vertical launch from 5.1 to 4.12 m/s, increase preparation and slow landing recovery.
5. Black patches appeared on clothing. Check the backfaces, normals, shadow offset and material IDs. A later inspection still found a spot and led to a separate normal-map correction.

## Round 3

The independent reviewer scored this iteration **4.5/10**. This score predates the changes below. There is no independent post-fix score.

1. The near shoe still moved during sitting and the hand intersected the leg. Complete both foot targets before lowering and move wrists above the thighs.
2. Stairs still looked like continuous sliding. Target surveyed tread centres, add more toe clearance and shift weight toward the supporting side.
3. Entry lacked support. Use separate ground, sill and footwell targets, brace at the pillar, then pivot and bring the trailing foot in.
4. The directional shadow was faint. Project a local shadow using live joint positions, the sun direction and nearby lamp locations. Increase contact darkening.
5. Gaze looked rigid. Reduce eye contrast, add linked saccades, vary the eyelids and mouth, and soften the hair-card alpha cutoff.

An additional third-person and first-person session found that the shirt collar obstructed the downward view. The final first-person view has more neck clearance. A separate material isolation pass reproduced the black spot with shadows disabled. Removing the normal map cleared it. The material now recovers the positive normal component and rejects normals nearly tangent to the skin.

## Limits

The base character is adapted from Rocketbox. It retains some angular features and textured rather than individually modelled hairs and lashes. Clothing is skinned, with sculpted folds rather than simulated fabric. There is no live speech or dialogue. Foot placement, grip, seat transitions and directional movement can still slide or intersect geometry. The city uses simplified collision shapes. Small props, upper-storey interiors and all street segments have not been exhaustively tested on foot. Some balcony access uses the existing viewpoint shortcut. Controls were checked in Chromium including touch emulation, not on physical phones. Browser output and simulation checks cannot verify speaker quality. See the [test procedure](../driver-notes.md) and the recorded [controls](controls.json), [routes](routes.json) and [passenger regression](fares.json).

## First release performance

[Front close-up](face.jpg) · [Rear inspection](back.jpg) · [Looking down in first person](first.jpg)

The rear-view spot was absent after correcting normal reconstruction. The touch emulation test exited, switched to the body view, jumped, opened and closed the phone and moved with the pad. The six driven passenger journeys carried 12 passengers over 14.67 km. The test recorded one collision. The ledger reloaded with ₹1,612 including ₹1,112 in earnings.

The cloud test did not meet 30 FPS. Chromium 156.0.8078.79 used ANGLE (Mesa, llvmpipe (LLVM 19.1.7 256 bits), OpenGL 4.5) on Linux with a four-core CPU quota and no exposed hardware GPU. Play Low ran at 480 × 270. Each cell is four timed draws after two warm-ups, for 60 timed frames total. The figures include a synchronous pixel readback. These short samples describe this host and are insufficient for estimating typical laptop or phone performance.

| FPS | Driving | Exit | Walk | Sprint | Enter |
|---|---:|---:|---:|---:|---:|
| Sun | 1.51 | 1.45 | 1.56 | 1.41 | 1.38 |
| Fog | 1.53 | 1.68 | 1.39 | 1.67 | 1.67 |
| Rain | 1.23 | 1.35 | 1.38 | 1.15 | 1.21 |

Aggregate rate across the timed frames was 1.42 FPS. See the [raw timings, calls and triangles](performance.json).

## Follow-up release

The new build switches the player mesh without restarting the rig. Play Low uses the lighter character in third person and a shorter detail range for distant decorations. Inside the courtyard it reuses static building shadows between updates. The moving driver's contact layer still updates separately. The [integration test](integration.json) checked shadow reuse and restoration, steering, mesh switching and wet clothing under shelter.

Before the last change to relax the trailing arm during entry and exit, the same 60-frame test in the same software renderer measured **1.65 FPS** overall. The first run measured 1.42 FPS. Mean submitted triangles for the main camera fell from 569,072 to 295,951 per frame, a 48.0% reduction. Those counts exclude the mirror, shadow and reflection passes. The timings include those passes when active. Individual cells contain only four samples and vary with host load. Sunny driving and rainy sprinting regressed in this run. This test missed the 30 FPS target. Dedicated graphics and physical mobile devices remain untested.

| FPS | Driving | Exit | Walk | Sprint | Enter |
|---|---:|---:|---:|---:|---:|
| Sun | 0.99 | 1.63 | 1.76 | 2.16 | 1.73 |
| Fog | 1.42 | 2.63 | 2.63 | 1.71 | 2.98 |
| Rain | 1.80 | 1.56 | 1.73 | 0.84 | 1.95 |

[Release measurements](performance-release.json) · [Steering](steering.jpg) · [Face](face.jpg) · [First person](first.jpg)

The handlebar rotates with the front wheel. A test measured both middle knuckles within 4.3 cm of the rubber grip centres at left lock, neutral and right lock. The mesh test sampled vertices in the cab's width every third frame during entry and exit on both sides with each driver model. They stayed below the 1.68 m roof seam threshold in the sampled level-ground poses. This does not rule out limb or clothing intersections elsewhere.

The access test visits all 19 balcony stops in both directions, checks the rail limits and verifies a safe return after a gate closes. It also exercises both public staircases, both blocked and alternate exit positions, the boarding camera near traffic, and the walking pad at half deflection. The balcony links switch between surveyed positions. They do not add fully modelled stairwells inside every wing.
