"""Exercise the file:// build in offline Chromium. Optional screenshot and recording tests."""
import argparse
import base64
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "test-output"


def exercise(page, capture, record):
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("request", lambda r: errors.append(r.url) if r.url.startswith("http") else None)
    page.goto((ROOT / "index.html").as_uri() + "#still")
    page.wait_for_function("window.G || window.failed", timeout=120000)
    assert page.evaluate("!!window.G"), errors
    keyboard = page.keyboard

    def tick(frames):
        return page.evaluate(
            "n => { for(let i=0; i<n; i++) G.update(1/60); return G.state }", frames
        )

    keyboard.down("ArrowUp")
    keyboard.down("d")
    state = tick(76)
    assert state["x"] > -0.9 and state["v"] > 4
    keyboard.up("d")
    keyboard.up("ArrowUp")
    keyboard.down("s")
    assert tick(45)["v"] < 0
    keyboard.up("s")
    keyboard.press("p")
    assert tick(1)["z"] == tick(30)["z"]
    keyboard.press("r")
    for key in "231":
        keyboard.press(key)
        assert tick(1)["view"] == int(key)
    keyboard.press("c")
    assert tick(1)["cinema"]
    keyboard.press("c")
    assert not tick(1)["cinema"]
    keyboard.down("w")
    state = tick(4000)
    assert state["z"] == 600 and state["v"] == 0
    keyboard.up("w")
    keyboard.press("r")
    assert tick(1)["z"] == 0
    print("Steering, reverse, pause, cameras, graphics modes, 600 m and restart passed.", flush=True)
    if capture or record:
        OUTPUT.mkdir(exist_ok=True)
    if capture:
        for view, name in enumerate(("Chase", "Driver", "Side"), 1):
            png = page.evaluate("v => G.shot(v,0,true)", view)
            data = base64.b64decode(png.split(",", 1)[1])
            assert data.startswith(b"\x89PNG") and len(data) > 30000
            (OUTPUT / f"{name}.png").write_bytes(data)
        page.evaluate("G.shot(2,4,false).length")
        assert tick(1)["flight"] > .2
        print("Captured all views and checked pigeon takeoff.", flush=True)
    if record:
        keyboard.press("3")
        keyboard.press("v")
        page.wait_for_function("document.title.includes('Recording')", timeout=90000)
        keyboard.down("w")
        for _ in range(5):
            tick(28)
            page.evaluate("G.draw()")
            page.wait_for_timeout(350)
        keyboard.up("w")
        with page.expect_download(timeout=90000) as download:
            keyboard.press("v")
        path = OUTPUT / download.value.suggested_filename
        download.value.save_as(path)
        assert path.stat().st_size > 2000
        print("Recorded", path)
    assert not errors, errors


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--chromium", help="Optional path to an installed Chromium binary")
    parser.add_argument("--capture", action="store_true")
    parser.add_argument("--record", action="store_true")
    parser.add_argument("--width", type=int, default=1280)
    args = parser.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=args.chromium,
            args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"],
        )
        page = browser.new_page(offline=True, accept_downloads=True, viewport={
            "width": args.width, "height": round(args.width * 9 / 16)
        })
        exercise(page, args.capture, args.record)
        browser.close()


if __name__ == "__main__":
    main()
