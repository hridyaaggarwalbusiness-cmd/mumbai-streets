# Gulmohar Gully performance review

The baseline is dev/playable-driver at 20acc77. The 30-resident build is dev/living-gokuldham at 5528e4a. The two-resident pilot used bd46e3a in an earlier run. All three ran locally in Chromium 156.0.8078.79.

ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)

Each view used Play Low at 480 × 270 with four warm-up draws followed by 18 samples. One sample includes four 1/45-second game updates, a draw and a one-pixel synchronous WebGL readback. Rates below are the reciprocals of mean sample times. The production #still test harness fixes the camera and resolution and waits for nearby assets. These are warm measurements.

| View | Build | Mean ms | Median ms | Effective FPS | Draw calls | Triangles |
|---|---|---:|---:|---:|---:|---:|
| Courtyard | Base | 477.81 | 466.60 | 2.09 | 213 | 295,291 |
| Courtyard | Pilot | 398.75 | 395.75 | 2.51 | 213 | 295,291 |
| Courtyard | Full cast | 461.80 | 456.35 | 2.17 | 227 | 324,272 |
| Shop | Base | 654.21 | 650.30 | 1.53 | 253 | 511,865 |
| Shop | Pilot | 578.04 | 567.50 | 1.73 | 255 | 516,908 |
| Shop | Full cast | 673.86 | 677.55 | 1.48 | 267 | 550,212 |

Full-cast mean frame time changed by -3.3% in the courtyard and +3.0% at the shop. These results are specific to a CPU software renderer. Variation between runs is substantial and hardware GPU performance is unknown. Neither build reached 30 FPS on this machine.

In the browser checks Arjun delivered a message from Bhide to Abdul, entered the Gada home through the landing door, walked through the shared rooms, returned to the landing, revisited the society three times, sounded the horn and booked Taarak through to the on-trip state. The full-day simulation also tracked all four family members inside the same home at once. The checks cover specific paths and interactions. They do not establish leak-free operation over long sessions.

Run tests/life_profile.py from the development branch against each local production build to repeat the timing checks. See the [base samples](base-final.json), [pilot samples](pilot.json) and [full cast samples](cast-final.json).
