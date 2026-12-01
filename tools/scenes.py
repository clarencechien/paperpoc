"""Registration, paper cuts and choreography in the three illustrated theatre sets."""

import math
import random
from dataclasses import dataclass
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageOps

ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / "data/storybook"
W, H = 1672, 941
CUTS = [6.3, 15.2, 25.6, 32.0]


@dataclass
class Piece:
    quad: np.ndarray
    finish: float
    span: float
    phase: float
    cohort: int
    ink: int
    role: str


def quad(x0, y0, x1, y1):
    return np.array([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], dtype=float)


def map_uv(q, uv):
    x, y = uv[..., 0, None], uv[..., 1, None]
    return (1 - y) * ((1 - x) * q[0] + x * q[1]) + y * ((1 - x) * q[3] + x * q[2])


def progress(t, a, b):
    return max(0, min(1, (t - a) / (b - a)))


def taxi_pose(scene, t):
    if scene == 0:
        u = progress(t, 6.45, 15.2)
        x = -185 + 2010 * (u - 0.055 * math.sin(math.pi * 2 * u))
        return x, 851 + 0.046 * x, 307 - 19 * u, math.radians(2.8)
    if scene == 1:
        u = progress(t, 15.15, 25.45)
        x = -205 + 2033 * u
        return x, 716 - 0.147 * x, 189 - 87 * u, math.radians(-8)
    u = progress(t, 25.62, 31.28)
    # Brake to rest at the counter. Feet of both wheels stay on the same street plane.
    ease = 1 - (1 - u) ** 1.82
    x = -185 + 1080 * ease
    return x, 849 + 0.074 * x, 338 + 18 * ease, math.radians(3.6)


