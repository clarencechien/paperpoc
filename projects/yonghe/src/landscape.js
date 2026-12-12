import {
  T,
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
  spring,
} from "./paper";
import { track } from "./route";
const leaf = [
  [-0.5, 0],
  [-0.19, 0.23],
  [0.1, 0.24],
  [0.52, 0],
  [0.18, -0.225],
  [-0.17, -0.235],
];
const foliage = [
  ["#195e58", "#36866a", "#9aba58", "#ffd563"],
  ["#347058", "#91b848", "#c7d75d", "#fc833c"],
  ["#a34829", "#e77034", "#ffb843", "#fff1bc"],
  ["#1c6662", "#419a85", "#87c98b", "#ffd876"],
  ["#638533", "#a7bf51", "#e0d85a", "#fff1bf"],
];
function crown(p, x, y, z, r, colors) {
  const pts = [];
  let phase = rnd() * 6;
  for (let j = 0; j < 48; j++) {
    let a = (j * PI) / 24,
      b = 1 + 0.071 * cos(a * 8 + phase) + 0.061 * sin(a * 3);
    pts.push([b * r * cos(a), b * r * sin(a) * 1.09]);
  }
  cut(p, pts, colors[0], x, y, z, 0.047);
  cut(
    p,
    pts.map(([a, b]) => [a * 0.962, b * 0.96]),
    colors[1],
    x,
    y + 0.033,
    z + 0.03,
    0.026,
  );
  for (let j = 0; j < 17; j++) {
    let a = j * 2.4,
      t = Math.sqrt((j + 0.4) / 17) * r * 0.83;
    let l = cut(
      p,
      leaf,
      colors[j % 6 === 0 ? 3 : j % 3 === 1 ? 0 : 2],
      x + t * cos(a),
      y + t * sin(a),
      z + 0.059,
      0.019,
    );
    l.rotation.z = (rnd() - 0.5) * 2.1;
    l.scale.setScalar((0.21 + rnd() * 0.17) * r);
  }
}
export function tree(p, x, z, h = 2.6, id = 0) {
  let trunk = group(p, x, 0, z),
    r = h * 0.326,
    c = foliage[id % foliage.length];
  for (let i = 0; i < 2; i++) {
    let g = group(trunk);
    g.rotation.y = (i * PI) / 2 - 0.39;
    crown(g, 0, h * 0.674, 0, r * (1 - 0.19 * i), c);
    cut(
      g,
      [
        [-0.052 * h, 0],
        [0.052 * h, 0],
        [0.016 * h, h * 0.48],
        [0.006, h * 0.76],
        [-0.019 * h, h * 0.48],
      ],
      wood,
      0,
      0,
      0.084,
    );
    for (let d of [-1, 1])
      beam(
        g,
        0,
        h * (0.39 + d * 0.06),
        d * r * 0.54,
        h * (0.57 + d * 0.06),
        0.088,
        h * 0.029,
        0.032,
        wood,
      );
  }
  shadow(trunk, 0, 0.015, 0, r * 2.6, r * 1.7);
  batch(trunk);
  return trunk;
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
  // A stack of die-cut contours around the water.
  for (let j = 0; j < 4; j++)
    loops(
      p,
      3.35,
      -1.98,
      3.1 - 0.21 * j,
      1.78 - 0.15 * j,
      0.018 + j * 0.029,
      [paper, "#65b8aa", "#49a1ab", "#418da1"][j],
    );
  for (let k = 0; k < 29; k++) {
    let a = rnd() * 6.28,
      q = rnd();
    box(
      p,
      3.35 + 1.99 * q * cos(a),
      0.14,
      -1.98 + 0.94 * q * sin(a),
      rnd() * 0.43 + 0.14,
      0.025,
      0.048,
      pick([cream, "#83c6bb"]),
    );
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
    [-3.2, -3, 4, 4],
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
  // The principal white arch and its laminated turquoise rim.
  const bridge = group(scene, 21, -0.12, -1.29);
  for (let j = 0; j <= 36; j++) {
    let x = -10 + (j * 20) / 36,
      y = 4.0 * (1 - (x * x) / 100);
    if (j < 36) {
      let X = x + 20 / 36,
        Y = 4 * (1 - (X * X) / 100);
      for (let [off, w, col] of [
        [0, 0.39, "#328092"],
        [0.09, 0.297, cream],
        [0.22, 0.062, "#fff9e2"],
      ])
        beam(
          bridge,
          x,
          y + off,
          X,
          Y + off,
          0.02,
          w,
          0.33 + off * 0.32,
          col,
        ).scale.x *= 1.074;
    }
    if (j % 2 === 0 && j > 0 && j < 36) {
      box(bridge, x, y / 2, 0, 0.049, y, 0.063, cream);
      box(bridge, x, 0.19, 0, 0.138, 0.33, 0.145, "#447890");
    }
  }
  for (let x of [-10, 10]) box(bridge, x, 0.22, 0, 1, 0.48, 0.62, paper);
  print(bridge, -0.4, 0.73, 0.24, 2.12, 0.57, "中 正 橋", "#277575");
  batch(bridge);
  for (let x of [10.5, 16.5, 25.5, 31.5]) {
    let pier = group(scene, x, -0.2, 0);
    for (let s of [-1, 1]) {
      box(pier, 0, -0.85, 1.32 * s, 0.68, 1.71, 0.74, paper);
      box(pier, 0, -1.26, 1.32 * s, 0.78, 0.34, 0.8, "#d0a975");
    }
    box(pier, 0, -0.19, 0, 1.01, 0.345, 4.18, cream);
    box(pier, 0, -0.09, 0, 1.34, 0.135, 4.36, "#317d8a");
    batch(pier);
    updates.push((xCar) => {
      pier.visible = xCar > x - 15.2;
    });
  }
  updates.push((x) => {
    bridge.rotation.x = (-PI / 2) * (1 - spring((x - 4.7) / 5.2));
  });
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
  return (x) => updates.forEach((f) => f(x));
}
