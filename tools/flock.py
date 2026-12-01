"""Choreograph folded sheets into a continuous patchwork of road and scenery."""

import math
import random
from dataclasses import dataclass
from itertools import pairwise

import numpy as np
from model import START, STEP, TIMES, V, along_axis, smooth, tile_y, unit
from scipy.spatial.transform import Rotation


def curve(x):
    return 1.65 * math.sin(x * 0.187) - 0.68 * math.sin(x * 0.326)


def arch(u, side):
    return V(
        21.45 + 11.7 * u,
        1.26 + 2.89 * math.sin(math.pi * u) ** 0.91,
        side * (2.37 + 0.13 * math.sin(math.pi * u)),
    )


def fold_pattern():
    """Precompute the moving creases of a square dart, from closed to fully open."""
    nose = V(0.5, 0, 0)
    flat = []
    groups = []
    for side in [-1, 1]:

        def ray(angle, side=side):
            a = math.radians(angle)
            return V(-math.cos(a), 0, side * math.sin(a))

        def edge(angle):
            dr = ray(angle)
            return nose + dr * min(
                1 / max(0.000001, -dr[0]), 0.5 / max(0.000001, abs(dr[2]))
            )

        spans = sorted(
            {0, 7, 22.5, math.degrees(math.atan(0.5)), 38, 45, 52, 67.5, 83, 90}
        )
        for lo, hi in pairwise(spans):
            tri = np.array([nose, edge(lo), edge(hi)])
            flat.append(tri if side > 0 else tri[::-1])
            groups.append((side, (hi + lo) / 2))
    flat = np.array(flat)
    samples = []
    for t in np.linspace(0, 1, 73):
        mesh = flat.copy()
        for j, (side, theta) in enumerate(groups):

            def axis(deg, side=side):
                a = math.radians(deg)
                return V(-math.cos(a), 0, side * math.sin(a))

            p = mesh[j]
            if theta > 45:
                p = along_axis(
                    p,
                    nose,
                    axis(45),
                    side * math.radians(179.8) * (1 - smooth(0.57, 1, t)),
                )
                theta = 90 - theta
            if theta > 22.5:
                p = along_axis(
                    p,
                    nose,
                    axis(22.5),
                    -side * math.radians(179.5) * (1 - smooth(0.29, 0.63, t)),
                )
                theta = 45 - theta
            if theta > 7:
                p = along_axis(
                    p,
                    nose,
                    axis(7),
                    -side * math.radians(103) * (1 - smooth(0, 0.39, t)),
                )
            mesh[j] = along_axis(
                p, nose, V(1, 0, 0), -side * math.radians(83) * (1 - smooth(0, 0.39, t))
            )
        samples.append(mesh)
    return flat, np.array(samples)


@dataclass
class Sheet:
    corners: (
        np.ndarray
    )  # near-left, near-right, far-right, far-left in material coordinates
    ink: str
    reverse: str
    finish: float
    duration: float
    phase: float
    swarm: int
    size: float
    uv: tuple
    role: str
    ridge: float