class Theatre:
    def __init__(self, index):
        self.index = index
        name = ["xinyi", "bridge", "yonghe"][index]
        self.plate = (
            Image.open(ART / (name + ".jpg"))
            .convert("RGB")
            .resize((W, H), Image.Resampling.LANCZOS)
        )
        self.r = random.Random(511 + index)
        self.parts = []
        self.rail = Image.new("L", (W, H))
        [self.xinyi, self.bridge, self.yonghe][index]()
        # Each target has a landing time. Before that the underprint is a graphite
        # registration drawing; its coloured surface is carried in by the dart.
        stamps = Image.new("F", (W, H), -1.0)
        d = ImageDraw.Draw(stamps)
        for piece in self.parts:
            d.polygon([tuple(p) for p in piece.quad], fill=piece.finish)
        self.arrival = np.array(stamps, dtype="f4")
        grey = ImageOps.grayscale(self.plate)
        grey = np.asarray(grey, dtype=float)
        contours = np.maximum(
            np.abs(grey - np.roll(grey, 2, 0)), np.abs(grey - np.roll(grey, 2, 1))
        )
        paper = np.asarray(
            Image.open(ROOT / "data/paper.png").convert("L").resize((W, H)), dtype=float
        )
        grain = (paper - paper.mean()) * 0.22
        proof = (
            np.array([229, 210, 169])[None, None, :]
            + grain[..., None]
            - np.minimum(contours, 80)[..., None] * 0.87
        )
        self.proof = Image.fromarray(np.clip(proof, 0, 255).astype("uint8"))

    def add(self, q, finish, role, cohort=None):
        span = self.r.uniform(2.1, 3.3)
        self.parts.append(
            Piece(
                np.asarray(q, dtype=float),
                finish,
                span,
                self.r.uniform(-1, 1),
                self.r.randrange(4) if cohort is None else cohort,
                self.r.randrange(5),
                role,
            )
        )

    def grid(self, q, cols, rows, first, last, role):
        # Cells use the same registered corners. Small offsets at interior nodes
        # make the joints irregular while preserving a continuous finished print.
        nodes = {}
        for i in range(cols + 1):
            for j in range(rows + 1):
                u = (i + (self.r.uniform(-0.13, 0.13) if 0 < i < cols else 0)) / cols
                v = (j + (self.r.uniform(-0.12, 0.12) if 0 < j < rows else 0)) / rows
                nodes[i, j] = map_uv(q, np.array([u, v]))
        for i in range(cols):
            for j in range(rows):
                f = (i + 0.20 + 0.35 * self.r.random() + 0.17 * j) / (
                    cols + 0.17 * rows
                )
                self.add(
                    [
                        nodes[i, j],
                        nodes[i + 1, j],
                        nodes[i + 1, j + 1],
                        nodes[i, j + 1],
                    ],
                    first + (last - first) * f,
                    role,
                    (i + j) % 4,
                )

    def street(self, q, cols, start, end):
        self.grid(np.array(q), cols, 3, start, end, "road")

    def xinyi(self):
        self.street([(310, 743), (1673, 813), (1673, 938), (310, 879)], 10, 7.25, 12.95)
        self.grid(
            np.array([[968, 546], [1255, 538], [1223, 602], [939, 609]]),
            6,
            2,
            7.15,
            10.1,
            "awning",
        )
        self.grid(
            np.array([[1270, 417], [1485, 426], [1484, 772], [1271, 760]]),
            3,
            4,
            8.4,
            11.65,
            "tiles",
        )
        self.grid(
            np.array([[680, 458], [872, 442], [876, 532], [684, 546]]),
            3,
            2,
            6.9,
            8.95,
            "windows",
        )
        self.grid(
            np.array([[369, 245], [436, 245], [439, 362], [365, 362]]),
            2,
            5,
            6.65,
            8.75,
            "tower",
        )

    def bridge(self):
        # Surveyed against the painted plate. Railings and the near arch pass in front of the taxi.
        self.street([(0, 642), (1672, 436), (1672, 469), (0, 721)], 13, 15.15, 22.6)
        upper = [
            (268, 675),
            (347, 581),
            (456, 492),
            (577, 417),
            (712, 357),
            (846, 311),
            (972, 287),
            (1082, 287),
            (1192, 307),
            (1275, 350),
            (1347, 413),
            (1395, 483),
        ]
        lower = [
            (324, 689),
            (389, 599),
            (490, 510),
            (606, 437),
            (731, 376),
            (860, 330),
            (978, 309),
            (1080, 309),
            (1182, 330),
            (1258, 371),
            (1328, 433),
            (1379, 496),
        ]
        near = np.array(upper + lower[::-1])
        self.strip(upper, lower, 15.8, 20.6)
        far_top = [
            (202, 615),
            (286, 532),
            (390, 455),
            (508, 389),
            (640, 333),
            (775, 299),
            (886, 288),
        ]
        far_low = [
            (236, 616),
            (314, 546),
            (415, 469),
            (533, 404),
            (659, 349),
            (789, 311),
            (903, 301),
        ]
        self.strip(far_top, far_low, 15.6, 18.9)
        for x, y in [
            (466, 506),
            (577, 431),
            (696, 389),
            (807, 354),
            (892, 338),
            (946, 324),
            (1015, 319),
            (1080, 318),
            (1141, 326),
            (1207, 348),
            (1242, 371),
            (1284, 393),
        ]:
            self.add(
                quad(x - 2, y, x + 3, 688 - 0.148 * x),
                16.6 + (x - 400) / 155 + self.r.uniform(-0.35, 0.30),
                "hanger",
            )
        for i in range(6):
            x = 325 + i * 172
            self.grid(
                np.array(
                    [
                        [x, 787 - 0.064 * x],
                        [x + 151, 776 - 0.059 * x],
                        [x + 134, 800 - 0.059 * x],
                        [x - 8, 806 - 0.064 * x],
                    ]
                ),
                2,
                1,
                16.1 + i * 0.43,
                17.45 + i * 0.43,
                "water",
            )
        self.grid(
            np.array([[1188, 273], [1309, 267], [1309, 331], [1188, 345]]),
            3,
            2,
            19.5,
            22.35,
            "windows",
        )
        d = ImageDraw.Draw(self.rail)
        d.polygon([tuple(p) for p in near], fill=255)
        for x, y in [
            (466, 510),
            (577, 427),
            (696, 387),
            (807, 350),
            (892, 330),
            (946, 323),
            (1015, 311),
            (1080, 313),
            (1141, 326),
            (1207, 350),
            (1242, 370),
            (1284, 391),
        ]:
            bottom = 719 - 0.154 * x
            d.line((x, y, x, bottom), fill=255, width=5)
        for offset, thickness in [(0, 4), (12, 2), (26, 4)]:
            d.line(
                (0, 725 + offset, 1672, 457 + offset * 0.45), fill=255, width=thickness
            )
        for x in range(0, W, 70):
            y = 725 - 0.160 * x
            d.line((x, y, x, y + 23 - x * 0.005), fill=255, width=3)
        # Restrict the arch stencil to cream bridge stock rather than neighbouring scenery.
        pixels = np.asarray(self.plate, dtype=int)
        ivory = (
            (pixels[:, :, 0] > 163)
            & (pixels[:, :, 1] > 142)
            & (pixels[:, :, 0] > pixels[:, :, 2] * 1.06)
            & (pixels[:, :, 1] > pixels[:, :, 2] * 1.04)
        )
        self.rail = Image.fromarray((np.asarray(self.rail) * ivory).astype("uint8"))

    def strip(self, upper, lower, a, b):
        length = len(upper) - 1
        for i in range(length):
            q = np.array([upper[i], upper[i + 1], lower[i + 1], lower[i]])
            self.add(
                q, a + (b - a) * i / length + self.r.uniform(-0.2, 0.2), "arch", i % 3
            )

    def yonghe(self):
        self.street([(215, 730), (1390, 804), (1390, 930), (215, 850)], 8, 25.6, 28.25)
        self.grid(
            np.array([[702, 214], [1484, 160], [1490, 288], [703, 315]]),
            6,
            2,
            26.1,
            29.65,
            "sign",
        )
        self.grid(
            np.array([[702, 326], [1464, 293], [1420, 377], [626, 391]]),
            7,
            2,
            25.85,
            28.85,
            "awning",
        )
        self.grid(
            np.array([[1454, 363], [1542, 360], [1543, 471], [1450, 471]]),
            3,
            3,
            28.7,
            30.95,
            "lantern",
        )
        self.grid(quad(816, 453, 910, 561), 3, 2, 26.5, 28.95, "baskets")
