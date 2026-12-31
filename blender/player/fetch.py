"""Download just the licensed master assets required to regenerate Arjun."""
import concurrent.futures
import pathlib
import subprocess
commit = '0943055db6ec570bcef9f2c8b41c9e5467c808f9'
base = f'https://raw.githubusercontent.com/microsoft/Microsoft-Rocketbox/{commit}/'
assets = ['Assets/Avatars/Adults/Male_Adult_08/Export/Male_Adult_08_facial.fbx']
for number, code, regions in [('08', 'm014', ['body', 'head', 'opacity']), ('17', 'm022', ['body'])]:
    for region in regions:
        for channel in (['color'] if region == 'opacity' else ['color', 'normal', 'specular']):
            assets.append(f'Assets/Avatars/Adults/Male_Adult_{number}/Textures/{code}_{region}_{channel}.tga')
def fetch(asset):
    target = pathlib.Path(asset)
    target.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(['curl', '-fsSL', '--retry', '3', base + asset, '-o', asset], check=True)
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
    list(pool.map(fetch, assets))
