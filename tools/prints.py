"""Original printed card faces, painted in local coordinates before any folds."""

import math
import random
from functools import lru_cache
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
CREAM, INK, RED, JADE, GOLD = "#fff0ca", "#244849", "#b84131", "#528d7d", "#efbb4e"
FONT = "/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc"


@lru_cache(None)
def font(size):
    return ImageFont.truetype(FONT, size, index=3)


def text(d, p, s, size, col=INK):
    d.text(p, s, font=font(size), fill=col, anchor="mm")


def flower(d, x, y, r, fg=RED, bg=CREAM):
    for i in range(5):
        a = i * math.tau / 5 - math.pi / 2
        cx = x + 0.55 * r * math.cos(a)
        cy = y + 0.55 * r * math.sin(a)
        d.ellipse((cx - r * 0.43, cy - r * 0.43, cx + r * 0.43, cy + r * 0.43), fill=fg)
        d.line(
            [
                (x + r * 0.4 * math.cos(a), y + r * 0.4 * math.sin(a)),
                (x + r * 0.7 * math.cos(a), y + r * 0.7 * math.sin(a)),
            ],
            fill=bg,
            width=max(1, int(r * 0.09)),
        )
    d.ellipse((x - r * 0.17, y - r * 0.17, x + r * 0.17, y + r * 0.17), fill=bg)


def base(w, h, col):
    im = Image.new("RGBA", (w, h), col)
    return im, ImageDraw.Draw(im)


class Stock:
    def __init__(self):
        self.names = {}
        self.layers = []
        paper = np.asarray(
            Image.open(ROOT / "data/paper.png").convert("L").resize((512, 512)),
            dtype=float,
        )
        self.fibre = (paper - paper.mean()) / 255 * 0.43
        rng = np.random.default_rng(101)
        self.fibre += rng.normal(0, 0.018, self.fibre.shape)

    def add(self, name, image):
        img = image.resize((512, 512), Image.Resampling.LANCZOS)
        a = np.array(img.convert("RGBA"))
        a[:, :, :3] = np.clip(
            a[:, :, :3].astype(float) * (1 + self.fibre[:, :, None]), 0, 255
        ).astype("u1")
        self.names[name] = len(self.layers)
        self.layers.append(a)

    def __getitem__(self, key):
        if key not in self.names:
            self.add(key, Image.new("RGBA", (16, 16), key))
        return self.names[key]


