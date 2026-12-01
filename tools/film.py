"""Layered cut-paper film. Coordinates are print points on a 1280 × 720 sheet."""

import argparse
import json
import math
import random
import subprocess
from bisect import bisect_right
from pathlib import Path

import cairo

ROOT = Path(__file__).resolve().parents[1]
W, H = 1280, 720
FPS, SECONDS = 30, 32
INK = "#183f42"
DEEP = "#204e50"
JADE = "#438879"
MINT = "#9fbda0"
IVORY = "#f5e9cb"
PAPER = "#e9d8ae"
RED = "#ba4a37"
PINK = "#e18d73"
GOLD = "#edb94d"
BROWN = "#925e46"
CREAM = "#fff2ce"


def rgb(s):
    return tuple(int(s[i : i + 2], 16) / 255 for i in (1, 3, 5))


def color(c, s, a=1):
    c.set_source_rgba(*rgb(s), a)


def ease(a, b, t):
    u = min(1, max(0, (t - a) / (b - a)))
    return u * u * (3 - 2 * u)


def interp(a, b, u):
    return a + (b - a) * u


def polygon(c, pts):
    c.move_to(*pts[0])
    for p in pts[1:]:
        c.line_to(*p)
    c.close_path()


def cut(c, pts, stock, depth=3):
    if depth:
        c.save()
        c.translate(depth * 1.2, depth * 1.7)
        polygon(c, pts)
        color(c, "#513927", 0.25)
        c.fill()
        c.restore()
        c.save()
        c.translate(0.65, 1.1)
        polygon(c, pts)
        color(c, "#8d7154")
        c.fill()
        c.restore()
    polygon(c, pts)
    color(c, stock)
    c.fill()


def rect(c, x, y, w, h, stock, depth=0):
    cut(c, [(x, y), (x + w, y), (x + w, y + h), (x, y + h)], stock, depth)


def line(c, pts, stock, width=1, alpha=1, dash=None):
    c.save()
    c.set_line_width(width)
    c.set_line_join(cairo.LINE_JOIN_ROUND)
    c.set_line_cap(cairo.LINE_CAP_ROUND)
    if dash:
        c.set_dash(dash)
    c.move_to(*pts[0])
    for p in pts[1:]:
        c.line_to(*p)
    color(c, stock, alpha)
    c.stroke()
    c.restore()


def disk(c, x, y, r, stock):
    c.arc(x, y, r, 0, math.tau)
    color(c, stock)
    c.fill()


def txt(c, x, y, s, size, stock=INK, bold=False, anchor="left", serif=True):
    c.save()
    c.select_font_face(
        "Noto Serif CJK TC" if serif else "Noto Sans CJK TC",
        cairo.FONT_SLANT_NORMAL,
        cairo.FONT_WEIGHT_BOLD if bold else cairo.FONT_WEIGHT_NORMAL,
    )
    c.set_font_size(size)
    ext = c.text_extents(s)
    if anchor == "center":
        x -= ext.x_advance / 2
    if anchor == "right":
        x -= ext.x_advance
    c.move_to(x, y)
    color(c, stock)
    c.show_text(s)
    c.restore()


def surface():
    return cairo.ImageSurface(cairo.FORMAT_RGB24, 1920, 1080)


def plate(fn):
    s = surface()
    c = cairo.Context(s)
    c.scale(1.5, 1.5)
    fn(c)
    return s


def flower(c, x, y, r, outer=RED, inner=CREAM):
    # A five-petal paper-cut with an open teardrop in each petal.
    c.save()
    c.translate(x, y)
    c.set_fill_rule(cairo.FILL_RULE_EVEN_ODD)
    for i in range(5):
        c.save()
        c.rotate(i * math.tau / 5)
        c.move_to(0, 2)
        c.curve_to(-r * 0.8, -r * 0.52, -r * 0.4, -r * 1.02, 0, -r * 0.83)
        c.curve_to(r * 0.42, -r * 1.02, r * 0.70, -r * 0.49, 0, 2)
        c.close_path()
        c.move_to(0, -r * 0.64)
        c.curve_to(-r * 0.22, -r * 0.43, -r * 0.11, -r * 0.25, 0, -r * 0.24)
        c.curve_to(r * 0.13, -r * 0.38, r * 0.18, -r * 0.48, 0, -r * 0.64)
        c.close_path()
        color(c, outer)
        c.fill()
        c.restore()
    disk(c, 0, 0, r * 0.17, inner)
    c.restore()


def cloud(c, x, y, s, col):
    pts = [
        (-69, 5),
        (-59, -4),
        (-38, -5),
        (-33, -13),
        (-18, -16),
        (-11, -27),
        (4, -27),
        (17, -18),
        (30, -19),
        (45, -11),
        (50, -3),
        (64, -1),
        (77, 7),
        (61, 12),
        (-52, 12),
    ]
    c.save()
    c.translate(x, y)
    c.scale(s, s)
    cut(c, pts, col, 2)
    line(
        c,
        [(-41, 4), (-17, 4), (-10, -2), (5, -2), (11, 3), (43, 3)],
        "#c9bba0",
        1.4,
        0.70,
    )
    c.restore()


