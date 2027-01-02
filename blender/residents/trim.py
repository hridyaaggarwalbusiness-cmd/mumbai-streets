"""Draped panels, garment finish and hair detail on fitted MakeHuman surfaces."""

import numpy as np
from source import ids, groups, rigid
from math import pi, sin, cos
from scipy.interpolate import LinearNDInterpolator
from scipy.spatial import cKDTree


def front(points):
    # Interpolate the front panel in the flat pattern plane.
    surface = points[points[:, 2] > 0.25]
    triangulation = LinearNDInterpolator(surface[:, :2], surface[:, 2])
    tree = cKDTree(surface[:, :2])

    def sample(x, y):
        z = float(triangulation(x, y))
        if np.isnan(z):
            z = surface[tree.query([x, y])[1], 2]
        return z

    return sample


class Finish:
    def roundel(self, x, y, z, r, c, bone="Head", tile="gold", ratio=1):
        self.grid(
            [
                [
                    [
                        x + r * a * cos(t),
                        y + r * a * sin(t) * ratio,
                        z + 0.013 * (1 - a * a),
                    ]
                    for t in np.linspace(0, 2 * pi, 13)
                ]
                for a in [0.01, 0.75, 1]
            ],
            tile,
            c,
            bone,
        )

    def placket(self):
        d = self.d
        h = self.J["Hips"][1]
        shoulder = self.J["LeftArm"][1]
        span = shoulder - h
        surf = front(self.upper)

        def line(x, y, dz=0.038):
            return [x, y, surf(x, y) + dz]

        def ribbon(center, ymin, ymax, width, tint, tile):
            self.grid(
                [
                    [
                        line(center(a) + t * width, h + a * span, 0.105)
                        for t in np.linspace(-1, 1, 5)
                    ]
                    for a in np.linspace(ymin, ymax, 26)
                ],
                tile,
                tint,
                None,
                True,
            )

        accent = "efbb56" if "kurta" in d.detail else "d6dbe0"
        if "braces" in d.detail or "pack" in d.detail:
            for s in (-1, 1):
                ribbon(
                    lambda a: s * (0.85 + 0.53 * a),
                    -0.09,
                    1.07,
                    0.105,
                    "34232e",
                    "cotton",
                )
        if self.name == "Bhide":
            # Join the open front with a buttoned inset cut on the grain.
            inset = []
            for a in np.linspace(0, 1, 17):
                y = 5.21 + a * 1.035
                width = 0.10 + 0.35 * a
                inset.append(
                    [
                        [width * t, y, 1.458 - 0.485 * a - 0.06 * a * a - 0.036 * t * t]
                        for t in np.linspace(-1, 1, 11)
                    ]
                )
            self.grid(inset, "cotton", d.upper, None, True)

            # Band follows the neck ellipse with a small split at centre front.
            def neck(t, a):
                drop = (0.5 + 0.5 * cos(t)) ** 3
                radius = 1 - 0.092 * a + 0.038 * sin(a * pi)
                return [
                    (0.865 + 0.05 * drop) * sin(t) * radius,
                    6.395 + 0.376 * a - 0.33 * drop,
                    0.078 + 0.862 * cos(t) * radius,
                ]

            angles = np.linspace(0.048, 2 * pi - 0.048, 55)
            self.grid(
                [[neck(t, a) for t in angles] for a in np.linspace(0, 1, 7)],
                "cotton",
                "8f1d2e",
                None,
                True,
            )
            self.thread(
                [neck(t, 0.974) for t in angles], 0.012, "d78c76", None, "cotton", 5
            )

            def seam(a):
                return (0.016, 5.21 + a * 1.035, 1.471 - 0.485 * a - 0.06 * a * a)

            self.thread(
                [seam(a) for a in np.linspace(0, 1, 14)],
                0.013,
                "712334",
                None,
                "cotton",
            )
            for a in [0.19, 0.67]:
                self.roundel(*seam(a), 0.054, "e2b586", None)
        if "vest" in d.detail:
            for s in (-1, 1):
                ribbon(
                    lambda a: s * (0.85 + 0.34 * max(0, a - 0.61)),
                    -0.04,
                    1.06,
                    0.68,
                    "27202a",
                    "cotton",
                )
            for side in [-1, 1]:
                for i in range(2):
                    self.thread(
                        [
                            line(side * x, h + span * (0.27 + 0.42 * i), 0.123)
                            for x in np.linspace(0.42, 1.32, 11)
                        ],
                        0.031,
                        "504348",
                        None,
                    )
        if "tie" in d.detail:
            ribbon(lambda a: 0, 0.22, 1.07, 0.13, "202349", "stripe")
        if d.shirt in [0, 3] and not "tie" in d.detail:
            lo = 0.35 if "kurta" in d.detail else -0.02
            hi = 0.88
            if "kurta" in d.detail:
                ribbon(lambda a: 0, lo, 0.94, 0.112, d.upper, "brocade")
            for s in [-1, 1]:
                self.thread(
                    [line(s * 0.075, h + a * span) for a in np.linspace(lo, hi, 20)],
                    0.008,
                    accent,
                    None,
                    "cotton",
                    4,
                )
            for a in np.arange(hi - 0.04, lo, -0.16):
                self.roundel(*line(0, h + a * span, 0.064), 0.048, accent, None)
            if self.name == "Jethalal":
                for s in [-1, 1]:
                    self.thread(
                        [
                            line(s * x, h + span * 0.82 + 0.054 * cos(12 * x))
                            for x in np.linspace(0.12, 1.28, 18)
                        ],
                        0.015,
                        "b7e3f3",
                        None,
                    )
                self.thread(
                    [
                        line(x, h + a * span)
                        for x, a in [
                            (0.49, 0.73),
                            (0.49, 0.52),
                            (0.77, 0.47),
                            (1.08, 0.52),
                            (1.08, 0.73),
                            (0.49, 0.73),
                        ]
                    ],
                    0.014,
                    "aadbee",
                    None,
                )
        if "necklace" in d.detail:
            for step in range(2):
                self.thread(
                    [
                        line(x, h + (1.08 - 0.24 * step + 0.24 * x * x) * span, 0.075)
                        for x in np.linspace(-0.71, 0.71, 31)
                    ],
                    0.018,
                    "efac50" if step else "371a1f",
                    None,
                    "gold",
                )
            self.roundel(
                *line(0, h + 0.83 * span, 0.087), 0.08, "ffd670", None, ratio=1.3
            )
        if "sari" in d.detail or "scarf" in d.detail:
            # Shoulder pleats fan out towards the opposite hip, with a separate woven edge.
            for left, right, tint, tile, offset in [
                (-1, 1, d.lower, "brocade", 0.11),
                (-1, -0.83, "f5bd59", "trim", 0.145),
                (0.90, 1, "f5bd59", "trim", 0.145),
            ]:
                panel = []
                for a in np.linspace(0.03, 1.075, 28):
                    row = []
                    for t in np.linspace(left, right, 19 if tile == "brocade" else 4):
                        x = -0.77 + 1.67 * a + t * (0.71 - 0.36 * a)
                        y = h + span * (a - 0.055 * t)
                        row.append(line(x, y, offset + 0.032 * cos(17 * t)))
                    panel.append(row)
                self.grid(panel, tile, tint, None, True)
            if "sari" in d.detail:
                # Pleated return panel from the shoulder down the back.
                self.grid(
                    [
                        [
                            [
                                0.72 + 0.52 * t + 0.032 * sin(a * 8),
                                h + span * (1.13 - 1.27 * a),
                                -0.77 - 0.59 * a + 0.058 * cos(17 * t),
                            ]
                            for t in np.linspace(-1, 1, 23)
                        ]
                        for a in np.linspace(0, 1, 20)
                    ],
                    "brocade",
                    d.lower,
                    None,
                )

    def sari(self):
        # Sample the basemesh's dress helper along each cross-section. The outward
        # folds add ease for walking. Both thighs contribute along the centre seam.
        helper = self.p[ids(groups["helper-skirt"])]
        j = self.J
        h = j["Hips"][1]
        low = j["LeftFoot"][1] - 0.16
        high = h + (0.98 if self.name == "Komal" else 0.68)
        if self.name == "Sonu":
            low = j["LeftLeg"][1] - 0.2
        elif "tunic" in self.d.detail:
            low = j["LeftLeg"][1] + 0.66
        angle = np.arctan2(helper[:, 0], helper[:, 2] - 0.14)
        points = np.column_stack((np.cos(angle), np.sin(angle), helper[:, 1] / 3))
        tree = cKDTree(points)
        for start, end, tile, colour in [
            (0, 1, "plaid" if self.name == "Sonu" else "silk", self.d.lower),
            (0.0, 0.079, "trim", "ecc157"),
        ]:
            panels = []
            weights = []
            for a in np.linspace(start, end, 25 if end == 1 else 4):
                row = []
                y = low + (high - low) * a
                for t in np.linspace(-pi, pi, 73):
                    dist, i = tree.query([cos(t), sin(t), y / 3], 9)
                    w = 1 / (dist + 0.045) ** 3
                    r = np.average(
                        np.hypot(helper[i, 0], helper[i, 2] - 0.14), weights=w
                    )
                    r += (
                        0.084
                        + 0.14 * (1 - a)
                        + (0.09 + 0.034 * cos(3 * t)) * cos(t * 21 + 1.33 * a) * (1 - a)
                    )
                    if self.name == "Komal":
                        r += 0.17 * a**2
                    if tile == "trim":
                        r += 0.032
                    x = r * sin(t)
                    row.append([x, y, 0.14 + cos(t) * r])
                    right = np.clip(0.5 - x / 2, 0, 1)
                    motion = min(0.53, (1 - a) * 1.18)
                    weights.append(
                        (1 - motion) * rigid("Hips")
                        + motion
                        * (
                            right * rigid("RightUpLeg")
                            + (1 - right) * rigid("LeftUpLeg")
                        )
                    )
                panels.append(row)
            self.grid(panels, tile, colour, np.array(weights))

    def haircards(self, p):
        # Trace overlapping tapered wisps along the directional flow of the cut.
        rng = np.random.default_rng(sum(map(ord, self.name)))
        eye = self.J["eyeL"][1]
        crown = self.p[:13380, 1].max()
        centre = np.array([0, eye + 0.17, 0.45])
        candidates = p[(p[:, 1] > eye + 0.06) & (p[:, 2] > 0.25)]
        if len(candidates) < 5:
            return
        cards = []
        for anchor in candidates[rng.integers(len(candidates), size=164)]:
            n = anchor - centre
            n /= np.linalg.norm(n)
            flow = np.array([-0.52 if self.name != "Bhide" else -0.22, 0.4, -0.92])
            if abs(anchor[0]) > 0.62:
                flow = np.array([0.0, -0.7, -0.87])
            flow += rng.normal(0, 0.16, 3)
            tangent = flow - flow.dot(n) * n
            tangent /= max(0.01, np.linalg.norm(tangent))
            width = np.cross(n, tangent) * rng.uniform(0.003, 0.009)
            length = rng.uniform(0.085, 0.245)
            curve = []
            for a in np.linspace(0, 1, 6):
                lift = 0.023 * sin(a * pi) + 0.005 * sin(a * pi * 2) - 0.018
                c = anchor + tangent * (a + 0.025) * length + n * lift
                curve.append(
                    [
                        c + j * width * (0.09 + sin(a * pi) ** 0.69) * (1 - a * 0.57)
                        for j in (-1, 1)
                    ]
                )
            cards.append(curve)
        self.cards(cards, "51372a" if self.name == "Babita" else "634c40")

    def cards(self, cards, colour):
        p = np.array(cards)
        pieces, h, w, _ = p.shape
        uv = np.array([[x, 1 - y / (h - 1)] for y in range(h) for x in [0, 1]] * pieces)
        faces = [
            [(i, i) for i in [k, k + 2, k + 3, k + 1]]
            for k in range(0, pieces * h * w, 2)
            if (k + 2) % (h * w)
        ]
        self.add(p.reshape(-1, 3), uv, faces, "stubble", colour, "Head")

    def headwear(self):
        d = self.d
        y = self.J["eyeL"][1]
        scalp = self.p[:13380]
        scalp = scalp[scalp[:, 1] > y]
        high = scalp[:, 1].max()
        rx = np.percentile(abs(scalp[:, 0]), 98)
        centre = (scalp[:, 2].min() + scalp[:, 2].max()) * 0.5
        rz = np.ptp(scalp[:, 2]) * 0.5

        def wrap(t, a, layer):
            wave = 0.12 * abs(np.sin(t / 2)) + 0.025 * sin(6 * t)
            flip = (-1) ** layer
            tilt = 0.11 * flip * sin(t)
            v = (layer + a) / 6
            r = 1.13 + 0.105 * sin(pi * v) + 0.036 * sin(pi * a) - 0.22 * v**4
            return [
                rx * r * sin(t),
                y + 0.185 + (high - y) * v * 0.86 + tilt + wave,
                centre + rz * r * cos(t),
            ]

        if "turban" in d.detail or "patka" in d.detail:
            colour = "dc1b4c" if "turban" in d.detail else "484379"
            # Continuous fabric under the intersecting diagonals.
            self.grid(
                [
                    [
                        [
                            rx * 1.128 * sin(t),
                            y + 0.20 + a * (high - y + 0.03),
                            centre + rz * 1.155 * cos(t),
                        ]
                        for t in np.linspace(-pi, pi, 49)
                    ]
                    for a in np.linspace(0, 1, 9)
                ],
                "cotton",
                colour,
            )
            for layer in range(6):
                self.grid(
                    [
                        [wrap(t, a, layer) for t in np.linspace(-pi, pi, 49)]
                        for a in np.linspace(-0.2, 1.1, 6)
                    ],
                    "silk",
                    colour,
                )
            edge = np.array([wrap(t, 1, 5) for t in np.linspace(-pi, pi, 49)])
            self.grid(
                [
                    edge * (1 - a) + np.array([0, high + 0.37, centre]) * a
                    for a in np.linspace(0, 0.999, 5)
                ],
                "silk",
                colour,
            )
            if "patka" in d.detail:
                for i in range(7):
                    self.thread(
                        [
                            [
                                (0.29 - 0.014 * (i - 2) ** 2) * cos(t),
                                high + 0.16 + i * 0.059,
                                centre + 0.29 + (0.29 - 0.014 * (i - 2) ** 2) * sin(t),
                            ]
                            for t in np.linspace(0, 2 * pi, 27)
                        ],
                        0.076,
                        colour,
                        "Head",
                        "silk",
                    )
        if "cap" in d.detail or "gandhi" in d.detail:
            khadi = "gandhi" in d.detail
            colour = "fff6de" if khadi else "244778"

            def band(t, a):
                r = (1 - 0.14 * a) if khadi else np.sqrt(1 - 0.99 * a * a)
                return [
                    rx * 1.04 * r * sin(t),
                    y + 0.32 + (high - y - 0.13) * a + 0.05 * cos(2 * t),
                    centre + rz * 1.08 * r * cos(t),
                ]

            ring = np.linspace(-pi, pi, 49)
            self.grid(
                [[band(t, a) for t in ring] for a in np.linspace(0, 1, 16)],
                "cotton",
                colour,
            )
            self.grid(
                [
                    [
                        np.array(band(t, 1)) * (1 - a)
                        + np.array([0, high + 0.12, centre]) * a
                        for t in ring
                    ]
                    for a in [0, 0.99]
                ],
                "cotton",
                colour,
            )
            self.thread([band(t, 0.06) for t in ring], 0.017, colour, "Head", "trim")
            if not khadi:
                self.grid(
                    [
                        [
                            np.array(band(t, 0))
                            + [0, -0.06 * a, 0.66 * a * cos(t * 1.5)]
                            for t in np.linspace(-1, 1, 33)
                        ]
                        for a in np.linspace(0, 1, 8)
                    ],
                    "cotton",
                    colour,
                )
