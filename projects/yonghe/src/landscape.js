import { walker } from "./street";
import {
  T,
  ease,
  mesh,
  PI,
  sin,
  cos,
  group,
  cut,
  box,
  disc,
  beam,
  print,
  shadow,
  batch,
  cream,
  paper,
  red,
  gold,
  wood,
  green,
  ink,
  pick,
  rnd,
} from "./paper";
import { track } from "./route";
import { sheet, roadTime } from "./flight";
import { foliage as leafPrint, inked } from "./prints";
const leaf = [
  [-0.5, 0],
  [-0.19, 0.23],
  [0.1, 0.24],
  [0.52, 0],
  [0.18, -0.225],
  [-0.17, -0.235],
];
const branches = new Map();
export function tree(p, x, z, h = 2.6, id = 0) {
  const g = group(p, x, 0, z);
  if (!branches.has(id))
    branches.set(
      id,
      new T.MeshLambertMaterial({
        map: leafPrint(id),
        alphaTest: 0.55,
        side: T.DoubleSide,
      }),
    );
  for (const theta of [-0.31, 1.12]) {
    const c = mesh(
      g,
      new T.PlaneGeometry(h * 0.97, h),
      branches.get(id),
      0,
      h * 0.489,
      0,
    );
    c.rotation.y = theta;
  }
  shadow(g, 0, 0.02, 0, h * 0.83, h * 0.5);
  return g;
}
export function bush(p, x, z, r) {
  const g = group(p, x, 0.02, z);
  for (let j = 0; j < 7; j++) {
    let m = cut(
      g,
      leaf,
      pick(["#84a840", "#407846", "#1e7260", "#c4cf4f"]),
      0,
      r * 0.32,
      j * 0.026,
      0.023,
    );
    m.rotation.z = PI / 2 + (j - 3) * 0.39;
    m.scale.set(r, r * 0.76, 1);
    m.position.x = (j - 3) * 0.179 * r;
  }
  if (rnd() > 0.37) {
    for (let i of [-1, 1]) {
      let y = (i === 1 ? 0.68 : 0.85) * r,
        c = pick([cream, gold, "#f46948"]);
      for (let j = 0; j < 5; j++)
        disc(
          g,
          (0.28 * i + 0.104 * sin(j * 1.257)) * r,
          y + 0.104 * r * cos(j * 1.257),
          0.19,
          0.086 * r,
          c,
          0.028,
          8,
        );
      disc(g, i * 0.28 * r, y, 0.22, 0.073 * r, wood, 0.02, 10);
    }
  }
}
function loops(p, x, z, w, d, h, c) {
  let pts = [];
  for (let j = 0; j < 56; j++) {
    let a = (j * PI) / 28,
      b = 1 + 0.055 * sin(a * 5) + 0.044 * cos(a * 3);
    pts.push([cos(a) * w * b, sin(a) * d * b]);
  }
  cut(p, pts, c, x, h, z, 0.034).rotation.x = -PI / 2;
}
export function park(p) {
  walker(p, -1.501, 0, -2.114, 4, -0.99);
  walker(p, -1.93, 0, -2.248, 1, -0.927, 0.714);
  walker(p, 5.619, 0.012, -1.04, 3, 0.734);
  for (let j = 0; j < 15; j++) {
    const a = j * 0.187;
    const x = 3.35 + 2.095 * cos(a),
      z = -2.017 - 1.96 * sin(a);
    box(p, x, 0.32, z, 0.046, 0.631, 0.051, wood);
    for (let y of [0.454, 0.639])
      box(p, x, y, z, 0.416, 0.034, 0.052, wood).rotation.y = PI / 2 - a;
  }
  for (let i = 0; i < 4; i++)
    loops(
      p,
      0,
      -4,
      12 - i * 0.42,
      4.55 - i * 0.4,
      -0.096 + i * 0.027,
      ["#6b9957", "#94b65d", "#bacc6c", "#d4d884"][i],
    );
  // Broad, diagonal library forecourt and the smaller round lake on the east.
  for (let j = -5; j <= 5; j++) {
    box(
      p,
      j * 0.44 - 1.05,
      0.031,
      -2.63,
      0.429,
      0.041,
      3.54,
      "#e5c59d",
    ).rotation.y = -0.23;
  }
  for (let s of [-1, 1]) {
    for (let j = 0; j < 6; j++)
      box(
        p,
        -1.05 + s * 2.55 + j * 0.105,
        0.062,
        -1.18 - j * 0.52,
        0.16,
        0.054,
        0.5,
        "#9b7662",
      );
  }
  // A stack of die-cut contours around the water.
  for (let j = 0; j < 4; j++)
    loops(
      p,
      3.35,
      -1.98,
      1.84 - 0.134 * j,
      1.71 - 0.122 * j,
      0.018 + j * 0.029,
      [paper, "#65b8aa", "#49a1ab", "#418da1"][j],
    );
  for (let k = 0; k < 29; k++) {
    let a = rnd() * 6.28,
      q = rnd();
    box(
      p,
      3.35 + 1.25 * q * cos(a),
      0.14,
      -1.98 + 0.94 * q * sin(a),
      rnd() * 0.43 + 0.14,
      0.025,
      0.048,
      pick([cream, "#83c6bb"]),
    );
  }
  for (let j = 0; j < 9; j++) {
    const a = (j * PI * 2) / 9;
    disc(
      p,
      3.35 + 0.76 * cos(a),
      0.149,
      -1.98 + 0.72 * sin(a),
      0.153,
      green,
      0.03,
      9,
    ).rotation.x = PI / 2;
    disc(
      p,
      3.35 + 0.76 * cos(a),
      0.188,
      -1.98 + 0.72 * sin(a),
      0.063,
      cream,
      0.036,
      7,
    ).rotation.x = PI / 2;
  }
  for (let j of [-5.25, -2.3, 6.5]) {
    for (let s of [-0.55, 0.55])
      box(p, j + s, 0.2, -0.72, 0.09, 0.4, 0.36, ink);
    for (let y of [0.51, 0.69]) box(p, j, y, -0.886, 1.51, 0.142, 0.055, wood);
    box(p, j, 0.36, -0.7, 1.52, 0.062, 0.452, "#cd7940");
  }
  print(p, -0.1, 0.86, -0.46, 2.19, 0.68, "四號公園", green);
  for (let s of [-0.77, 0.77]) box(p, s, 0.48, -0.51, 0.104, 0.97, 0.11, wood);
  for (let [x, z, h, i] of [
    [-7, -2, 3.8, 3],
    [-5, -2.2, 3, 0],
    [-4.2, -3, 3.28, 4],
    [6.7, -2.2, 3.6, 0],
    [8, -3, 4, 2],
    [6, -4, 2.9, 4],
  ])
    tree(p, x, z, h, i);
  for (let i = 0; i < 17; i++)
    bush(p, rnd() * 13 - 6.5, -0.21 - rnd() * 0.27, 0.26 + rnd() * 0.39);
  batch(p);
}
export function landscape(scene) {
  const updates = [];
  const river = group(scene);
  box(river, 21, -2, 0, 160, 0.2, 150, "#459cab");
  for (let i = 0; i < 16; i++) {
    let pts = [],
      z = -36 + i * 3.6;
    for (let j = 0; j <= 72; j++) {
      let x = j * 0.5 + 3;
      pts.push([x, 0.27 * sin(x * 0.7 + i) + 0.14 * cos(x * 1.9 + i)]);
    }
    pts.push([39, -5], [3, -5]);
    cut(
      river,
      pts,
      ["#67bcbb", "#54a5b1", "#479cae", "#54acb5"][i % 4],
      0,
      -1.84 + i * 0.022,
      z,
      0.025,
    ).rotation.x = -PI / 2;
  }
  for (let i = 0; i < 420; i++) {
    let x = 9 + rnd() * 24,
      z = rnd() * 33 - 20;
    box(
      river,
      x,
      -1.81 + 0.022 * Math.floor((z + 36) / 3.6),
      z,
      0.17 + rnd() ** 2 * 1.05,
      0.014,
      0.029 + rnd() * 0.066,
      pick(["#b2ded1", "#e8edc2", "#6cc4c1", "#307f99"]),
    );
  }
  for (let s of [-1, 1]) {
    let end = s === 1 ? 33 : 9;
    box(scene, end + 50 * s, -1.09, 0, 100, 1.97, 140, "#e3cd9a");
    for (let j = 0; j < 5; j++) {
      box(
        river,
        end + s * (0.95 * j - 1),
        -1.6 + j * 0.34,
        0,
        2.2,
        0.312,
        80,
        ["#dfb575", "#c9b165", "#8fab4b", "#c0cf6a", "#8da851"][j],
      );
    }
    for (let j = 0; j < 32; j++) {
      const z = pick([-1, 1]) * (3.1 + rnd() * 12);
      bush(river, end + s * (3.1 + rnd() * 1.9), z, 0.27 + rnd() * 0.62);
    }
  }
  // Floating folded boats and white wakes on the blue paper.
  for (let [x, z] of [
    [13, 4.4],
    [26.8, 4.8],
    [16, -5.4],
    [29, -6],
  ]) {
    let boat = group(river, x, -1.545, z);
    boat.rotation.y = x === 16 ? -0.36 : x * 0.51;
    for (let s of [-1, 1]) {
      cut(
        boat,
        [
          [-0.96, 0.39],
          [0.96, 0.39],
          [0.57, 0.024],
          [-0.57, 0.024],
        ],
        s > 0 ? cream : gold,
        0,
        0,
        0.18 * s,
        0.053,
      );
      cut(
        boat,
        [
          [-0.64, 0.39],
          [0.12, 0.92],
          [0.31, 0.39],
        ],
        s > 0 ? gold : red,
        0,
        0,
        0.06 * s,
        0.043,
      );
    }
    box(boat, 0, 0.23, 0.213, 1.39, 0.039, 0.023, red);
  }
  // Lower crossing in the distance, rhythm of the old piers.
  for (let j = 0; j < 7; j++) {
    let x = 9 + j * 4;
    box(river, x, -1.2, -9, 0.5, 1.6, 0.79, "#d3a778");
    box(river, x, -0.56, -9, 0.87, 0.226, 1.04, paper);
    if (j < 6) {
      for (let k = 0; k < 11; k++)
        box(river, x + k * 0.3636, 0.028, -8.566, 0.043, 0.421, 0.052, cream);
      box(river, x + 2, 0.251, -8.566, 4, 0.043, 0.075, green);
      box(river, x + 2, 0.087, -8.566, 4, 0.043, 0.065, cream);
      if (j % 2) {
        box(river, x + 0.1, 0.719, -8.75, 0.055, 1.773, 0.07, ink);
        box(river, x + 0.1, 1.641, -8.75, 0.184, 0.302, 0.177, paper);
        box(river, x + 0.1, 1.792, -8.75, 0.216, 0.055, 0.209, green);
      }
      box(river, x + 2, -0.32, -9, 4, 0.3, 1, paper);
      const arch = [
        [0, -0.46],
        [4, -0.46],
        [4, -1.14],
      ];
      for (let l = 12; l >= 0; l--)
        arch.push([l / 3, -1.16 + 0.65 * sin((PI * l) / 12) ** 0.6]);
      cut(river, arch, "#ab7860", x, 0, -8.59, 0.16);
    }
  }
  batch(river);
  // Assemble two parallel laminated ribs above the deck, section by section.
  const rib = inked(
    "arch",
    (g) => {
      g.fillStyle = "#fcf1d8";
      g.fillRect(0, 0, 512, 512);
      g.fillStyle = "#44878b";
      g.fillRect(0, 408, 512, 104);
      g.fillStyle = "#ccc1a3";
      g.fillRect(0, 64, 512, 19);
      for (let x of [18, 494])
        for (let y = 130; y < 400; y += 76) {
          g.fillStyle = "#957654";
          g.beginPath();
          g.arc(x, y, 8, 0, PI * 2);
          g.fill();
        }
    },
    256,
    96,
  );
  const rise = (u) => 0.12 + 3.58 * sin(PI * u);
  for (let s of [-1, 1]) {
    const z = s * 2.06;
    for (let j = 0; j < 11; j++) {
      const x = 12.2 + j * 1.6,
        y = rise(j / 11),
        Y = rise((j + 1) / 11);
      const tilt = Math.atan2(Y - y, 1.6),
        w = Math.hypot(Y - y, 1.6) + 0.035;
      const end = 7.84 + 0.39 * j + 0.18 * s;
      const piece = sheet(scene, {
        x: x + 0.8,
        y: (y + Y) / 2,
        z: z + 0.12,
        w,
        d: 0.36,
        tilt,
        rise: PI / 2,
        finish: end,
        map: rib,
        role: "arch",
        span: 1.94,
        phase: 2.37 * j + s,
        from: s < 0 ? -1 : 1,
      });
      const spine = group(scene, x, y, z);
      beam(spine, 0, 0, 1.6, Y - y, 0, 0.314, 0.226, cream);
      if (j > 0) {
        box(spine, 0, -y / 2, 0, 0.036, y, 0.046, "#ece2c9");
        box(spine, 0, 0.18 - y, 0, 0.089, 0.37, 0.102, "#337883");
      }
      batch(spine);
      updates.push((_, t) => {
        piece.frame(t);
        const u = ease((t - end + 0.05) / 0.38);
        spine.visible = u > 0;
        spine.rotation.x = ((1 - u) * PI) / 2;
      });
    }
  }
  for (let x of [10.5, 15.5, 26.5, 31.5]) {
    const pier = group(scene, x, -1.69, 0);
    for (let s of [-1, 1]) {
      box(pier, 0, 0.68, 1.31 * s, 0.63, 1.43, 0.77, paper);
      box(pier, 0, 0.2, 1.31 * s, 0.76, 0.26, 0.86, "#bc9e83");
    }
    box(pier, 0, 1.32, 0, 1.01, 0.345, 4.18, cream);
    box(pier, 0, 1.44, 0, 1.34, 0.135, 4.36, "#317d8a");
    batch(pier);
    updates.push(
      (_, t) =>
        (pier.rotation.z =
          ((1 - ease((t - roadTime(x) + 0.93) / 0.84)) * PI) / 2),
    );
  }
  const name = group(scene, 21, -0.07, 2.19);
  print(name, 0, -0.25, 0.024, 2.38, 0.51, "中 正 橋", "#277575");
  updates.push(
    (_, t) => (name.rotation.x = ((1 - ease((t - 9.72) / 0.55)) * PI) / 2),
  );
  // Foreground verge, cut in short sections so it can be culled.
  for (let i = -14; i < 114; i += 4) {
    if (i > 6 && i < 34) continue;
    let bed = group(scene, i, 0, track(i) + 2.72);
    loops(
      bed,
      0,
      3.7,
      3.81,
      4.01,
      i % 8 === 2 ? -0.05 : -0.076,
      pick(["#acbf68", "#b7c865", "#b0b951"]),
    );
    for (let j = 0; j < 8; j++)
      bush(bed, rnd() * 4 - 2, 0.39 + rnd() * 2.5, 0.36 + rnd() * 0.6);
    if (i % 8 === 2 || i > 78)
      tree(bed, 0.5, 3.46, 2.28 + rnd() * 0.98, Math.floor(rnd() * 5));
    batch(bed);
    updates.push((x) => {
      bed.visible = Math.abs(i - x) < 19;
    });
  }
  return (x, t) => updates.forEach((f) => f(x, t));
}