def sprig(c, x, y, s, angle, col):
    c.save()
    c.translate(x, y)
    c.rotate(angle)
    c.scale(s, s)
    line(c, [(0, 0), (10, -18), (15, -39), (12, -64), (20, -84)], col, 3)
    for i in range(5):
        yy = -13 - i * 13
        xx = 9 + i * 0.9
        d = 1 if i % 2 else -1
        cut(
            c,
            [
                (xx, yy),
                (xx + d * 15, yy - 5),
                (xx + d * 26, yy - 18),
                (xx + d * 13, yy - 18),
                (xx + d * 5, yy - 13),
            ],
            col,
            1,
        )
    c.restore()


GEO = json.loads((ROOT / "data/taipei.geojson").read_text())["features"]
ROUTE = GEO[0]["geometry"]["coordinates"]
META = GEO[0]["properties"]


def project(lon, lat):
    return 637 + (lon - 121.5401) * 17800, 361 - (lat - 25.0264) * 19650


TRACK = [project(*q) for q in ROUTE]
LENGTH = [0.0]
for a, b in zip(TRACK, TRACK[1:]):
    LENGTH.append(LENGTH[-1] + math.dist(a, b))


def along(u):
    d = min(0.999999, max(0, u)) * LENGTH[-1]
    i = bisect_right(LENGTH, d) - 1
    a, b = TRACK[i], TRACK[i + 1]
    f = (d - LENGTH[i]) / (LENGTH[i + 1] - LENGTH[i])
    return i, (interp(a[0], b[0], f), interp(a[1], b[1], f))


def map_print(c):
    rect(c, 0, 0, W, H, IVORY)
    c.save()
    c.rectangle(48, 48, 1184, 613)
    c.clip()
    rect(c, 48, 48, 1184, 613, "#e8dec1")
    for feat in GEO[1:]:
        k = feat["properties"]["kind"]
        p = [project(*v) for v in feat["geometry"]["coordinates"]]
        if k == "park":
            cut(c, p, "#b2c39c", 0)
        if k in ("lane", "street"):
            line(
                c,
                p,
                "#d1bfa0" if k == "lane" else "#fff5d8",
                0.9 if k == "lane" else 2.9,
            )
    for f in GEO:
        if f["properties"]["kind"] == "river":
            p = [project(*v) for v in f["geometry"]["coordinates"]]
            for w, col in [
                (63, "#b4c6a3"),
                (48, "#fbefd0"),
                (42, "#78abac"),
                (26, "#86b6b2"),
            ]:
                line(c, p, col, w)
            line(c, p, "#d6e1c8", 1.4, 0.7, [13, 12])
    line(c, TRACK, "#91594c", 2, 0.75, [2, 6])
    for v in [320, 640, 960]:
        rect(c, v - 2, 48, 2, 613, "#d0c2a4")
        rect(c, v, 48, 1.6, 613, "#fff0d0")
    c.restore()
    for y in [45, 662]:
        line(c, [(47, y), (1233, y)], "#a79b7c", 1)
    txt(c, 52, 33, "臺北・新北　／　摺頁行車圖", 16, DEEP, True)
    txt(c, 1230, 32, "TAIPEI  /  YONGHE", 14, DEEP, True, "right", False)
    for lon, lat, name in [
        (121.5353, 25.0297, "大安森林"),
        (121.5353, 25.0287, "公園"),
        (121.544, 25.0255, "和平東路"),
        (121.5223, 25.027, "和平西路"),
    ]:
        x, y = project(lon, lat)
        txt(c, x, y, name, 14, "#5e7868", True, "center")
    txt(c, 80, 529, "新 店 溪", 18, "#387579", True)
    cut(c, [(1183, 88), (1191, 116), (1183, 110), (1175, 116)], DEEP, 1)
    txt(c, 1183, 80, "N", 13, DEEP, True, "center", False)
    x, y = TRACK[0]
    disk(c, x, y, 8, RED)
    disk(c, x, y, 3, CREAM)
    x, y = TRACK[-1]
    disk(c, x, y, 8, RED)
    disk(c, x, y, 3, CREAM)

    def tag(x, y, s):
        rect(c, x, y, 21 * len(s) + 20, 36, IVORY, 2)
        txt(c, x + 10, y + 26, s, 21, INK, True)

    tag(TRACK[0][0] - 99, TRACK[0][1] - 54, "台北101")
    tag(TRACK[-1][0] + 13, TRACK[-1][1] + 10, "永和")
    bx, by = project(121.5155, 25.0201)
    tag(bx - 116, by - 53, "中正橋")
    flower(c, 1222, 690, 13, RED, GOLD)
    txt(
        c,
        51,
        695,
        "© OpenStreetMap contributors   ·   ODbL",
        13,
        DEEP,
        False,
        serif=False,
    )
    txt(c, 1189, 695, "約 6.9 公里　｜　經中正橋", 16, DEEP, True, "right")


