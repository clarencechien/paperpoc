// Measured by eye from the exterior photographs in docs/route.md.
// The emulation of glazing uses uncoated blue/green card under die-cut frames.
import {
  PI,
  box,
  group,
  disc,
  print,
  beam,
  cut,
  cream,
  paper,
  ink,
  red,
  wood,
  green,
  gold,
  blue,
} from "./paper";
import { inked } from "./prints";
import { walker } from "./street";
const slate = "#38464c",
  jade = "#5a938f",
  copper = "#b96646",
  porcelain = "#ece6d8",
  aqua = "#add5c6";
function inkText(g, txt, x, y, size, max, c) {
  g.fillStyle = c;
  g.font = "900 " + size + 'px "Noto Sans CJK TC","PingFang TC",sans-serif';
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(txt, x, y, max);
}
function fill(g, c, x = 0, y = 0, w = 512, h = 512) {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
}
export function curtainWall(lib) {
  return inked(
    lib ? "reading-rooms" : "station-tiles",
    (g) => {
      fill(g, lib ? "#82aba2" : "#e9dcc4");
      const rows = lib ? 8 : 5,
        cols = lib ? 25 : 9,
        dx = 512 / cols,
        dy = 512 / rows;
      for (let i = 0; i < cols; i++)
        for (let j = 0; j < rows; j++) {
          const x = i * dx,
            y = j * dy;
          if (lib) {
            fill(
              g,
              ["#285962", "#285358", "#436e72", "#517f7d"][
                (i + Math.floor(j / 2)) % 4
              ],
              x + 1,
              y + 3,
              dx - 2,
              dy * 0.61,
            );
            fill(g, "#719f9b", x + 1, y + 6, dx - 2, 6);
            fill(g, "#bdc8b2", x, y + dy * 0.815, dx, 3);
          } else {
            fill(g, "#9e9180", x, y, 1.5, dy);
            fill(g, "#9e9180", x, y, dx, 1.6);
            if (j % 2 === 1 && i !== 0 && i !== 8) {
              fill(g, slate, x + 3, y + 7, dx - 6, dy - 14);
              fill(g, "#689695", x + 5, y + 10, dx - 10, dy * 0.25);
            }
          }
        }
    },
    1024,
    512,
  );
}
export const stationSign = () =>
  inked(
    "dingxi1",
    (g) => {
      fill(g, "#ef8125");
      fill(g, "#ffaf34", 224, 0, 116, 512);
      for (let i = 0; i < 6; i++) fill(g, "#9c4a23", 84 * i, 0, 1, 512);
      fill(g, slate, 0, 0, 512, 16);
      fill(g, slate, 0, 490, 512, 22);
      inkText(g, "頂 溪 站", 192, 265, 278, 176, "#241e1a");
      inkText(g, "DINGXI", 313, 306, 128, 64, "#241e1a");
    },
    1024,
    144,
  );
