"""Headless Blender 4.3 export. Keep relative corrections through subdivision."""

import bpy
from pathlib import Path
import sys
import numpy as np

root = Path("test-output/residents")
keys = ["Blink", "Speech", "Smile", "Frown", "Lift", "BendLeft", "BendRight"]


def occlude(obj):
    # Short-range ambient occlusion on the finished clothed sculpt. Preserve
    # the separate texture AO, used for colour variation within triangles.
    from mathutils import Vector
    from mathutils.bvhtree import BVHTree

    mesh = obj.data
    tree = BVHTree.FromObject(obj, bpy.context.evaluated_depsgraph_get())
    rays = [
        Vector(d).normalized()
        for d in [
            (1, 1, 1),
            (1, -1, -1),
            (-1, -1, 1),
            (-1, 1, -1),
            (-1, -1, -1),
            (-1, 1, 1),
            (1, 1, -1),
            (1, -1, 1),
            (0, 0, 1),
            (0, 0, -1),
        ]
    ]
    factors = np.ones(len(mesh.vertices))
    for v in mesh.vertices:
        n = v.normal
        origin = v.co + n * 0.00045
        shadow = weight = 0.0
        for ray in rays:
            c = ray.dot(n)
            if c <= 0:
                continue
            weight += c
            hit = tree.ray_cast(origin, ray, 0.036)[3]
            if hit is not None:
                shadow += c * (1 - hit / 0.036)
        if weight > 0:
            factors[v.index] = 1 - 0.62 * shadow / weight
    tint = mesh.color_attributes["Color"].data
    values = np.empty(len(tint) * 4, "f")
    tint.foreach_get("color", values)
    indices = np.empty(len(mesh.loops), "i")
    mesh.loops.foreach_get("vertex_index", indices)
    values.reshape(-1, 4)[:, :3] *= factors[indices, None]
    tint.foreach_set("color", values)


def export(name):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    data = np.load(root / (name + ".npz"))
    scale = float(data["scale"])

    def axes(v):
        return v[:, [0, 2, 1]] * [scale, -scale, scale]

    def place(v):
        return axes(v - [0, float(data["floor"]), 0])

    def link(obj):
        bpy.context.collection.objects.link(obj)
        bpy.context.view_layer.objects.active = obj
        obj.select_set(True)
        return obj

    material = bpy.data.materials.new("SharedAtlas")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    material.node_tree.links.new(
        nodes.new("ShaderNodeVertexColor").outputs[0],
        nodes["Principled BSDF"].inputs["Base Color"],
    )
    pieces = []
    for index in range(int(data["count"])):
        prefix = str(index) + "_"

        def read(key):
            return data[prefix + key]

        positions = place(read("p"))
        loops = read("idx")
        starts = read("n").cumsum()
        mesh = bpy.data.meshes.new("Garment")
        mesh.from_pydata(
            positions.tolist(),
            [],
            [loops[i:j].tolist() for i, j in zip([0, *starts[:-1]], starts)],
        )
        mesh.update()
        mesh.uv_layers.new(name="Atlas").data.foreach_set(
            "uv", read("uv").astype("f").ravel()
        )
        color = mesh.color_attributes.new(
            name="Color", type="BYTE_COLOR", domain="CORNER"
        )
        color.data.foreach_set(
            "color",
            np.column_stack([read("c"), np.ones(len(loops))]).astype("f").ravel(),
        )
        mesh.materials.append(material)
        mesh.polygons.foreach_set("use_smooth", np.ones(len(mesh.polygons), bool))
        obj = link(bpy.data.objects.new("Section", mesh))
        pieces.append(obj)
        groups = [obj.vertex_groups.new(name=str(n)) for n in data["names"]]
        for i, (idx, values) in enumerate(zip(read("b").tolist(), read("w").tolist())):
            for j, w in zip(idx, values):
                if w > 0.00001:
                    groups[j].add([i], w, "REPLACE")
        for key in keys:
            if prefix + key in data:
                a = mesh.attributes.new(key, "FLOAT_VECTOR", "POINT")
                a.data.foreach_set("vector", axes(read(key)).astype("f").ravel())
        if read("sub"):
            mod = obj.modifiers.new("Sculpt surface", "SUBSURF")
            mod.levels = 1
            mod.uv_smooth = "PRESERVE_BOUNDARIES"
            bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.ops.object.join()
    obj = bpy.context.object
    obj.name = name
    mesh = obj.data
    # Keep smooth organic surfaces and weight normals by area around cuffs and creases.
    mod = obj.modifiers.new("Finish", "WEIGHTED_NORMAL")
    mod.weight = 16
    mod.keep_sharp = True
    bpy.ops.object.modifier_apply(modifier=mod.name)
    mesh = obj.data
    occlude(obj)
    obj.shape_key_add(name="Basis")
    base = np.zeros(len(mesh.vertices) * 3, "f")
    mesh.vertices.foreach_get("co", base)
    for key in keys:
        a = mesh.attributes[key]
        offset = np.zeros_like(base)
        a.data.foreach_get("vector", offset)
        mesh.attributes.remove(a)
        shape = obj.shape_key_add(name=key, from_mix=False)
        shape.data.foreach_set("co", base + offset)
    arm = bpy.data.armatures.new("Resident")
    rig = link(bpy.data.objects.new("Rig", arm))
    bpy.ops.object.mode_set(mode="EDIT")
    for bone, head in zip(data["names"], place(data["joints"])):
        b = arm.edit_bones.new(str(bone))
        b.head = head
        b.tail = head + [0, 0, 0.034]
    for bone, parent in zip(data["names"], data["parents"]):
        if parent:
            arm.edit_bones[str(bone)].parent = arm.edit_bones[str(parent)]
    bpy.ops.object.mode_set(mode="OBJECT")
    obj.parent = rig
    obj.modifiers.new("Deform", "ARMATURE").object = rig
    print(
        name,
        "SCULPT",
        len(mesh.vertices),
        "vertices",
        len(mesh.loop_triangles),
        "triangles",
        flush=True,
    )
    bpy.ops.export_scene.gltf(
        filepath=str((root / (name + ".glb")).resolve()),
        export_format="GLB",
        export_yup=True,
        export_animations=False,
        export_morph_normal=False,
        export_tangents=False,
    )


for name in sys.argv[sys.argv.index("--") + 1 :]:
    export(name)
