"""Cutting patterns for three fully modeled pop-up city spreads (Y points up)."""

import math
from dataclasses import dataclass
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageOps
from prints import Stock, font, street_prints
from storybook import cab_stock

ART = Path(__file__).resolve().parents[1] / "data" / "atelier"


class Paper(Stock):
    def __init__(self):
        super().__init__()
        street_prints(self)
        cab = cab_stock()
        for key, i in cab.names.items():
            self.add(key, Image.fromarray(cab.layers[i]))
        atlas = Image.open(ART / "facades.jpg")
        for i in range(6):
            x, y = i % 3 * 512, i // 3 * 512
            self.add(f"front{i}", atlas.crop((x + 2, y + 2, x + 510, y + 510)))
        brick = Image.open(ART / "brick.png").convert("L")
        for name, lo, hi in [
            ("redbrick", "#933f35", "#f3bc91"),
            ("plaster", "#a28e70", "#e5d2ab"),
            ("slate", "#344f61", "#84959c"),
            ("reed", "#697c51", "#b1b584"),
        ]:
            self.add(name, ImageOps.colorize(ImageOps.autocontrast(brick), lo, hi))
        for name, base, lip in [
            ("sand", "#dfbf86", "#f1dab1"),
            ("grass", "#849757", "#cbd291"),
            ("walk", "#d8c6a7", "#b6a180"),
            ("stripe", "#e2b563", "#f5dc9c"),
        ]:
            im = Image.new("RGB", (512, 512), base)
            d = ImageDraw.Draw(im)
            if name == "walk":
                for j in range(6):
                    y = j * 103
                    d.line((0, y, 511, y), fill=lip, width=4)
                    for k in range(-1, 5):
                        x = k * 176 + 88 * (j % 2)
                        d.line((x, y, x, y + 103), fill=lip, width=3)
            elif name == "stripe":
                for k in range(0, 512, 64):
                    d.rectangle((k, 0, k + 31, 511), fill="#ad5340")
            else:
                rng = np.random.default_rng(41)
                for x, y in rng.integers(0, 512, (100, 2)):
                    d.line((x, y, x + 7, y - 3), fill=lip, width=2)
            self.add(name, im)
        details = Image.open(ART / "details.jpg")
        for i, name in enumerate(
            ("tile", "greenroof", "grille", "canopy", "buns", "lantern")
        ):
            x, y = i % 3 * 512, i // 3 * 512
            crop = details.crop((x + 2, y + 2, x + 510, y + 510))
            if name == "canopy":
                pixels = np.asarray(crop, dtype=float)
                white = pixels.min(2)
                alpha = np.uint8(np.clip((249 - white) / 24, 0, 1) * 255)
                for k, shade in enumerate(
                    (
                        (0.91, 1.0, 0.85),
                        (0.85, 0.94, 0.76),
                        (1.02, 1.0, 0.89),
                        (1.02, 0.93, 0.70),
                    )
                ):
                    self.add(
                        f"treecut{k}",
                        Image.fromarray(
                            np.dstack(
                                (np.uint8(np.clip(pixels * shade, 0, 255)), alpha)
                            )
                        ),
                    )
            else:
                self.add(name, crop)
        # Register the original river photograph-style artwork on each folded water panel.
        river = Image.open(ART.parent / "storybook" / "bridge.jpg")
        for i, box in enumerate(((536, 738, 700, 785), (770, 852, 923, 891))):
            photo = river.crop(box)
            flat = Image.new("RGB", photo.size, ("#61a89d", "#5ca49c")[i])
            self.add(("bluewater", "bluewater2")[i], Image.blend(flat, photo, 0.57))
        hills = river.crop((571, 210, 801, 260)).resize((512, 512))
        self.add(
            "mountain",
            Image.blend(Image.new("RGB", hills.size, "#708c79"), hills, 0.58),
        )
        self.add(
            "farhill", Image.blend(Image.new("RGB", hills.size, "#879fa2"), hills, 0.36)
        )
        im = Image.new("RGBA", (512, 512))
        d = ImageDraw.Draw(im)
        d.ellipse((12, 12, 500, 500), fill="#3c3c3a", outline="#855e46", width=16)
        d.ellipse((112, 112, 400, 400), fill="#dfc391", outline="#b99868", width=16)
        d.ellipse((201, 201, 311, 311), fill="#786b58")
        self.add("rim", im)
        for key, title, base in [
            ("soy", "世界豆漿大王", "#9c3f33"),
            ("bridgename", "中 正 橋", "#63776c"),
        ]:
            im = Image.new("RGB", (900, 236), base)
            d = ImageDraw.Draw(im)
            d.rectangle((10, 10, 890, 226), outline="#e8c58d", width=5)
            d.text((450, 110), title, anchor="mm", font=font(140), fill="#fff0ca")
            self.add(key, im)


