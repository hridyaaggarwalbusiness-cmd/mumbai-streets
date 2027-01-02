"""Bake garment seam relief from Catmull-Clark high surfaces in tangent space."""

from pathlib import Path
import bpy
import numpy as np
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from source import base, fit, outfits, WORK


def bake(name):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 1
    p, u, f, _ = fit("clothes/" + name, base)
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(
        (p[:, [0, 2, 1]] * [0.1, -0.1, 0.1]).tolist(),
        [],
        [[i for i, j in face] for face in f],
    )
    mesh.update()
    mesh.polygons.foreach_set("use_smooth", np.ones(len(f), bool))
    layer = mesh.uv_layers.new()
    layer.data.foreach_set(
        "uv", u[[j for face in f for i, j in face]].astype("f").ravel()
    )
    low = bpy.data.objects.new("Cut", mesh)
    scene.collection.objects.link(low)
    bpy.context.view_layer.objects.active = low
    low.select_set(True)
    mod = low.modifiers.new("Tailored surface", "SUBSURF")
    mod.levels = 1
    mod.uv_smooth = "PRESERVE_BOUNDARIES"
    bpy.ops.object.modifier_apply(modifier=mod.name)
    high = low.copy()
    high.data = low.data.copy()
    scene.collection.objects.link(high)
    high.select_set(True)
    bpy.context.view_layer.objects.active = high
    mod = high.modifiers.new("Sculpt", "SUBSURF")
    mod.levels = 2
    bpy.ops.object.modifier_apply(modifier=mod.name)
    surface = high.data
    coords = np.empty(len(surface.vertices) * 3, "f")
    norms = np.empty_like(coords)
    surface.vertices.foreach_get("co", coords)
    surface.vertices.foreach_get("normal", norms)
    x, y, z = coords.reshape(-1, 3).T
    # Compression ripples fall off towards the chest. Tension lines from the
    # outer knee travel diagonally. Displacement is measured in metres.
    knee = np.exp(-(((z + 0.355) / 0.077) ** 2))
    waist = np.exp(-(((z - 0.17) / 0.118) ** 2))
    elbow = np.exp(-(((abs(x) - 0.32) / 0.054) ** 2)) * np.exp(
        -(((z - 0.34) / 0.10) ** 2)
    )
    wrinkle = 0.0016 * knee * np.sin(z * 163 + 19 * x + 2 * np.cos(22 * y))
    wrinkle += 0.00135 * waist * np.cos(z * 138 + 2.6 * np.sin(13 * x) + 15 * y)
    wrinkle += 0.00123 * elbow * np.sin(174 * x + 42 * z - 43 * y)
    surface.vertices.foreach_set("co", coords + norms * np.repeat(wrinkle, 3))
    surface.update()
    bpy.context.view_layer.objects.active = low
    mat = bpy.data.materials.new("Transfer")
    low.data.materials.append(mat)
    mat.use_nodes = True
    n = mat.node_tree.nodes.new("ShaderNodeTexImage")
    image = bpy.data.images.new("Crease", width=1024, height=1024, alpha=False)
    image.colorspace_settings.name = "Non-Color"
    n.image = image
    mat.node_tree.nodes.active = n
    bpy.ops.object.bake(
        type="NORMAL",
        normal_space="TANGENT",
        use_selected_to_active=True,
        cage_extrusion=0.004,
        max_ray_distance=0.009,
        margin=4,
        use_clear=True,
    )
    image.filepath_raw = str((WORK / (name + "-crease.png")).resolve())
    image.file_format = "PNG"
    image.save()
    print(name, len(surface.polygons), "sculpt quads", flush=True)


for key in outfits:
    bake(key)
