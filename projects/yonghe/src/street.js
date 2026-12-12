import {
  PI,
  cos,
  sin,
  box,
  disc,
  cut,
  group,
  beam,
  print,
  cream,
  paper,
  ink,
  red,
  green,
  wood,
  blue,
  gold,
} from "./paper";
const dark = "#293647",
  peach = "#eba57a",
  mint = "#72c7b2",
  plum = "#97453d",
  beige = "#cca882";
// Little free-standing cutouts. The scarf, sleeves, market bag and hair
// sit on their own layers so they cast shadows on the card behind them.
export function walker(g, x, y, z, id, turn = 0, size = 1) {
  const a = group(g, x, y, z);
  a.rotation.y = turn;
  a.scale.setScalar(size);
  const shirt = [cream, red, blue, gold, green, "#da8256"][id % 6];
  const stride = id % 2 ? 0.126 : 0.061;
  for (const s of [-1, 1]) {
    beam(
      a,
      s * 0.066,
      0.499,
      s * stride,
      0.076,
      -s * 0.022,
      0.107,
      0.088,
      dark,
    );
    box(a, s * stride + 0.03, 0.044, -s * 0.022, 0.169, 0.083, 0.118, wood);
    box(a, s * stride + 0.03, 0.014, -s * 0.022, 0.172, 0.022, 0.121, paper);
  }
  cut(
    a,
    [
      [-0.146, 0.412],
      [0.156, 0.412],
      [0.134, 0.771],
      [0.055, 0.82],
      [-0.074, 0.82],
      [-0.148, 0.734],
    ],
    shirt,
    0,
    0,
    0,
    0.128,
  );
  box(a, 0, 0.837, 0, 0.098, 0.117, 0.082, peach);
  disc(a, 0, 0.964, 0, 0.149, dark, 0.141, 12);
  disc(a, 0.031, 0.938, 0.046, 0.126, peach, 0.089, 14);
  cut(
    a,
    [
      [-0.142, 0.947],
      [-0.136, 1.036],
      [-0.075, 1.099],
      [0.036, 1.119],
      [0.115, 1.065],
      [0.148, 1.01],
      [0.041, 1.027],
      [-0.05, 0.97],
      [-0.092, 0.9],
    ],
    dark,
    0,
    0,
    0.099,
    0.029,
  );
  if (id % 2) disc(a, -0.129, 1.017, 0, 0.07, dark, 0.118, 9);
  if (id % 3 === 0) {
    box(a, 0.013, 1.058, 0.1, 0.348, 0.026, 0.15, cream);
    box(a, 0, 1.109, 0.05, 0.205, 0.102, 0.163, cream);
    box(a, 0, 1.079, 0.145, 0.212, 0.026, 0.024, red);
  }
  disc(a, 0.099, 0.957, 0.103, 0.013, ink, 0.009, 8);
  beam(a, -0.094, 0.79, 0.1, 0.46, 0.078, 0.027, 0.013, wood);
  beam(a, -0.112, 0.736, -0.141, 0.57, 0.103, 0.1, 0.083, shirt);
  beam(a, -0.141, 0.57, -0.023, 0.488, 0.112, 0.064, 0.075, peach);
  if (id % 2) {
    for (let s of [-1, 1])
      beam(a, -0.03, 0.49, -0.032 + s * 0.08, 0.366, 0.16, 0.016, 0.025, red);
    box(a, -0.03, 0.278, 0.154, 0.251, 0.207, 0.073, cream);
    for (let j = -2; j <= 2; j++)
      box(a, -0.03 + 0.05 * j, 0.278, 0.196, 0.021, 0.204, 0.012, red);
  } else box(a, 0.064, 0.461, 0.106, 0.185, 0.146, 0.069, wood);
}
function postbox(p, x, c) {
  const g = group(p, x, 0.142, 0.717);
  box(g, 0, 0.319, 0, 0.204, 0.624, 0.233, "#556562");
  box(g, 0, 0.776, 0, 0.455, 0.68, 0.36, c);
  box(g, 0, 1.127, 0, 0.48, 0.052, 0.386, c);
  box(g, 0, 0.947, 0.197, 0.346, 0.046, 0.039, ink);
  box(g, 0, 0.997, 0.224, 0.378, 0.023, 0.122, c);
  box(g, 0, 0.766, 0.187, 0.249, 0.141, 0.019, cream);
  for (let j = 0; j < 3; j++)
    box(g, 0, 0.79 - 0.033 * j, 0.201, 0.203, 0.011, 0.013, blue);
  box(g, 0, 0.557, 0.187, 0.342, 0.057, 0.015, "#f1b348");
}
export function storefront(p, w, name) {
  // Separate courses of mosaic tile and a grooved terrazzo threshold.
  for (const s of [-1, 1]) {
    const x = s * (w / 2 - 0.135);
    box(p, x, 0.198, 0.057, 0.274, 0.119, 0.314, beige);
    for (let j = 0; j < 11; j++)
      box(p, x, 0.296 + 0.137 * j, 0.187, 0.225, 0.009, 0.014, beige);
    box(p, x, 0.978, 0.188, 0.009, 1.453, 0.01, beige);
  }
  box(p, 0, 0.084, 0.591, w, 0.113, 0.48, "#cd9574");
  for (let j = 0; j < Math.floor(w * 4); j++)
    box(p, j / 4 - w / 2, 0.143, 0.618, 0.011, 0.009, 0.423, cream);
  box(p, 0, 0.154, 0.801, w, 0.018, 0.047, cream);
  if (name === "臺北郵局") {
    postbox(p, -1.46, red);
    postbox(p, -0.958, green);
    walker(p, 0.833, 0.151, 0.43, 4, -0.26);
  } else if (name === "南城花店") {
    for (let j = -2; j <= 2; j++) {
      const x = j * 0.388;
      box(p, x, 0.326, 0.46, 0.309, 0.371, 0.323, j % 2 ? blue : plum);
      for (let i = -2; i <= 2; i++) {
        const y = 0.862 + 0.124 * cos(i * 3 + j);
        beam(p, x, 0.49, x + i * 0.085, y, 0.476, 0.019, 0.013, green);
        disc(
          p,
          x + i * 0.085,
          y,
          0.475 + 0.021 * i,
          0.092,
          [gold, red, cream][(i + 2) % 3],
          0.055,
          8,
        );
      }
    }
  } else if (name === "世界豆漿大王") {
    walker(p, -1.24, 0.447, -0.065, 0, 0.15, 1.09);
    for (let j = 0; j < 4; j++) {
      const x = 0.62 + 0.389 * j;
      print(
        p,
        x,
        1.546,
        0.022,
        0.326,
        0.683,
        ["豆漿", "燒餅", "油條", "蛋餅"][j],
        cream,
        plum,
        true,
      );
    }
    for (let j = 0; j < 3; j++) {
      box(p, 0.777 + j * 0.535, 0.917, 0.006, 0.443, 0.045, 0.38, wood);
      disc(
        p,
        0.73 + j * 0.535,
        0.994,
        0.047,
        0.096,
        cream,
        0.136,
        12,
      ).rotation.x = PI / 2;
    }
  } else if (name === "韓國街") {
    walker(p, -1.284, 0.154, 0.75, 3, 0.55);
  } else if (
    name === "青草茶" ||
    name === "永貞麵包店" ||
    name === "茶 行" ||
    name === "燒餅油條"
  ) {
    for (let j = 0; j < 3; j++) {
      box(p, 0, 0.428 + j * 0.308, 0.253, w * 0.69, 0.067, 0.44, wood);
      for (let i = -3; i <= 3; i++) {
        const x = i * w * 0.087;
        if (name.includes("茶")) {
          box(
            p,
            x,
            0.576 + j * 0.308,
            0.292,
            0.126,
            0.233,
            0.162,
            (i + j) % 2 ? mint : green,
          );
          box(p, x, 0.704 + j * 0.308, 0.292, 0.103, 0.045, 0.084, gold);
          box(p, x, 0.562 + j * 0.308, 0.381, 0.091, 0.089, 0.018, paper);
        } else
          disc(
            p,
            x,
            0.535 + j * 0.308,
            0.349,
            0.112,
            j === 1 ? beige : gold,
            0.156,
            9,
          );
      }
    }
    walker(p, w * 0.285, 0.154, 0.605, name === "茶 行" ? 4 : 5, -0.22);
  }
}
// Grille, drain pipe, louvres and a folding metal awning.
export function balcony(p, w, h, base, style) {
  const y = base + (h - base) * 0.46;
  const x = w * 0.29;
  for (let j = 0; j < 8; j++) {
    const a = (j * PI) / 4;
    beam(
      p,
      x,
      base + 0.41,
      x + 0.112 * cos(a),
      base + 0.41 + 0.112 * sin(a),
      0.294,
      0.014,
      0.012,
      cream,
    );
  }
  disc(p, x, base + 0.41, 0.31, 0.041, wood, 0.016, 12);
  for (let i = 0; i < 5; i++)
    box(
      p,
      x - 0.215,
      base + 0.319 + i * 0.043,
      0.257,
      0.102,
      0.012,
      0.012,
      blue,
    );
  box(p, -w * 0.454, (base + h) / 2, 0.094, 0.053, h - base, 0.058, "#bbc7b5");
  for (let j = 0; j < 5; j++)
    box(
      p,
      -w * 0.454,
      base + 0.148 + j * 0.462,
      0.103,
      0.084,
      0.035,
      0.081,
      wood,
    );
  const c = style % 2 ? blue : green;
  box(p, 0, h - 0.164, 0.237, w - 0.16, 0.055, 0.463, c).rotation.x = 0.199;
  for (let j = 0; j < Math.floor(w / 0.17); j++)
    box(
      p,
      j * 0.17 - w * 0.5 + 0.155,
      h - 0.126,
      0.239,
      0.022,
      0.025,
      0.466,
      mint,
    ).rotation.x = 0.199;
  if (w > 3.5) {
    const ox = style % 2 ? -0.188 * w : 0.149 * w;
    for (let j = -4; j <= 4; j++) {
      const u = ox + j * 0.141;
      box(p, u, y + 0.513, 0.256, 0.019, 0.793, 0.027, "#397d79");
      if (j < 4) {
        for (let s of [-1, 1]) {
          beam(
            p,
            u,
            y + 0.478,
            u + 0.071,
            y + 0.478 + s * 0.154,
            0.265,
            0.014,
            0.017,
            trimColor,
          );
          beam(
            p,
            u + 0.071,
            y + 0.478 + s * 0.154,
            u + 0.141,
            y + 0.478,
            0.265,
            0.014,
            0.017,
            trimColor,
          );
        }
      }
    }
    box(p, ox, y + 0.904, 0.256, 1.16, 0.042, 0.054, green);
  }
}
const trimColor = "#c7d0ae";
export function crossing(g) {
  box(g, 0, 1.71, -0.014, 0.112, 3.42, 0.119, blue);
  for (let j = 0; j < 7; j++)
    box(
      g,
      0,
      0.264 + j * 0.156,
      -0.014,
      0.132,
      0.15,
      0.142,
      j % 2 ? gold : ink,
    );
  box(g, 0, 3.382, 0.637, 0.088, 0.112, 1.434, blue);
  const signal = group(g, 0, 3.167, 1.373);
  signal.rotation.y = 0.528;
  box(signal, 0, 0, 0, 1.018, 0.392, 0.24, ink);
  for (let j = -1; j <= 1; j++) {
    disc(
      signal,
      j * 0.319,
      0,
      0.134,
      0.119,
      [plum, "#8a743b", "#88e5a3"][j + 1],
      0.061,
      14,
    );
    box(signal, j * 0.319, 0.152, 0.182, 0.28, 0.03, 0.211, ink);
  }
}
export function stacks(p) {
  // Reflections and miniature book spines behind the vertical reading room fins.
  for (let j = 0; j < 4; j++) {
    const y = 0.925 + 0.857 * j;
    for (let i = -6; i <= 6; i++) {
      const x = i * 0.18;
      box(
        p,
        x,
        y + 0.192,
        0.588,
        0.151,
        0.345,
        0.026,
        (j + i) % 3 ? blue : "#568896",
      );
      if (j === 0 || j === 2) {
        box(p, x, y - 0.022, 0.607, 0.187, 0.031, 0.028, wood);
        for (let k = 0; k < 3; k++)
          box(
            p,
            x + (k - 1) * 0.05,
            y + 0.061,
            0.61,
            0.034,
            0.128 + 0.05 * sin(i + j + k),
            0.036,
            [plum, cream, gold, green][(i + 8 + j + k) % 4],
          );
      }
    }
  }
  for (let j = -2; j <= 2; j++)
    box(p, j * 0.397, 1.054, 0.704, 0.037, 1.231, 0.073, trimColor);
  walker(p, 1.146, 0.501, 1.06, 1, -0.348);
  walker(p, -2.114, 0.09, 1.157, 2, 0.56);
}