def skyline(c, left, right, base, seed, back=False):
    rng = random.Random(seed)
    x = left
    while x < right:
        w = rng.randint(38, 95)
        h = rng.randint(57, 186) if not back else rng.randint(55, 141)
        col = rng.choice(
            ["#91ab98", "#b3bf9f", "#a3b6a4"]
            if back
            else ["#c99471", "#80a291", "#d6b68d", "#afc1aa"]
        )
        cut(
            c,
            [
                (x, base),
                (x, base - h),
                (x + w * 0.14, base - h),
                (x + w * 0.14, base - h - 6),
                (x + w * 0.85, base - h - 6),
                (x + w * 0.85, base - h),
                (x + w, base - h),
                (x + w, base),
            ],
            col,
            2,
        )
        if not back:
            rect(c, x + w - 10, base - h, 10, h, "#819887")
            for j in range(2, int(h / 22)):
                for k in range(max(1, int(w / 17) - 1)):
                    rect(c, x + 6 + k * 16, base - h + 6 + j * 17, 9, 8, "#69897f")
            line(c, [(x, base - h + 3), (x + w * 0.85, base - h + 3)], IVORY, 2)
        x += w + rng.randint(4, 13)


def hills(c, h, col, phase):
    pts = [(-20, 700), (-20, h)]
    for x in range(-20, 1320, 17):
        pts.append(
            (
                x,
                h
                + 28 * math.sin(x * 0.011 + phase)
                + 17 * math.sin(x * 0.025 + phase)
                + 7 * math.cos(x * 0.053),
            )
        )
    pts.append((1310, 720))
    cut(c, pts, col, 2)


def tree(c, x, y, s, leaf):
    c.save()
    c.translate(x, y)
    c.scale(s, s)
    cut(c, [(-5, 0), (-2, -70), (5, -75), (8, 0)], "#916e4f", 2)
    pts = []
    for i in range(42):
        a = i * math.tau / 42
        r = 1 + 0.10 * math.sin(7 * a + 0.4) + 0.032 * math.cos(3 * a)
        pts.append((math.cos(a) * 36 * r, -72 + math.sin(a) * 44 * r))
    cut(c, pts, leaf, 3)
    line(c, [(1, -32), (0, -68), (-9, -91)], "#688469", 2)
    for k in range(8):
        a = k * 2.4
        r = 11 + (k % 3) * 6
        xx = math.cos(a) * r
        yy = -71 + math.sin(a) * r
        cut(
            c,
            [(xx, yy), (xx + 8, yy - 8), (xx + 12, yy - 7), (xx + 8, yy)],
            "#c5c99b",
            0,
        )
    c.restore()


def tower(c, x, base, s=1):
    c.save()
    c.translate(x, base)
    c.scale(s, s)
    cut(
        c,
        [(-72, 0), (-72, -14), (-60, -21), (55, -21), (78, -13), (78, 0)],
        "#b09a79",
        3,
    )
    cut(c, [(-50, -16), (-38, -103), (38, -103), (49, -16)], "#4e8b7f", 4)
    cut(c, [(0, -16), (0, -102), (38, -103), (49, -16)], "#326e67", 0)
    for j in range(8):
        y = -99 - 32 * j
        w = 52 - 1.8 * j
        cut(c, [(-w * 0.72, y), (-w, y - 30), (w, y - 30), (w * 0.70, y)], "#4b998c", 3)
        cut(c, [(0, y), (1, y - 30), (w, y - 30), (w * 0.70, y)], "#36796f", 0)
        for u in [-0.58, -0.29, 0.27, 0.56]:
            line(c, [(w * u * 0.73, y - 2), (w * u, y - 26)], "#acc4a4", 1.5)
        for off in [10, 17, 23]:
            ww = w * (0.73 + 0.27 * off / 30)
            line(c, [(-ww, y - off), (ww, y - off)], "#86b1a0", 1)
        cut(
            c,
            [(-w - 3, y - 28), (-w - 4, y - 32), (w + 4, y - 32), (w + 2, y - 28)],
            "#e3d7a2",
            1,
        )
        # Curled bracket motif on the lower face of each bamboo section.
        line(
            c,
            [(-10, y - 9), (-6, y - 5), (0, y - 8), (6, y - 5), (10, y - 9)],
            "#dcc996",
            1.6,
        )
    cut(c, [(-15, -356), (-13, -388), (12, -388), (15, -356)], JADE, 2)
    cut(c, [(-8, -388), (-4, -408), (4, -408), (7, -388)], "#81a78f", 2)
    line(c, [(0, -408), (0, -430)], INK, 2.5)
    disk(c, 0, -87, 9, GOLD)
    disk(c, 0, -87, 5, JADE)
    c.restore()


def city(c):
    rect(c, 0, 0, W, H, "#f6e7c7")
    disk(c, 1000, 129, 78, "#eda66f")
    cloud(c, 620, 134, 0.68, "#fff0d3")
    cloud(c, 1099, 184, 0.65, "#efd4ac")
    hills(c, 378, "#c2c8a4", 1)
    hills(c, 405, "#a7bba1", 2.5)
    skyline(c, -6, 1280, 488, 71, True)
    skyline(c, -18, 1270, 524, 22)
    tower(c, 920, 521, 1.08)
    for x in [60, 164, 229, 409, 538, 726, 1090, 1180]:
        tree(c, x, 538, 0.62 + (x % 3) * 0.15, "#789e7c")
    cut(
        c,
        [(-5, 534), (325, 519), (780, 535), (1288, 518), (1288, 572), (-5, 588)],
        "#e2d0a9",
        2,
    )
    cut(
        c,
        [(-5, 559), (332, 552), (785, 558), (1288, 545), (1288, 681), (-5, 677)],
        "#7d8c80",
        3,
    )
    for x in range(-30, 1340, 98):
        cut(c, [(x, 606), (x + 49, 605), (x + 44, 610), (x - 5, 611)], "#e8d8ac", 0)
    cut(
        c,
        [(-5, 684), (483, 663), (915, 680), (1284, 662), (1284, 720), (-5, 720)],
        "#d6c096",
        3,
    )
    caption(c, "XINYI  /  TAIPEI", "信義，起摺", "一張金黃的紙，從 101 腳下出發。")
    for x in [12, 37, 1225, 1264]:
        sprig(c, x, 736, 1.04, -0.3 if x < 100 else 0.3, DEEP)


