#!/usr/bin/env bash
# Run this from the project root. Blender 4.3 and curl required.
set -euo pipefail
cd "$(dirname "$0")"
base=https://raw.githubusercontent.com/microsoft/Microsoft-Rocketbox/master/Assets
for f in xy/m_run_fast_01 xy/m_run_neutral xy/m_walk_slow_01 xy/m_walk_neutral static/m_idle_breathe_01; do
  curl -fLsS --retry 2 "$base/Animations/all_animations_max_motextr_$f.max.fbx" -o "${f#*/}".fbx
done
curl -fLsS "$base/Avatars/Adults/Male_Adult_08/Export/Male_Adult_08_facial.fbx" -o Male_Adult_08_facial.fbx
curl -fLsS https://raw.githubusercontent.com/una-dinosauria/cmu-mocap/master/data/016/16_01.bvh -o 16_01.bvh
blender -b -t 2 --python-exit-code 1 -P retarget.py -- "$PWD/Male_Adult_08_facial.fbx"
