#!/usr/bin/env bash
# Run at the project root. Staging keeps raw exports out of the public tree.
set -euo pipefail
folder=blender/residents
work=test-output/residents
if [ "$#" -eq 0 ]; then
  mapfile -t cast < <(PYTHONPATH=$folder python -c 'from people import people;print(*people,sep="\n")')
  set -- "${cast[@]}"
fi
python "$folder/fit.py" "$@"
blender -b -t 2 --python-exit-code 1 -P "$folder/export.py" -- "$@"
for name in "$@"; do
  node_modules/.bin/gltfpack -i "$work/$name.glb" -o "$work/$name.ready.glb" -kn -kv -ke -vtf -c -vpf -si 0.50 -se 0.04 -sp
  node "$folder/lod.mjs" "$work/$name.ready.glb"
  mv "$work/$name.ready.glb" "public/life/$name.glb"
done