def arch_curve(u):
    return (143 + 993 * u, 463 - 264 * (math.sin(u * math.pi) ** 0.84) + 24 * u)


def bridge(c):
    rect(c, 0, 0, W, H, "#f1e4c9")
    cloud(c, 699, 132, 0.69, "#fbefcd")
    hills(c, 384, "#c6c9ad", 1)
    hills(c, 404, "#b1bea3", 3)
    skyline(c, -30, 1310, 441, 8, True)
    cut(
        c,
        [
            (-20, 449),
            (293, 430),
            (630, 446),
            (863, 424),
            (1310, 444),
            (1310, 720),
            (-20, 720),
        ],
        "#84aba0",
        2,
    )
    cut(
        c,
        [
            (-15, 474),
            (262, 453),
            (581, 464),
            (922, 446),
            (1310, 470),
            (1310, 720),
            (-10, 720),
        ],
        "#68a6a4",
        3,
    )
    for y in range(497, 727, 27):
        for x in range(-71, 1310, 88):
            k = (x + y) % 47
            a = x + (y % 41)
            line(
                c,
                [(a, y), (a + k * 0.4, y - 1), (a + k + 12, y + 1)],
                "#d3d8b6",
                2,
                0.66,
            )
    for x in [120, 377, 887, 1133]:
        cut(
            c, [(x - 26, 505), (x + 32, 505), (x + 12, 588), (x - 9, 588)], "#a5afa0", 3
        )
        cut(c, [(x + 7, 534), (x + 32, 505), (x + 12, 588), (x + 1, 588)], "#84998c", 0)
    for i in range(2, 23):
        u = i / 24
        x, y = arch_curve(u)
        line(c, [(x + 1, y + 15), (x - 30, 485 + x * 0.013)], "#6d8f87", 2.3)
        line(c, [(x, y + 15), (x - 32, 485 + x * 0.013)], IVORY, 1.4)
    arc = [arch_curve(n / 80) for n in range(81)]
    cut(c, arc + [(x + 8, y + 17) for x, y in reversed(arc)], "#e0dbc3", 4)
    line(c, arc, "#ffefd5", 3)
    for i in range(3, 77, 5):
        x, y = arc[i]
        line(c, [(x + 1, y + 1), (x + 6, y + 13)], "#acb3a1", 1.3)
    cut(c, [(-12, 477), (1285, 493), (1285, 536), (-12, 520)], "#73897d", 4)
    cut(c, [(-12, 476), (1285, 492), (1285, 501), (-12, 486)], "#eee0b7", 2)
    cut(c, [(-12, 486), (1285, 502), (1285, 514), (-12, 499)], "#a3aea0", 1)
    for x in range(15, 1300, 39):
        y = 476 + 0.0123 * x
        line(c, [(x, y), (x, y - 12)], "#7c9589", 2.8)
    line(c, [(-10, 464), (1290, 480)], "#b3c3ab", 3)
    caption(c, "ZHONGZHENG BRIDGE", "中正橋", "越過新店溪，台北在身後。")
    txt(c, 1072, 654, "新 店 溪", 24, "#e4e3c3", True, serif=True)
    for x in [8, 42, 92, 1215, 1258]:
        sprig(c, x, 739, 1.18, 0.35 if x > 500 else -0.45, DEEP)


def lattice(c, x, y, w, h):
    rect(c, x, y, w, h, DEEP)
    c.save()
    c.rectangle(x, y, w, h)
    c.clip()
    for i in range(-int(h) - 30, int(w) + int(h), 20):
        line(c, [(x + i, y), (x + i + h, y + h)], "#d5ba86", 2)
        line(c, [(x + i, y), (x + i - h, y + h)], "#d5ba86", 2)
    c.restore()


def lantern(c, x, y, s):
    c.save()
    c.translate(x, y)
    c.scale(s, s)
    line(c, [(0, -21), (0, -4)], BROWN, 2)
    cut(
        c,
        [
            (-12, -4),
            (-20, 6),
            (-22, 27),
            (-15, 41),
            (-8, 45),
            (10, 45),
            (19, 36),
            (22, 15),
            (17, 2),
            (10, -4),
        ],
        RED,
        3,
    )
    for dx in [-10, 0, 10]:
        line(c, [(dx * 0.6, -1), (dx, 12), (dx, 31), (dx * 0.6, 42)], "#ebaa79", 1.6)
    rect(c, -9, -5, 18, 5, GOLD)
    rect(c, -9, 43, 18, 5, GOLD)
    line(c, [(0, 48), (0, 62)], RED, 3)
    c.restore()


