"""Deterministically bundle Three.js, the market, and its assets without a server."""
from pathlib import Path
import argparse
import base64
import json

ROOT = Path(__file__).resolve().parents[1]
MODULES = (
    "core", "auto", "cockpit", "buildings", "road", "shops", "traffic",
    "people", "lighting", "world", "rain", "trucks", "umbrellas", "weather", "hailers", "riders", "routes", "fare", "mood", "ledger", "shiftUI", "shift", "game",
)


def read(path):
    return (ROOT / path).read_text(encoding="utf-8")


def assets():
    files = sorted(p for p in (ROOT / "assets").iterdir() if p.is_file()
                   and p.suffix in {".jpg", ".png", ".webp", ".bin"})
    if len({(p.stem,p.suffix == ".bin") for p in files}) != len(files):
        raise ValueError("Each asset must have a unique stem within its asset type")
    return {p.name: base64.b64encode(p.read_bytes()).decode("ascii") for p in files}


def build():
    # Resolve the single ES module import against the bundled Three.js global.
    rounded = read("vendor/RoundedBoxGeometry.js")
    rounded = rounded.split("from 'three';")[1].split("export {")[0]
    code = "const {BoxGeometry,Vector3}=THREE;" + rounded + "\n"
    code += "\n".join(read(f"src/{name}.js") for name in MODULES)
    page = read("src/shell.html")
    for token, value in {
        "/*ASSETS*/": json.dumps(assets()),
        "/*LIB*/": read("vendor/three.min.js"),
        "/*CODE*/": code,
    }.items():
        if page.count(token) != 1:
            raise ValueError(f"Expected one {token} in the HTML template")
        page = page.replace(token, value)
    credits = read("CREDITS.txt").replace("--", "—")
    return (page + "\n<!--\n" + credits + "\n-->").encode("utf-8")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="fail if index.html is stale")
    args = parser.parse_args()
    page = build()
    output = ROOT / "index.html"
    if args.check:
        if not output.exists() or output.read_bytes() != page:
            parser.error("Run python tools/build.py to regenerate index.html")
        print("Verified the offline build.")
    else:
        output.write_bytes(page)
        print(f"Wrote {output.name} ({len(page):,} bytes)")


if __name__ == "__main__":
    main()
