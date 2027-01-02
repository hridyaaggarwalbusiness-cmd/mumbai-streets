#!/bin/bash
set -eu
blender -b -t 2 --python-exit-code 1 -P blender/life/cast.py -- "$@"
files=()
for file in public/life/*.glb; do
  if [ "$#" -gt 0 ]; then
    case " $* " in *" $(basename "$file" .glb) "*) ;; *) continue;; esac
  fi
  node_modules/.bin/gltfpack -i "$file" -o "$file.packed.glb" -kn -kv -vtf -c -si 0.67
  mv "$file.packed.glb" "$file"
  files+=("$file")
done
node blender/life/detail.mjs "${files[@]}"