@dataclass
class Piece:
    q: np.ndarray
    ink: str
    at: float
    role: str
    uv: tuple
    hinge: bool
    ridge: float


class Spread:
    def __init__(self, seed):
        self.rng = np.random.default_rng(seed)
        self.pieces = []

    def panel(self, q, ink, at, role, uv=(0, 0, 1, 1), hinge=True, ridge=0):
        self.pieces.append(
            Piece(np.asarray(q, dtype=float), ink, at, role, uv, hinge, ridge)
        )

    def subdivide(
        self, q, ink, at, role, nx=1, ny=1, lag=0.16, hinge=True, uv=(0, 0, 1, 1)
    ):
        q = np.asarray(q)

        def point(x, y):
            return ((1 - x) * q[0] + x * q[1]) * (1 - y) + (
                (1 - x) * q[3] + x * q[2]
            ) * y

        for j in range(ny):
            for i in range(nx):
                u, v = i / nx, j / ny
                a, b = (i + 1) / nx, (j + 1) / ny
                x0, y0, x1, y1 = uv
                self.panel(
                    [point(u, v), point(a, v), point(a, b), point(u, b)],
                    ink,
                    at + lag * (i + 0.8 * (ny - j - 1)) + self.rng.uniform(0, 0.10),
                    role,
                    (
                        x0 + (x1 - x0) * u,
                        y0 + (y1 - y0) * v,
                        x0 + (x1 - x0) * a,
                        y0 + (y1 - y0) * b,
                    ),
                    hinge,
                )

    def floor(self, x0, x1, z0, z1, y, ink, at, role, nx=1, nz=1):
        self.subdivide(
            [(x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1)],
            ink,
            at,
            role,
            nx,
            nz,
            hinge=False,
        )

    def box(
        self,
        x,
        z,
        w,
        d,
        y,
        h,
        face,
        side,
        roof,
        t,
        role,
        cols=1,
        rows=1,
        topw=None,
        topd=None,
    ):
        def corners(ww, dd, yy):
            return np.array(
                [
                    (x - ww / 2, yy, z + dd / 2),
                    (x + ww / 2, yy, z + dd / 2),
                    (x + ww / 2, yy, z - dd / 2),
                    (x - ww / 2, yy, z - dd / 2),
                ]
            )

        lo = corners(w, d, y)
        hi = corners(topw or w, topd or d, y + h)
        for j in range(4):
            k = (j + 1) % 4
            self.subdivide(
                [hi[j], hi[k], lo[k], lo[j]],
                face if j == 0 else side,
                t + 0.10 * j,
                role,
                cols if j == 0 else 1,
                rows if j == 0 else 1,
                lag=0.19,
            )
        self.panel(hi, roof, t + 0.55 + 0.13 * cols, role, hinge=False)

    def house(self, x, z, w, d, h, style, t, detail=True):
        y = 0.116
        side = ["redbrick", "plaster", "slate", "redbrick", "redbrick", "plaster"][
            style
        ]
        roof = "greenroof" if style in (1, 2, 5) else "tile"
        if style == 4:
            self.breakfast_shop(x, z, w, d, h, t)
            return
        self.box(x, z, w, d, y, h, f"front{style}", side, roof, t, "house", 2, 2)
        self.box(
            x,
            z,
            w + 0.18,
            d + 0.16,
            y + h,
            0.12,
            "bone",
            "bone",
            roof,
            t + 0.85,
            "cornice",
        )
        if not detail:
            return
        front = z + d / 2
        # A real projecting ledge and folded awning have visible ends and undersides.
        height = h * 0.36 + y
        canopy = "stripe"
        self.subdivide(
            [
                (x - w * 0.49, height + 0.04, front),
                (x + w * 0.49, height + 0.04, front),
                (x + w * 0.49, height - 0.20, front + 0.72),
                (x - w * 0.49, height - 0.20, front + 0.72),
            ],
            canopy,
            t + 0.68,
            "awning",
            3,
            hinge=False,
        )
        self.panel(
            [
                (x - w * 0.49, height - 0.20, front + 0.72),
                (x + w * 0.49, height - 0.20, front + 0.72),
                (x + w * 0.49, height - 0.32, front + 0.72),
                (x - w * 0.49, height - 0.32, front + 0.72),
            ],
            canopy,
            t + 1.05,
            "awning",
        )
        ledge_y = y + h * 0.66
        if style in (0, 1, 5):
            bw = w * 0.71
            self.floor(
                x - bw / 2,
                x + bw / 2,
                front,
                front + 0.34,
                ledge_y,
                "bone",
                t + 1.02,
                "balcony",
            )
            self.subdivide(
                [
                    (x - bw / 2, ledge_y + 0.43, front + 0.34),
                    (x + bw / 2, ledge_y + 0.43, front + 0.34),
                    (x + bw / 2, ledge_y, front + 0.34),
                    (x - bw / 2, ledge_y, front + 0.34),
                ],
                "grille",
                t + 1.11,
                "balcony",
                2,
            )
        # Pitched roofs, parapets and slotted ridge caps change the profile of each house.
        if style in (0, 3):
            edge = y + h + 0.14
            ridge = edge + 0.48
            for dz in (-1, 1):
                self.subdivide(
                    [
                        (x - w * 0.52, ridge, z),
                        (x + w * 0.52, ridge, z),
                        (x + w * 0.52, edge, z + dz * d * 0.54),
                        (x - w * 0.52, edge, z + dz * d * 0.54),
                    ],
                    roof,
                    t + 0.91,
                    "roof",
                    2,
                    hinge=False,
                )
            self.box(
                x,
                z,
                w * 1.04,
                0.13,
                ridge,
                0.09,
                "terracotta",
                "redbrick",
                "tile",
                t + 1.27,
                "roof",
            )
        else:
            self.box(
                x + w * 0.18,
                z - d * 0.12,
                w * 0.28,
                d * 0.28,
                h + 0.23,
                0.32,
                "plaster",
                "slate",
                "greenroof",
                t + 1.14,
                "rooflight",
            )

    def breakfast_shop(self, x, z, w, d, h, t):
        front = z + d / 2
        a, b = x - w / 2, x + w / 2
        lo = 0.12
        # Open front: side returns, back kitchen, service counter and columns occupy separate depths.
        self.subdivide(
            [
                (a, h, z - d / 2),
                (b, h, z - d / 2),
                (b, lo, z - d / 2),
                (a, lo, z - d / 2),
            ],
            "front4",
            t,
            "kitchen",
            2,
            2,
            uv=(0, 0.44, 1, 1),
        )
        for xx in (a, b):
            self.panel(
                [
                    (xx, h, front),
                    (xx, h, z - d / 2),
                    (xx, lo, z - d / 2),
                    (xx, lo, front),
                ],
                "redbrick",
                t + 0.22,
                "wall",
            )
            self.box(
                xx,
                front,
                0.19,
                0.23,
                lo,
                h - 0.1,
                "redbrick",
                "bone",
                "bone",
                t + 0.4,
                "column",
            )
        self.floor(
            a - 0.1,
            b + 0.1,
            z - d * 0.55,
            front + 0.18,
            h + 0.04,
            "tile",
            t + 0.92,
            "roof",
            3,
        )
        self.box(
            x,
            front + 0.15,
            w + 0.14,
            0.32,
            h - 0.78,
            0.83,
            "soy",
            "redbrick",
            "bone",
            t + 0.58,
            "sign",
            3,
        )
        self.box(
            x - 0.26,
            front - 0.36,
            w * 0.75,
            0.66,
            lo,
            0.84,
            "plaster",
            "redbrick",
            "bone",
            t + 0.82,
            "counter",
            2,
        )
        self.subdivide(
            [
                (a, h - 0.79, front),
                (b, h - 0.79, front),
                (b, h - 1.12, front + 0.74),
                (a, h - 1.12, front + 0.74),
            ],
            "greenroof",
            t + 0.93,
            "awning",
            4,
            hinge=False,
        )
        for k in range(3):
            bx = x - 0.97 + 0.76 * k
            bz = front - 0.18
            for row in range(2):
                rad = 0.31
                top = 1.06 + 0.11 * row
                for j in range(8):
                    aa = j * math.tau / 8
                    bb = (j + 1) * math.tau / 8

                    def pt(a, y, bx=bx, bz=bz, rad=rad):
                        return (bx + rad * math.cos(a), y, bz + rad * math.sin(a))

                    self.panel(
                        [
                            pt(aa, top),
                            pt(bb, top),
                            pt(bb, top - 0.1),
                            pt(aa, top - 0.1),
                        ],
                        "sand",
                        t + 1 + 0.03 * j + 0.11 * k,
                        "steamer",
                    )
            self.floor(
                bx - 0.30,
                bx + 0.30,
                bz - 0.30,
                bz + 0.30,
                1.175,
                "buns",
                t + 1.38 + 0.09 * k,
                "bao",
            )

    def tree(self, x, z, w, h, t, kind):
        for j, angle in enumerate((0.12, 1.58)):
            dx, dz = 0.5 * w * math.cos(angle), 0.5 * w * math.sin(angle)
            self.panel(
                [
                    (x - dx, h, z - dz),
                    (x + dx, h, z + dz),
                    (x + dx, 0.07, z + dz),
                    (x - dx, 0.07, z - dz),
                ],
                f"treecut{kind}",
                t + j * 0.27,
                "tree",
                ridge=0.10,
            )

    def road(self, y, t, span=(-12, 12), tiles=8):
        # Continuous registration across six gliders per length of pavement.
        x0, x1 = span
        for i in range(tiles):
            a = x0 + (x1 - x0) * i / tiles
            b = x0 + (x1 - x0) * (i + 1) / tiles
            self.floor(
                a,
                b,
                -1.66,
                1.66,
                y,
                "crossing" if i == tiles - 2 else "pavement",
                t + 0.15 * i,
                "road",
                2,
                2,
            )
            for k in (-1, 1):
                z = k * 1.7
                self.floor(
                    a,
                    b,
                    z - 0.072,
                    z + 0.072,
                    y + 0.038,
                    "bone",
                    t + 0.17 * i + 0.25,
                    "curb",
                )

    def scooter(self, x, z, t, ink):
        for k in (-1, 1):
            xx = x + k * 0.40
            self.panel(
                [
                    (xx - 0.22, 0.51, z),
                    (xx + 0.22, 0.51, z),
                    (xx + 0.22, 0.075, z),
                    (xx - 0.22, 0.075, z),
                ],
                "rim",
                t + 0.20 * k,
                "wheel",
            )
        self.box(
            x + 0.05,
            z - 0.02,
            0.75,
            0.21,
            0.26,
            0.20,
            ink,
            ink,
            "bone",
            t + 0.19,
            "scooter",
        )
        self.box(
            x - 0.16, z, 0.39, 0.32, 0.47, 0.18, ink, ink, "slate", t + 0.35, "scooter"
        )
        self.panel(
            [
                (x + 0.29, 0.77, z),
                (x + 0.48, 0.73, z),
                (x + 0.40, 0.30, z),
                (x + 0.22, 0.31, z),
            ],
            ink,
            t + 0.38,
            "scooter",
        )
        self.box(
            x + 0.37,
            z,
            0.07,
            0.28,
            0.72,
            0.055,
            "bone",
            "slate",
            "slate",
            t + 0.54,
            "handlebar",
        )

    def bed(self, x, z, t):
        self.box(
            x,
            z,
            2.23,
            0.76,
            0.102,
            0.19,
            "terracotta",
            "plaster",
            "grass",
            t,
            "planter",
        )
        for i in range(4):
            a = x - 0.74 + i * 0.47
            self.panel(
                [
                    (a - 0.39, 0.79, z),
                    (a + 0.40, 0.79, z),
                    (a + 0.40, 0.25, z),
                    (a - 0.39, 0.25, z),
                ],
                "treecut2",
                t + 0.24 + i * 0.07,
                "tree",
                uv=(0.0, 0.02, 1, 0.68),
            )

    def lantern(self, x, y, z, r, t):
        for j in range(6):
            a = j * math.tau / 6
            b = (j + 1) * math.tau / 6

            def point(angle, yy, rad):
                return (x + rad * math.cos(angle), yy, z + rad * math.sin(angle))

            for k, (a0, a1, r0, r1) in enumerate(
                [(y, y - r * 0.9, r * 0.47, r), (y - r * 0.9, y - r * 1.9, r, r * 0.45)]
            ):
                self.panel(
                    [
                        point(a, a0, r0),
                        point(b, a0, r0),
                        point(b, a1, r1),
                        point(a, a1, r1),
                    ],
                    "lantern",
                    t + 0.07 * j + 0.09 * k,
                    "lantern",
                    uv=(
                        0.18 + 0.64 * (j % 3) / 3,
                        0.12 + 0.33 * k,
                        0.18 + 0.64 * ((j % 3) + 1) / 3,
                        0.45 + 0.33 * k,
                    ),
                )
        self.box(
            x,
            z,
            0.07,
            0.07,
            y - r * 2.7,
            r * 0.9,
            "saffron",
            "saffron",
            "bone",
            t + 0.57,
            "tassel",
        )

    def ridge(self, z, peak, t, ink, phase):
        xs = np.linspace(-14, 14, 13)
        ys = [
            peak
            * (
                0.32
                + 0.32 * (math.sin(x * 0.48 + phase) + 1) / 2
                + 0.4 * (math.sin(x * 0.83 - phase) + 1) / 2
            )
            for x in xs
        ]
        for j in range(len(xs) - 1):
            self.panel(
                [
                    (xs[j], ys[j], z),
                    (xs[j + 1], ys[j + 1], z),
                    (xs[j + 1], 0.03, z),
                    (xs[j], 0.03, z),
                ],
                ink,
                t + 0.045 * j,
                "hill",
                ridge=0.045,
            )


