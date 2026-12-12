import {
  PI,
  cos,
  sin,
  group,
  box,
  cut,
  disc,
  beam,
  print,
  shadow,
  batch,
  cream,
  paper,
  red,
  gold,
  green,
  wood,
  ink,
  blue,
  pick,
  rnd,
  spring,
} from "./paper";
import { tree, bush, park } from "./landscape";
import { messenger } from "./flight";
import { track, angle } from "./route";
const brick = "#bd5540",
  turq = "#318a85",
  navy = "#285166",
  tea = "#e9ad62";
const walls = [paper, "#edc882", "#d0926b", "#88b7ae", "#e2976f", "#e9d8af"];
function windowPane(p, x, y, z, w, h) {
  box(p, x, y, z, w + 0.078, h + 0.085, 0.09, cream);
  box(
    p,
    x,
    y,
    z + 0.054,
    w,
    h,
    0.036,
    pick([blue, "#316272", "#529190", navy]),
  );
  box(p, x, y, z + 0.09, 0.032, h, 0.028, paper);
  box(p, x, y - h / 2, z + 0.08, w + 0.144, 0.074, 0.2, wood);
  box(
    p,
    x - w * 0.2,
    y + 0.05,
    z + 0.08,
    0.054,
    h * 0.65,
    0.014,
    "#8ec6c3",
  ).rotation.z = -0.34;
}
function tank(p, x, y, z) {
  for (let i of [-0.3, 0.3])
    box(p, x + i, y + 0.233, z, 0.066, 0.5, 0.075, ink);
  for (let [dy, h, r, c] of [
    [0.76, 0.83, 0.422, "#92b3b0"],
    [0.42, 0.055, 0.45, cream],
    [0.75, 0.05, 0.45, cream],
    [1.14, 0.11, 0.45, paper],
    [1.22, 0.07, 0.32, blue],
  ])
    disc(p, x, y + dy, z, r, c, h, 12).rotation.x = -PI / 2;
}
function lantern(p, x, y, z, size = 1) {
  let a = group(p, x, y, z);
  a.scale.setScalar(size);
  for (let j = 0; j < 2; j++) {
    let b = group(a);
    b.rotation.y = (PI * j) / 2;
    disc(b, 0, 0, 0, 0.23, red, 0.05, 14).scale.y *= 1.16;
    for (let k of [-1, 1])
      box(b, k * 0.079, 0, 0.04, 0.03, 0.45, 0.027, "#ff9140");
  }
  for (let k of [-1, 1]) box(a, 0, k * 0.249, 0, 0.23, 0.066, 0.193, gold);
  box(a, 0, -0.35, 0, 0.046, 0.19, 0.066, red);
}
function awning(g, x, y, z, w, c) {
  let canopy = group(g, x, y, z);
  canopy.rotation.x = 0.245;
  let n = 2 * Math.ceil(w * 1.23) + 1;
  for (let i = 0; i < n; i++) {
    let a = ((i + 0.5) * w) / n - w / 2,
      col = i % 2 ? cream : c;
    box(canopy, a, 0, 0.41, w / n, 0.054, 0.84, col);
    box(canopy, a, -0.069, 0.814, w / n, 0.161, 0.048, col);
    disc(canopy, a, -0.143, 0.813, (w / n) * 0.498, col, 0.045, 16).scale.y *=
      0.46;
  }
}
function apartment(p, w, floors, c, base = 0) {
  let h = floors * 1.37 + base,
    d = 2.85;
  box(p, 0, (h + base) / 2, -d / 2, w, h - base, d, c);
  box(p, 0, h, -d / 2, w + 0.17, 0.16, d + 0.26, cream);
  box(p, 0, h + 0.104, -d / 2, w - 0.25, 0.08, d - 0.23, "#8c9c96");
  box(p, 0, h + 0.35, -2.05, w * 0.56, 0.58, 1.14, c);
  if (rnd() > 0.27) tank(p, w * 0.26, h, -0.8);
  for (let j = 0; j < floors; j++) {
    let y = base + 0.705 + j * 1.37,
      n = Math.max(2, Math.round(w / 1.22));
    for (let i = 0; i < n; i++)
      windowPane(
        p,
        ((i + 0.5) * w) / n - w / 2,
        y,
        0.065,
        (w / n) * 0.675,
        0.79,
      );
    for (let i of [-1, 1])
      box(p, (i * w) / 2, y, -1.45, 0.04, 0.77, 1.94, blue);
    if (j % 2 === 0) {
      box(p, 0, y - 0.525, 0.256, w * 0.945, 0.12, 0.58, paper);
      box(p, 0, y - 0.3, 0.52, w * 0.93, 0.29, 0.066, c);
      box(p, 0, y - 0.139, 0.52, w * 0.95, 0.046, 0.074, wood);
      for (let a of [-0.35, 0.29]) {
        box(p, w * a, y - 0.175, 0.385, 0.34, 0.283, 0.19, brick);
        for (let q = -1; q <= 1; q++)
          disc(
            p,
            w * a + 0.1 * q,
            y + 0.035 - Math.abs(q) * 0.064,
            0.383,
            0.13,
            q ? green : "#acc255",
            0.11,
            9,
          );
      }
    } else {
      box(p, w * 0.35, y - 0.276, 0.216, 0.658, 0.382, 0.239, cream);
      disc(p, w * 0.35, y - 0.267, 0.351, 0.147, blue);
    }
  }
}
function shop(g, w, label, c, side) {
  apartment(g, w, pick([1, 2, 2, 3]), pick(walls), 2.32);
  box(g, 0, 1.17, -1.8, w, 2.34, 2, wood);
  box(g, 0, 1.13, -0.76, w - 0.14, 1.91, 0.05, navy);
  for (let s of [-1, 1])
    box(g, s * (w * 0.5 - 0.132), 1.11, 0.04, 0.236, 2.22, 0.285, cream);
  box(g, 0, 0.071, -0.46, w, 0.146, 1.71, paper);
  box(g, 0, 2.12, 0, w, 0.449, 0.57, wood);
  print(g, 0, 2.14, 0.36, w - 0.11, 0.71, label, c, c === gold ? ink : cream);
  awning(g, 0, 1.81, 0.12, w - 0.18, c);
  box(g, 0, 0.485, 0, w * 0.68, 0.74, 0.55, c);
  for (let i = 0; i < 3; i++)
    box(g, 0, 0.3 + i * 0.24, 0.28, w * 0.621, 0.028, 0.046, paper);
  box(g, 0, 0.892, 0, w * 0.745, 0.132, 0.7, tea);
  for (let j = 0; j < 9; j++) {
    let x = (j - 4) * w * 0.071;
    disc(
      g,
      x,
      1.041,
      0.009,
      0.122,
      j % 3 === 0 ? cream : gold,
      0.206,
      10,
    ).rotation.x = PI / 2;
  }
  if (side)
    print(g, -w * 0.5 + 0.12, 3.39, 0.69, 0.65, 2.06, side, red, cream, true);
  for (let s of [-1, 1]) lantern(g, s * (w / 2 - 0.33), 1.095, 0.739, 0.8);
}
function metro(g) {
  const w = 5.24;
  apartment(g, w, 2, "#d4b68e", 2.6);
  for (let s of [-1, 1]) {
    box(g, s * 2.42, 1.23, -0.85, 0.39, 2.5, 2.38, paper);
    box(g, s * 1.63, 1, -0.86, 0.175, 2, 1.93, "#bbd3c8");
  }
  box(g, 0, 1.2, -2.08, w, 2.4, 0.08, ink);
  for (let i = 0; i < 8; i++)
    box(
      g,
      0,
      0.08 + i * 0.113,
      -0.21 * i,
      3.99,
      0.138,
      0.214,
      i % 2 ? blue : navy,
    );
  for (let x of [-1.06, 0.86])
    box(g, x, 0.85, -0.668, 0.154, 0.12, 2.47, paper).rotation.x = 0.425;
  box(g, 0, 2.42, -1, w + 0.28, 0.38, 3.55, navy);
  print(g, -0.28, 2.36, 0.81, 4.27, 0.646, "頂溪站  Dingxi", navy);
  print(g, 2.146, 2.36, 0.81, 0.564, 0.646, "2", cream, navy);
  box(g, 0, 2.021, 0.763, w, 0.092, 0.16, "#f48c28");
  box(g, -2.45, 1.66, 0.77, 0.094, 3.32, 0.094, navy);
  print(g, -2.45, 3.09, 0.892, 0.965, 0.78, "O04", "#ee7a24");
}
function market(p) {
  for (let x of [-2.7, 2.7]) {
    box(p, x, 1.8, -0.14, 0.29, 3.61, 0.32, red);
    for (let y of [0.31, 2.95, 3.34])
      box(p, x, y, -0.14, 0.45, 0.19, 0.48, gold);
    print(p, x, 1.62, 0.101, 0.431, 2.15, "永平路", green, cream, true);
  }
  box(p, 0, 3.33, -0.11, 6.31, 0.44, 0.53, brick);
  for (let x of [-1.5, -0.5, 0.5, 1.5]) {
    disc(p, x, 3.36, 0.22, 0.642, gold, 0.112);
    disc(p, x, 3.36, 0.292, 0.57, red, 0.066);
    print(p, x, 3.36, 0.402, 0.78, 0.76, "樂華夜市"[x + 1.5], red);
  }
  for (let j = -4; j <= 4; j++) {
    let y = 2.19 + 0.034 * j * j;
    if (j < 4)
      beam(
        p,
        j * 0.57,
        y,
        (j + 1) * 0.57,
        2.19 + 0.034 * (j + 1) ** 2,
        -0.17,
        0.047,
        0.048,
        ink,
      );
    lantern(p, j * 0.57, y - 0.219, -0.17, 0.68);
  }
  for (let i = -1; i <= 1; i++) {
    let g = group(p, i * 1.56, 0, -1.48 - Math.abs(i) * 0.82),
      c = [gold, turq, red][i + 1];
    box(g, 0, 0.54, 0, 1.38, 0.79, 0.78, c);
    for (let s of [-1, 1]) {
      disc(g, 0.49 * s, 0.18, 0.415, 0.17, ink);
      box(g, 0.625 * s, 1.36, 0, 0.05, 1.24, 0.08, wood);
    }
    awning(g, 0, 1.92, -0.45, 1.54, c);
    print(
      g,
      0,
      0.63,
      0.47,
      1.264,
      0.44,
      ["蚵仔煎", "剉 冰", "米 糕"][i + 1],
      cream,
      brick,
    );
    for (let j = -2; j <= 2; j++)
      disc(g, j * 0.231, 1, 0.24, 0.11, j % 2 ? paper : gold, 0.16, 8);
  }
}
function library(p) {
  box(p, 0, 2.14, -1.94, 8.3, 4.28, 3.89, "#d69b72");
  box(p, 0, 4.33, -1.88, 8.67, 0.18, 4.29, paper);
  for (let j = 0; j < 4; j++) {
    box(p, 0, 1.13 + j * 0.861, 0.04, 8.17, 0.51, 0.108, navy);
    box(p, 0, 0.81 + j * 0.861, 0.125, 8.39, 0.133, 0.24, cream);
  }
  for (let j = -7; j <= 7; j++)
    box(p, j * 0.533, 2.14, 0.124, 0.094, 4.2, 0.125, paper);
  box(p, 0, 2.33, 0.21, 3.48, 4.66, 0.63, "#ba7250");
  box(p, 0, 2.25, 0.551, 2.64, 4.35, 0.06, blue);
  for (let i = -3; i <= 3; i++)
    box(p, i * 0.36, 2.25, 0.62, 0.046, 4.31, 0.076, paper);
  for (let j = 0; j < 4; j++)
    box(p, 0, 0.087 + j * 0.122, 1.24 - j * 0.159, 3.65, 0.15, 0.295, paper);
  for (let x of [-1.64, 1.64]) box(p, x, 1.13, 1, 0.16, 2.26, 0.16, cream);
  box(p, 0, 2.244, 0.954, 4.8, 0.16, 1.36, cream);
  print(p, 0, 2.15, 1.68, 4.31, 0.63, "國立臺灣圖書館", brick);
}
function scooter(p, x, z, c) {
  const g = group(p, x, 0, z);
  g.rotation.y = -0.47;
  for (let a of [-0.43, 0.43]) {
    disc(g, a, 0.19, 0, 0.186, ink, 0.14);
    disc(g, a, 0.19, 0.085, 0.11, cream);
  }
  cut(
    g,
    [
      [-0.66, 0.27],
      [-0.48, 0.59],
      [-0.06, 0.55],
      [0.01, 0.29],
      [0.24, 0.29],
      [0.34, 0.77],
      [0.471, 0.73],
      [0.413, 0.275],
      [0.306, 0.19],
      [-0.35, 0.19],
    ],
    c,
    0,
    0,
    0,
    0.3,
  );
  box(g, -0.27, 0.603, 0, 0.59, 0.11, 0.39, ink);
  disc(g, 0.406, 0.82, 0, 0.109, cream, 0.29);
}
export function city(scene) {
  const updates = [];
  function pop(x, z, make, plane = false, delay = 0) {
    let root = group(scene, x, -0.083, z),
      g = group(root);
    root.rotation.y = angle(x);
    make(g);
    batch(g);
    const fly = plane ? messenger(scene, x, z) : null;
    updates.push((now, t) => {
      if (fly) fly(now);
      let f = x < 8 ? 1 : spring((now - x + 5.57 - delay) / 3.69);
      root.visible = Math.abs(x - now) < 24 && f > 0;
      g.rotation.x = ((f - 1) * PI) / 2;
    });
  }
  // Distant blocks create a continuous, denser second row.
  for (let i = -3; i < 22; i++) {
    let x = i * 5.1;
    if (x > 8 && x < 34) continue;
    const h = pick([3, 4, 5, 6]);
    pop(
      x,
      track(x) - 10 - rnd() * 2,
      (g) => apartment(g, 4.97, h, pick(walls)),
      false,
      -3.8,
    );
  }
  for (let [x, w, name, c, side] of [
    [-6, 4.46, "南門書局", turq],
    [-1.42, 4.51, "臺北郵局", green, "郵局"],
    [3, 4.02, "南城花店", red],
    [37.8, 5.6, "世界豆漿大王", red, "豆漿"],
    [42.2, 2.99, "燒餅油條", gold],
    [50.9, 3.63, "茶 行", turq],
    [55.35, 4.43, "韓國街", navy, "中興街"],
    [59.03, 2.64, "服 飾", brick],
    [62.12, 3.33, "青草茶", green],
    [71.78, 3.2, "鹽酥雞", red],
    [76, 4.93, "永貞麵包店", turq],
  ])
    pop(x, track(x) - 3.85, (g) => shop(g, w, name, c, side), x > 8 && w > 3.6);
  pop(46.52, track(46.52) - 3.62, metro, true);
  pop(67, track(67) - 3.31, market, true);
  pop(86, -7.26, library, true);
  pop(86, -2.59, park, false, -0.51);
  for (let x of [94.5, 98, 101.5])
    pop(x, -4, (p) => apartment(p, 3.4, 3, pick(walls)), false, -17);
  for (let x of [92, 94, 96, 98, 100])
    pop(
      x,
      -2.76,
      (p) => {
        tree(p, 0, 0, 3.44 + rnd(), pick([1, 3, 4]));
        bush(p, 0.36, 0.41, 0.87);
      },
      false,
      -17,
    );
  for (let x of [
    -8, -4, 0.93, 5.86, 7.4, 34.62, 40.55, 49.18, 53.16, 60.39, 63.68, 70.2,
    73.45, 78.93, 81, 95, 98,
  ]) {
    pop(
      x,
      track(x) - 2.96,
      (p) => {
        tree(p, 0, 0, 2.05 + rnd() * 1.33, pick([0, 1, 2, 3, 4]));
        for (let i = -1; i <= 1; i++)
          bush(p, i * 0.51, 0.41, 0.36 + rnd() * 0.31);
      },
      false,
      -1.1,
    );
  }
  for (let x of [
    -3.43, 6.76, 36.11, 43.35, 51.98, 57.15, 62.41, 69.57, 74.41, 80.56,
  ]) {
    pop(x, track(x) - 2.62, (g) => {
      box(g, 0, 1.47, 0, 0.068, 2.95, 0.081, navy);
      box(g, 0, 2.94, 0.41, 0.086, 0.095, 0.85, navy);
      box(g, 0, 2.89, 0.82, 0.32, 0.125, 0.41, cream);
      if ([6.76, 57.15, 74.41, 80.56].includes(x))
        print(
          g,
          0,
          2.36,
          0.11,
          1.7,
          0.471,
          x < 9 ? "重慶南路" : x < 60 ? "中興街" : x < 78 ? "永貞路" : "中安街",
          green,
        );
      else scooter(g, 0.66, 0.12, pick([red, turq, gold]));
    });
  }
  return (x, t) => updates.forEach((fn) => fn(x, t));
}
