# Mumbai Streets · Gulmohar Gully

Drive a black-and-yellow auto rickshaw through a fictional 600-metre Mumbai market in golden-hour light, winter fog or night rain. This single-player Three.js game runs entirely on your computer.

## Play offline

[Download index.html](https://raw.githubusercontent.com/hridyaaggarwalbusiness-cmd/mumbai-streets/main/index.html) and open the saved file in a WebGL 2 desktop browser. If the browser displays the HTML source, save the page as `index.html`. The game needs no server, account, or internet connection. The first frame can take a few seconds while the browser prepares geometry and shaders.

| Key | Action |
| --- | --- |
| W / ↑ | Accelerate |
| A D / ← → | Steer |
| S / ↓ | Brake, then reverse |
| 1 / 2 / 3 | Chase, driver, side |
| 7 / 8 / 9 | Original sunlight, 7 AM fog or 8:30 PM rain |
| C | Toggle adaptive Play and higher-quality Cinema |
| V | Start Cinema recording or stop and download the silent take |
| F / H | Show FPS or hide the interface |
| P / R | Pause or restart |

The small weather button cycles through all three looks. Try the driver camera in rain to see the wiper clear the windscreen. Weather changes preserve your position, speed and camera.

The drive ends at the 600 m banner. Traffic steers around you. There is no damage simulation. Recording uses the browser's MediaRecorder implementation. Output format and speed vary with browser and hardware.

## Work on the game

The editable code lives in [src](src). [Architecture](docs/architecture.md) describes the coordinate system, each scene module and the frame loop. The root HTML is generated. Change the source and rebuild with Python 3.10 or newer.

```sh
python tools/build.py
python tools/build.py --check
```

The build uses the Python standard library and the checked-in assets and Three.js r152. Commit the regenerated HTML with source changes so downloads always work. No npm installation or development server is needed.

## Test

Install the browser test tools once in a development environment.

```sh
python -m pip install -r tests/requirements.txt
python -m playwright install chromium
python tests/smoke.py
python tests/smoke.py --capture --record
python tests/weather.py
python tests/weather.py --benchmark 120
```

For an existing Chromium installation, add `--chromium /absolute/path/to/chromium`. The test opens a local file with networking disabled. The optional capture and recording checks write to `test-output/`. The weather test compares restored frames in all three views. The benchmark drives in adaptive Play mode and reports animation frame rate, switch handler time, time to the next animation frame and final render resolution. Use F to check performance during a real drive.

## Assets

[CREDITS.txt](CREDITS.txt) includes the MIT notices for Three.js and Microsoft Rocketbox plus the CC0 sources from Poly Haven and ambientCG. The same notices are bundled inside the HTML. The painted boards use invented shop names.
