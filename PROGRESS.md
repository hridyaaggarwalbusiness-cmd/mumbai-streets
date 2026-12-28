# Mumbai Streets weather

## Original requirements
Preserve the street, vehicle and all cameras. Add one cycle button and 7 for exact SUN restoration, 8 for a pale 7 AM winter fog with dim sun, headlights and two or three slow trucks, 9 for 8:30 PM after heavy rain. Include fine lamp-lit drops, road rings without white dots, black asphalt reflecting real shops, headlights, people holding umbrellas, windscreen drops and working wiper. Check rear lighting on grey figures. Target 30 FPS on an ordinary laptop and smooth switching. Capture original views, then three independent six-image review rounds and fix each set of five findings. Report measured rates honestly.

## Completed
- Added 7–9 and a HUD button, lighting, real planar reflections, umbrellas, moving blade and refractive droplets. Captured all six first-round views.
- Added isolated convoy and rain renderers. Integrated and rendered.
- Confirmed main at 003ee0b and matched its offline HTML blob. Saved original chase and driver frames at 960×540 before edits.

## Remaining
Review three rounds, test restoration, benchmark and publish the offline build.

## Known issues
This runner has software WebGL only. Laptop performance requires separate hardware verification.

## Testing and deployment
Original offline build renders in Chromium. First weather build on main for visual review. Checking SUN pixel differences.
