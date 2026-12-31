# Arjun • playable driver

Open `driver.blend` in Blender 4.3.2. The source has its images packed.
The armature uses the Rocketbox A pose with space-separated labels converted
to underscores. Coordinates use metres in the exported GLB, Y up and +Z forward.
The head carries the blink, smile, inner brow raise, AA, I and O shape keys.
The motion implementation controls playback separately.

The skinned shirt, jeans, shoes, hands, hair cards, head and coated eye
surfaces share one rig. Keep boundary vertices matched for clothing swaps.
The eyebrows and lashes are texture details. The eye material uses clearcoat
for the corneal reflection. The red channel of ORM approximates local occlusion
from texture contrast. Green stores inverse specular intensity adjusted per
surface. The blue channel is nonmetallic.

## Source and terms

Microsoft Rocketbox, MIT, copyright (c) 2020 Microsoft. See the bundled
[permission notice](ROCKETBOX-LICENSE.md). The base is [Male Adult 08](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Male_Adult_08)
with the denim region from [Male Adult 17](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Male_Adult_17).
The facial proportions, clothing folds, hair silhouette, beard, shirt pattern,
colour treatment and surface response are customized for this game.

## Rebuild

Copy the scripts into a temporary working folder. Use Python 3 with
Pillow, NumPy and SciPy, Blender 4.3.2, Basis Universal 1.16.4 and gltfpack 1.3.

```sh
python fetch.py
BASISU="$(command -v basisu)" PACK="$(command -v gltfpack)" bash produce.sh
```

Copy the two generated GLBs to `public/player/`. Both include the same
mipmapped KTX2 assets so the game can select one file at load time. Geometry
uses EXT_meshopt_compression. Colours and normals use UASTC while ORM uses
ETC1S. The low mesh preserves material boundaries to limit seam splitting.
Retain the Microsoft notice with every distribution.
