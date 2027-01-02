"""Read MakeHuman's CC0 basemesh, ethnic/age targets and proxy bindings in Y up."""

from pathlib import Path
from functools import cache
from collections import defaultdict
import json, os, gzip
import numpy as np

ROOT = Path(os.environ.get("MH_SOURCE", "test-output/mh"))
DATA = ROOT / "mpfb2/src/mpfb/data"
SYSTEM = ROOT / "makehuman_system_assets"
WORK = Path("test-output/residents")
WORK.mkdir(parents=True, exist_ok=True)


@cache
def obj(path):
    xyz, uv, groups = [], [], defaultdict(list)
    group = "default"
    for line in path.read_text().splitlines():
        if line.startswith("v "):
            xyz.append(line.split()[1:4])
        if line.startswith("vt "):
            uv.append(line.split()[1:3])
        if line.startswith("g "):
            group = line.split()[1]
        if line.startswith("f "):
            groupfaces = groups[group]
            groupfaces.append(
                tuple(
                    tuple(int(n) - 1 for n in pair.split("/")[:2])
                    for pair in line.split()[1:]
                )
            )
    return np.array(xyz, float), np.array(uv, float), groups


base, baseUV, groups = obj(DATA / "3dobjs/base.obj")
body = groups["body"]
rigs = DATA / "rigs/standard"
bones = json.loads((rigs / "rig.mixamo.json").read_text())["bones"]
weights = json.loads((rigs / "weights.mixamo.json").read_text())["weights"]


def ids(fs):
    return sorted(set(i for f in fs for i, j in f))


@cache
def target(name):
    p = DATA / ("targets/" + name + ".target.gz")
    a = np.fromstring(gzip.open(p).read().decode(), sep=" ").reshape(-1, 4)
    delta = np.zeros_like(base)
    delta[a[:, 0].astype(int)] = a[:, 1:4]
    return delta


def sculpt(sex, age, mass, features, build=0):
    v = base.copy()
    for era, amount in [
        ("young", 1 - abs(age)),
        ("child" if age < 0 else "old", abs(age)),
    ]:
        if not amount:
            continue
        for family, w in [("caucasian", 0.62), ("asian", 0.23), ("african", 0.15)]:
            v += target(f"macrodetails/{family}-{sex}-{era}") * amount * w
        for size, w in [
            ("average", 1 - abs(mass)),
            ("max" if mass > 0 else "min", abs(mass)),
        ]:
            for tone, t in [
                ("average", 1 - abs(build)),
                ("max" if build > 0 else "min", abs(build)),
            ]:
                if t * w:
                    v += (
                        target(
                            f"macrodetails/universal-{sex}-{era}-{tone}muscle-{size}weight"
                        )
                        * amount
                        * t
                        * w
                    )
    for name, w in features.items():
        if w:
            v += target(name) * w
    return v


def joints(v):
    result = {}
    for key, info in bones.items():
        head = info["head"]
        idx = head.get("vertex_indices") or ids(groups[head["cube_name"]])
        result[key.split(":")[1]] = v[idx].mean(0)
    return result


@cache
def garment(folder):
    path = next((SYSTEM / folder).glob("*.mhclo"))
    spec = path.read_text()
    before, section = spec.split("verts 0", 1)
    params = {row[0]: row[1:] for line in before.splitlines() if (row := line.split())}
    _, uv, f = obj(path.parent / params["obj_file"][0])
    faces = sum(f.values(), [])
    parts = section.split("delete_verts")
    mask = set()
    if len(parts) > 1:
        tokens = parts[1].split()
        for i, n in enumerate(tokens):
            if n == "-":
                mask.update(range(int(tokens[i - 1]), int(tokens[i + 1]) + 1))
            elif n.isdigit():
                mask.add(int(n))
    rows = [
        row if len(row) > 1 else row * 3 + [1, 0, 0, 0, 0, 0]
        for line in parts[0].splitlines()
        if (row := line.split()) and row[0].isdigit()
    ]
    a = np.array(rows, float)
    return params, uv, faces, mask, a[:, :3].astype(int), a[:, 3:6], a[:, 6:9]


def fit(folder, v):
    params, uv, faces, mask, idx, w, off = garment(folder)
    scale = np.ones(3)
    for i, axis in enumerate("xyz"):
        if axis + "_scale" in params:
            a, b, s = params[axis + "_scale"]
            scale[i] = abs(v[int(a), i] - v[int(b), i]) / float(s)
    verts = (v[idx] * w[:, :, None]).sum(1) + off * scale
    return verts, uv, faces, mask


skins = [
    "middleage_asian_male",
    "middleage_caucasian_male",
    "young_asian_male",
    "old_asian_male",
    "middleage_asian_female",
    "young_asian_female",
    "young_caucasian_female",
    "young_caucasian_male",
]
hair = [
    "short01",
    "short02",
    "short03",
    "short04",
    "ponytail01",
    "braid01",
    "long01",
    "bob01",
]
brows = [8, 2, 3, 11, 4, 9]
outfits = [
    "male_casualsuit03",
    "male_casualsuit04",
    "female_casualsuit01",
    "female_elegantsuit01",
]
shoes = ["shoes01", "shoes04", "shoes05", "shoes06"]
tiles = {}
for i, key in enumerate(skins):
    tiles[key] = (i, 0, 1)
    tiles[key + "-face"] = (i, 1, 1)
for i, key in enumerate(hair):
    tiles[key] = (i, 2, 1)
for i, key in enumerate(brows):
    tiles["eyebrow%03d" % key] = (i, 3, 1)
tiles.update(eyes=(6, 3, 1), lashes=(7, 3, 1))
for i, key in enumerate(outfits):
    tiles[key] = (2 * i, 4, 2)
for i, key in enumerate(shoes):
    tiles[key] = (i, 6, 1)
for i, key in enumerate(
    [
        "cotton",
        "dots",
        "brocade",
        "plaid",
        "ikat",
        "stripe",
        "floral",
        "silk",
        "trim",
        "stubble",
        "gold",
        "plain",
    ]
):
    tiles[key] = ((i + 4) % 8, 6 + (i + 4) // 8, 1)

names = [k.split(":")[1] for k in bones] + ["eyeL", "eyeR"]
parents = [b["parent"].split(":")[-1] for b in bones.values()] + ["Head", "Head"]
W = np.zeros((len(base), len(names)))
for k, rows in weights.items():
    for i, w in rows:
        W[i, names.index(k.split(":")[1])] = w
W /= np.maximum(0.0001, W.sum(1, keepdims=True))


def rigid(bone):
    return np.eye(len(names))[names.index(bone)]