def shop(c):
    rect(c, 0, 0, W, H, "#f4e4c5")
    hills(c, 375, "#d0c6a7", 0)
    skyline(c, -5, 1290, 530, 82, True)
    # Layered shophouse façade with patterned windows and a recessed arcade.
    cut(
        c,
        [
            (480, 524),
            (480, 158),
            (523, 157),
            (523, 126),
            (1108, 126),
            (1108, 151),
            (1168, 151),
            (1168, 527),
        ],
        "#c8a783",
        5,
    )
    rect(c, 502, 151, 634, 28, "#a88667", 2)
    rect(c, 492, 145, 659, 10, IVORY, 2)
    for x in [543, 687, 831, 975]:
        rect(c, x, 190, 116, 86, "#ead7af", 2)
        lattice(c, x + 6, 196, 104, 73)
    rect(c, 524, 318, 602, 207, "#547474", 3)
    for x in [543, 706, 870, 1040]:
        rect(c, x, 356, 65, 143, "#718d7d", 1)
        rect(c, x + 6, 362, 53, 77, "#b1baa0")
    for x in [502, 1137]:
        rect(c, x, 303, 22, 220, "#e2cda7", 2)
        rect(c, x, 489, 22, 34, BROWN)
    rect(c, 488, 274, 683, 68, DEEP, 4)
    rect(c, 497, 281, 665, 53, RED, 1)
    line(c, [(510, 287), (1147, 287)], "#edbd85", 1)
    line(c, [(510, 328), (1147, 328)], "#edbd85", 1)
    txt(c, 828, 322, "世 界 豆 漿 大 王", 37, CREAM, True, "center")
    for i in range(17):
        x = 505 + i * 38
        col = "#d4795d" if i % 2 else "#f2ddab"
        cut(c, [(x, 343), (x + 38, 343), (x + 26, 372), (x - 12, 372)], col, 1)
        cut(
            c,
            [
                (x - 12, 372),
                (x + 26, 372),
                (x + 26, 382),
                (x + 18, 388),
                (x - 5, 388),
                (x - 12, 383),
            ],
            col,
            1,
        )
    lantern(c, 548, 392, 0.81)
    lantern(c, 1093, 392, 0.81)
    rect(c, 701, 468, 225, 13, BROWN, 3)
    rect(c, 709, 481, 210, 45, "#b65e47", 2)
    for i in range(3):
        rect(c, 734, 455 - 11 * i, 64, 10, "#c29b61", 2)
        line(c, [(738, 459 - i * 11), (794, 459 - i * 11)], "#e8c98e", 1)
    for x in [822, 850, 878]:
        cut(c, [(x - 10, 459), (x + 10, 459), (x + 6, 468), (x - 5, 468)], CREAM, 2)
    cut(
        c,
        [(-10, 536), (381, 519), (781, 534), (1290, 524), (1290, 720), (-10, 720)],
        "#d8c5a1",
        2,
    )
    cut(c, [(-10, 570), (1290, 552), (1290, 670), (-10, 694)], "#809185", 2)
    for x in range(-31, 1320, 104):
        cut(
            c,
            [
                (x, 628 - x * 0.013),
                (x + 56, 627 - x * 0.013),
                (x + 52, 631 - x * 0.013),
                (x - 4, 632 - x * 0.013),
            ],
            IVORY,
            0,
        )
    caption(c, "YONGHE  /  NEW TAIPEI", "永和，到站", "永和路二段・橋頭的豆漿香")
    flower(c, 1208, 178, 43, RED, CREAM)
    flower(c, 1248, 215, 24, BROWN, GOLD)
    for x in [20, 48, 1228, 1266]:
        sprig(c, x, 741, 1.3, -0.4 if x < 70 else 0.25, DEEP)


