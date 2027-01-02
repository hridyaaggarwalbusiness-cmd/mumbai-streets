#!/bin/bash
set -euo pipefail
# The two pipelines have different bind poses and packing steps.
mapfile -t named < <(PYTHONPATH=blender/residents python -c 'from people import people;print(*people,sep="\n")')
support=(Farah Vivek Lata Dev Renu Salim Nisha Ravi Mira Vinod)
if [ "$#" -eq 0 ]; then set -- "${named[@]}" "${support[@]}"; fi
new=()
old=()
for name in "$@"; do
  if [[ " ${named[*]} " == *" $name "* ]]; then new+=("$name")
  elif [[ " ${support[*]} " == *" $name "* ]]; then old+=("$name")
  else echo "Unknown resident $name" >&2; exit 1
  fi
done
if (( ${#new[@]} )); then bash blender/residents/build.sh "${new[@]}"; fi
if (( ${#old[@]} )); then
  blender -b -t 2 --python-exit-code 1 -P blender/life/cast.py -- "${old[@]}"
  files=()
  for name in "${old[@]}"; do
    file="public/life/$name.glb"
    node_modules/.bin/gltfpack -i "$file" -o "$file.packed.glb" -kn -kv -vtf -c -si 0.67
    mv "$file.packed.glb" "$file"
    files+=("$file")
  done
  node blender/life/detail.mjs "${files[@]}"
fi