export function metro(p) {
  // Street steps rise into the tiled vestibule. The deeper stair descends inside.
  box(p, 0, 1.43, -1.84, 5.19, 2.86, 0.11, "#68533f");
  box(p, 0, 1.35, -1.764, 3.61, 1.65, 0.048, "#29474b");
  for (let j = -3; j <= 3; j++) {
    box(p, j * 0.495, 1.358, -1.73, 0.043, 1.658, 0.031, cream);
    box(p, j * 0.495 + 0.18, 1.871, -1.69, 0.274, 0.092, 0.03, "#f7d878");
  }
  box(p, 0, 0.257, -0.827, 5.18, 0.5, 1.76, "#d6b783");
  for (let j = 0; j < 5; j++) {
    box(
      p,
      0,
      0.092 + j * 0.091,
      0.929 - j * 0.205,
      5.08,
      0.124,
      0.23,
      "#897e70",
    );
    box(
      p,
      0,
      0.151 + j * 0.091,
      1.008 - j * 0.205,
      5.08,
      0.02,
      0.066,
      "#e9c98a",
    );
  }
  for (let s of [-1, 1]) {
    box(p, 2.35 * s, 1.303, -0.761, 0.524, 2.606, 2.968, porcelain);
    for (let k = 1; k < 6; k++)
      box(p, 2.35 * s, k * 0.417, 0.727, 0.515, 0.012, 0.01, wood);
    box(p, 2.34 * s, 1.055, 0.733, 0.102, 1.606, 0.026, slate);
    box(p, 2.01 * s, 1.332, -0.465, 0.113, 1.654, 0.99, "#f8d488");
  }
  for (let x of [-1.96, 0.268, 1.958]) {
    for (let k of [0, 1])
      box(
        p,
        x,
        0.59 + k * 0.345,
        0.915 - k * 0.746,
        0.046,
        0.918,
        0.044,
        slate,
      );
    box(p, x, 1.23, 0.547, 0.073, 0.075, 0.989, ink).rotation.x = 0.434;
  }
  for (let j = 0; j < 9; j++) {
    box(
      p,
      0,
      2.18,
      0.574 - 0.285 * j,
      4.25,
      0.131,
      0.274,
      j % 2 ? "#dca965" : "#dec090",
    );
    if (j % 3 === 0)
      for (let s of [-1, 1])
        box(p, s * 0.917, 2.103, 0.581 - 0.285 * j, 1.297, 0.031, 0.067, cream);
  }
  box(p, 0, 2.737, 0.421, 5.49, 0.414, 1.095, porcelain);
  for (let j = -4; j <= 4; j++)
    box(p, j * 0.614, 2.738, 0.975, 0.017, 0.394, 0.025, "#998875");
  box(p, 0, 2.535, 0.955, 5.51, 0.047, 0.065, ink);
  print(p, -2.277, 2.301, 0.775, 0.535, 0.489, "1", "#ffc33b", "#1a242b");
  print(p, -2.317, 1.638, 0.76, 0.336, 0.303, "O04", "#e58026", cream);
  for (let j = 0; j < 18; j++)
    box(p, (j - 8.5) * 0.206, 0.54, -0.045, 0.172, 0.04, 0.131, gold);
  walker(p, -1.241, 0.395, 0.36, 1, -0.12, 1.19);
  walker(p, -0.635, 0.205, 0.803, 4, 0.36, 1.22);
  walker(p, 0.977, 0.496, -0.149, 3, -0.24, 1.125);
  walker(p, 1.502, 0.285, 0.567, 2, 0.35, 1.16);
}
export function marketSign() {
  return inked(
    "lehua-gate",
    (g) => {
      fill(g, "#403441");
      g.beginPath();
      g.moveTo(16, 299);
      g.lineTo(496, 36);
      g.lineTo(496, 459);
      g.lineTo(16, 459);
      g.closePath();
      g.fillStyle = "#eadcc8";
      g.fill();
      g.lineWidth = 4;
      g.strokeStyle = "#271b26";
      g.stroke();
      inkText(g, "樂華觀光夜市", 191, 119, 202, 269, "#1f1622");
      inkText(g, "樂華觀光夜市", 190, 105, 202, 269, "#ff6b62");
      inkText(g, "樂 華", 444, 298, 144, 76, "#923846");
      inkText(g, "夜 市", 444, 395, 102, 65, "#653435");
    },
    1536,
    384,
  );
}
export function gateway(p) {
  for (let s of [-1, 1]) {
    box(p, 2.876 * s, 1.88, -0.118, 0.18, 3.76, 0.242, slate);
    box(p, 2.876 * s, 0.346, -0.113, 0.316, 0.69, 0.371, "#bbae98");
    box(p, 2.876 * s, 1.75, 0.017, 0.044, 2.013, 0.046, cream);
  }
  for (const y of [2.793, 4.246])
    box(p, 0, y, -0.052, 6.32, 0.056, 0.116, slate);
  // Layered paper rosettes echo the food photographs in hexagonal frames.
  for (let j = 0; j < 11; j++) {
    let x = -2.615 + j * 0.452,
      y = 2.795 + 0.292 + 0.022 * j + (j % 2) * 0.15,
      r = 0.171 + 0.007 * j;
    if (j > 5) y += (j % 2) * 0.23;
    disc(p, x, y, 0.001, r, ink, 0.042, 6).rotation.z = PI / 6;
    disc(
      p,
      x,
      y,
      0.029,
      r * 0.923,
      [blue, "#efb650", plum, green, "#c77c46"][j % 5],
      0.024,
      6,
    ).rotation.z = PI / 6;
    if (j % 3 !== 0) {
      disc(p, x, y, 0.048, r * 0.683, cream, 0.018, 14);
      for (let k = -1; k <= 1; k++)
        disc(
          p,
          x + 0.062 * k,
          y + 0.036 * (k % 2),
          0.065,
          0.048,
          k ? copper : gold,
          0.021,
          7,
        );
    }
  }
  for (let j = 0; j < 3; j++)
    disc(
      p,
      1.087 + 0.433 * j,
      3.132,
      0.034,
      0.158,
      [green, "#c77838", blue][j],
      0.042,
      6,
    );
}
const plum = "#b83d40";
function grille(p, x, y, z, w, h) {
  const screen = group(p, x, y, z);
  box(screen, 0, 0, 0, w, h, 0.044, "#7ea5a0");
  for (let j = 0; j < 4; j++)
    box(screen, w * (j / 3 - 0.5), 0, 0.037, 0.019, h, 0.036, aqua);
  for (let j = 0; j <= 6; j++)
    box(screen, 0, h * (j / 6 - 0.5), 0.038, w, 0.023, 0.029, aqua);
  for (let i = 0; i < 6; i++)
    beam(
      screen,
      -w / 2,
      h * (i / 6 - 0.5),
      w / 2,
      h * ((i + 1) / 6 - 0.5),
      0.052,
      0.021,
      0.025,
      jade,
    );
}
function wing(p, x, w, count, rows, h) {
  box(p, x, h / 2, 0.2, w, h, 0.432, porcelain);
  const dx = w / count,
    dy = h / rows;
  for (let i = 0; i < count; i++) {
    let a = x - w / 2 + dx * (i + 0.5);
    box(p, a - dx * 0.5, h * 0.5, 0.42, 0.009, h, 0.012, "#b2aba0");
    for (let j = 0; j < rows; j++) {
      let b = (j + 0.55) * dy;
      box(p, a, b, 0.422, 0.62 * dx, 0.512 * dy, 0.04, slate);
      box(p, a, b - 0.026, 0.451, 0.564 * dx, 0.391 * dy, 0.021, jade);
      box(p, a, b, 0.468, 0.022, 0.398 * dy, 0.014, porcelain);
      box(p, a, b + 0.06, 0.469, 0.58 * dx, 0.014, 0.012, aqua);
    }
  }
  for (let j = 1; j <= rows; j++)
    box(p, x, j * dy, 0.429, w, 0.016, 0.021, "#b8ada0");
  box(p, x, h + 0.027, 0.049, w + 0.078, 0.063, 1.23, paper);
  box(p, x, h + 0.199, 0.034, w - 0.261, 0.29, 0.72, porcelain);
  box(p, x, h + 0.38, 0.265, w + 0.062, 0.079, 0.748, slate);
}
function arches(p) {
  const w = 5.11,
    h = 1.805,
    count = 11,
    bay = w / count,
    r = 0.159;
  // Each cutout is open all the way to the ground, revealing a shadowed arcade.
  const path = [[0, 0]];
  for (let i = 0; i < count; i++) {
    const x = (i + 0.5) * bay;
    path.push([x - r, 0]);
    for (let k = 0; k <= 10; k++) {
      let a = (k * PI) / 10;
      path.push([x - r * Math.cos(a), 1.144 + r * Math.sin(a)]);
    }
    path.push([x + r, 0]);
    box(p, x - 0.075, 0.805, 0.19, 0.018, 1.523, 0.08, jade);
  }
  path.push([w, 0], [w, h], [0, h]);
  box(p, w / 2, 0.806, 0.143, w, 1.61, 0.06, slate);
  for (let j = 0; j < 3; j++)
    cut(p, path, [wood, "#e8b485", copper][j], 0, 0, 0.25 + 0.067 * j, 0.067);
  box(p, w / 2, h, 0.312, w + 0.076, 0.083, 0.34, paper);
  for (let j = 0; j < count; j++) {
    let x = (j + 0.5) * bay;
    for (let k = 0; k < 9; k++) {
      let a = (k * PI) / 8;
      box(
        p,
        x - 0.197 * Math.cos(a),
        1.144 + 0.197 * Math.sin(a),
        0.424,
        0.066,
        0.063,
        0.024,
        "#d8926b",
      ).rotation.z = -a;
    }
  }
}
export function library(p) {
  // The stone volumes flank the entrance to the left of the long reading wing.
  wing(p, -4.26, 1.68, 3, 5, 4.34);
  wing(p, -0.63, 1.26, 2, 5, 4.34);
  const entrance = group(p, -2.34, 0, 0);
  box(entrance, 0, 1.528, 0.191, 2.193, 3.056, 0.403, ink);
  box(entrance, 0, 3.7, 0.199, 2.204, 1.301, 0.438, porcelain);
  for (let i = -1; i <= 1; i++)
    box(entrance, i * 0.494, 3.82, 0.429, 0.277, 0.4, 0.034, jade);
  for (let s of [-1, 1]) {
    grille(entrance, 1.027 * s, 1.622, 0.568, 0.383, 3.235);
    box(entrance, 0.747 * s, 0.902, 0.94, 0.107, 1.806, 0.128, cream);
    box(entrance, 0.356 * s, 0.705, 0.411, 0.538, 1.289, 0.062, blue);
    box(entrance, 0.356 * s, 0.705, 0.456, 0.042, 1.289, 0.048, aqua);
  }
  grille(entrance, 0, 2.857, 0.578, 1.739, 0.799);
  for (let k = 0; k < 9; k++) {
    const u = k / 8;
    box(
      entrance,
      0,
      1.857 + 0.492 * u ** 2,
      0.665 + 1.246 * u,
      2.74 + 0.297 * u,
      0.084,
      0.176,
      "#958e82",
    ).rotation.x = -Math.atan(0.791 * u);
  }
  box(entrance, 0, 2.367, 1.963, 3.072, 0.079, 0.064, cream);
  for (let j = 0; j < 4; j++)
    box(
      entrance,
      0,
      0.047 + j * 0.068,
      1.766 - 0.264 * j,
      2.03,
      0.112,
      0.325,
      paper,
    );
  for (let s of [-1, 1])
    box(entrance, s * 0.872, 1.147, 1.49, 0.094, 2.25, 0.082, cream);
  for (let i = 0; i <= 5; i++)
    box(p, i * 0.986, 2.8, 0.122, 0.069, 2.29, 0.227, porcelain);
  for (let j = 0; j < 4; j++)
    box(p, 2.5, 1.97 + 0.531 * j, 0.094, 5.06, 0.041, 0.102, aqua);
  arches(group(p, 0, 0, 0.34));
  box(p, 0, 4.871, -1.936, 10.31, 0.118, 4.19, cream);
  box(p, 0.286, 5.056, -2.301, 8.872, 0.264, 2.411, porcelain);
  for (let j = -5; j <= 5; j++)
    box(p, j * 0.742, 5.267, -2.18, 0.461, 0.178, 0.565, "#849c93");
  walker(p, -2.647, 0.234, 1.307, 2, 0.36, 0.84);
  walker(p, -1.251, 0.019, 1.738, 1, -0.67, 0.86);
}
// The red street banner is an original print. The small wooden lintel
// above the sliding doors reads from right to left, as in the entrance photo.
export const soySign = () =>
  inked(
    "soy-284",
    (g) => {
      fill(g, "#94231b");
      fill(g, "#c53022", 4, 17, 504, 475);
      g.strokeStyle = "#e8b262";
      g.lineWidth = 3;
      g.strokeRect(6, 23, 500, 461);
      inkText(g, "世界豆漿大王", 256, 211, 345, 384, "#6a1e1a");
      inkText(g, "世界豆漿大王", 255, 195, 345, 384, "#fff4d4");
      inkText(
        g,
        "Y O N G H E    •    S I N C E    1 9 5 5",
        257,
        417,
        76,
        210,
        "#ffd894",
      );
      for (const x of [37, 475]) {
        g.save();
        g.translate(x, 246);
        g.scale(1, 5.8);
        g.fillStyle = "#f8d387";
        g.beginPath();
        g.arc(0, 0, 23, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = "#b82b21";
        g.beginPath();
        g.arc(0, -1, 17, 0, Math.PI);
        g.fill();
        g.strokeStyle = "#b82b21";
        g.lineWidth = 1.4;
        for (const dx of [-7, 0, 7]) {
          g.beginPath();
          g.moveTo(dx, -4);
          g.bezierCurveTo(dx + 6, -11, dx - 4, -9, dx, -16);
          g.stroke();
        }
        g.restore();
      }
    },
    1536,
    256,
  );
// The dining-room entrance at 282. Recess the tiny saucers behind thin
// wood-coloured fins so their shadows shift as the viewer orbits the model.
function diningRoom(p, onDisplay) {
  const mid = 1.545,
    honey = "#c17c3d",
    dark = "#58301f";
  box(p, mid, 0.956, 0.123, 2.126, 1.603, 0.116, dark);
  for (let side of [-1, 1]) {
    const x = mid + side * 0.761;
    box(p, x, 0.946, 0.195, 0.605, 1.563, 0.052, honey);
    for (let j = 0; j <= 7; j++) {
      const bottom = 0.169 + j * 0.222;
      box(p, x, bottom, 0.288, 0.603, 0.019, 0.166, "#edb364");
      if (j === 7) break;
      for (let k = -1; k <= 1; k++) {
        const dx = x + k * 0.194,
          y = bottom + 0.103;
        const rim = [gold, cream, "#af402c", "#497b7c"][
          (k + 2 * j + 7 + side) % 4
        ];
        disc(p, dx, y, 0.257, 0.081, cream, 0.046, 12);
        disc(p, dx, y, 0.283, 0.063, rim, 0.011, 12);
        disc(p, dx, y, 0.294, 0.051, porcelain, 0.014, 12);
        if ((j + k) % 3 === 0) disc(p, dx, y, 0.304, 0.018, red, 0.01, 8);
      }
    }
    for (let k = -1.5; k <= 1.5; k++)
      box(p, x + k * 0.194, 0.946, 0.287, 0.018, 1.57, 0.18, wood);
    const door = mid + side * 0.218;
    box(p, door, 0.813, 0.232, 0.411, 1.272, 0.063, "#405557");
    box(p, door, 0.488, 0.277, 0.389, 0.574, 0.024, "#72918a");
    beam(
      p,
      door - 0.173,
      0.884,
      door + 0.173,
      1.258,
      0.281,
      0.037,
      0.017,
      aqua,
    );
    disc(p, door, 1.156, 0.306, 0.092, plum, 0.015, 12);
    disc(p, door, 1.156, 0.319, 0.058, "#df6751", 0.012, 8);
    box(p, mid + 0.056 * side, 0.794, 0.305, 0.024, 0.176, 0.054, gold);
  }
  for (const j of [-1, 0, 1])
    box(p, mid + j * 0.438, 0.813, 0.286, 0.034, 1.322, 0.047, ink);
  print(
    p,
    mid,
    1.596,
    0.391,
    0.888,
    0.256,
    "王大漿豆界世",
    "#eca459",
    "#351e15",
  );
  box(p, 0.494, 0.943, 0.416, 0.192, 1.596, 0.153, porcelain);
  // Mount both labels on the front of the display-case post for close inspection.
  const z = onDisplay ? 0.687 : 0.514;
  print(
    p,
    0.494,
    1.573,
    z,
    onDisplay ? 0.279 : 0.213,
    0.155,
    "282",
    green,
    cream,
  );
  print(p, 0.494, 1.152, z, 0.165, 0.52, "外帶", cream, plum, true);
}
export function breakfast(p, onDisplay) {
  diningRoom(p, onDisplay);
  // Folded display case. Narrow rails and a paper canopy leave the baker visible.
  for (let x of [-2.354, 0.515]) {
    box(p, x, 1.378, 0.615, 0.054, 1.046, 0.064, slate);
    box(p, x, 1.725, 0.284, 0.069, 0.064, 0.662, slate);
  }
  box(p, -0.915, 1.722, 0.623, 2.92, 0.069, 0.076, porcelain);
  box(p, -0.915, 1.687, 0.552, 2.79, 0.038, 0.104, "#ffdfa2");
  for (let j = 0; j < 2; j++) {
    box(p, -0.564, 0.27 + 0.216 * j, 0.576, 1.758, 0.037, 0.223, slate);
    for (let i = 0; i < 7; i++) {
      const x = -1.281 + i * 0.239;
      disc(
        p,
        x,
        0.365 + j * 0.216,
        0.595,
        0.096,
        j ? gold : "#df9745",
        0.075,
        10,
      ).scale.y = 0.68;
      for (let k = -1; k <= 1; k++)
        box(
          p,
          x + 0.032 * k,
          0.378 + 0.216 * j,
          0.638,
          0.011,
          0.04,
          0.011,
          cream,
        ).rotation.z = -0.34;
    }
  }
  for (let x of [-1.49, 0.359])
    box(p, x, 0.494, 0.577, 0.046, 0.634, 0.162, blue);
  print(p, -1.908, 0.473, 0.599, 0.507, 0.428, "燒餅", plum, cream);

  for (let s of [-1, 1]) {
    box(p, 2.72 * s, 1.89, 0.313, 0.079, 0.164, 0.702, wood);
    box(p, 2.709 * s, 1.514, 0.618, 0.046, 0.674, 0.056, red);
  }
  for (let j = 0; j < 12; j++) {
    box(
      p,
      -2.572 + 0.469 * j,
      1.834,
      0.453,
      0.466,
      0.038,
      0.826,
      "#eac493",
    ).rotation.x = 0.065;
  }
  box(p, 0, 1.832, 0.851, 5.61, 0.068, 0.057, plum);
  walker(p, -0.619, 0.153, 1.035, 1, -0.628, 1.104);
  walker(p, 0.148, 0.14, 1.06, 2, -0.861, 1.067);
}