def car_prints(st):
    # The die line uses millimetre-like model coordinates: u is length, v drops from the roof.
    im, d = base(960, 344, (0, 0, 0, 0))
    x0, x1 = -1.72, 1.88

    def xy(x, y):
        return ((x - x0) / (x1 - x0) * 959, y / 1.29 * 343)

    profile = [
        (x0, 0.64),
        (-1.65, 0.565),
        (-1.16, 0.565),
        (-0.67, 0),
        (0.58, 0),
        (1.16, 0.565),
        (1.78, 0.60),
        (x1, 0.69),
        (x1, 1.02),
        (x0, 1.02),
    ]
    pp = [xy(*p) for p in profile]
    d.polygon(pp, fill="#f2c059", outline="#996e3c", width=5)
    d.polygon(
        [xy(*p) for p in [(-1.70, 0.88), (1.87, 0.88), (1.87, 1.01), (-1.70, 1.01)]],
        fill="#dfa044",
    )
    for poly in [
        [(-1.05, 0.53), (-0.62, 0.055), (-0.13, 0.055), (-0.13, 0.53)],
        [(-0.05, 0.055), (0.54, 0.055), (1.02, 0.53), (-0.05, 0.53)],
    ]:
        q = [xy(*p) for p in poly]
        d.polygon(q, fill="#538080", outline="#304f51", width=6)
        d.line([q[0], q[1], q[2]], fill="#f6dea3", width=4)
    for x in [-0.13, 1.08]:
        d.line([xy(x, 0.565), xy(x - 0.035, 0.94)], fill="#b48949", width=3)
    for x in [-0.43, 0.72]:
        d.rounded_rectangle([xy(x, 0.61), xy(x + 0.14, 0.638)], 4, fill=INK)
    flower(d, *xy(0.21, 0.76), 30, RED, "#f6d47a")
    for side in [x0 + 0.04, x1 - 0.16]:
        d.rectangle(
            [xy(side, 0.69), xy(side + 0.12, 0.76)], fill=CREAM if side > 0 else RED
        )
    for x in [-1.12, 1.15]:
        cx, cy = xy(x, 0.982)
        r = 79
        d.ellipse(
            (cx - r, cy - r, cx + r, cy + r), fill="#333f41", outline="#b08b56", width=4
        )
        d.ellipse(
            (cx - r * 0.62, cy - r * 0.62, cx + r * 0.62, cy + r * 0.62),
            fill="#d4c7a5",
            outline="#707c70",
            width=4,
        )
        for k in range(6):
            a = k * math.pi / 3
            u, v = cx + 32 * math.cos(a), cy + 32 * math.sin(a)
            d.ellipse((u - 5, v - 5, u + 5, v + 5), fill="#798880")
        d.ellipse((cx - 13, cy - 13, cx + 13, cy + 13), fill="#68867b")
    for k in range(14):
        x = -1.52 + k * 0.23
        for row in range(2):
            if (k + row) % 2 == 0:
                d.rectangle(
                    [xy(x, 0.855 + row * 0.050), xy(x + 0.10, 0.895 + row * 0.050)],
                    fill="#685b40",
                )
    st.add("sideR", im)
    st.add("sideL", im.transpose(Image.Transpose.FLIP_LEFT_RIGHT))
    for name, col in [
        ("roof", "#f5c357"),
        ("hood", "#f2c059"),
        ("trunk", "#e8ae49"),
        ("glass", "#759c97"),
        ("bumper", "#efbb55"),
        ("tail", "#e3ad4c"),
    ]:
        im, d = base(512, 512, col)
        d.rectangle((3, 3, 508, 508), outline="#b28a50", width=4)
        if name == "glass":
            d.rectangle((20, 18, 491, 493), fill="#568783", outline=INK, width=9)
            d.polygon([(32, 34), (145, 34), (372, 478), (270, 478)], fill="#80a69b")
            d.line([(38, 465), (220, 448)], fill=INK, width=6)
        elif name == "roof":
            for v in [25, 485]:
                d.line((30, v, 482, v), fill="#fbe0a0", width=5)
            flower(d, 252, 255, 67, "#c57c39", "#f8d279")
        elif name in ("bumper", "tail"):
            for x in [25, 380]:
                d.rounded_rectangle(
                    (x, 92, x + 106, 200),
                    16,
                    fill=CREAM if name == "bumper" else RED,
                    outline=BROWN,
                    width=6,
                )
            d.rectangle((25, 350, 487, 395), fill="#c4b49a")
            d.rectangle((202, 242, 310, 323), fill=CREAM)
            text(d, (256, 283), "101", 38, INK)
        else:
            for v in [42, 468]:
                d.line((26, v, 488, v), fill="#ffe09c", width=6)
        st.add(name, im)


BROWN = "#946e4f"


