"""Hinged card nets and a continuous paper-theatre street, in 3D model units."""

import math
import random

import numpy as np
from prints import CREAM, GOLD, JADE, RED


def V(x, y, z):
    return np.array([x, y, z], dtype=float)


def unit(v):
    return v / np.linalg.norm(v)


def smooth(a, b, t):
    u = max(0, min(1, (t - a) / (b - a)))
    return u * u * (3 - 2 * u)


def along_axis(points, anchor, direction, angle):
    axis = unit(direction)
    p = np.asarray(points) - anchor
    return (
        anchor
        + p * math.cos(angle)
        + np.cross(axis, p) * math.sin(angle)
        + np.outer(p @ axis, axis) * (1 - math.cos(angle))
    )


class Mesh:
    def __init__(self, stock):
        self.stock = stock
        self.rows = []

    def face(self, p, key, uv=None, back=None, up=None):
        pts = np.asarray(p)
        n = unit(np.cross(pts[1] - pts[0], pts[2] - pts[0]))
        if up is not None and np.dot(n, up) < 0:
            n = -n
        tex = self.stock[key]
        rev = self.stock[back] if back else tex
        if uv is None:
            uv = [(0, 0), (1, 0), (1, 1), (0, 1)]
        for i in range(1, len(pts) - 1):
            for j in [0, i, i + 1]:
                self.rows.append((*pts[j], *n, *uv[j], tex, rev))

    def box(self, x, y, z, w, h, d, col, front=None, side=None, top=None):
        a, b = x - w / 2, x + w / 2
        c, e = z - d / 2, z + d / 2
        v = y + h
        self.face([(a, v, e), (b, v, e), (b, y, e), (a, y, e)], front or col)
        self.face([(b, v, e), (b, v, c), (b, y, c), (b, y, e)], side or col)
        self.face([(b, v, c), (a, v, c), (a, y, c), (b, y, c)], col)
        self.face([(a, v, c), (a, v, e), (a, y, e), (a, y, c)], side or col)
        self.face([(a, v, c), (b, v, c), (b, v, e), (a, v, e)], top or col)
        self.face([(a, y, e), (b, y, e), (b, y, c), (a, y, c)], col)

    def beam(self, a, b, w, d, col):
        a, b = np.array(a), np.array(b)
        axis = unit(b - a)
        ref = V(0, 0, 1) if abs(axis[2]) < 0.92 else V(1, 0, 0)
        u = unit(np.cross(axis, ref)) * w / 2
        v = unit(np.cross(axis, u)) * d / 2
        aa = [a + u + v, a - u + v, a - u - v, a + u - v]
        bb = [b + u + v, b - u + v, b - u - v, b + u - v]
        for j in range(4):
            k = (j + 1) % 4
            self.face([aa[j], aa[k], bb[k], bb[j]], col)
        self.face(aa, col)
        self.face(bb, col)

    def upright(self, x, y, z, w, h, yaw, tex):
        u = V(math.cos(yaw), 0, math.sin(yaw)) * w / 2
        ctr = V(x, y, z)
        v = V(0, h, 0)
        self.face([ctr - u + v, ctr + u + v, ctr + u, ctr - u], tex)

    def data(self):
        return np.asarray(self.rows, dtype="f4")