def taxi(c, x, y, scale, fold=1, travel=0):
    """One continuous fan of printed facets; a square becomes roof, bonnet and rear."""
    c.save()
    c.translate(x, y)
    c.scale(scale, scale)
    # List corresponding vertices around the flat sheet and the final car.
    flat = [
        (-77, -50),
        (-37, -91),
        (0, -128),
        (40, -88),
        (79, -49),
        (53, -23),
        (26, 3),
        (0, 29),
        (-28, 2),
        (-51, -23),
    ]
    car = [
        (-113, -39),
        (-104, -54),
        (-61, -65),
        (-35, -99),
        (30, -101),
        (67, -66),
        (99, -59),
        (109, -40),
        (97, -21),
        (-101, -21),
    ]
    shifts = [0, 0.03, 0.06, 0.12, 0.15, 0.11, 0.06, 0.02, 0, 0]
    polys = []
    for a, b, delay in zip(flat, car, shifts):
        u = ease(delay, 0.83 + delay, fold)
        polys.append(
            (interp(a[0], b[0], u), interp(a[1], b[1], u) - math.sin(math.pi * u) * 14)
        )
    hub = (interp(0, 11, fold), interp(-49, -60, fold))
    cut(c, polys, "#c38a37", 4)
    for i, col in enumerate(
        [
            "#e4ac45",
            "#f0bd54",
            "#f8cf72",
            "#e7a941",
            "#f6cb65",
            "#e5a740",
            "#efb94f",
            "#d79532",
            "#eeb449",
            "#f7c659",
        ]
    ):
        cut(c, [hub, polys[i], polys[(i + 1) % len(polys)]], col, 0)
    for i in [0, 2, 4, 7, 9]:
        line(c, [polys[i], hub], "#ac783c", 1.1, 0.72, [5, 3] if fold < 0.6 else None)
    # The bonnet and side tab turn through an edge-on pose, revealing the unprinted verso.
    if 0.03 < fold < 0.96:
        for anchor, outer, delay in [
            (polys[2], polys[0], 0.04),
            (polys[5], polys[7], 0.19),
        ]:
            q = ease(delay, 0.95, fold)
            lift = math.sin(q * math.pi)
            tip = (
                interp(hub[0], outer[0], 0.47) + 10 * lift,
                interp(hub[1], outer[1], 0.47) - 40 * lift,
            )
            cut(c, [anchor, hub, tip], "#fbe2a0" if q < 0.53 else "#ddb052", 1.5 * lift)
            line(c, [anchor, tip], CREAM, 1, 0.75 * lift)
    k = ease(0.44, 0.94, fold)
    if k > 0:
        c.save()
        c.translate(0, -64)
        c.scale(1, k)
        c.translate(0, 64)
        cut(c, [(-54, -65), (-32, -92), (-2, -94), (-3, -66)], DEEP, 1)
        cut(c, [(4, -94), (26, -94), (56, -66), (4, -66)], "#467778", 1)
        line(c, [(-38, -69), (-24, -88)], "#96b5a7", 1.6)
        line(c, [(22, -88), (37, -72)], "#a9c3ae", 2)
        rect(c, -7, -108, 35, 10, CREAM, 1)
        txt(c, 10, -100, "TAXI", 8, INK, True, "center", False)
        c.restore()
    for xx in [-71, 65]:
        # Wheel tabs hinge down from behind the body.
        a = ease(0.52, 1, fold)
        if a:
            c.save()
            c.translate(xx, -31)
            c.scale(1, a)
            c.translate(0, 13)
            pts = [
                (17 * math.cos(i * math.tau / 12), 17 * math.sin(i * math.tau / 12))
                for i in range(12)
            ]
            cut(c, pts, INK, 2)
            disk(c, 0, 0, 9, "#d8c9a6")
            disk(c, 0, 0, 4, JADE)
            c.rotate(travel / 17)
            line(c, [(4, 0), (7, 0)], BROWN, 1.8)
            c.restore()
    if k > 0.02:
        c.save()
        c.translate(0, -42)
        c.scale(k, k)
        flower(c, -6, 0, 11, RED, CREAM)
        rect(c, -110, -4, 11, 5, CREAM)
        rect(c, 94, -4, 9, 5, RED)
        line(c, [(18, -7), (29, -7)], INK, 2)
        c.restore()
    c.restore()


def swallow(c, x, y, size, turn):
    # Window-paper swallow: the wing and forked tail are cut from one red sheet.
    c.save()
    c.translate(x, y)
    c.scale(size, size)
    c.rotate(turn)
    edge = [
        (-55, 13),
        (-25, 3),
        (-29, -10),
        (-42, -31),
        (-20, -23),
        (1, -8),
        (14, -9),
        (23, -15),
        (31, -13),
        (40, -11),
        (29, -7),
        (22, -1),
        (7, 5),
        (-9, 9),
        (-28, 27),
        (-22, 13),
    ]
    cut(c, edge, RED, 2)
    line(c, [(-31, -23), (-14, -14), (-4, -6)], "#f1bb85", 2)
    line(c, [(-33, 12), (-15, 5), (-4, 4)], "#f1bb85", 1.8)
    disk(c, 25, -11, 1.35, CREAM)
    c.restore()


def wing_bird(c, x, y, s, a):
    c.save()
    c.translate(x, y)
    c.scale(s, s)
    cut(c, [(-33, -8), (0, 0), (-18, -13 - a * 8)], CREAM, 1.5)
    cut(c, [(0, 0), (28, -13 - a * 5), (12, -12), (4, -8)], IVORY, 1)
    c.restore()


def printed(c, s):
    c.save()
    c.scale(1 / 1.5, 1 / 1.5)
    c.set_source_surface(s, 0, 0)
    c.paint()
    c.restore()


def sky_paper(c):
    rect(c, 0, 0, W, H, "#275b5b")
    # Paper-cut cloud curls on an indigo sky; the aeroplane carries the cream map stock.
    for i, (x, y, s) in enumerate(
        [
            (35, 51, 1.3),
            (300, 59, 0.6),
            (132, 385, 0.78),
            (573, 124, 0.68),
            (1114, 130, 1.05),
            (1200, 392, 0.72),
            (867, 73, 0.5),
        ]
    ):
        cloud(c, x, y, s, "#608b81" if i % 2 else "#8fae97")
    hills(c, 625, "#618b7c", 1)
    hills(c, 661, "#376e67", 2)
    for x in [16, 97, 1155, 1241]:
        sprig(c, x, 748, 1.4, 0.4 if x > 600 else -0.4, "#173e42")
    flower(c, 108, 637, 33, "#b97860", GOLD)
    flower(c, 1206, 618, 23, "#b97860", GOLD)
    swallow(c, 243, 594, 1.06, -0.29)
    swallow(c, 182, 552, 0.67, -0.16)
    txt(c, 72, 178, "紙上歸途", 69, CREAM, True)
    txt(c, 77, 217, "台北 101　經中正橋　到永和", 22, "#e4dcad")
    line(c, [(76, 239), (184, 239)], "#d6aa74", 2)
    txt(c, 76, 271, "A PAPER JOURNEY", 15, "#ceb997", True, serif=False)


