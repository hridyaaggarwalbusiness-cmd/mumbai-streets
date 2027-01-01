#!/usr/bin/env bash
set -eu
python maps.py
bash basis.sh &
enc=$!
blender -b -t 4 --python-exit-code 1 -P driver.py > build.log 2>&1
wait $enc
python pack.py
PACK=${PACK:-/workspace/gokul/pack/node_modules/.bin/gltfpack}
"$PACK" -i tex.glb -o driver.glb -cc -kn -km -ke -vp 16 -v
"$PACK" -i tex.glb -o driver-lod1.glb -cc -kn -km -ke -vp 16 -v -si 0.24 -se 0.008 -slb
python compact.py
