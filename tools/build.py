"""Build the city without overwriting its Vite entry point."""
from pathlib import Path
import argparse
import subprocess
import shutil

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--check', action='store_true', help='also check the road network')
args = parser.parse_args()
root = Path(__file__).resolve().parents[1]
npm = shutil.which('npm')
if not npm:
    parser.error('Install Node.js and npm, then run npm ci in the repository.')
if args.check:
    subprocess.run([npm, 'test'], cwd=root, check=True)
subprocess.run([npm, 'run', 'build'], cwd=root, check=True)