def affine_triangle(c, src, dst, texture, tint, alpha):
    def basis(p):
        (a, b), (d, e), (f, g) = p
        return cairo.Matrix(d - a, e - b, f - a, g - b, a, b)

    inv = basis(src)
    inv.invert()
    matrix = inv.multiply(basis(dst))
    c.save()
    polygon(c, dst)
    c.clip()
    c.transform(matrix)
    printed(c, texture)
    c.restore()
    if alpha:
        polygon(c, dst)
        color(c, tint, alpha)
        c.fill()


EDGE = [
    (0, 0),
    (640, 0),
    (1280, 0),
    (1280, 360),
    (1280, 720),
    (640, 720),
    (0, 720),
    (0, 360),
]
PLANE = [
    (-160, 24),
    (90, -73),
    (55, -18),
    (18, 3),
    (59, 49),
    (9, 29),
    (-25, 29),
    (-78, 28),
]


def flight(c, t, atlas):
    unfolded = ease(2.35, 5.35, t)
    x = interp(1192, 645, ease(-0.45, 2.7, t))
    y = interp(101, 348, ease(-0.1, 2.65, t)) - 48 * math.sin(t * 1.65) * (1 - unfolded)
    angle = interp(-0.32, 0.06, ease(0.2, 2.4, t)) * (1 - unfolded)

    def posed(p):
        px, py = p
        return x + (px * math.cos(angle) - py * math.sin(angle)) * 1.4, y + (
            px * math.sin(angle) + py * math.cos(angle)
        ) * 1.4

    def mapped(uv, xy):
        a, b = posed(xy)
        return interp(a, uv[0], unfolded), interp(b, uv[1], unfolded)

    out = [mapped(uv, xy) for uv, xy in zip(EDGE, PLANE)]
    center = mapped((640, 360), (-12, 10))
    if unfolded < 0.91:
        for j in [1, 2, 3]:
            c.save()
            c.translate(x, y)
            c.rotate(angle)
            line(
                c,
                [
                    (135 + j * 15, 8 + j * 9),
                    (178 + j * 23, -2 + j * 6),
                    (195 + j * 24, -14 + j * 5),
                ],
                "#a9c2a7",
                2,
                (1 - unfolded) * 0.70,
            )
            c.restore()
    c.save()
    c.translate(6 * (1 - unfolded), 15 * (1 - unfolded))
    polygon(c, out)
    color(c, "#123636", 0.42)
    c.fill()
    c.restore()
    for i in [6, 7, 0, 1, 5, 4, 3, 2]:
        j = (i + 1) % 8
        tri = [center, out[i], out[j]]
        src = [(640, 360), EDGE[i], EDGE[j]]
        area = abs(
            (tri[1][0] - tri[0][0]) * (tri[2][1] - tri[0][1])
            - (tri[1][1] - tri[0][1]) * (tri[2][0] - tri[0][0])
        )
        if area < 0.1:
            continue
        affine_triangle(
            c,
            src,
            tri,
            atlas,
            "#234d50" if i % 3 else "#ffedc5",
            (1 - unfolded) * [0.42, 0.09, 0.24, 0.45, 0.14, 0.3, 0.6, 0.23][i],
        )
        line(c, [out[i], center], "#b6a98d", 0.8, 0.7 * (1 - unfolded))
    if unfolded < 0.95:
        # A red plum cut on the wing is also printed in the unfolded map's margin.
        ax, ay = mapped((1222, 690), (37, -34))
        flower(c, ax, ay, interp(11, 13, unfolded), RED, GOLD)


def map_fold_to_street(c, atlas, u):
    # The printed aeroplane sheet bends twice and settles along the town's front edge.
    # All three map panels keep their own original texture coordinates throughout.
    for j in range(3):
        a, b = j / 3, (j + 1) / 3
        src = [(W * a, 0), (W * b, 0), (W * b, H), (W * a, H)]

        def verge(k, front):
            y = (663 if front == 0 else 723) + 12 * math.cos(k * math.pi * 3)
            return (W * k, y)

        dst = []
        for (x, y), (k, front) in zip(src, [(a, 0), (b, 0), (b, 1), (a, 1)]):
            X, Y = verge(k, front)
            dst.append(
                (
                    interp(x, X, u),
                    interp(y, Y, u)
                    - 20 * math.sin(math.pi * u) * math.sin(k * math.pi * 3 + 0.4),
                )
            )
        for ii in [(0, 1, 2), (0, 2, 3)]:
            affine_triangle(
                c,
                [src[n] for n in ii],
                [dst[n] for n in ii],
                atlas,
                "#ab9067",
                u * (0.12 if j % 2 else 0.19),
            )
        line(c, [dst[0], dst[1]], CREAM, 1.4, u)


def draw_route(c, u):
    i, (x, y) = along(u)
    track = TRACK[: i + 1] + [(x, y)]
    if len(track) > 1:
        line(c, track, CREAM, 8)
        line(c, track, RED, 4.2)
    disk(c, x, y, 10, CREAM)
    disk(c, x, y, 6, RED)


def map_shot(c, atlas, u):
    printed(c, atlas)
    draw_route(c, u)