def taxi(m, x, y, z, t, rear_glass="glass"):
    # Roof is the root of the flat net. Both complete printed sides fold about its long edges.
    ang = math.pi / 2 * smooth(1.3, 4.25, t)
    rise = max(0.036, 1.29 * math.sin(ang) + 0.018)
    O = V(x, y + rise, z)
    half = 0.70
    front = 0.58
    rear = -0.67
    vx = V(1, 0, 0)
    vz = V(0, 0, 1)

    def strip(a, b, tex):
        p = [a - vz * half, b - vz * half, b + vz * half, a + vz * half]
        m.face(p, tex, up=V(0, 1, 0), back=CREAM)

    strip(O + vx * rear, O + vx * front, "roof")
    for side in [-1, 1]:
        down = V(0, -math.sin(ang), side * math.cos(ang))
        root = O + vz * side * half
        left, right = -1.72, 1.88
        if side < 0:
            left, right = right, left
        aa, bb = root + vx * left, root + vx * right
        m.face(
            [aa, bb, bb + down * 1.29, aa + down * 1.29],
            "sideR" if side == 1 else "sideL",
        )
    # A serial accordion. Absolute panel inclinations define relative angles at the shared hinges.
    for side, start, reach, bonnet in [(1, front, 0.58, 0.72), (-1, rear, 0.49, 0.56)]:
        slope = math.atan2(0.565, reach)
        glassLen = math.hypot(0.565, reach)
        g = slope * smooth(3.35, 5.05, t)
        h = g - slope * smooth(4.25, 5.70, t)
        face = h + math.pi / 2 * smooth(4.95, 6.40, t)
        p = O + start * vx
        for length, a, tex in [
            (glassLen, g, "glass" if side == 1 else rear_glass),
            (bonnet, h, "hood" if side == 1 else "trunk"),
            (0.455, face, "bumper" if side == 1 else "tail"),
        ]:
            q = p + V(side * math.cos(a) * length, -math.sin(a) * length, 0)
            # Front and rear bumper print reads horizontally across the vehicle.
            if tex in ("bumper", "tail"):
                m.face(
                    [p + half * vz, p - half * vz, q - half * vz, q + half * vz], tex
                )
            else:
                strip(p, q, tex)
            p = q
        # Closing glue tab. It is connected to the bumper even when the net is completely flat.
        a = face + math.pi / 2 * smooth(5.8, 6.65, t)
        d = V(side * math.cos(a), -math.sin(a), 0)
        m.face(
            [
                p - 0.55 * vz,
                p + 0.55 * vz,
                p + 0.43 * vz + 0.22 * d,
                p - 0.43 * vz + 0.22 * d,
            ],
            "#d8aa61",
        )
    # Printed taxi top sign is a tent made of two scored strips.
    a = smooth(6.22, 7.03, t) * math.radians(67)
    p = O + V(-0.19, 0.014, 0.10)
    q = p + V(0, math.sin(a) * 0.18, -math.cos(a) * 0.18)
    rr = q + V(0, -math.sin(a) * 0.18, -math.cos(a) * 0.18)
    for a, b in [(p, q), (q, rr)]:
        m.face([b, b + 0.43 * vx, a + 0.43 * vx, a], "cab")


STEP = 3.75
N = 12
START = 2.0


def height(x):
    # Shallow folded ramps and an open, elevated bridge.
    return 0.18 + 1.15 * (smooth(17, 23, x) - smooth(31, 37, x))


def car_x(t):
    a, b = 9.8, 30.4
    acc, dec = 1.8, 2.8
    v = 43 / (b - a - 0.5 * (acc + dec))
    d = max(0, min(b - a, t - a))
    if d < acc:
        return 0.5 * v * d * d / acc
    if d > b - a - dec:
        return 43 - 0.5 * v * (b - a - d) ** 2 / dec
    return v * (d - 0.5 * acc)


def arrival(i):
    if i == 0:
        return 9.55
    target = START + i * STEP - 1.88
    lo, hi = 9.8, 30.4
    for _ in range(28):
        mid = (lo + hi) / 2
        if car_x(mid) < target:
            lo = mid
        else:
            hi = mid
    return hi - 0.32


TIMES = [arrival(i) for i in range(N)]


def tile_y(x):
    i = max(0, min(N - 1, math.floor((x - START) / STEP)))
    a = START + i * STEP
    return height(a) + (height(a + STEP) - height(a)) * (x - a) / STEP


def tree(m, x, z, h, n):
    for a in [0.31 + n * 0.3, 0.31 + n * 0.3 + math.pi / 2]:
        m.upright(x, 0.02, z, h * 0.81, h, a, "tree" + str(n % 4))


def frustum(m, x, y, z, bot, top, h, tex):
    def corners(w, yy):
        return [
            V(x - w, yy, z + w),
            V(x + w, yy, z + w),
            V(x + w, yy, z - w),
            V(x - w, yy, z - w),
        ]

    low, high = corners(bot / 2, y), corners(top / 2, y + h)
    for j in range(4):
        k = (j + 1) % 4
        m.face([high[j], high[k], low[k], low[j]], tex)
    m.face(high, "#91aa90")


