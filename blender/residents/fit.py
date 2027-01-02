"""Fit, tailor and bind a clothed character. Source coordinates are decimetres, +Z front."""

from trim import Finish, front
import numpy as np
from source import (
    base,
    baseUV,
    body,
    groups,
    ids,
    garment,
    fit,
    joints,
    target,
    sculpt,
    WORK,
    names,
    parents,
    rigid,
    W,
    tiles,
    skins,
    hair,
    outfits,
    shoes,
)
from people import people
import sys
from scipy.spatial import cKDTree
from scipy.spatial.transform import Rotation
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from math import pi, sin, cos


def linear(c):
    return (np.array(list(bytes.fromhex(c))) / 255) ** 2.2


def uvmap(tile, coords):
    x, y, d = tiles[tile]
    return (np.clip(coords, 0.004, 0.996) * d + [x, 8 - y - d]) / 8


def identity(d):
    morph = {
        "head/head-" + d.skull: 0.46,
        "asym/asym-cheek-1-l": 0.16,
        "asym/asym-brown-1-r": 0.12,
        "asym/asym-mouth-1-l": 0.115,
        "mouth/mouth-angles-up": 0.12,
        "mouth/mouth-laugh-lines-in": max(d.age, 0) * 0.6,
    }

    def modify(key, w):
        morph[key + ("-incr" if w > 0 else "-decr")] = abs(w)

    modify("head/head-scale-horiz", d.width)
    modify("chin/chin-width", d.jaw)
    modify("nose/nose-scale-horiz", d.nose)
    modify("nose/nose-scale-depth", d.bridge)
    modify("mouth/mouth-scale-horiz", d.mouth)
    for side in "lr":
        modify("cheek/" + side + "-cheek-volume", d.cheek)
        modify("eyes/" + side + "-eye-scale", d.eyes)
        modify("eyes/" + side + "-eye-bag", max(d.age, 0) * 0.52)
    v = sculpt(d.sex, d.age, d.mass, morph, d.muscle)
    # Open the upper lid in neutral and balance the jaw against the temple.
    for side in ["left", "right"]:
        v += 0.31 * target("expression/units/caucasian/eye-" + side + "-opened-up")
    chin = np.exp(-(((v[:, 1] - v[468, 1]) / 0.58) ** 2))
    v[:, 0] *= 1 + chin * max(0, d.jaw) * 0.37
    mid = np.exp(-(((v[:, 1] - 2.55) / 2) ** 2)) * np.clip(
        (3.2 - abs(v[:, 0])) / 0.9, 0, 1
    )
    v[:, 0] *= 1 + mid * max(d.mass, 0) * 0.19
    v[:, 2] += mid * max(d.mass, 0) * np.clip(v[:, 2], 0, 1) * 0.45
    # Add mass at the waist independently of shoulder breadth.
    heavy = max(d.mass - 0.82, 0)
    v[:, 0] *= 1 + mid * heavy * 1.43
    v[:, 2] += mid * heavy * 1.44 * np.clip(v[:, 2], 0, 1)
    return v


def island(p, f):
    edges = np.array(
        [(a[0], b[0]) for face in f for a, b in zip(face, face[1:] + face[:1])]
    )
    graph = coo_matrix((np.ones(len(edges)), edges.T), shape=(len(p), len(p)))
    _, label = connected_components(graph, directed=False)
    return label == label[p[:, 1].argmax()]


