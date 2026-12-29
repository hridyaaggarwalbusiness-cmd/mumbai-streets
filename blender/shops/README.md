# Gulmohar market kit

Thirty original street-facing shops. The 5.6 m bay opens toward Blender −Y, which becomes +Z in Three.js. The sill is at the origin, the rear wall at Blender Y = 3 m, and the roof at 3.15 m. Reserve up to 1.22 m in front for the canopy. Add the street's own sign on the blank lintel between 2.65 and 3.15 m, at least 0.09 m in front. For the tea stall, the saucepan rim is at Three.js (0.7, 1.325, −0.25). Steam and people are runtime effects outside these static meshes.

Open the packed .blend files for direct editing. In Edit Mode press L over a prop to select its connected shell. Select by material to edit the glazing, steel, tubes, and plaster or painted surfaces. Each trade has its own layout in trades.py, except the proof stall in market.py. Rerunning the generator replaces the corresponding editable file and GLB.

From the project root with Blender 4.3.2, run the following commands for the proof and the remaining shops.

```sh
blender -b --factory-startup -t 2 --python-exit-code 1 -P blender/shops/market.py -- chai --bake --render
blender -b --factory-startup -t 2 --python-exit-code 1 -P blender/shops/market.py -- tailor medical mechanic restaurant vegetable florist sweets bookshop bakery jeweller sarees barber bicycle hardware electronics spices footwear fish toys pottery optician music gifts juice luggage laundry clock furniture lighting --render
```

The optional --bake switch regenerates monsoon.jpg in Cycles from two noise scales and a colour ramp. The optional --render switch makes two low-sample CPU inspection renders per shop. Inspection files go to ../evidence/shops outside the project. Monsoon is packed into each GLB and modulates UV-mapped painted surfaces. PBR roughness and metalness use material constants. The shader also uses vertex tints with a recess and damp-ground falloff. These are game meshes with deliberately simplified small items. There are no individual high-poly normal bakes or separate intermediate-detail mesh files.

The export step applies bmesh bevels and recalculates normals. pack.py converts the position and UV streams to normalized signed shorts, normals to signed bytes and colours to unsigned bytes. GLTFLoader supports the resulting KHR_mesh_quantization and KHR_texture_transform extensions directly. Preserve all node transforms and texture transforms if batching. The script also reimports every GLB in Blender and checks the UV, colour and texture data.

With npm dependencies installed, Python Playwright and Chromium at /usr/bin/chromium, run `python blender/shops/check.py`. It serves the project on an ephemeral loopback port, verifies each GLB in Three.js, captures two perspective views per asset and bakes the shared 2048 × 1536 distant view atlas in public/models/shops/fronts.jpg. The atlas uses five columns and six rows in check.py's NAMES order from the upper left. Passing selected names tests those stores without replacing the atlas. The host building owns the collision envelope.