def grain(c, stock):
    c.save()
    pattern = cairo.SurfacePattern(stock)
    pattern.set_extend(cairo.EXTEND_REPEAT)
    pattern.set_matrix(cairo.Matrix(xx=1.65, yy=1.65))
    c.set_operator(cairo.OPERATOR_MULTIPLY)
    c.set_source(pattern)
    c.paint_with_alpha(0.22)
    c.restore()


def film_frame(c, t, plates, stock):
    # Fixed edits take us from the same sheet to the three paper theatres.
    if t < 5.8:
        printed(c, plates["sky"])
        flight(c, t, plates["map"])
    elif t < 11.4:
        k = ease(6.65, 9.30, t)
        travel = 285 * ease(9.25, 11.75, t)
        c.save()
        z = 1 + 0.032 * ease(5.8, 11.4, t)
        c.translate(850 * (1 - z) + travel * 0.14, 500 * (1 - z))
        c.scale(z, z)
        printed(c, plates["city"])
        taxi(c, 695 - travel, 608, 1.19, k, travel)
        map_fold_to_street(c, plates["map"], ease(5.8, 6.85, t))
        c.restore()
    elif t < 18.3:
        map_shot(c, plates["map"], 0.878 * ease(11.35, 18.3, t))
    elif t < 24.1:
        c.save()
        z = 1 + 0.028 * ease(18.3, 24.1, t)
        c.translate(620 * (1 - z), 402 * (1 - z))
        c.scale(z, z)
        printed(c, plates["bridge"])
        d = (t - 18.3) / 5.8
        x = 1107 - 1030 * d
        taxi(c, x, 478 + x * 0.0123, 0.70, 1, 1030 * d)
        for i in range(3):
            wing_bird(
                c,
                668 + 85 * i - (t - 18.3) * 18,
                157 + 19 * i + 5 * math.sin(t + i),
                0.52 + 0.12 * i,
                math.sin(t * 2 + i),
            )
        c.restore()
    elif t < 29.6:
        printed(c, plates["shop"])
        progress = ease(23.2, 28.3, t)
        taxi(c, interp(1330, 790, progress), 597, 1.0, 1, 540 * progress)
        for i in range(3):
            p = (t * 0.48 + i / 3) % 1
            x = 759 + 8 * math.sin(p * 7 + i)
            y = 436 - 36 * p
            line(
                c,
                [(x - 2, y), (x + 3, y - 5), (x + 4, y - 10), (x + 1, y - 15)],
                CREAM,
                2.2,
                math.sin(p * math.pi) * 0.8,
            )
    else:
        map_shot(c, plates["map"], 1)
        flower(c, TRACK[-1][0], TRACK[-1][1], 12 + 3 * ease(29.6, 31.6, t), RED, GOLD)
    grain(c, stock)


def main():
    parse = argparse.ArgumentParser()
    parse.add_argument("--width", type=int, default=1280, choices=[1280, 1920])
    parse.add_argument("--output", type=Path, default=ROOT / "taipei-yonghe.mp4")
    parse.add_argument("--stills", type=Path)
    a = parse.parse_args()
    plates = {
        name: plate(fn)
        for name, fn in [
            ("sky", sky_paper),
            ("map", map_print),
            ("city", city),
            ("bridge", bridge),
            ("shop", shop),
        ]
    }
    stock = cairo.ImageSurface.create_from_png(str(ROOT / "data/paper.png"))
    w = a.width
    h = w * 9 // 16
    surf = cairo.ImageSurface(cairo.FORMAT_RGB24, w, h)
    c = cairo.Context(surf)
    c.scale(w / W, h / H)

    def frame(t):
        c.save()
        film_frame(c, t, plates, stock)
        c.restore()
        surf.flush()

    if a.stills:
        a.stills.mkdir(parents=True, exist_ok=True)
        for t in [0.9, 3.8, 5.6, 6.2, 7.7, 9.6, 15.9, 20.5, 28.2, 31.8]:
            frame(t)
            surf.write_to_png(str(a.stills / f"{t:04.1f}.png"))
        return
    cmd = [
        "ffmpeg",
        "-v",
        "error",
        "-y",
        "-f",
        "rawvideo",
        "-pixel_format",
        "bgr0",
        "-video_size",
        f"{w}x{h}",
        "-framerate",
        str(FPS),
        "-i",
        "-",
        "-i",
        str(ROOT / "score.m4a"),
        "-c:v",
        "libx264",
        "-threads",
        "3",
        "-preset",
        "fast",
        "-crf",
        "22",
        "-maxrate",
        "4200k" if w == 1920 else "2600k",
        "-bufsize",
        "6M",
        "-g",
        "60",
        "-pix_fmt",
        "yuv420p",
        "-vf",
        "scale=out_color_matrix=bt709",
        "-color_primaries",
        "bt709",
        "-color_trc",
        "bt709",
        "-colorspace",
        "bt709",
        "-c:a",
        "copy",
        "-movflags",
        "+faststart",
        str(a.output),
    ]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    try:
        for idx in range(FPS * SECONDS):
            frame(idx / FPS)
            proc.stdin.write(surf.get_data())
    finally:
        proc.stdin.close()
        if proc.wait():
            raise RuntimeError("Video encoder failed")


if __name__ == "__main__":
    main()