class Tailor(Finish):
    def __init__(self, name):
        self.name = name
        self.d = d = people[name]
        self.p = v = identity(d)
        self.J = joints(v)
        for s in "LR":
            self.J["eye" + s] = v[ids(groups["joint-" + s.lower() + "-eye"])].mean(0)
        self.tree = cKDTree(v[:13380])
        self.sections = []
        self.mask = set()

        def unit(s):
            return 0.7 * target("expression/units/caucasian/" + s) + 0.3 * target(
                "expression/units/asian/" + s
            )

        def both(group):
            return sum(unit(group.replace("*", s)) for s in ["left", "right"])

        self.expression = {
            "Blink": both("eye-*-closure"),
            "Speech": unit("mouth-open") * 0.55 + unit("mouth-parling") * 0.24,
            "Smile": unit("mouth-corner-puller") * 0.62
            + unit("mouth-upward-retraction") * 0.32,
            "Frown": both("eyebrows-*-down") * 0.8 + unit("mouth-depression") * 0.28,
            "Lift": both("eyebrows-*-up") * 0.75,
        }

    def skin(self, p):
        d, i = self.tree.query(p, 6)
        w = 1 / (d + 0.01) ** 2
        return np.einsum("ij,ijk->ik", w / w.sum(1, keepdims=True), W[i])

    def add(self, p, u, fs, tile, tint, weights=None, shapes=None, sub=False):
        if not fs:
            return
        p = np.asarray(p)
        idx = np.array([i for f in fs for i, j in f])
        used, loops = np.unique(idx, return_inverse=True)
        tex = np.array([j for f in fs for i, j in f])
        lengths = np.array(list(map(len, fs)))
        coords = u[tex]
        uv = uvmap(tile, coords)
        if tile in skins:
            # Keep the face at native resolution. Never split a quad across UV tiles.
            subcoords = (coords - [0.72, 0.36]) / 0.28
            ok = np.all((subcoords > 0.005) & (subcoords < 0.995), axis=1)
            good = np.repeat(
                np.logical_and.reduceat(ok, np.cumsum(lengths) - lengths), lengths
            )
            uv[good] = uvmap(tile + "-face", subcoords[good])
        if weights is None:
            weights = self.skin(p)
        if isinstance(weights, str):
            weights = np.tile(rigid(weights), (len(p), 1))
        if isinstance(tint, str):
            tint = np.tile(linear(tint), (len(p), 1))
        self.sections.append(
            (
                p[used],
                loops,
                lengths,
                uv,
                tint[idx],
                weights[used],
                {key: value[used] for key, value in (shapes or {}).items()},
                sub,
            )
        )

    def garment(self):
        d = self.d
        tile = outfits[d.shirt]
        p, u, f, mask = fit("clothes/" + tile, self.p)
        top = island(p, f)
        col = np.where(top[:, None], linear(d.upper), linear(d.lower))
        self.mask.update(mask)
        x, y, z = p.T
        if "kurta" in d.detail:
            hem = top & (abs(x) < 2.3)
            y[hem] -= 0.67 * np.clip((3.2 - y[hem]) / 1.9, 0, 1)
            x[hem] *= 1 + 0.065 * np.clip(3 - y[hem], 0, 1)
        if self.name == "Bhide":
            # Recut the lapel into a narrow standing collar. Tuck the tips
            # inside the facing and ease the shoulder transition.
            lapel = top & (z > 0.25) & (abs(x) < 1.17) & (y > 5.89)
            rad = np.hypot(x, z - 0.11)
            tuck = np.minimum(1, 0.762 / np.maximum(rad, 0.01))
            # Mask the covered upper chest under the new mandarin collar.
            px, py, pz = self.p.T
            # Preserve the front of the neck down to the collar split.
            neckline = np.where((abs(px) < 0.395) & (pz > 0.57), 6.355, 6.59)
            cover = (abs(px) < 1.65) & (py > 4.9) & (py < neckline)
            self.mask.update(np.where(cover)[0])
            rim = top & (abs(x) < 1.14) & (z < 0.4) & (y > 6.26)
            y[rim] = 6.26 + 0.36 * (y[rim] - 6.26)
            x[lapel] *= tuck[lapel]
            z[lapel] = 0.11 + (z[lapel] - 0.11) * tuck[lapel]
        if self.name == "Jethalal":
            col[top & (y > 5.15)] = linear("37c6e9")

            # Embroidered front yoke, excluding the folded collar and sleeves.
            def yoke(face):
                v = [i for i, j in face]
                cx, cy, cz = p[v].mean(axis=0)
                return (
                    top[v[0]]
                    and 4.47 < cy < 5.72
                    and cz > 0.65
                    and 0.145 < abs(cx) < 1.57
                )

        if self.name in ("Hathi", "Komal", "Goli"):
            frontpanel = top & (abs(x) < self.J["LeftArm"][0] * 1.15)
            col[frontpanel] *= 0.94
        if self.name == "Champaklal":
            col[top & (abs(x) > 1.73)] = linear("ffedce")
        if "rolled" in d.detail:
            # Pull the forearm portion back up the A-pose arm, then trim at a fitted cuff.
            elbow = self.J["LeftForeArm"]
            shoulder = self.J["LeftArm"]
            length = np.linalg.norm((elbow - shoulder)[:2])
            direction = (elbow - shoulder)[:2] / length
            a = (abs(x) - shoulder[0]) * direction[0] + (y - shoulder[1]) * direction[1]
            # Measure against the neutral garment, so a larger waist never gets
            # mistaken for an elbow on a heavy build.
            neutral, _, _, _ = fit("clothes/" + tile, base)
            arm = abs(neutral[:, 0]) > 2.42
            remove = top & (a > length * 0.91) & arm
            discarded = [face for face in f if any(remove[i] for i, j in face)]
            f = [face for face in f if not any(remove[i] for i, j in face)]
            # Flatten the cut onto a single plane perpendicular to the humerus.
            rim = list(set(ids(discarded)).intersection(ids(f)))
            for i in rim:
                sign = np.sign(x[i])
                delta = length * 0.79 - a[i]
                x[i] += sign * direction[0] * delta
                y[i] += direction[1] * delta
                col[i] *= 0.68

            edge = top & (a > length * 0.64) & ~remove & (abs(x) > shoulder[0] + 0.18)
            col[edge] *= 0.79
            # Retain skin from halfway down the upper arm to each fingertip.
            px, py, pz = self.p.T
            armbones = [
                i for i, key in enumerate(names) if "Arm" in key or "Hand" in key
            ]
            keep = (W[:, armbones].sum(1) > 0.83) & (py < shoulder[1] - 0.24)
            self.mask.difference_update(np.where(keep)[0])
        if self.name in ("Komal", "Goli", "Hathi"):
            panel = top & (abs(x) < 2.6)
            x[panel] *= 1.04
            z[panel] *= 1.06
        if self.name == "Komal":
            # Tuck the shirt under the flared waistband.
            hem = top & (abs(x) < 2.55)
            amount = 0.29 * np.clip((self.J["Hips"][1] + 1.24 - y[hem]) / 0.62, 0, 1)
            x[hem] *= 1 - amount
            z[hem] *= 1 - amount
        if "sari" in d.detail or "skirt" in d.detail:
            f = [face for face in f if top[face[0][0]]]
            if "skirt" in d.detail:
                self.mask.difference_update(
                    np.where(self.p[:, 1] < self.J["LeftLeg"][1] + 0.5)[0]
                )
        if "rugby" in d.detail or "stripes" in d.detail:
            stripe = np.floor((y - self.J["Hips"][1]) * 1.56).astype(int) % 3
            col[top & (stripe == 0)] = linear(
                "a81a35" if "rugby" in d.detail else "289ac5"
            )
            col[top & (stripe == 1)] = linear(
                "172541" if "rugby" in d.detail else "f4f1e9"
            )
        if "kurta" in d.detail:
            col[top] *= 1.12
        pattern = next(
            (
                k
                for k in ["plaid", "floral", "dots", "ikat", "stripe"]
                if k in d.detail.split()
            ),
            None,
        )
        if pattern:
            self.add(
                p, u, [face for face in f if top[face[0][0]]], pattern, col, sub=True
            )
            f = [face for face in f if not top[face[0][0]]]
        self.add(p, u, f, tile, col, sub=True)
        if self.name == "Jethalal":
            # Keep the embroidered faces welded to the sleeve and collar.
            _, _, lengths, uv, tint, *_ = self.sections[-1]
            front_panel = np.repeat([yoke(face) for face in f], lengths)
            v = np.array([i for face in f for i, j in face])[front_panel]
            uv[front_panel] = uvmap(
                "brocade", np.column_stack(((x[v] + 1.97) / 3.94, (y[v] - 3.9) / 2.25))
            )
            tint[front_panel] = linear("27b4e2")
        self.upper = p[top]
        self.placket()
        if any(k in d.detail for k in ["sari", "tunic", "skirt"]):
            self.sari()
        tile = shoes[d.shoe]
        q, u, f, mask = fit("clothes/" + tile, self.p)
        self.mask.update(mask)
        self.floor = q[:, 1].min()
        # Shrink the stocking under full-length trousers.
        if self.d.shirt != 3 and "skirt" not in self.d.detail:
            for side, sign in [("Left", 1), ("Right", -1)]:
                at = self.J[side + "Foot"]
                sock = (q[:, 0] * sign > 0) & (q[:, 1] > at[1] + 0.23)
                q[sock, 0] = at[0] + (q[sock, 0] - at[0]) * 0.62
                q[sock, 2] = at[2] + (q[sock, 2] - at[2]) * 0.62
        self.add(q, u, f, tile, "ebdfd6")

    def head(self):
        d = self.d
        v = self.p
        p, u, f, _ = fit("eyes/high-poly", v)
        # The second sphere uses a transparent cornea patch. Render the iris
        # surface with its own low roughness instead of an opaque black cover.
        f = [
            face
            for face in f
            if not all(u[j, 0] > 0.87 and u[j, 1] < 0.14 for i, j in face)
        ]
        p[:, 2] += 0.019
        self.add(
            p,
            u,
            f,
            "eyes",
            "fff4ea",
            np.where(p[:, :1] > 0, rigid("eyeL"), rigid("eyeR")),
        )
        k = "eyebrow%03d" % d.brow
        for folder, tile in [("eyebrows/" + k, k), ("eyelashes/eyelashes01", "lashes")]:
            p, u, f, _ = fit(folder, v)
            p[:, 2] += 0.009
            if tile == "lashes":
                # Shorten the protruding eyelash fibres while following the eyelid.
                *_, bound, bary, _ = garment(folder)
                surface = (v[bound] * bary[:, :, None]).sum(1)
                p = surface + (p - surface) * (0.68 if d.sex == "female" else 0.46)
            elif self.name == "Jethalal":
                p[:, 1] += 0.041 * np.maximum(0, 1 - abs(p[:, 0]) / 0.55)
            *_, idx, w, off = garment(folder)
            shapes = {
                m: (delta[idx] * w[:, :, None]).sum(1)
                for m, delta in self.expression.items()
            }
            self.add(p, u, f, tile, "4b3731", "Head", shapes)
        p, u, f, _ = fit("teeth/teeth_base", v)
        p[:, 2] -= 0.076
        self.add(
            p,
            u,
            f,
            "plain",
            "78604e",
            "Head",
            {"Speech": np.where(p[:, 1:2] < v[468, 1], [0, -0.08, 0], [0, 0, 0])},
        )
        self.hairstyle()
        self.accessories()

    def hairstyle(self):
        k = hair[self.d.hair]
        p, u, f, _ = fit("hair/" + k, self.p)
        x, y, z = p.T
        if self.name == "Bhide":
            y += np.clip(z - 0.54, 0, 0.64) * 0.20
            z -= np.clip(z - 0.85, 0, 1) * 0.047
        elif self.name == "Jethalal":
            y += 0.11 * np.clip(z, 0, 1) * (x + 0.64)
            x += 0.07 * np.clip(y - self.J["eyeL"][1], 0, 1)
        if (
            "turban" in self.d.detail
            or "patka" in self.d.detail
            or "cap" in self.d.detail
            or "gandhi" in self.d.detail
        ):
            f = [
                face
                for face in f
                if min(p[i, 1] for i, j in face) < self.J["eyeL"][1] + 0.37
            ]
            self.headwear()
        else:
            # Sweep the fringe clear of the eyes while retaining the crown volume.
            ey = self.J["eyeL"][1]
            if self.name in ("Komal", "Hathi", "Tapu", "Daya", "Anjali"):
                front = np.clip((z - 0.52) * 1.65, 0, 1) * np.clip(
                    (0.91 - abs(x)) * 3, 0, 1
                )
                y += np.maximum(0, ey + 0.31 - y) * front
                if self.name == "Tapu":
                    y += 0.05 * front * x
            if self.name == "Jethalal":
                y += (
                    np.maximum(0, ey + 0.43 - y)
                    * np.clip((z - 0.65) * 1.8, 0, 1)
                    * np.clip((0.9 - abs(x)) * 3, 0, 1)
                )
            self.haircards(p)
        colour = {
            "Babita": "f6c897",
            "Champaklal": "ffffff",
            "Roshan": "d19682",
            "Sonu": "ad8067",
        }.get(self.name, "ba9681")
        # Long strands blend into the upper spine near the shoulders.
        mix = np.clip((self.J["Neck"][1] - y + 0.36) / 1.55, 0, 0.86)[:, None]
        self.add(p, u, f, k, colour, rigid("Head") * (1 - mix) + rigid("Spine2") * mix)

    def grid(self, pts, tile, tint, bone="Head", sub=False):
        a = np.array(pts)
        h, w = a.shape[:2]
        uv = np.array(
            [[j / (w - 1), 1 - i / (h - 1)] for i in range(h) for j in range(w)]
        )
        fs = [
            [(i, i) for i in [k, k + w, k + w + 1, k + 1]]
            for k in range(w * (h - 1))
            if k % w < w - 1
        ]
        self.add(a.reshape(-1, 3), uv, fs, tile, tint, bone, sub=sub)

    def thread(self, path, r, tint, bone="Head", tile="plain", steps=6):
        # Parallel-transport a circular trim along a fitted seam or metal frame.
        line = np.array(path)
        tangent = np.gradient(line, axis=0)
        tangent /= np.linalg.norm(tangent, axis=1, keepdims=True)
        normal = (
            np.array([0.0, 0.0, 1.0])
            if abs(tangent[0, 2]) < 0.9
            else np.array([1.0, 0.0, 0.0])
        )
        strip = []
        for p, t in zip(line, tangent):
            normal = normal - normal.dot(t) * t
            normal /= max(0.00001, np.linalg.norm(normal))
            b = np.cross(t, normal)
            strip.append(
                [
                    p + r * (cos(a) * normal + sin(a) * b)
                    for a in np.linspace(0, 2 * pi, steps + 1)
                ]
            )
        self.grid(strip, tile, tint, bone)

    def accessories(self):
        v = self.p
        d = self.d
        ex, ey, ez = self.J["eyeL"]
        bridge = v[297, 2]
        if "spectacles" in d.detail:
            colour = "906730" if self.name in ("Iyer", "Champaklal") else "281d1e"
            z = bridge - 0.065
            for s in [-1, 1]:
                path = []
                for a in np.linspace(0, 2 * pi, 33):
                    dx = np.sign(cos(a)) * abs(cos(a)) ** (
                        1 if self.name == "Popatlal" else 0.55
                    )
                    dy = np.sign(sin(a)) * abs(sin(a)) ** (
                        1 if self.name == "Popatlal" else 0.62
                    )
                    path.append(
                        [s * (ex + 0.263 * dx), ey + 0.146 * dy - 0.013, z - 0.046 * dx]
                    )
                self.thread(path, 0.014 if self.name != "Bhide" else 0.018, colour)
                self.thread(
                    [
                        [s * (ex + 0.253), ey + 0.03, z - 0.046],
                        [s * 0.725, ey + 0.03, z - 0.16],
                        [s * 0.802, ey + 0.033, ez - 0.65],
                        [s * 0.812, ey + 0.01, ez - 0.93],
                        [s * 0.801, ey - 0.088, ez - 1],
                    ],
                    0.021,
                    colour,
                )
            self.thread(
                [
                    [x, ey + 0.037 + 0.018 * cos(x * 16), z + 0.057]
                    for x in np.linspace(-0.08, 0.08, 7)
                ],
                0.019,
                colour,
            )
        if "moustache" in d.detail:
            for s in (-1, 1):
                for layer in range(3):
                    pts = []
                    for a in np.linspace(0, 1, 5):
                        row = []
                        for t in np.linspace(0.018, 1, 28):
                            x = (0.288 if self.name == "Popatlal" else 0.333) * (
                                t + 0.052 * a
                            ) - 0.013
                            y = (
                                v[317, 1]
                                - 0.019
                                - (
                                    0.061
                                    if self.name in ["Popatlal", "Champaklal"]
                                    else 0.108
                                )
                                * a
                                * (1 - 0.74 * t**3)
                                - 0.080 * t * t
                                + 0.006 * sin(t * 16 + layer)
                                + 0.023 * t
                            )
                            z = (
                                v[362, 2]
                                + 0.026
                                - 0.137 * t * t
                                + 0.018 * sin(pi * a)
                                + layer * 0.007
                            )
                            row.append([s * x, y, z])
                        pts.append(row)
                    self.grid(
                        pts,
                        "stubble",
                        "bea897" if self.name == "Champaklal" else "624a3e",
                    )
        if self.name == "Daya":
            self.roundel(-0.153, v[317, 1] + 0.067, v[317, 2] - 0.002, 0.022, "ffcf65")
        if "headband" in d.detail:
            hairline = self.J["eyeL"][1]
            self.thread(
                [
                    [0.822 * cos(a), hairline + 0.12 + 1.11 * sin(a), 0.55]
                    for a in np.linspace(0.06, pi - 0.06, 28)
                ],
                0.058,
                "fd9bbb",
                "Head",
                "silk",
            )
        if "beard" in d.detail:
            # Conform the beard surface and short fibre cards to the jaw.
            x, y, z = v.T
            low = v[468, 1] - 0.56
            area = (
                (y > low)
                & (y < v[468, 1] - 0.16 + 0.78 * abs(x) ** 1.5)
                & (z > 0.55)
                & (abs(x) < 0.83)
            )
            shell = v.copy()
            shell[:, 0] *= 1.064
            shell[:, 1] -= 0.018
            shell[:, 2] += 0.078
            patch = [f for f in body if all(area[i] for i, j in f)]
            self.add(shell, baseUV, patch, "stubble", "291717", "Head")
            cards = []
            for point in shell[ids(patch)][::2]:
                cards.append(
                    [
                        [
                            point
                            + [s * 0.036 * (1 - a), -0.112 * a, 0.042 * sin(pi * a)]
                            for s in [-1, 1]
                        ]
                        for a in [0, 0.35, 0.7, 0.98]
                    ]
                )
            if cards:
                self.cards(cards, "35231c")
        forehead = v[(v[:, 1] > ey + 0.1) & (abs(v[:, 0]) < 0.4)]
        surf = front(forehead)
        if "bindi" in d.detail or "tilak" in d.detail:
            height = ey + 0.242
            self.roundel(
                0,
                height,
                surf(0, height) + 0.009,
                0.032,
                "a41125",
                "Head",
                "plain",
                1.9 if "tilak" in d.detail else 1,
            )
        if "vibhuti" in d.detail:
            self.thread(
                [
                    [x, ey + 0.245, surf(x, ey + 0.245) + 0.008]
                    for x in np.linspace(-0.11, 0.11, 9)
                ],
                0.032,
                "fff7e4",
            )
        if d.sex == "female" and d.age >= 0:
            for s in [-1, 1]:
                edge = v[:13380]
                ear = edge[
                    (edge[:, 0] * s > 0.58)
                    & (abs(edge[:, 1] - ey + 0.33) < 0.067)
                    & (edge[:, 2] < ez - 0.45)
                ]
                if len(ear):
                    anchor = ear[np.argmax(s * ear[:, 0])]
                    self.thread(
                        [
                            anchor + [0.052 * cos(t), 0.091 * sin(t) - 0.075, 0.034]
                            for t in np.linspace(0, 2 * pi, 19)
                        ],
                        0.014,
                        "f8c654",
                        "Head",
                        "gold",
                    )
                    self.roundel(*(anchor + [0, -0.156, 0.044]), 0.036, "ffd364")
        if "bangles" in d.detail or self.name in ("Bhide", "Jethalal", "Popatlal"):
            for side in ["Left", "Right"] if "bangles" in d.detail else ["Left"]:
                wrist = self.J[side + "Hand"]
                axis = self.J[side + "ForeArm"] - wrist
                axis /= np.linalg.norm(axis)
                across = np.cross(axis, [0, 1, 0])
                across /= np.linalg.norm(across)
                up = np.cross(axis, across)
                for i in range(5 if "bangles" in d.detail else 1):
                    self.thread(
                        [
                            wrist
                            + (0.11 + 0.053 * i) * axis
                            + 0.355 * cos(t) * across
                            + 0.314 * sin(t) * up
                            for t in np.linspace(0, 2 * pi, 21)
                        ],
                        0.023 if "bangles" in d.detail else 0.064,
                        "e9b74a" if i % 2 == 0 else "8d2534",
                        side + "ForeArm",
                        "gold",
                    )

    def bake(self):
        d = self.d
        self.garment()
        self.head()
        fs = [f for f in body if not all(i in self.mask for i, j in f)]
        col = np.tile(linear(d.tint), (len(self.p), 1))
        # Darken the mouth cavity and soften the lower lid transition.
        x, y, z = self.p.T
        ly = self.p[468, 1]
        lips = (abs(x) < 0.32) & (abs(y - ly) < 0.122) & (z > self.p[468, 2] - 0.17)
        col[lips] *= (
            [0.98, 0.66, 0.7]
            if d.sex == "female" and d.age >= 0
            else [0.92, 0.78, 0.78]
        )

        # Shade the suborbital fold, beard shadow and blood flow in the cheeks
        # relative to the fitted eye centres, leaving the expression UVs intact.
        ey = self.J["eyeL"][1]
        side = abs(x)
        cheek = np.exp(
            -(((side - 0.52) / 0.25) ** 2) - ((y - ey + 0.30) / 0.21) ** 2
        ) * np.clip((z - 0.6) * 2, 0, 1)
        col *= 1 + cheek[:, None] * [0.065, -0.074, -0.078]
        if d.age > 0:
            under = np.exp(
                -(((side - 0.334) / 0.246) ** 2)
                - ((y - ey + 0.133 - 0.33 * (side - 0.28) ** 2) / 0.035) ** 2
            ) * np.clip((z - 0.88) * 3, 0, 1)
            col *= 1 - min(0.33, 0.085 + 0.38 * d.age) * under[:, None]
            if d.sex == "male":
                beard = np.clip(
                    (ly + 0.302 - y - 0.47 * (side - 0.48) ** 2) * 5, 0, 1
                ) * np.clip((z - 0.66) * 1.86, 0, 1)
                beard[lips] = 0
                col *= 1 - beard[:, None] * [0.125, 0.076, 0.024]
        self.add(self.p, baseUV, fs, skins[d.skin], col, W, self.expression, sub=True)
        j = self.J
        # Bake a relaxed A pose into both rest joints and vertices, leaving
        # the animation host's local XYZ axes unchanged.
        transformations = {k: (np.eye(3), np.zeros(3)) for k in names}
        for side, s in [("Left", 1), ("Right", -1)]:
            for limb, angle in [("Arm", -0.49), ("UpLeg", -0.085)]:
                pivot = j[side + limb]
                R = Rotation.from_rotvec([0, 0, angle * s]).as_matrix()
                for key in names:
                    ancestor = key
                    while ancestor and ancestor != side + limb:
                        ancestor = parents[names.index(ancestor)]
                    if ancestor:
                        transformations[key] = (R, pivot - R @ pivot)
        R = np.array([t[0] for t in transformations.values()])
        T = np.array([t[1] for t in transformations.values()])
        joints = np.einsum("nij,nj->ni", R, np.array([j[k] for k in names])) + T
        result = {}
        for index, (p, loops, lengths, uv, col, w, shapes, sub) in enumerate(
            self.sections
        ):
            prefix = str(index) + "_"
            # Four normalized joint influences, matching the WebGL skinning path.
            joint = np.argsort(-w, axis=1)[:, :4]
            weight = np.take_along_axis(w, joint, axis=1)
            assert np.all(weight.sum(1) > 0.00001)
            weight /= weight.sum(1, keepdims=True)
            matrix = np.einsum("ij,ijkl->ikl", weight, R[joint])
            q = np.einsum("ijk,ik->ij", matrix, p) + np.einsum(
                "ij,ijk->ik", weight, T[joint]
            )
            for key, delta in shapes.items():
                result[prefix + key] = np.einsum("ijk,ik->ij", matrix, delta)
            for side, s in [("Left", 1), ("Right", -1)]:
                knee = joints[names.index(side + "Leg")]
                if q[:, 1].min() < knee[1] < q[:, 1].max():
                    offset = q - knee
                    influence = np.exp(
                        -np.sum((offset / [0.58, 0.48, 0.54]) ** 2, axis=1)
                    )
                    result[prefix + "Bend" + side] = influence[:, None] * [
                        s * 0.019,
                        0.015,
                        0.21,
                    ]
            for k, val in dict(
                p=q, idx=loops, n=lengths, uv=uv, c=col, b=joint, w=weight, sub=sub
            ).items():
                result[prefix + k] = val
        floor = min(v[:, 1].min() for k, v in result.items() if k.endswith("_p"))
        scale = d.height / (self.p[:13380, 1].max() - floor)
        print(
            self.name,
            "height scale",
            scale,
            "floor",
            floor,
            "joints",
            joints[0],
            flush=True,
        )
        np.savez(
            WORK / (self.name + ".npz"),
            count=len(self.sections),
            names=names,
            parents=parents,
            joints=joints,
            floor=floor,
            scale=scale,
            **result
        )


if __name__ == "__main__":
    for n in sys.argv[1:] or people:
        Tailor(n).bake()