def pillar(m, x, y, z, r, h, col):
    for k in range(10):
        a = k * math.tau / 10
        b = (k + 1) * math.tau / 10
        u = V(r * math.cos(a), 0, r * math.sin(a))
        v = V(r * math.cos(b), 0, r * math.sin(b))
        o = V(x, y, z)
        m.face([o + u, o + v, o + v + V(0, h, 0), o + u + V(0, h, 0)], col)
        m.face(
            [o + V(0, h, 0), o + u + V(0, h, 0), o + v + V(0, h, 0)],
            col,
            [(0.5, 0.5), (0, 0), (1, 0)],
        )


def tower(m):
    x, z = -1.3, -5.8
    m.box(x, 0, z, 4.6, 0.32, 3.8, "#b9b397")
    frustum(m, x, 0.32, z, 2.8, 1.68, 2.35, "101glass")
    for j in range(8):
        w = 2.40 - 0.046 * j
        y = 2.67 + j * 0.90
        frustum(m, x, y, z, w * 0.77, w, 0.83, "101glass")
        m.box(x, y + 0.83, z, w + 0.08, 0.048, w + 0.08, CREAM)
        m.box(x, y + 0.878, z, w, 0.029, w, JADE)
    frustum(m, x, 9.87, z, 0.99, 0.70, 0.72, "101glass")
    frustum(m, x, 10.59, z, 0.45, 0.15, 0.82, "#839c87")
    pillar(m, x, 11.4, z, 0.043, 0.6, "#8e8869")


def house(m, x, z, w, h, d, n):
    c = ["#c7a183", "#dbc49d", "#a8baa6", "#c7a193", "#c9c5a7"][n % 5]
    face = "shop" + str(n % 4) if z > -10 else "fac" + str(n % 5)
    m.box(
        x, 0.01, z, w, h, d, c, face, "brick" if z > -10 else "fac" + str((n + 2) % 5)
    )
    m.box(x, h, z, w + 0.12, 0.13, d + 0.13, CREAM)
    m.box(x, h + 0.13, z, w - 0.21, 0.08, d - 0.22, "#99a290")
    m.box(x + 0.12 * w, h + 0.21, z - 0.12 * d, 0.82, 0.45, 0.88, c)
    pillar(m, x + 0.12 * w, h + 0.66, z - 0.12 * d, 0.38, 0.66, "#a1a99d")
    if z > -9:
        m.box(x, 1.0, z + d / 2 + 0.18, w * 0.93, 0.16, 0.67, RED if n % 2 else JADE)
        m.box(
            x,
            1.18,
            z + d / 2 + 0.06,
            w * 0.76,
            0.39,
            0.12,
            c,
            "tea" if n % 2 else "bakery",
        )


def restaurant(m):
    x, z = 42.3, -4.95
    m.box(x, 0, z, 6, 3.9, 3.3, "#ddbd91", "shop1", "brick")
    m.box(x, 3.92, z, 6.27, 0.19, 3.5, CREAM)
    m.box(x, 4.1, z, 5.95, 0.1, 3.19, "#adad91")
    for dx in [-1.8, 0, 1.8]:
        m.box(x + dx, 2.7, z + 1.69, 1.34, 0.79, 0.075, CREAM, "lattice")
    m.box(x, 1.76, z + 1.75, 6.12, 0.85, 0.23, DEEP, "store")
    for dx in [-2.7, 2.72]:
        m.box(x + dx, 0, z + 2.4, 0.16, 1.54, 0.16, CREAM)
        pillar(m, x + dx * 0.86, 0.90, z + 2.27, 0.18, 0.37, RED)
        pillar(m, x + dx * 0.86, 0.83, z + 2.27, 0.07, 0.07, GOLD)
    m.box(x, 0.64, z + 2.30, 2.55, 0.12, 0.64, "#ae7756")
    m.box(x, 0.0, z + 2.30, 2.35, 0.64, 0.57, RED)
    for j in range(3):
        pillar(m, x - 0.5, 0.76 + j * 0.12, z + 2.30, 0.26, 0.11, "#caa16b")


DEEP = "#345e57"