def street(yonghe=False):
    s = Spread(479 if yonghe else 101)
    s.road(0.133, 2.4 if yonghe else 3.65)
    for k in range(8):
        a = -12 + k * 3
        s.floor(a, a + 3, -8.0, -1.69, 0.10, "walk", 1.65 + 0.24 * k, "paving", 1, 2)
        s.floor(a, a + 3, 1.73, 4.3, 0.085, "walk", 2.4 + 0.22 * k, "paving")
    if not yonghe:
        # Eight outward-flaring units above the tapered base of Taipei 101.
        x, z = -5.6, -5.8
        s.box(
            x,
            z,
            3.22,
            2.64,
            0.13,
            2.55,
            "front2",
            "front2",
            "greenroof",
            1.95,
            "tower",
            2,
            1,
            2.6,
            2.12,
        )
        for j in range(8):
            y = 2.68 + j * 0.775
            w = 2.13 - 0.05 * j
            d = w * 0.86
            s.box(
                x,
                z,
                w,
                d,
                y,
                0.775,
                "front2",
                "front2",
                "bone",
                2.75 + j * 0.40,
                "tower",
                topw=w + 0.35,
                topd=d + 0.27,
            )
        s.box(x, z, 0.69, 0.63, 8.88, 0.70, "front2", "front2", "bone", 6.1, "tower")
        s.box(
            x,
            z,
            0.16,
            0.16,
            9.58,
            0.91,
            "bone",
            "bone",
            "bone",
            6.44,
            "spire",
            topw=0.05,
            topd=0.05,
        )
        for x, z, w, d, h, k, t in [
            (-10, -4, 3.4, 2.8, 3.15, 3, 2.0),
            (-2.2, -3.9, 3.0, 2.9, 2.55, 0, 3.6),
            (1.45, -4.0, 3.54, 3.0, 3.55, 1, 4.2),
            (5.30, -4.02, 3.7, 3.2, 3.08, 5, 4.9),
            (9, -4.55, 3.4, 3.25, 4.4, 3, 5.5),
            (-1.9, -8.1, 3.1, 2.5, 4.1, 5, 4.35),
            (2.2, -8.0, 3.8, 2.5, 4.9, 2, 5.0),
            (6.7, -8.0, 3.8, 2.6, 4.25, 0, 5.5),
        ]:
            s.house(x, z, w, d, h, k, t, detail=z > -7)
        for j, (x, z) in enumerate([(-9, 3.5), (-3.7, -2.0), (3.8, -2.1), (8, 3.55)]):
            s.tree(x, z, 2.1, 2.75, 4.8 + j * 0.46, j % 3)
    else:
        for x, z, w, d, h, k, t in [
            (-9.1, -4.0, 3.5, 2.85, 3.65, 1, 2.05),
            (-5.55, -4, 3.4, 2.9, 4.15, 3, 2.6),
            (-1.9, -4.15, 3.72, 3.15, 4.8, 5, 3.0),
            (2.8, -3.81, 5.28, 2.90, 3.1, 4, 3.5),
            (7.38, -4.14, 3.45, 3.24, 4.45, 0, 4.05),
            (10.5, -4.8, 2.55, 3, 3.65, 1, 4.45),
            (-6.7, -8, 4.2, 2.9, 5.2, 2, 3.65),
            (0, -8, 4.8, 2.9, 5.55, 1, 3.8),
            (5.8, -8, 4.65, 2.9, 4.3, 3, 4.3),
        ]:
            s.house(x, z, w, d, h, k, t, detail=z > -7)
        for i, x in enumerate((0.75, 4.8)):
            s.lantern(x, 2.12, -1.81, 0.28, 4.7 + i * 0.35)
        for i, (x, z) in enumerate(
            ((-8.5, 3.9), (-3.8, -2.0), (8.9, -1.95), (7.8, 4.55))
        ):
            s.tree(x, z, 2, 2.6, 3.3 + i * 0.38, i % 4)
        # Steam baskets and simple red paper stools next to the counter.
        for j in range(3):
            s.box(
                1.05 + j * 0.51,
                -1.88,
                0.35,
                0.38,
                0.125,
                0.30,
                "terracotta",
                "redbrick",
                "lanternprint",
                5.2 + j * 0.2,
                "stool",
            )
    if yonghe:
        for i, x in enumerate((-4.8, -3.4, 6.7)):
            s.scooter(
                x, -1.93, 4.95 + i * 0.2, ("jadeprint", "lanternprint", "waves")[i]
            )
        for i, x in enumerate((-6.7, 8.6)):
            s.bed(x, 2.82, 4.25 + i * 0.3)
    else:
        for i, x in enumerate((-7.4, 5.4)):
            s.bed(x, 3.43, 4.8 + i * 0.31)
        s.scooter(-1.05, -1.91, 4.95, "lanternprint")
        s.scooter(0.08, -1.91, 5.05, "jadeprint")
    return s


