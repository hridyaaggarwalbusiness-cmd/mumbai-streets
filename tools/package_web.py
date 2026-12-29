"""Package dist at archive root and optionally byte-check a local staging server."""
import argparse
import hashlib
from pathlib import Path
from urllib.request import build_opener, ProxyHandler
from urllib.parse import quote
from zipfile import ZipFile, ZIP_DEFLATED

root = Path(__file__).resolve().parents[1]
site = root / 'dist'
cli = argparse.ArgumentParser(description=__doc__)
cli.add_argument('--check-url', help='HTTP origin of a build hosted locally')
cli.add_argument('--output', type=Path, default=root/'test-output/Gulmohar-Gully-web.zip')
args = cli.parse_args()
assert (site/'index.html').is_file() and (site/'CREDITS.txt').is_file()
args.output.parent.mkdir(parents=True, exist_ok=True)
http = build_opener(ProxyHandler({}))
with ZipFile(args.output, 'w', compression=ZIP_DEFLATED, compresslevel=6) as archive:
    for p in sorted(site.rglob('*')):
        if not p.is_file():
            continue
        filename = p.relative_to(site).as_posix()
        assert p.suffix not in ('.blend','.py','.env')
        if args.check_url:
            url = args.check_url.rstrip('/')+'/'+quote(filename if filename!='index.html' else '')
            with http.open(url,timeout=20) as r:
                assert r.status == 200 and p.read_bytes() == r.read(), url
        archive.write(p, filename)
with ZipFile(args.output) as archive:
    assert archive.testzip() is None
    print(len(archive.namelist()),'files,',sum(a.file_size for a in archive.infolist()),'bytes')
print(hashlib.sha256(args.output.read_bytes()).hexdigest(), args.output)
