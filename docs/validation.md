# Mumbai Streets | Passenger simulator test report

## What runs

The standalone game includes 20 stop locations, groups of one to three, negotiation, a physical meter, passenger entry and exit, cash and mock UPI transactions, driver ratings, shifts, fuel, challenges and local save transfer. The original street ends at 600 m. The driver can reverse but cannot turn around, so each new destination is ahead.

## Independent test

An independent tester drove 12 journeys carrying 17 people over two shifts in offline Chromium. The test used the game's driving inputs and physics with accelerated 1/30-second steps. It also exercised rejection, boarding cancellation, counters, camera and weather changes, a reload and a shift change. It sampled actor positions 15,696 times. Relative movement peaked at 7.6 cm in a step. Each payment appeared once.

| Journey | Weather at quote | Riders | Payment | Fare | Tip | Bonus |
| --- | --- | ---: | --- | ---: | ---: | ---: |
| 1 · Asha | Sun | 3 | CASH | ₹34 | ₹6 | ₹0 |
| 2 · Rohan | Rain | 1 | UPI | ₹38 | ₹1 | ₹0 |
| 3 · Sagar | Fog | 2 | UPI | ₹30 | ₹2 | ₹30 |
| 4 · Aditya | Sun | 1 | UPI | ₹30 | ₹2 | ₹40 |
| 5 · Raj | Rain | 1 | UPI | ₹41 | ₹10 | ₹50 |
| 6 · Aditya | Fog | 1 | UPI | ₹27 | ₹3 | ₹0 |
| 7 · Lata | Sun | 1 | UPI | ₹29 | ₹6 | ₹0 |
| 8 · Priya | Rain | 1 | CASH | ₹39 | ₹11 | ₹0 |
| 9 · Aditya | Fog | 2 | UPI | ₹29 | ₹4 | ₹0 |
| 10 · Sagar | Sun | 1 | UPI | ₹35 | ₹6 | ₹30 |
| 11 · Joseph | Rain | 2 | UPI | ₹53 | ₹6 | ₹40 |
| 12 · Amit | Fog | 1 | UPI | ₹26 | ₹5 | ₹50 |

Fares of ₹411 plus tips of ₹62 reconcile to ₹90 cash and ₹383 UPI. Challenge bonuses added ₹240. The two shifts closed with savings of ₹500 + ₹473 + ₹240 = **₹1,213**. No fuel was purchased during this run.

Three manual checks illustrate the difference between the independent run and the illustrated journey.

- In the illustrated journey, Asha agreed to ₹33 including the suitcase. The ₹40 tender left a ₹7 tip. Rohan paid ₹29 plus ₹3, bringing the balance to ₹572. Fog was active when he requested the auto. The subsequent switch to rain did not change his price.
- In independent ride 2, 73.36 m added ₹4 to ₹25. The combined 25% rain and night charge on ₹29 rounded to ₹7. A 36-second stop added ₹2 after the grace period. The final fare was ₹38 and the payment was ₹39 with the tip.
- In independent ride 5, the same distance band cost ₹29 plus ₹7 weather charges and ₹5 luggage, or ₹41. The passenger paid ₹51 with the tip.

Additional browser tests passed the original driving controls, 600 m finish and restart, Play and Cinema, button and keyboard weather switching, exact SUN image restoration in every view, animated rain, locked movement during boarding, cash and UPI, cancellation, refuelling, dashboard pause, JSON export and import. The group test changed weather and cameras during boarding, driving, payment and exit.

## Performance

Chromium 138.0.7204.0 ran on an AMD EPYC 9V74 host using ANGLE Vulkan SwiftShader software rendering. No hardware GPU was available. These are fixed 960 × 540 Play chase-view measurements. Each sample used two warm-up frames, six timed frames and a WebGL pixel read to wait for each completed render. Each cell gives mean FPS and slowest frame in seconds.

| Weather | Original empty | Upgraded empty | Upgraded with three |
| --- | ---: | ---: | ---: |
| Sun | 0.46 / 2.92 s | 0.41 / 2.96 s | 0.45 / 2.75 s |
| Fog | 0.44 / 2.44 s | 0.53 / 2.10 s | 0.40 / 2.86 s |
| Rain | 0.34 / 4.25 s | 0.40 / 2.96 s | 0.30 / 4.58 s |

The original game had no passenger system. A three-passenger baseline was therefore unavailable. The empty measurements start at the depot and the three-rider samples start near 18 m. Six frames cannot establish a reliable performance difference. Driving was unresponsive on this machine. The 30 FPS laptop target remains unverified.

## Independent ratings

| Category | Out of 10 | Main observation |
| --- | ---: | --- |
| Graphics | 7.5 | Good street detail and rain reflections. Aliasing and repetition are visible. |
| Passenger realism | 6.5 | Groups make room and carry bags. Faces and gestures lack variety. |
| Gameplay | 7 | The driver economy works. A single road limits route variety. |
| Animation | 6 | Boarding is continuous, with some sliding and mechanical weight shifts. |
| Performance | 1 | Multi-second frames on the tested CPU renderer. |
| Overall | 3 | Responsiveness dominated the experience on this system. |

## Review evidence and limits

Each of four independent reviewers received a new set of 25 screenshots and a short recording. The four version files preserve the fixes following each review. The final scorer reviewed a further 25 images, the journey recording, the beginning of the boarding sequence, test results and benchmark logs.

- The journey and review movies are compressed, frame-stepped Chromium captures. They show the states and controls, and omit stretches between them. The additional boarding clip samples actual poses every 0.1 simulation seconds and cuts ahead to payment and exit. None measures live rendering speed.
- The actors use the existing crowd meshes with procedural joint weights and leg placement. Limbs, bags, clothes and a folding umbrella may still intersect each other or the auto. Actor-position tests cannot detect every mesh intersection. Facial animation is limited and payment gestures are approximate.
- Traffic uses lane positions, braking and proximity checks. It does not simulate full vehicle impacts. The player cannot steer through a return trip on this street.
- The request card can show the earlier tariff next to a different live weather badge. The request locks the weather. The agreed price is honoured even after a switch.
- Browsers can restrict storage for local files. Use the dashboard export before moving the game. An unfinished ride is discarded on reload. Cash, UPI and all prices are fictional.
