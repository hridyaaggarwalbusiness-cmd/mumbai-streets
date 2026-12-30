"""Compile Poly Haven CC0 maps. Requires Blender and ImageMagick 7.

Run python tools/light/scans.py [download-cache] from the checkout.
"""
from pathlib import Path
import concurrent.futures
import hashlib
import json
import subprocess
import sys
import urllib.request

OUT = Path(__file__).resolve().parents[2] / 'public/models/light'
SKY = 'kloofendal_38d_partly_cloudy_puresky'
# Source ID, resolution, diffuse scale and offset in encoded RGB. Rebase
# concrete and plaster to allow tinting by the original vertex pigments.
MATERIALS = {
    'asphalt': ('asphalt_04', '2k', .62, .005),
    'brick': ('concrete_pavers_02', '2k', 1.33, .047),
    'lime': ('worn_plaster_wall', '2k', .69, .49),
    'cement': ('rough_concrete', '1k', .81, .26),
    'hide': ('leather_white', '1k', 1.23, .09),
}

def fetch(url):
    req = urllib.request.Request(url, headers={'User-Agent':
        'Gulmohar Gully 1.0 game asset importer (https://github.com/hridyaaggarwalbusiness-cmd/mumbai-streets)'})
    with urllib.request.urlopen(req, timeout=90) as response:
        return response.read()

def source(entry):
    path = cache / entry['url'].rsplit('/', 1)[-1]
    if not path.exists():
        path.write_bytes(fetch(entry['url']))
    if hashlib.md5(path.read_bytes()).hexdigest() != entry['md5']:
        raise ValueError(f'Download changed or damaged: {path}')
    return path

def compile_set(key):
    name, size, gain, lift = MATERIALS[key]
    files = json.loads(fetch('https://api.polyhaven.com/files/' + name))
    for kind, layer in [('Diffuse','c'), ('nor_gl','n'), ('arm','r')]:
        path = source(files[kind]['1k' if layer == 'r' else size]['jpg'])
        cmd = ['magick', path, '-strip']
        if layer == 'c':
            saturation = 91 if key == 'asphalt' else 39 if key == 'brick' else 15
            cmd.extend(['-modulate', f'100,{saturation},100', '-function','Polynomial',f'{gain},{lift}'])
        if layer == 'n' and key in ('lime', 'brick'):
            cmd.extend(['-resize', '1024x1024'])
        cmd.extend(['-quality', dict(c='86',n='92',r='86')[layer],
                    '-define','webp:use-sharp-yuv=true', OUT / f'scan-{key}-{layer}.webp'])
        subprocess.run(cmd, check=True)

def sky():
    import bpy
    import numpy as np
    # Read the source radiance in scene linear space. Only the upper hemisphere
    # is visible. Encode three log channels and reconstruct in the sky shader.
    image = bpy.data.images.load(sys.argv[-1])
    data = np.empty(len(image.pixels), dtype=np.float32)
    image.pixels.foreach_get(data)
    top = data.reshape(1024,2048,4)[1023:511:-1,:,:3]
    encoded = (np.clip(np.log2(1 + 16 * top) / 8, 0, 1) * 255).round().astype('uint8')
    subprocess.run(['magick', '-size', '2048x512', '-depth', '8', 'rgb:-', '-quality', '95',
                    OUT/'scan-sky.webp'], input=encoded.tobytes(), check=True)

if __name__ == '__main__':
    if '--sky' in sys.argv:
        sky()
    else:
        cache = Path(sys.argv[1] if len(sys.argv)>1 else '.cache/polyhaven').resolve()
        cache.mkdir(exist_ok=True, parents=True)
        with concurrent.futures.ThreadPoolExecutor(3) as jobs:
            list(jobs.map(compile_set, MATERIALS))
        files = json.loads(fetch('https://api.polyhaven.com/files/' + SKY))
        hdr = source(files['hdri']['2k']['hdr'])
        subprocess.run(['blender','-b','--factory-startup','--python-exit-code','1',
                        '-P',Path(__file__).resolve(),'--','--sky',hdr],check=True)