def bridge():
    s = Spread(533)
    for j in range(7):
        for i in range(7):
            a, b = -11.9 + 3.4 * i, -11.9 + 3.4 * (i + 1)
            z = -9.30 + 2.05 * j
            s.floor(
                a,
                b,
                z,
                z + 2.05,
                0.06 + 0.012 * ((j + i) % 2),
                "bluewater" + ("2" if (j + 2 * i) % 4 == 0 else ""),
                1.5 + 0.18 * i + 0.12 * j,
                "river",
            )
    for i in range(18):
        x = -8.4 + (i % 6) * 3.10 + 0.46 * math.sin(i * 2.4)
        z = [2.65, 4.16, -3.75][i // 6]
        w = 1.42 + 0.27 * math.sin(i)
        h = 0.12 + 0.06 * (i % 3)
        s.panel(
            [
                (x, 0.074, z),
                (x + w, 0.074, z - 0.15),
                (x + w * 0.81, h, z + 0.31),
                (x - 0.14, h, z + 0.28),
            ],
            "bluewater2",
            2.25 + i * 0.065,
            "wave",
            hinge=False,
            ridge=0.045,
        )
    for side in (-1, 1):
        x = side * 10.5
        s.floor(
            x - 2.3,
            x + 2.3,
            -8.8,
            5.2,
            0.105,
            "grass",
            1.8 + (side + 1) * 0.3,
            "bank",
            2,
            4,
        )
        for j in range(3):
            s.tree(
                x + (j % 2 - 0.5) * 1.5,
                -4.1 - j * 0.92,
                2.1,
                2.3 + 0.22 * j,
                3 + 0.25 * j + (side + 1) * 0.4,
                j % 3,
            )
    for j in range(4):
        x = -6.7 + 4.45 * j
        s.box(
            x,
            0,
            0.66,
            3.35,
            0.09,
            1.15,
            "plaster",
            "redbrick",
            "bone",
            2.0 + 0.27 * j,
            "pier",
        )
        s.box(
            x,
            0,
            0.98,
            3.7,
            1.24,
            0.24,
            "bone",
            "plaster",
            "bone",
            2.45 + 0.26 * j,
            "pier",
        )
    for i in range(8):
        x = -10.8 + i * 2.7
        s.box(
            x + 1.35,
            0,
            2.69,
            3.64,
            1.45,
            0.24,
            "greenroof",
            "plaster",
            "bone",
            2.8 + 0.16 * i,
            "deck",
        )
    s.road(1.705, 3.28, (-10.8, 10.8), 8)
    # Folded approaches continue to the page edges on both river banks.
    for direction in (-1, 1):
        near = 10.8 * direction
        far = 18.8 * direction
        for j in range(3):
            u = j / 3
            v = (j + 1) / 3
            x0 = near * (1 - u) + far * u
            x1 = near * (1 - v) + far * v
            y0 = 1.705 * (1 - u) + 0.16 * u
            y1 = 1.705 * (1 - v) + 0.16 * v
            s.subdivide(
                [(x0, y0, -1.66), (x1, y1, -1.66), (x1, y1, 1.66), (x0, y0, 1.66)],
                "pavement",
                2.6 + 0.15 * j,
                "approach",
                2,
                hinge=False,
            )
            for k in (-1, 1):
                s.panel(
                    [
                        (x0, y0, k * 1.7),
                        (x1, y1, k * 1.7),
                        (x1, 0.10, k * 2.7),
                        (x0, 0.10, k * 2.7),
                    ],
                    "reed",
                    2.5 + 0.16 * j,
                    "embankment",
                )

    for side in (-1, 1):
        z = 1.77 * side

        def point(u, z=z):
            return np.array([-7.35 + 14.7 * u, 1.68 + 3.1 * math.sin(math.pi * u), z])

        for j in range(12):
            a, b = point(j / 12), point((j + 1) / 12)
            n = np.array([-(b - a)[1], (b - a)[0], 0])
            n = n / np.linalg.norm(n) * 0.27
            t = 3.25 + j * 0.16 + 0.17 * (side + 1)
            dz = np.array([0, 0, 0.23])
            s.panel([a + n, b + n, b, a], "archprint", t, "arch")
            s.panel([a + n + dz, b + n + dz, b + dz, a + dz], "bone", t + 0.14, "arch")
            s.panel(
                [a + n, b + n, b + n + dz, a + n + dz],
                "bone",
                t + 0.23,
                "arch",
                hinge=False,
            )
            if j in range(1, 12):
                base = np.array([a[0] - 0.08, 1.77, z + 0.07])
                off = np.array([0.072, 0, 0])
                s.panel([a, a + off, base + off, base], "bone", t + 0.21, "hanger")
        for x in (-8, 8):
            s.box(
                x,
                z,
                0.34,
                0.38,
                1.69,
                0.62,
                "bone",
                "bone",
                "bone",
                4.2 + 0.08 * x,
                "post",
            )
    s.panel(
        [(-2.1, 1.65, 1.87), (2.1, 1.65, 1.87), (2.1, 1.13, 1.87), (-2.1, 1.13, 1.87)],
        "bridgename",
        4.7,
        "sign",
    )
    s.ridge(-10.4, 3.6, 2.6, "farhill", 0.8)
    s.ridge(-9.4, 2.53, 3, "mountain", 2.8)
    for i in range(7):
        s.house(
            -9.5 + i * 2.9,
            -8.2,
            1.95,
            1.29,
            1.1 + (i % 3) * 0.46,
            [1, 0, 3, 5][i % 4],
            3.0 + i * 0.13,
            False,
        )
    return s