def scenery(m):
    r = random.Random(101)
    for x in range(-38, 92, 5):
        for z in range(-83, 44, 5):
            m.face(
                [
                    (x, -0.08, z),
                    (x + 5, -0.08, z),
                    (x + 5, -0.08, z + 5),
                    (x, -0.08, z + 5),
                ],
                "#e4dab9",
            )

    # Layered cut-paper riverbanks. A gap under the bridge reveals the water below.
    def bank(z, side):
        return (
            27.2
            + 0.035 * max(0, -z - 8) ** 1.88
            + side * 4.55
            + 0.64 * math.sin(z * 0.13)
            + 0.49 * math.sin(z * 0.33)
        )

    for k in range(-80, 49):
        a, b = k, k + 1
        m.face(
            [
                (bank(a, -1), -0.045, a),
                (bank(a, 1), -0.045, a),
                (bank(b, 1), -0.045, b),
                (bank(b, -1), -0.045, b),
            ],
            "#3e9697",
        )
        for side in [-1, 1]:
            for offset, w, y, col in [
                (0.18, 0.22, -0.034, CREAM),
                (0.42, 0.4, -0.02, "#a1b89a"),
                (0.82, 0.45, -0.015, "#c6ceaa"),
            ]:
                m.face(
                    [
                        (bank(a, side) + side * offset, y, a),
                        (bank(a, side) + side * (offset + w), y, a),
                        (bank(b, side) + side * (offset + w), y, b),
                        (bank(b, side) + side * offset, y, b),
                    ],
                    col,
                )
    for i in range(360):
        z = r.uniform(-35, 30)
        x = r.uniform(bank(z, -1) + 0.27, bank(z, 1) - 0.27)
        m.box(
            x,
            -0.040,
            z,
            r.uniform(0.12, 0.9),
            0.007,
            r.uniform(0.018, 0.065),
            r.choice(["#cbdbbe", "#8bbdb3", "#639e9d"]),
        )
    # The initial assembly apron is the only printed road already on the sheet.
    m.box(-2, -0.09, 0, 8, 0.31, 4.36, "#c8bea3", top="pavement")
    # Individual sidewalk slabs, gutters and printed planting strips flank the fold-out.
    for start, end in [(-22, 20.8), (33.8, 66)]:
        for sign in [-1, 1]:
            for x in np.arange(start, end - 1.55, 1.6):
                for j in range(2):
                    m.box(
                        x,
                        -0.08,
                        sign * (2.68 + 1.0 * j),
                        1.585,
                        0.105,
                        0.985,
                        r.choice(["#dbd1b2", "#d4caad", "#e0d6ba"]),
                    )
            m.box(
                (start + end) / 2, -0.08, sign * 4.8, end - start, 0.09, 1.1, "#afb89b"
            )
    for x in list(np.arange(-20, 20, 3.85)) + list(np.arange(35, 66, 3.95)):
        if any(abs(x - centre) < 3.35 for centre in [-1.3, 5.5, 10, 15.5, 36.9, 42.3]):
            continue
        house(
            m,
            x,
            -6.4 - r.random(),
            r.uniform(2.9, 3.5),
            r.uniform(2.4, 4.2),
            r.uniform(2.6, 3.4),
            r.randrange(5),
        )
    for z in [-12.6, -19.8]:
        for x in np.arange(-25, 69, 4.25):
            if 18 < x < 34:
                continue
            house(
                m,
                x + r.random(),
                z,
                3.15 + r.random() * 0.8,
                r.uniform(3.8, 7.4),
                3.4,
                r.randrange(5),
            )
    for i in range(105):
        x, z = (
            r.uniform(-21, 65),
            r.choice([r.uniform(-20, -8), r.uniform(-3.65, -2.72), r.uniform(6.7, 15)]),
        )
        if 20 < x < 34 or abs(x - 42) < 3.9 and z < 0:
            continue
        tree(m, x, z, r.uniform(1.0, 2.35), r.randrange(4))
    for i in range(86):
        z = r.uniform(-29, 21)
        s = r.choice([-1, 1])
        if abs(z) < 3:
            continue
        tree(
            m,
            bank(z, s) + s * r.uniform(0.7, 2.4),
            z,
            r.uniform(0.58, 1.7),
            r.randrange(4),
        )
    for x in [-9, 6, 13, 38, 47, 53]:
        m.box(x, 0.0, -2.34, 0.10, 2.65, 0.10, "#728b7d")
        m.beam([x, 2.65, -2.34], [x + 0.27, 2.83, -1.94], 0.08, 0.08, "#728b7d")
        m.box(x + 0.27, 2.79, -1.94, 0.44, 0.10, 0.19, CREAM)
    # The flown arch faces and their vertical hangers attach to these foundation beams.
    for z in [-2.37, 2.37]:
        for j in range(12):
            a = 21.45 + j * 0.975
            m.beam([a, 1.13, z], [a + 0.975, 1.13, z], 0.16, 0.19, "bone")
    for x in [21.9, 26.4, 31.9]:
        for z in [-1.56, 1.56]:
            pillar(m, x, -0.07, z, 0.30, 1.23, "#acb09a")
        m.box(x, 1.12, 0, 0.66, 0.19, 4.65, "#bbbaa5")
    m.box(22.8, 1.55, -2.48, 1.7, 0.45, 0.11, "#989879", "bridge")
    for x in [-8, 4, 12, 17, 36, 45, 52]:
        for k in range(3):
            tree(
                m,
                x + k * 0.6,
                4.75 + 0.22 * (k % 2),
                0.58 + 0.12 * (k % 2),
                1 if k == 1 else 2,
            )
    for x in [-5.6, 5.7, 12.7, 16.2, 37.7, 46.7]:
        for j in range(2):
            m.upright(
                x + 0.86 * j,
                0.035,
                -3.85 - 0.15 * j,
                1.23,
                0.75,
                -0.61 + j * 0.19,
                "scooter",
            )
    mark = len(m.rows)
    tower(m)
    for j in range(mark, len(m.rows)):
        row = list(m.rows[j])
        row[1] *= 0.71
        m.rows[j] = tuple(row)
    restaurant(m)
    # Cut-out signs and hanging lanterns sit at different depths around the shop entrances.
    for i, (x, z) in enumerate(
        [
            (3.9, -4.3),
            (7.2, -4.3),
            (11.7, -4.4),
            (17.2, -4.4),
            (35.3, -4.3),
            (39.6, -2.2),
            (44.9, -2.2),
        ]
    ):
        m.upright(x, 1.64, z, 0.40, 0.78, 0.07 * (i % 3 - 1), "lantern")
    for x, z, tex, w, h in [
        (-4.3, -3.5, "stall", 1.52, 1.8),
        (14.0, -3.45, "bicycle", 1.3, 0.95),
        (38.7, -3.5, "stall", 1.12, 1.45),
        (45.5, -2.7, "bicycle", 1.30, 0.98),
        (40.1, -2.4, "planter", 0.65, 0.86),
        (44.4, -2.6, "planter", 0.69, 0.92),
        (4.1, -3.8, "planter", 0.68, 0.86),
        (11.8, -3.7, "planter", 0.56, 0.75),
    ]:
        m.upright(x, 0.03, z, w, h, -0.21, tex)
    # The northern riverbank recedes around a bend. Distant ridgelines stand behind it.
    distant = random.Random(842)
    for j in range(95):
        z = distant.uniform(-62, -13)
        for sign in (-1, 1):
            x = bank(z, sign) + sign * distant.uniform(0.1, 2.1)
            tree(m, x, z, distant.uniform(0.60, 2.0), distant.randrange(4))
    for k, (z, base, colour) in enumerate(
        [(-71, 8.0, "#97b2ac"), (-63, 6.0, "#90aaa1"), (-57, 4.2, "#88a497")]
    ):
        for x in range(-45, 100):

            def peak(xx, k=k, base=base):
                return (
                    base
                    + 2.4 * math.sin(xx * 0.12 + k)
                    + 1.5 * math.sin(xx * 0.08 - 1.8 * k)
                    + 0.35 * math.sin(xx * 0.54)
                )

            m.face(
                [
                    (x, peak(x), z),
                    (x + 1, peak(x + 1), z),
                    (x + 1, -0.2, z),
                    (x, -0.2, z),
                ],
                colour,
            )