def street_prints(st):
    atlas = Image.open(ROOT / "data/shophouses.jpg").convert("RGB")
    for i in range(4):
        st.add(
            "shop" + str(i),
            atlas.crop(
                (i * atlas.width // 4, 0, (i + 1) * atlas.width // 4, atlas.height)
            ),
        )
    r = random.Random(167)
    for i, (colour, detail) in enumerate(
        [
            ("#a34432", "#f6d69a"),
            ("#26566b", "#e4d4a4"),
            ("#56816d", "#efd794"),
            ("#bc8a34", "#f9ebbf"),
            ("#a84a40", "#f1cca5"),
            ("#516e86", "#e9d4a5"),
        ]
    ):
        im, d = base(512, 512, "#faeac4")
        # Cream nose, two boldly printed tails, faint scored keel and a registration stripe.
        d.polygon([(0, 0), (278, 0), (80, 217), (0, 248)], fill=colour)
        d.polygon([(0, 512), (243, 512), (95, 335), (0, 286)], fill=colour)
        for k in range(6):
            x = (k * 63) % 188
            y = 25 + (k * 47) % 105
            flower(d, x, y, 13 + (k % 3) * 4, detail, colour)
            flower(d, x, 511 - y, 13 + (k % 3) * 4, detail, colour)
        d.line([(0, 250), (511, 255), (0, 264)], fill="#b5966c", width=4)
        d.line([(14, 105), (505, 255), (14, 410)], fill="#d7bf94", width=4)
        st.add("glider" + str(i), im)

    for name, base_colour, accent in [
        ("floral", "#a83c32", "#f9d9a0"),
        ("waves", "#294c67", "#edc991"),
        ("saffron", "#d19a36", "#fff0bb"),
        ("jadeprint", "#4e7962", "#e5cf95"),
    ]:
        im, d = base(512, 512, base_colour)
        if name in ("waves", "jadeprint"):
            for row in range(8):
                for col in range(-1, 7):
                    dx = col * 96 + 48 * (row % 2)
                    dy = row * 65
                    for radius in (15, 26, 37, 47):
                        d.arc(
                            (dx - radius, dy - radius, dx + radius, dy + radius),
                            180,
                            360,
                            fill=accent,
                            width=4,
                        )
        else:
            for k in range(18):
                x = r.randrange(512)
                y = r.randrange(512)
                rad = r.randrange(12, 35)
                flower(d, x, y, rad, accent, base_colour)
        d.line([(0, 10), (492, 258), (0, 503)], fill=accent, width=5)
        st.add(name, im)
    for name, colour in [("pavement", "#526c72"), ("crossing", "#526c72")]:
        im, d = base(768, 768, colour)
        for k in range(3900):
            x, y = r.randrange(768), r.randrange(768)
            w = r.choice([1, 1, 2, 3])
            d.line(
                (x, y, x + w, y + 1),
                fill=r.choice(["#708285", "#738582", "#3f5a61", "#9b9d88"]),
                width=1,
            )
        for y, c, width in [
            (27, "#e3d9b8", 7),
            (741, "#e3d9b8", 7),
            (378, "#e5b65c", 6),
            (390, "#e5b65c", 6),
        ]:
            d.line(
                [(x, y + r.randrange(-1, 2)) for x in range(0, 782, 12)],
                fill=c,
                width=width,
            )
        for y in [195, 568]:
            d.line((170, y, 425, y - 1), fill="#f3e5c3", width=7)
        if name == "crossing":
            for z in range(65, 715, 66):
                d.polygon(
                    [(475, z), (650, z + 2), (647, z + 32), (474, z + 30)],
                    fill="#f0e0bb",
                )
        st.add(name, im)
    for i, c in enumerate(["#37644d", "#678648", "#8c9d54"]):
        im, d = base(512, 512, c)
        d.polygon(
            [(0, 258), (511, 255), (511, 512), (0, 512)],
            fill=["#3c7751", "#789054", "#9a9e54"][i],
        )
        d.line((0, 256, 508, 256), fill="#ead68f", width=12)
        for k in range(5):
            x = 40 + 84 * k
            for sign in (-1, 1):
                d.line(
                    [(x, 256), (x + 70, 256 + sign * 120), (x + 80, 256 + sign * 186)],
                    fill="#c5b879",
                    width=5,
                )
        st.add("leaf" + str(i), im)
    for name, bg, ink in [
        ("water0", "#438f99", "#e8dabc"),
        ("water1", "#327e84", "#93beb1"),
        ("bone", "#e5cfa6", "#c2ac88"),
        ("archprint", "#efddbb", "#b69771"),
        ("curb", "#c49678", "#ecd8b5"),
        ("terracotta", "#af715a", "#ecc898"),
        ("brick", "#b47d65", "#d9b391"),
        ("bark", "#795944", "#ba956a"),
        ("lanternprint", "#bd4737", "#d49a4d"),
    ]:
        im, d = base(512, 512, bg)
        if name.startswith("water"):
            for i in range(12):
                x = r.randint(-50, 475)
                y = r.randint(30, 482)
                d.line(
                    [(x, y), (x + 47, y - 7), (x + 77, y - 3), (x + 110, y - 8)],
                    fill=ink,
                    width=r.choice([4, 6, 8]),
                )
        elif name == "brick":
            for row in range(12):
                y = row * 43
                d.line((0, y, 512, y), fill=ink, width=3)
                for x in range(-40, 560, 96):
                    d.line(
                        (x + row % 2 * 48, y, x + row % 2 * 48, y + 43),
                        fill=ink,
                        width=3,
                    )
        else:
            d.line((8, 10, 505, 10), fill=ink, width=7)
            d.line((9, 499, 504, 499), fill=ink, width=4)
            for i in range(18):
                x, y = r.randint(3, 490), r.randint(3, 490)
                d.line((x, y, x + 17, y + 1), fill=ink, width=1)
        st.add(name, im)


def make_stock():
    st = Stock()
    car_prints(st)
    street_prints(st)
    im, d = base(640, 640, "#71847d")
    for y in [27, 613]:
        d.line((0, y, 640, y), fill="#f6e7c6", width=6)
    # Hand-scored inner edge and a narrow roof-coloured stock edge on the cut sides.
    for y in [4, 636]:
        d.line((0, y, 640, y), fill="#b6b7a0", width=4)
    for y in [311, 329]:
        d.line((0, y, 640, y), fill="#edc675", width=5)
    for y in [168, 475]:
        d.line((185, y, 433, y), fill="#e9dfc0", width=5)
    for y in [0, 224, 416, 639]:
        d.line((631, 321, 0, y), fill="#84948a", width=2)
    d.line((3, 0, 3, 639), fill="#b0b39b", width=3)
    st.add("road", im)
    im, d = base(640, 640, "#f4e6c2")
    for i in range(-600, 700, 52):
        d.line([(i, 0), (i + 420, 640)], fill="#d1cab0", width=2)
    for i in range(6):
        d.line([(0, i * 107), (640, i * 107 + 50)], fill="#d4c29f", width=3)
    d.polygon([(0, 20), (195, 20), (0, 120)], fill=RED)
    d.polygon([(640, 620), (435, 620), (640, 519)], fill=RED)
    flower(d, 160, 372, 52, RED, CREAM)
    flower(d, 480, 267, 42, RED, CREAM)
    st.add("wing", im)
    for num, (fg, band, glass) in enumerate(
        [
            ("#d2b998", "#a76551", "#648582"),
            ("#e3c895", "#678b7e", "#57827f"),
            ("#aebfa8", "#d0aa78", "#6e8580"),
            ("#c99980", "#ac654e", "#687c72"),
            ("#d4c9aa", "#73917e", "#638b84"),
        ]
    ):
        im, d = base(512, 600, fg)
        for y in range(10, 600, 19):
            d.line((0, y, 512, y), fill="#c2ac8c", width=1)
        for j in range(3):
            yy = 35 + j * 190
            for k in range(3):
                xx = 18 + k * 167
                d.rectangle((xx, yy, xx + 130, yy + 105), fill="#f1dec0")
                d.rectangle((xx + 6, yy + 7, xx + 123, yy + 95), fill=glass)
                d.rectangle((xx + 60, yy + 7, xx + 65, yy + 98), fill="#dcccab")
                if (num + j + k) % 4 == 0:
                    d.rectangle(
                        (xx + 66, yy + 104, xx + 116, yy + 126),
                        fill="#e6d7b7",
                        outline="#907f6c",
                        width=2,
                    )
            if num % 2 == 0:
                d.rectangle((0, yy + 116, 512, yy + 143), fill=band)
                for x in range(6, 512, 18):
                    d.line((x, yy + 116, x, yy + 141), fill=fg, width=5)
        st.add("fac" + str(num), im)
    im, d = base(512, 512, "#639e91")
    for i in range(30, 512, 67):
        d.line((i, 4, i, 509), fill="#38746c", width=8)
    for y in [94, 199, 305, 407]:
        d.line((0, y, 512, y), fill="#adc4a9", width=8)
    d.rectangle((0, 0, 511, 25), fill="#e1cf99")
    d.line(
        [(198, 413), (225, 445), (257, 426), (285, 445), (315, 413)],
        fill="#e2c58c",
        width=11,
    )
    st.add("101glass", im)
    for name, words, bg, fg in [
        ("store", "世界豆漿大王", RED, CREAM),
        ("bridge", "中 正 橋", JADE, CREAM),
        ("street", "信義路五段", DEEP, CREAM),
        ("shopside", "豆漿", RED, CREAM),
        ("cab", "TAXI", CREAM, INK),
        ("bakery", "日光餅舖", JADE, CREAM),
        ("tea", "春日茶行", RED, CREAM),
    ]:
        im, d = base(720, 144, bg)
        d.rectangle((8, 8, 712, 136), outline=fg, width=2)
        text(d, (360, 66), words, 83, fg)
        st.add(name, im)
    im, d = base(512, 512, "#275e59")
    for i in range(-512, 1024, 65):
        for sign in [-1, 1]:
            d.line((i, 0, i + sign * 512, 512), fill="#ddc592", width=7)
    st.add("lattice", im)
    props = Image.open(ROOT / "data/paper-theatre.webp").convert("RGBA")
    names = [
        "tree0",
        "tree1",
        "tree2",
        "tree3",
        "lantern",
        "stall",
        "planter",
        "bicycle",
    ]
    for i, name in enumerate(names):
        x = (i % 4) * props.width // 4
        y = (i // 4) * props.height // 2
        crop = props.crop((x, y, x + props.width // 4, y + props.height // 2))
        bounds = crop.getchannel("A").point(lambda a: 255 if a > 120 else 0).getbbox()
        crop = crop.crop(bounds)
        st.add(name, crop)
        if i < 2:
            st.add(
                "canopy" + str(i),
                crop.crop((0, 0, crop.width, int(crop.height * 0.80))),
            )
    im, d = base(320, 194, (0, 0, 0, 0))
    for xx in [62, 245]:
        d.ellipse(
            (xx - 33, 109, xx + 33, 177), fill="#344746", outline="#b8b197", width=5
        )
        d.ellipse((xx - 15, 128, xx + 15, 158), fill="#c3c5a9")
    d.polygon(
        [
            (26, 131),
            (48, 92),
            (127, 83),
            (154, 128),
            (193, 126),
            (220, 81),
            (206, 55),
            (219, 44),
            (241, 58),
            (262, 117),
            (276, 137),
            (221, 147),
            (94, 149),
            (80, 130),
        ],
        fill="#b95143",
        outline="#794c40",
        width=4,
    )
    d.rounded_rectangle((73, 75, 140, 92), 7, fill=INK)
    d.line([(223, 56), (208, 33), (192, 30)], fill=INK, width=6)
    d.ellipse((180, 19, 206, 33), fill="#96b0a0", outline=INK, width=3)
    d.line([(63, 110), (118, 105)], fill="#eab798", width=5)
    st.add("scooter", im)
    return st


DEEP = "#285853"
