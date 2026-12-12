import { walker, storefront, balcony, crossing, stacks } from "./street";
import {
  T,
  mesh,
  PI,
  cos,
  sin,
  group,
  box,
  cut,
  disc,
  beam,
  print,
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
import { sheet, arrival } from "./flight";
import { facade, detail, banner, masonry } from "./prints";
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

function display(g, x, y, z, w, h, map) {
  return mesh(
    g,
    new T.PlaneGeometry(w, h),
    new T.MeshLambertMaterial({ map }),
    x,
    y,
    z,
  );
}
function steamers(p) {
  for (let j = 0; j < 3; j++) {
    const x = -1.78 + j * 0.75,
      h = 0.915 + 0.118 * (j === 1 ? 4 : 2);
    for (let y = 0.94; y < h; y += 0.118) {
      disc(p, x, y, 0.415, 0.344, tea, 0.114, 20).rotation.x = -PI / 2;
      disc(p, x, y + 0.045, 0.415, 0.348, wood, 0.022, 20).rotation.x = -PI / 2;
    }
    const lid = new T.CircleGeometry(0.332, 36);
    mesh(
      p,
      lid,
      new T.MeshLambertMaterial({ map: detail(4) }),
      x,
      h,
      0.415,
    ).rotation.x = -PI / 2;
  }
  for (let j = 0; j < 3; j++) {
    const x = 0.54 + j * 0.61;
    disc(p, x, 0.56, 0.22, 0.234, brick, 0.063, 16).rotation.x = -PI / 2;
    for (const d of [-0.15, 0.15])
      box(p, x + d, 0.31, 0.22, 0.044, 0.49, 0.08, ink);
  }
  print(p, 2.42, 1.08, 0.32, 0.475, 1.37, "外帶", red, cream, true);
}
function shop(g, w, label, c, side) {
  storefront(g, w, label);
  const soy = label === "世界豆漿大王";
  for (let s of [-1, 1])
    box(g, s * (w * 0.5 - 0.132), 1.11, 0.04, 0.236, 2.22, 0.285, cream);
  box(g, 0, 0.071, -0.46, w, 0.146, 1.71, paper);
  if (soy) {
    box(g, -0.93, 0.46, 0.23, 2.84, 0.78, 0.58, cream);
    box(g, -0.93, 0.86, 0.23, 3, 0.107, 0.68, green);
    for (let j = 0; j < 11; j++)
      box(g, -2.29 + 0.264 * j, 0.46, 0.53, 0.014, 0.67, 0.013, tea);
    for (let j = 0; j < 4; j++)
      box(g, -0.91, 0.18 + 0.18 * j, 0.53, 2.84, 0.013, 0.013, tea);
    steamers(g);
  } else {
    awning(g, 0, 1.79, 0.08, w - 0.22, c);
    for (let s of [-1, 1]) lantern(g, s * (w / 2 - 0.39), 1.146, 0.65, 0.76);
    if (label === "韓國街") {
      for (let j = 0; j < 7; j++) {
        const x = (j - 3) * 0.44;
        cut(
          g,
          [
            [-0.24, 0.98],
            [-0.13, 1.25],
            [0.13, 1.25],
            [0.24, 0.98],
            [0.15, 0.93],
            [0.145, 0.53],
            [-0.145, 0.53],
            [-0.15, 0.93],
          ],
          [paper, red, navy, tea, green][j % 5],
          x,
          0,
          0.34,
          0.065,
        );
      }
      box(g, 0, 1.29, 0.34, 3.33, 0.05, 0.06, wood);
    }
  }
  if (side)
    print(g, -w * 0.5 + 0.31, 3.55, 0.51, 0.58, 2.15, side, red, cream, true);
}
function metro(g) {
  walker(g, -0.48, 0.146, 0.447, 1, -0.22);
  walker(g, 1.51, 0.146, 0.32, 2, 0.181, 1.04);
  for (let j = 0; j < 18; j++)
    box(g, (j - 8.5) * 0.218, 0.184, 0.362, 0.176, 0.031, 0.237, gold);
  for (let s of [-1, 1]) {
    box(g, s * 1.914, 1.276, -0.617, 0.058, 1.106, 1.887, cream);
    for (let j = 0; j < 5; j++)
      box(
        g,
        s * 1.914,
        1.33,
        -j * 0.333,
        0.065,
        0.48,
        0.243,
        j % 2 ? blue : green,
      );
  }
  const w = 5.24;
  for (let s of [-1, 1]) {
    box(g, s * 2.42, 1.23, -0.85, 0.39, 2.5, 2.38, paper);
    box(g, s * 1.63, 1, -0.86, 0.175, 2, 1.93, "#bbd3c8");
    for (let j = 0; j < 6; j++)
      box(g, s * 2.42, 0.35 + j * 0.36, 0.355, 0.36, 0.016, 0.015, "#bf9f7d");
  }
  box(g, 0, 1.2, -2.08, w, 2.4, 0.08, ink);
  for (let i = 0; i < 9; i++) {
    box(
      g,
      0,
      0.159 - i * 0.068,
      -0.22 * i,
      4,
      0.116,
      0.229,
      i % 2 ? blue : navy,
    );
    box(g, 0, 0.214 - i * 0.068, -0.22 * i + 0.094, 4, 0.016, 0.022, paper);
  }
  for (let x of [-1.06, 0.86])
    box(g, x, 0.69, -0.668, 0.113, 0.094, 2.3, paper).rotation.x = -0.29;
  box(g, 0, 2.46, -1, w + 0.28, 0.18, 3.55, navy);
  print(g, 2.146, 2.36, 0.81, 0.564, 0.646, "2", cream, navy);
  box(g, 0, 2.021, 0.763, w, 0.092, 0.16, "#f48c28");
  box(g, -2.45, 1.66, 0.77, 0.094, 3.32, 0.094, navy);
  print(g, -2.45, 3.09, 0.892, 0.965, 0.78, "O04", "#ee7a24");
}
function market(p) {
  walker(p, -0.56, 0, -0.914, 3, 0.17, 1.12);
  walker(p, 0.423, 0, -1.582, 2, -0.21);
  walker(p, 1.172, 0.193, -1.884, 0, 0.45, 1.152);
  for (const sign of [-1, 1]) {
    for (let i = 1; i < 7; i++) {
      const z = -0.95 * i;
      box(p, 1.256 * sign, 1.844, z, 0.023, 0.364, 0.023, wood);
      lantern(p, 1.256 * sign, 1.592, z, 0.573);
    }
  }
  for (let x of [-2.7, 2.7]) {
    box(p, x, 1.8, -0.14, 0.29, 3.61, 0.32, red);
    for (let y of [0.31, 2.95, 3.34])
      box(p, x, y, -0.14, 0.45, 0.19, 0.48, gold);
    print(p, x, 1.62, 0.101, 0.431, 2.15, "永平路", green, cream, true);
  }
  for (let i = 0; i < 3; i++) {
    for (let j of [-1, 1]) {
      const side = group(p, j * 2.04, 0, -1.64 - i * 1.64);
      side.rotation.y = -j * 1.1;
      display(side, 0, 1.72, 0, 1.72, 3.52, facade([0, 3, 5][i]));
      awning(side, 0, 1.73, 0.02, 1.67, [red, green, gold][i]);
    }
  }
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
    let g = group(p, i * 1.46, 0, i === 0 ? -5.19 : -1.63),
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
  stacks(p);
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
  for (let j = -4; j <= 4; j++)
    box(p, j * 0.509, 2.33, 1, 0.075, 0.075, 1.385, cream);
  for (let j = 0; j < 4; j++)
    box(p, 0, 1.22 + j * 0.86, 0.166, 8.24, 0.056, 0.11, "#dbb288");
  box(p, -2.68, 4.53, -2.81, 2.31, 0.52, 1.9, tea);
  box(p, -2.68, 4.81, -2.81, 2.46, 0.084, 2.11, paper);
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

  function pop(x, z, make, delay = 0) {
    let root = group(scene, x, -0.083, z),
      g = group(root);
    root.rotation.y = angle(x);
    make(g);
    batch(g);
    updates.push((now) => {
      const f = x < 8 ? 1 : spring((now - x + 5.57 - delay) / 3.69);
      root.visible = Math.abs(x - now) < 24 && f > 0;
      g.rotation.x = ((f - 1) * PI) / 2;
    });
  }
  const block = (...args) => updates.push(building(scene, ...args));
  // Distant blocks create a continuous, denser second row.
  for (let i = -3; i < 22; i++) {
    let x = i * 5.1;
    if (x > 8 && x < 34) continue;
    const h = pick([3, 4, 5, 6]);
    pop(
      x,
      track(x) - 10 - rnd() * 2,
      (g) => apartment(g, 4.97, h, pick(walls)),
      -5.8,
    );
  }
  for (let x of [5.2, 44.686, 59.909, 74.735])
    pop(x, track(x) - 2.5, crossing, -1.81);
  let shopIndex = 0;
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
    block(
      x,
      track(x) - 3.85,
      w,
      name,
      c,
      side,
      [3, 1, 5, 0, 1, 3, 1, 5, 0, 1, 3][shopIndex++],
    );
  block(46.52, track(46.52) - 3.62, 5.24, "頂溪站", navy, null, 2);
  block(67, track(67) - 3.31, 6.31, "樂華夜市", red, null, 1);
  block(86, -7.26, 8.3, "國立臺灣圖書館", brick, null, 1);
  pop(86, -2.59, park, -4.3);
  for (let x of [94.5, 98, 101.5])
    pop(x, -4, (p) => apartment(p, 3.4, 3, pick(walls)), -17);
  for (let x of [92, 94, 96, 98, 100])
    pop(
      x,
      -2.76,
      (p) => {
        tree(p, 0, 0, 3.44 + rnd(), pick([1, 3, 4]));
        bush(p, 0.36, 0.41, 0.87);
      },
      -17,
    );
  for (let x of [
    -8, -4, 0.93, 5.86, 7.4, 34.62, 41.16, 49.18, 53.16, 60.39, 63.68, 70.2,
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

// Cut up the printed elevations BEFORE folding them. Each atlas rectangle
// belongs to one plane for its entire flight, hinge motion and final pose.
function building(scene, x, z, w, name, c, side, style) {
  const station = name === "頂溪站",
    lib = name === "國立臺灣圖書館",
    gate = name === "樂華夜市",
    soy = name === "世界豆漿大王";
  const end = x < 8 ? -4 : arrival(x) - 0.49;
  const root = group(scene, x, -0.084, z);
  root.rotation.y = angle(x);
  const parts = [],
    folds = [];
  let id = 0;
  function part(o, dt) {
    const phase = x * 0.36 + id++ * 2.4;
    parts.push(
      sheet(root, {
        finish: end + dt,
        span: 2.46 + 0.22 * sin(phase),
        phase,
        accent: id % 2 ? c : green,
        from: id % 3 === 0 ? -1 : 1,
        ...o,
      }),
    );
  }
  function hinge(y, z, t, build) {
    const hinge = group(root, 0, y, z),
      g = group(hinge, 0, -y, -z);
    build(g);
    batch(g);
    folds.push({ hinge, t: end + t });
  }
  const h = lib
    ? 4.28
    : station
      ? 5.86
      : soy
        ? 4.87
        : 4.27 + ((style + 1) % 3) * 0.43;
  const base = station ? 2.6 : 2.32,
    d = lib ? 4.06 : 2.92;
  if (!gate) {
    const n = lib ? 3 : 2,
      off = lib ? 0 : base;
    const face = lib
      ? masonry("#ecbd92")
      : facade(style, 0, style === 2 ? 0.98 : 0.642);
    for (let j = 0; j < n; j++) {
      const mid = (j + 0.5) / n - 0.5;
      part(
        {
          x: mid * w,
          y: (h + off) / 2,
          z: 0,
          w: w / n,
          d: h - off,
          map: face,
          uv: [j / n, 0, (j + 1) / n, 1],
          rise: PI / 2,
        },
        -0.65 + 0.26 * j,
      );
      part(
        {
          x: mid * w,
          y: h,
          z: -d / 2,
          w: w / n,
          d,
          map: detail(style % 2 || lib ? 1 : 0),
          role: "roof",
        },
        -0.05 + 0.16 * j,
      );
    }
    for (let s of [-1, 1]) {
      part(
        {
          x: (s * w) / 2,
          y: h / 2,
          z: -d / 2,
          w: d,
          d: h,
          map: masonry(style % 2 ? "#c48162" : "#e9d4b0"),
          turn: (s * PI) / 2,
          rise: PI / 2,
          role: "return",
        },
        -1.25 + s * 0.19,
      );
    }
    if (!lib && !station) {
      for (let j = 0; j < 2; j++)
        part(
          {
            x: ((j - 0.5) * w) / 2,
            y: base / 2,
            z: soy ? -0.54 : -0.26,
            w: w / 2,
            d: base,
            map: soy ? facade(4, 0.388) : facade(style, 0.63),
            uv: [j * 0.5, 0, j * 0.5 + 0.5, 1],
            rise: PI / 2,
          },
          -1.35 + 0.31 * j,
        );
    }
    hinge(off, 0, -0.31, (g) => {
      for (let j of [-1, 1])
        box(
          g,
          j * w * 0.493,
          (h + off) / 2,
          0.015,
          0.091,
          h - off,
          0.136,
          paper,
        );
      box(g, 0, h - 0.022, 0.016, w + 0.124, 0.113, 0.22, cream);
      box(g, 0, h, -d, w + 0.1, 0.114, 0.14, cream);
      if (!lib) {
        const y = off + (h - off) * 0.46;
        box(g, 0, y, 0.145, w, 0.094, 0.345, paper);
        box(g, 0, y + 0.27, 0.268, w, 0.042, 0.05, wood);
        for (let j = 0; j <= 14; j++)
          box(
            g,
            w * (j / 14 - 0.5),
            y + 0.14,
            0.266,
            0.022,
            0.276,
            0.033,
            green,
          );
        for (let i of [-1, 1]) {
          box(g, i * w * 0.308, y + 0.139, 0.15, 0.42, 0.19, 0.23, brick);
          for (let k of [-1, 0, 1])
            disc(
              g,
              i * w * 0.308 + k * 0.122,
              y + 0.284 + 0.067 * cos(k * 2),
              0.149,
              0.102,
              k === 0 ? green : "#7f9f51",
              0.142,
              10,
            );
        }
        box(g, w * 0.29, off + 0.41, 0.112, 0.61, 0.355, 0.26, cream);
        disc(g, w * 0.29, off + 0.41, 0.263, 0.126, blue, 0.045, 18);
        balcony(g, w, h, off, style);
        tank(g, -w * 0.31, h, -1.74);
      }
    });
  }
  if (gate) {
    for (let j of [-1, 1])
      part(
        {
          x: j * 1.565,
          y: 3.34,
          z: -0.036,
          w: 3.13,
          d: 0.74,
          map: masonry(brick),
          rise: PI / 2,
          role: "architrave",
        },
        -0.39 + 0.15 * j,
      );
    for (let j of [-1, 1])
      part(
        {
          x: j * 1.6,
          y: 0.118,
          z: -3.37,
          w: 3.2,
          d: 6.74,
          map: masonry("#b99976"),
          role: "lane",
        },
        -1.46 + j * 0.32,
      );
    hinge(0, 0, -0.48, market);
  } else if (lib) {
    hinge(0, 0, -0.51, library);
  } else
    hinge(0, 0, -0.81, (g) => (station ? metro(g) : shop(g, w, name, c, side)));
  if (!gate) {
    let width = lib ? 4.31 : station ? 4.27 : w - 0.09;
    const map = banner(
      station ? "頂溪站  Dingxi" : name,
      c,
      c === gold ? ink : cream,
    );
    const n = width > 3.25 ? 2 : 1;
    for (let j = 0; j < n; j++)
      part(
        {
          x: (station ? -0.28 : 0) + width * ((j + 0.5) / n - 0.5),
          y: station ? 2.36 : 2.145,
          z: station ? 0.83 : lib ? 1.68 : 0.36,
          w: width / n,
          d: lib ? 0.63 : station ? 0.645 : 0.736,
          map,
          uv: [j / n, 0, (j + 1) / n, 1],
          rise: PI / 2,
          role: "sign",
          span: 2.09,
        },
        0.08 + j * 0.19,
      );
  }
  return (now, t) => {
    root.visible = Math.abs(now - x) < 24;
    if (!root.visible) return;
    for (const p of parts) p.frame(t);
    for (const { hinge, t: at } of folds) {
      const a = spring((t - at + 0.59) / 0.83);
      hinge.visible = a > 0;
      hinge.rotation.x = ((a - 1) * PI) / 2;
    }
  };
}
export function breakfastModel(parent) {
  const shop = group(parent, 0, 0.084, 1.04);
  const update = building(shop, 0, 0, 5.6, "世界豆漿大王", red, "豆漿", 0);
  update(0, 0);
  // A backboard finishes the normally unseen reverse of the display model.
  const finish = group(shop, 0, -0.084, 0);
  box(finish, 0, 2.427, -2.943, 5.63, 4.86, 0.063, "#c4835e");
  for (let k = -2; k <= 2; k++)
    box(finish, k * 1.302, 2.4, -2.991, 0.06, 4.77, 0.061, paper);
  for (let k = 1; k <= 2; k++)
    box(finish, 0, k * 2.375, -2.981, 5.68, 0.079, 0.117, cream);
  box(finish, 0, 0.009, -1, 5.68, 0.018, 4.053, paper);
  batch(finish);
}