class Flock:
    def __init__(self, stock):
        self.stock = stock
        self.flat, self.poses = fold_pattern()
        self.sheets = []
        self.landed = []
        self.rng = random.Random(1001)
        self.road()
        self.landscape()
        for s in self.sheets:
            self.landed.append(self.mesh(s, s.finish))

    def sheet(self, corners, ink, when, role, uv=(0, 0, 1, 1), ridge=0, swarm=None):
        r = self.rng
        idx = len(self.sheets)
        reverse = r.choice(
            ["glider0", "glider1", "glider2", "glider3", "glider4", "glider5"]
        )
        if role in ("arch", "hanger"):
            reverse = "wing"
        if role == "water":
            reverse = "water1"
        if role == "leaf":
            reverse = "jadeprint"
        if role == "lantern":
            reverse = "floral"
        self.sheets.append(
            Sheet(
                np.array(corners),
                ink,
                reverse,
                when,
                min(r.uniform(4.2, 6.25), when - 5.85),
                r.uniform(-math.pi, math.pi),
                swarm if swarm is not None else idx % 5,
                r.uniform(0.87, 1.19),
                uv,
                role,
                ridge,
            )
        )

    def road(self):
        # Shared, slightly offset vertices cut an irregular quilt. Every panel prints a crop
        # of the same road artwork, so the road markings meet when its neighbours land.
        for i, deadline in enumerate(TIMES):

            def point(col, row, i=i):
                s = col / 2 + (
                    0.052 * math.sin(1.47 * i + row * 1.61) if col == 1 else 0
                )
                u = [0, 0.31, 0.66, 1][row]
                if row in (1, 2):
                    u += 0.042 * math.sin((2 * i + col) * 1.66 + 0.93 * row)
                x = START + (i + s) * STEP
                return V(x, tile_y(x) + 0.044, (u - 0.5) * 4.36)

            for col in range(2):
                for row in range(3):
                    q = [
                        point(col, row),
                        point(col + 1, row),
                        point(col + 1, row + 1),
                        point(col, row + 1),
                    ]
                    uv = tuple(
                        ((p[0] - START) / STEP - i, p[2] / 4.36 + 0.5) for p in q
                    )
                    self.sheet(
                        q,
                        "crossing" if i in (2, 10) else "pavement",
                        deadline - self.rng.uniform(0.12, 1.35),
                        "road",
                        uv=uv,
                        swarm=(row + 2 * i) % 5,
                    )
            for side in (-1, 1):
                for col in range(2):
                    a = START + (i + col / 2) * STEP
                    b = a + STEP / 2
                    z = side * 2.18
                    y0 = tile_y(a) + 0.063
                    y1 = tile_y(b) + 0.063
                    self.sheet(
                        [
                            V(a, y0, z),
                            V(b, y1, z),
                            V(b, y1, z + side * 0.40),
                            V(a, y0, z + side * 0.40),
                        ],
                        "curb" if (i + col) % 3 else "terracotta",
                        deadline + self.rng.uniform(-0.65, 0.65),
                        "curb",
                    )

    def landscape(self):
        r = self.rng
        # Both arch ribs are physically assembled from facets; the leading feet arrive first.
        for side in (-1, 1):
            for j in range(12):
                lo = j / 12
                hi = (j + 1) / 12
                a = arch(lo, side)
                b = arch(hi, side)
                normal = unit(V(-(b - a)[1], (b - a)[0], 0))
                stamp = 17.9 + 4.3 * lo + (side + 1) * 0.20
                self.sheet(
                    [
                        a - 0.19 * normal,
                        b - 0.19 * normal,
                        b + 0.19 * normal,
                        a + 0.19 * normal,
                    ],
                    "archprint",
                    stamp + r.uniform(-0.28, 0.28),
                    "arch",
                    ridge=0.045,
                )
                # Short returns give the slender ribs a visible cardboard edge in profile.
                self.sheet(
                    [
                        a + 0.19 * normal,
                        b + 0.19 * normal,
                        b + 0.19 * normal + V(0, 0, 0.18),
                        a + 0.19 * normal + V(0, 0, 0.18),
                    ],
                    "bone",
                    stamp + 0.10,
                    "arch",
                )
            for j in range(1, 12, 2):
                tip = arch(j / 12, side) - V(0, 0.12, 0)
                base = V(tip[0] - 0.15, tile_y(tip[0]), tip[2])
                self.sheet(
                    [base, tip, tip + V(0.075, 0, 0), base + V(0.075, 0, 0)],
                    "bone",
                    18.3 + j * 0.35,
                    "hanger",
                )
        # Loosely interlocking water folds catch the light below the bridge.
        for j in range(6):
            for k in range(4):
                x = 23.5 + k * 1.75 + 0.23 * math.sin(j * 0.8)
                z = -6.7 + j * 2.15 + r.uniform(-0.23, 0.23)
                a = V(x, 0.015, z)
                u = V(1.66, 0, 0.12)
                v = V(-0.31, 0, 0.72)
                self.sheet(
                    [a, a + u, a + u + v, a + v],
                    "water" + str((j + k) % 2),
                    18 + j * 0.31 + k * 0.40 + r.random() * 0.45,
                    "water",
                    ridge=0.065,
                )
        # The near bank and the side streets have paper-cut trees: limbs support separately
        # flown leaf clusters. Each finished leaf stays pinched along its middle vein.
        self.trunks = []
        for x, z, time, scale in [
            (4.8, -3.5, 9.5, 0.88),
            (12.6, -3.30, 13.4, 1.0),
            (18.7, 3.85, 16.4, 0.78),
            (33.8, -3.6, 23.1, 1.08),
            (40.2, 4.8, 26.2, 0.68),
            (46.6, -3.15, 28.8, 1.04),
        ]:
            base = V(x, 0, z)
            hub = base + V(0.07, 1.40 * scale, 0)
            self.trunks.append((base, hub, 0.135 * scale))
            # Six die-cut crown panels carry adjacent regions of the same leaf print.
            # Their shallow folds cradle the individual leaf tips on the branch framework.
            for col in range(3):
                for row in range(2):

                    def panel(c, v, scale=scale, x=x, z=z):
                        dx = (c / 3 - 0.5) * 2.38 * scale
                        return V(
                            x + dx,
                            (2.80 - v * 0.72) * scale,
                            z + 0.16 * scale + 0.20 * math.cos(dx * 1.9),
                        )

                    self.sheet(
                        [
                            panel(col, row),
                            panel(col + 1, row),
                            panel(col + 1, row + 1),
                            panel(col, row + 1),
                        ],
                        "canopy" + str(int(x) % 2),
                        time - 0.65 + col * 0.22 + row * 0.27,
                        "crown",
                        (col / 3, row / 2, (col + 1) / 3, (row + 1) / 2),
                    )
            for branch in range(5):
                angle = branch * 2.41 + r.uniform(-0.24, 0.24)
                radial = V(math.cos(angle), 0, math.sin(angle))
                cross = V(-radial[2], 0, radial[0])
                joint = (
                    hub + radial * 0.63 * scale + V(0, r.uniform(0.12, 0.60) * scale, 0)
                )
                self.trunks.append((hub - V(0, 0.32 * scale, 0), joint, 0.072 * scale))
                for k in (-1, 0, 1):
                    tip = (
                        joint
                        + radial * (0.47 + 0.13 * (k == 0)) * scale
                        + cross * k * 0.31 * scale
                        + V(0, r.uniform(0.14, 0.57) * scale, 0)
                    )
                    rib = tip - joint
                    q = [
                        joint,
                        tip + cross * 0.39 * scale,
                        tip + rib * 0.76,
                        tip - cross * 0.39 * scale,
                    ]
                    self.sheet(
                        q,
                        "leaf" + str((branch + k) % 3),
                        time + r.uniform(-0.9, 1.05),
                        "leaf",
                        ridge=0.12 * scale,
                    )
        # Printed facades, split into six independently arriving sheets on each folded shell.
        for x, z, w, h, kind, time in shopfronts():
            for col in range(3):
                for row in range(2):
                    a = x - w / 2 + w * col / 3
                    b = a + w / 3
                    top = h * (1 - row / 2)
                    bot = top - h / 2
                    q = [V(a, top, z), V(b, top, z), V(b, bot, z), V(a, bot, z)]
                    self.sheet(
                        q,
                        "shop" + str(kind),
                        time - 0.5 + col * 0.24 + row * 0.37 + r.uniform(-0.16, 0.16),
                        "facade",
                        (col / 3, row / 2, (col + 1) / 3, (row + 1) / 2),
                    )
            for k in range(6):
                a = x - w / 2 + w * k / 6
                b = a + w / 6
                y = h * 0.325
                q = [
                    V(a, y, z + 0.025),
                    V(b, y, z + 0.025),
                    V(b, y - 0.32, z + 0.96),
                    V(a, y - 0.32, z + 0.96),
                ]
                self.sheet(
                    q,
                    "floral" if kind % 2 == 0 else "waves",
                    time + 0.31 + k * 0.11,
                    "awning",
                    ridge=0.06,
                )
        for k in range(9):
            x = 39.35 + k * 0.65
            z = -3.1
            self.sheet(
                [
                    V(x, 1.8, z),
                    V(x + 0.67, 1.8, z),
                    V(x + 0.67, 1.42, z + 0.90),
                    V(x, 1.42, z + 0.90),
                ],
                "floral" if k % 3 else "saffron",
                27.1 + k * 0.20,
                "awning",
                ridge=0.055,
            )

        # The last little flock folds into an eight-panel festival lantern by the soy-milk counter.
        for j in range(8):
            a = j * math.tau / 8
            b = (j + 1) * math.tau / 8

            def rim(theta, y, r):
                return V(43.5 + r * math.cos(theta), y, -2.18 + r * math.sin(theta))

            for row, (y0, r0, y1, r1) in enumerate(
                [(1.75, 0.14, 1.52, 0.30), (1.52, 0.30, 1.24, 0.14)]
            ):
                self.sheet(
                    [rim(a, y0, r0), rim(b, y0, r0), rim(b, y1, r1), rim(a, y1, r1)],
                    "lanternprint",
                    29.1 + 0.21 * j + 0.14 * row,
                    "lantern",
                    ridge=0.022,
                )

    def mesh(self, s, t):
        rest = t >= s.finish - 1e-8
        u = smooth(s.finish - s.duration, s.finish, t)
        opened = smooth(s.finish - 1.38, s.finish, t)
        coords = (
            self.flat
            if rest
            else self.poses[int(opened * 72)] * (1 - (opened * 72) % 1)
            + self.poses[min(72, int(opened * 72) + 1)] * ((opened * 72) % 1)
        )
        uv0 = self.flat[:, :, [0, 2]] + 0.5
        q = s.corners

        def bilinear(values, uv):
            a, b, c, d = values
            x = uv[:, :, 0, None]
            y = uv[:, :, 1, None]
            return (a * (1 - x) + b * x) * (1 - y) + (d * (1 - x) + c * x) * y

        surface = bilinear(q, uv0)
        axis_x = (q[1] - q[0] + q[2] - q[3]) / 2
        axis_z = (q[3] - q[0] + q[2] - q[1]) / 2
        cross = np.cross(axis_z, axis_x)
        up = unit(cross)

        # A raised centre crease remains in the leaves, awnings and water, even at rest.
        if s.ridge:
            surface += up * s.ridge * (1 - 2 * np.abs(uv0[:, :, 1, None] - 0.5))
        if rest:
            pos = surface
        else:
            group = s.swarm
            phase = s.phase
            approach = 1 - u
            # Cohorts share a wind direction. Their offsets, banking and flare differ by sheet.
            dx = [-6.3, -2.0, 4.8, -4.8, 2.7][group]
            dz = [-4.4, 4.8, -4.1, 2.1, 5.6][group]
            curl = math.sin(math.pi * u)
            ctr = q.mean(axis=0)
            pivot = ctr + V(
                dx * approach + curl * (2.05 * math.sin(2 * math.pi * u + phase)),
                (4.1 + 1.1 * math.cos(phase)) * approach
                + curl * (1.9 + 0.70 * math.sin(4 * u + phase)),
                dz * approach
                + curl
                * (
                    2.25
                    + 1.65 * math.sin(3.8 * u + group * 0.7)
                    + 0.82 * math.cos(phase)
                ),
            )
            yaw = math.atan2(-dz, -dx) + curl * 0.48 * math.sin(4 * u + phase)
            bank = 2.67 + 0.34 * math.sin(5 * u + phase) + 0.35 * math.cos(group)
            forward = unit(
                V(math.cos(yaw), -0.23 + 0.18 * math.sin(5 * u + phase), math.sin(yaw))
            )
            side = unit(np.cross(forward, V(0, 1, 0)))
            normal = unit(np.cross(side, forward))
            side, normal = (
                side * math.cos(bank) + normal * math.sin(bank),
                normal * math.cos(bank) - side * math.sin(bank),
            )
            span = np.clip(math.sqrt(np.linalg.norm(cross)), 1.12, 2.14) * s.size
            # A whole dart banks on entry, then rotates into the finished sheet orientation.
            # Interpolating rotations along their shortest arc keeps the wings outstretched.
            align = smooth(0.62, 0.97, u)
            flight_frame = np.column_stack([forward, normal, side])
            paper_frame = np.column_stack(
                [unit(axis_x), up, unit(np.cross(unit(axis_x), up))]
            )
            relative = Rotation.from_matrix(flight_frame.T @ paper_frame)
            turn = Rotation.from_rotvec(relative.as_rotvec() * align).as_matrix()
            basis = flight_frame @ turn
            shape = coords * span * (1 - align)
            ready = (
                surface
                - ctr
                + (coords[:, :, 0, None] - self.flat[:, :, 0, None]) * axis_x
                + (coords[:, :, 2, None] - self.flat[:, :, 2, None]) * axis_z
                + coords[:, :, 1, None] * up * span
            )
            shape += (ready @ paper_frame) * align
            pos = pivot + shape @ basis.T
        normal = np.cross(pos[:, 1] - pos[:, 0], pos[:, 2] - pos[:, 0])
        normal /= np.maximum(1e-8, np.linalg.norm(normal, axis=1)[:, None])
        if len(s.uv) == 4 and isinstance(s.uv[0], tuple):
            uv = bilinear(np.array(s.uv), uv0)
        else:
            u0, v0, u1, v1 = s.uv
            uv = uv0 * [u1 - u0, v1 - v0] + [u0, v0]
        ret = np.empty((*pos.shape[:2], 12), dtype="f4")
        ret[:, :, :3] = pos
        ret[:, :, 3:6] = normal[:, None]
        ret[:, :, 6:8] = uv
        # Patterned backs have their own UVs, independent of front print registration.
        ret[:, :, 8] = self.stock[s.ink]
        ret[:, :, 9] = self.stock[s.reverse]
        ret[:, :, 10:12] = uv0
        if (s.role in ("leaf", "water", "curb", "awning") and up[1] < 0) or (
            s.role in ("arch", "hanger") and up[2] < -0.35
        ):
            ret[:, :, 3:6] *= -1
        return ret.reshape(-1, 12)

    def frame(self, t):
        return [
            fixed if t >= s.finish else self.mesh(s, t)
            for s, fixed in zip(self.sheets, self.landed)
            if t >= s.finish - s.duration
        ]


def shopfronts():
    return [
        (5.5, -4.55, 3.22, 4.05, 0, 10.1),
        (10, -4.65, 3.40, 4.45, 2, 12.6),
        (15.5, -4.66, 3.78, 3.83, 3, 15.45),
        (36.9, -4.60, 3.69, 4.18, 1, 24.3),
    ]
