// 紙上歸途 • A 24 s tabletop film in three continuous movements.
// Warm ivory stock, jade glazing, vermilion shop ink and marigold taxi stock.
// Folded volumes on a printed street, crossed tree cards and four-ply riverbanks.
import * as T from "three";
import { mergeGeometries } from "./vendor/three/BufferGeometryUtils.js";
import { paperSheet, rng } from "./vendor/papercraft/paperkit-2d.js";
import {
  glideSchedule,
  smootherstep,
  polarCameraPos,
} from "./vendor/papercraft/paper-motion.js";

const random = rng(101),
  pick = (a) => a[Math.floor(random() * a.length)],
  S = smootherstep,
  TAU = Math.PI * 2;
const capture = new URLSearchParams(location.search).has("capture");
document.body.classList.toggle("capture", capture);
const output = document.querySelector("#film"),
  ctx = output.getContext("2d");
const renderer = new T.WebGLRenderer({
  antialias: true,
  alpha: false,
  preserveDrawingBuffer: true,
});
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
renderer.setClearColor(0xcbd1b5);
const world = new T.Scene(),
  camera = new T.PerspectiveCamera(30, 16 / 9, 0.1, 170);
world.fog = new T.Fog("#e7d9bb", 42, 115);
const hemi = new T.HemisphereLight("#fff9ef", "#b5c6c1", 1.92);
world.add(hemi);
const sun = new T.DirectionalLight("#fff2d9", 2.85);
sun.position.set(-26, 43, 25);
world.add(sun, sun.target);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, {
  left: -45,
  right: 45,
  top: 32,
  bottom: -32,
  near: 0.1,
  far: 117,
});
sun.shadow.normalBias = 0.025;
sun.shadow.bias = -0.00022;
const tex = new T.CanvasTexture(
  paperSheet({
    size: 256,
    color: "#faf8f1",
    seed: 101,
    grain: 0.034,
    tooth: 0.045,
    mottle: 0.017,
    fibres: 0.77,
  }),
);
tex.wrapS = tex.wrapT = T.RepeatWrapping;
tex.colorSpace = T.SRGBColorSpace;
const baseMat = new T.MeshLambertMaterial({
  map: tex,
  vertexColors: true,
  side: T.DoubleSide,
});
baseMat.shadowSide = T.FrontSide;
sun.shadow.bias = -0.0006;
const cream = "#f2dfaf",
  dark = "#324947",
  jade = "#55998a",
  red = "#b94336",
  gold = "#e8a72e",
  kraft = "#ae8866";
function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  parent.add(g);
  g.position.set(x, y, z);
  return g;
}
const town = group(world);
function piece(p, geo, c, x, y, z, mat = baseMat) {
  if (geo.index) geo = geo.toNonIndexed();
  if (mat === baseMat) {
    const col = new T.Color(c),
      a = new Float32Array(geo.attributes.position.count * 3);
    for (let i = 0; i < a.length; i += 3) {
      a[i] = col.r;
      a[i + 1] = col.g;
      a[i + 2] = col.b;
    }
    geo.setAttribute("color", new T.BufferAttribute(a, 3));
  }
  const m = new T.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  p.add(m);
  return m;
}
function box(p, x, y, z, w, h, d, c) {
  return piece(p, new T.BoxGeometry(w, h, d), c, x, y, z);
}
function cyl(p, x, y, z, rt, rb, h, c, n = 10) {
  return piece(p, new T.CylinderGeometry(rt, rb, h, n), c, x, y, z);
}
function panel(p, x, y, z, points, thick, c) {
  const sh = new T.Shape(points.map(([a, b]) => new T.Vector2(a, b)));
  return piece(
    p,
    new T.ExtrudeGeometry(sh, {
      depth: thick,
      bevelEnabled: false,
      curveSegments: 4,
    }),
    c,
    x,
    y,
    z,
  );
}
function beam(p, a, b, w, d, c) {
  const start = new T.Vector3(...a),
    end = new T.Vector3(...b),
    v = end.clone().sub(start),
    mid = start.addScaledVector(v, 0.5);
  const m = box(p, mid.x, mid.y, mid.z, w, v.length(), d, c);
  m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize());
  return m;
}
function label(
  p,
  x,
  y,
  z,
  w,
  h,
  words,
  bg,
  fg,
  { vertical = false, sub = "", frame = true } = {},
) {
  const ca = document.createElement("canvas");
  ca.width = vertical ? 160 : 768;
  ca.height = Math.max(80, Math.round((ca.width * h) / w));
  const g = ca.getContext("2d"),
    W = ca.width,
    H = ca.height;
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);
  g.fillStyle = "#ffffff19";
  for (let i = 0; i < 600; i++)
    g.fillRect(random() * W, random() * H, 1 + random() * 4, 1);
  if (frame) {
    g.strokeStyle = fg;
    g.lineWidth = Math.min(W, H) * 0.023;
    g.strokeRect(W * 0.035, H * 0.045, W * 0.93, H * 0.91);
  }
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = fg;
  if (vertical) {
    g.font = "bold " + W * 0.68 + 'px "Noto Serif CJK TC",serif';
    [...words].forEach((v, i) =>
      g.fillText(v, W / 2, (H * (i + 0.5)) / [...words].length),
    );
  } else {
    g.font =
      "bold " +
      Math.min(H * (sub ? 0.55 : 0.73), W / (words.length + 0.45)) +
      'px "Noto Serif CJK TC",serif';
    g.fillText(words, W / 2, H * (sub ? 0.4 : 0.51), W * 0.91);
    if (sub) {
      g.font =
        "600 " + Math.min(H * 0.18, (W / sub.length) * 1.65) + "px sans-serif";
      g.fillText(sub, W / 2, H * 0.8, W * 0.9);
    }
  }
  const map = new T.CanvasTexture(ca);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const material = new T.MeshLambertMaterial({ map });
  box(p, x, y, z - 0.04, w + 0.055, h + 0.06, 0.075, kraft);
  const m = piece(
    p,
    new T.PlaneGeometry(w, h),
    null,
    x,
    y,
    z + 0.004,
    material,
  );
  m.castShadow = false;
  return m;
}
// Batch the rigid faces together while preserving the independently hinged objects.
function bake(g) {
  g.updateWorldMatrix(true, true);
  const inv = g.matrixWorld.clone().invert(),
    bins = new Map();
  g.traverse((m) => {
    if (!m.isMesh) return;
    const geom = m.geometry.clone();
    geom.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, m.matrixWorld));
    if (!bins.has(m.material)) bins.set(m.material, []);
    bins.get(m.material).push(geom);
  });
  g.clear();
  for (const [mat, geos] of bins) {
    const m = new T.Mesh(mergeGeometries(geos), mat);
    m.castShadow = m.receiveShadow = true;
    g.add(m);
    for (const geom of geos) geom.dispose();
  }
}
const hinges = [];
function fold(p, t, angle = -1.32) {
  hinges.push({ p, t, angle });
  return p;
}
function hingeAngle(t) {
  if (t <= 0) return 1;
  if (t >= 1.4) return 0;
  return Math.exp(-4.8 * t) * Math.cos(7 * t) * (1 - S(0.95, 1.4, t));
}
function roadZ(x) {
  return 1.2 + 1.05 * Math.sin(x * 0.14);
}
function roadY(x) {
  return 0.19 + 1.85 * (1 - S(8, 13, Math.abs(x)));
}
function bank(z) {
  return 0.8 * Math.sin(z * 0.17) + 0.35 * Math.sin(z * 0.49);
}
function strip(fnLeft, fnRight, from, to, steps, c) {
  const pos = [],
    uv = [];
  for (let i = 0; i < steps; i++) {
    const a = from + ((to - from) * i) / steps,
      b = from + ((to - from) * (i + 1)) / steps;
    for (const q of [
      fnLeft(a),
      fnRight(a),
      fnLeft(b),
      fnRight(a),
      fnRight(b),
      fnLeft(b),
    ]) {
      pos.push(...q);
      uv.push(q[0] / 4, q[2] / 4);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  piece(town, geo, c, 0, 0, 0);
}
box(town, 0, -0.43, 0, 250, 0.4, 180, "#c1cba4");
strip(
  (z) => [bank(z) - 7.85, -0.025, z],
  (z) => [bank(z) + 7.85, -0.025, z],
  -90,
  90,
  230,
  "#68abb3",
);
for (const side of [-1, 1]) {
  for (const [dist, width, y, col] of [
    [7.4, 0.19, 0.006, "#acd0ba"],
    [7.73, 0.2, 0.023, "#ece0bb"],
    [8.08, 0.55, 0.052, "#a3b783"],
    [8.8, 0.9, 0.066, "#b7c697"],
  ]) {
    strip(
      (z) => [bank(z) + side * dist - width, y, z],
      (z) => [bank(z) + side * dist + width, y, z],
      -88,
      88,
      190,
      col,
    );
  }
}
for (let n = 0; n < 740; n++) {
  const z = random() * 85 - 40,
    x = bank(z) + (random() - 0.5) * 13.7;
  const len = 0.18 + random() ** 2 * 1.65;
  box(
    town,
    x,
    0.003,
    z,
    len,
    0.015,
    0.028 + random() * 0.045,
    pick(["#b8d8c7", "#448e8c", "#8cc2b2"]),
  ).rotation.y = random() * 0.13 - 0.06;
}
function roadBand(offset, width, elev, color) {
  strip(
    (x) => [x, roadY(x) + elev, roadZ(x) + offset - width / 2],
    (x) => [x, roadY(x) + elev, roadZ(x) + offset + width / 2],
    -85,
    80,
    370,
    color,
  );
}
roadBand(0, 4.05, 0, "#696e68");
for (const side of [-1, 1]) {
  roadBand(side * 2.22, 0.39, -0.025, "#d7c9a9");
  roadBand(side * 1.88, 0.06, 0.014, "#efe3bc");
  roadBand(side * 0.075, 0.065, 0.018, "#ecbe5f");
}
// A single ruled strip for each girder face keeps both ramps continuous.
for (const side of [-1, 1]) {
  strip(
    (x) => [x, roadY(x) - 0.035, roadZ(x) + side * 2.42],
    (x) => [x, roadY(x) - 0.37, roadZ(x) + side * 2.42],
    -85,
    80,
    370,
    "#969d91",
  );
  strip(
    (x) => [x, roadY(x) - 0.06, roadZ(x) + side * 2.425],
    (x) => [x, roadY(x) - 0.105, roadZ(x) + side * 2.425],
    -85,
    80,
    370,
    "#d3c7aa",
  );
  strip(
    (x) => [x, roadY(x) - 0.37, roadZ(x) + side * 2.42],
    (x) => [x, roadY(x) - 0.39, roadZ(x)],
    -85,
    80,
    370,
    "#8e9587",
  );
  for (const [a, b] of [
    [-85, -11.7],
    [11.7, 80],
  ]) {
    strip(
      (x) => [x, 0.075, roadZ(x) + side * 2.45],
      (x) => [x, 0.075, roadZ(x) + side * 5.7],
      a,
      b,
      90,
      "#d8c8a9",
    );
    for (let x = a; x < b; x += 1.32) {
      const z = roadZ(x) + side * 4.1;
      box(town, x, 0.085, z, 0.025, 0.012, 3.15, "#c6b99b");
    }
  }
}
for (let x = -8.6; x < 9; x += 3.45) {
  const z = roadZ(x);
  for (const dz of [-1.35, 1.35]) {
    cyl(town, x, 0.85, z + dz, 0.39, 0.48, 1.7, "#aea98f", 8);
    cyl(town, x, 0.18, z + dz, 0.56, 0.63, 0.3, "#a39d86", 8);
  }
  box(town, x, 1.59, z, 0.84, 0.38, 4.6, "#c0b99c");
}
for (const side of [-1, 1]) {
  const zAt = (x) => roadZ(x) + side * 2.36;
  for (let x = -12; x < 12; x += 1) {
    box(town, x, roadY(x) + 0.37, zAt(x), 0.115, 0.75, 0.14, "#74938a");
    for (const ht of [0.31, 0.71])
      beam(
        town,
        [x, roadY(x) + ht, zAt(x)],
        [x + 1, roadY(x + 1) + ht, zAt(x + 1)],
        0.09,
        0.1,
        ht > 0.5 ? "#a8ba9e" : "#93ada0",
      );
  }
}
function crossing(x) {
  for (let j = 0; j < 10; j++)
    box(town, x, 0.216, roadZ(x) - 1.66 + j * 0.368, 1, 0.02, 0.185, "#e5dbbe");
}
crossing(-24.5);
crossing(19.6);
function lamp(x, z, y) {
  box(town, x, y + 0.12, z, 0.28, 0.24, 0.28, "#a39579");
  box(town, x, y + 1.63, z, 0.095, 3.25, 0.105, "#73817b");
  beam(
    town,
    [x, y + 3.22, z],
    [x + 0.35, y + 3.51, z - 0.43],
    0.085,
    0.1,
    "#73817b",
  );
  box(town, x + 0.35, y + 3.48, z - 0.45, 0.43, 0.12, 0.24, "#e8cca0");
}
for (let x = -36; x < 40; x += 4.8) lamp(x, roadZ(x) - 2.34, roadY(x));
function signal(x) {
  const z = roadZ(x) - 2.7;
  box(town, x, 1.7, z, 0.13, 3.4, 0.13, "#67766b");
  beam(town, [x, 3.36, z], [x, 3.36, z + 2.2], 0.12, 0.12, "#7c8273");
  const g = group(town, x, 3.34, z + 2.03);
  box(g, 0, 0, 0, 0.99, 0.36, 0.29, dark);
  for (let i = 0; i < 3; i++)
    cyl(
      g,
      -0.33 + i * 0.33,
      0.007,
      0.16,
      0.112,
      0.112,
      0.05,
      ["#935941", "#b89953", "#8bb67a"][i],
      12,
    ).rotation.x = Math.PI / 2;
}
signal(-23.9);
signal(20.1);
function frustum(p, x, y, z, a, b, h, c, depth = 1) {
  const g = new T.CylinderGeometry(
    a / Math.SQRT2,
    b / Math.SQRT2,
    h,
    4,
    1,
    false,
    Math.PI / 4,
  );
  const m = piece(p, g, c, x, y, z);
  m.scale.z = depth;
  return m;
}
function tower() {
  const p = group(town, -28, 0.1, -5.9);
  box(p, 0, 0.27, 0, 6.2, 0.54, 4.6, "#c9c6a8");
  box(p, 0, 0.62, 0, 5.2, 0.19, 4.05, cream);
  frustum(p, 0, 2, 0, 2.18, 3.65, 2.78, "#5b9a8e", 0.9);
  for (let j = 0; j < 8; j++) {
    const y = 3.36 + j * 1.22,
      w = 2.72 - 0.035 * j,
      b = w * 0.76;
    frustum(p, 0, y + 0.56, 0, w, b, 1.13, j % 2 ? "#53998d" : "#69a89c");
    for (let k = 1; k <= 3; k++) {
      const level = k * 0.245,
        wd = b + ((w - b) * level) / 1.13;
      frustum(p, 0, y + level, 0, wd + 0.025, wd + 0.025, 0.042, "#b3c7ab");
    }
    for (const edge of [-1, 1]) {
      for (const f of [-0.34, 0, 0.34])
        beam(
          p,
          [f * b, y + 0.03, (edge * b) / 2],
          [f * w, y + 1.11, (edge * w) / 2],
          0.043,
          0.044,
          "#316d68",
        );
      beam(
        p,
        [edge * b * 0.5, y, b * 0.5],
        [edge * w * 0.5, y + 1.12, w * 0.5],
        0.105,
        0.1,
        "#aec7ad",
      );
    }
    box(p, 0, y + 1.14, 0, w + 0.13, 0.115, w + 0.13, "#386c63");
    box(p, 0, y + 1.21, 0, w + 0.16, 0.045, w + 0.16, "#d5c998");
  }
  const top = 3.36 + 8 * 1.22;
  frustum(p, 0, top + 0.49, 0, 0.92, 1.24, 1, "#559382");
  box(p, 0, top + 1.03, 0, 0.99, 0.12, 0.99, cream);
  cyl(p, 0, top + 1.47, 0, 0.19, 0.39, 0.8, "#7f9f89", 8);
  cyl(p, 0, top + 2.28, 0, 0.04, 0.1, 0.97, kraft, 6);
  cyl(p, 0, 3.15, 1.51, 0.32, 0.32, 0.09, "#e2b462", 16).rotation.x =
    Math.PI / 2;
  cyl(p, 0, 3.15, 1.57, 0.17, 0.17, 0.03, "#698f82", 12).rotation.x =
    Math.PI / 2;
  label(p, 0, 1.18, 1.81, 1.62, 0.64, "101", "#326c64", "#ffedb8");
}
tower();
const apartments = [
  "#c68e72",
  "#dabd96",
  "#afb9a0",
  "#b8bbaa",
  "#d7ab82",
  "#e1c8a4",
  "#9daea3",
];
const roofs = ["#647f74", "#ba6959", "#8a9082", "#bc936c"];
function house(x, z, w, d, h, kind = 0) {
  const rising = [-22.1, -17.6, 13.8, 17.75].includes(x);
  const g = group(rising ? world : town, x, -0.06, z),
    skin = pick(apartments),
    cap = pick(roofs),
    f = d / 2;
  box(g, 0, h / 2, 0, w, h, d, skin);
  box(g, 0, h - 0.01, 0, w + 0.18, 0.19, d + 0.15, cap);
  box(g, 0, h + 0.11, 0, w + 0.1, 0.07, d + 0.09, cream);
  box(g, -w * 0.03, h + 0.16, 0.04, w * 0.8, 0.12, d * 0.7, "#b0aa91");
  if (kind % 3 !== 2) {
    const cx = w * 0.22;
    box(g, cx, h + 0.39, -0.14, 0.74, 0.49, 0.78, "#b5aa8b");
    cyl(g, cx, h + 0.97, -0.14, 0.41, 0.41, 0.66, "#a6aaa1", 10);
    for (const k of [-0.23, 0.14])
      cyl(g, cx, h + 1 + k, -0.14, 0.43, 0.43, 0.047, "#d6ceae", 10);
    cyl(g, cx, h + 1.34, -0.14, 0.14, 0.43, 0.14, "#a4a99b", 10);
  }
  const floors = Math.max(1, Math.floor(h / 1.3)),
    cols = Math.max(2, Math.floor(w / 1.15));
  for (let j = 0; j < floors; j++) {
    const yy = ((j + 0.53) * h) / floors;
    for (let k = 0; k < cols; k++) {
      const xx = ((k + 0.5) / cols - 0.5) * w,
        ww = (w / cols) * 0.69,
        hh = Math.min(0.83, (h / floors) * 0.61);
      box(g, xx, yy, f + 0.013, ww + 0.12, hh + 0.1, 0.068, "#f0dcb5");
      box(
        g,
        xx,
        yy + 0.005,
        f + 0.064,
        ww,
        hh,
        0.049,
        pick(["#537d78", "#738f85", "#597475", "#a1aa93"]),
      );
      box(g, xx + 0.06, yy, f + 0.095, 0.047, hh, 0.03, "#cfbf9f");
      if ((j + k + kind) % 4 === 0) {
        box(g, xx + 0.16, yy - hh * 0.64, f + 0.14, 0.34, 0.2, 0.23, "#c6bb9d");
        box(
          g,
          xx + 0.16,
          yy - hh * 0.64,
          f + 0.263,
          0.22,
          0.09,
          0.025,
          "#868e7d",
        );
      }
    }
    if (kind % 3 === 1 && j > 0) {
      box(g, 0, yy - 0.38, f + 0.18, w * 0.93, 0.11, 0.57, cream);
      box(g, 0, yy - 0.18, f + 0.45, w * 0.9, 0.31, 0.07, cap);
    }
    for (const s of [-1, 1])
      for (const zz of [-0.23, 0.23])
        box(g, s * (w / 2 + 0.012), yy, d * zz, 0.046, 0.63, 0.49, "#748e84");
  }
  if (kind % 3 === 0) {
    box(g, 0, 0.92, f + 0.33, w + 0.12, 0.13, 0.84, cap);
    for (const s of [-1, 1])
      box(g, s * w * 0.45, 0.42, f + 0.63, 0.1, 0.84, 0.1, cream);
  }
  if (z > -8 && Math.abs(x + 28) > 2) {
    const store = {
      "-39": "書屋",
      "-34": "日光花店",
      "-22.1": "信義書房",
      "-17.6": "茶 行",
      13.8: "南北雜貨",
      17.75: "修 理",
      22: "新生布莊",
      32: "春 日 茶 行",
      37: "理 髮",
    }[x];
    if (store) {
      const c = kind % 2 ? "#427d76" : "#ab5745";
      label(g, 0, 1.4, f + 0.123, w * 0.88, 0.49, store, c, "#f7eac7", {
        frame: false,
      });
      for (let j = 0; j < 9; j++) {
        const m = box(
          g,
          (w * (j - 4)) / 9,
          1.04,
          f + 0.31,
          w / 9,
          0.08,
          0.75,
          j % 2 ? cream : c,
        );
        m.rotation.x = 0.18;
      }
    }
  }
  if (rising) {
    bake(g);
    fold(g, { "-22.1": 1.55, "-17.6": 3.4, 13.8: 14.0, 17.75: 15.6 }[x], -1.2);
  }
}
for (const [x, z, w, d, h, k] of [
  [-53, -6.8, 4.4, 4, 3.2, 2],
  [-47.8, -6.3, 4.6, 4, 5.4, 1],
  [-43.3, -6, 3.6, 3.8, 4.2, 0],
  [-39, -6, 4.1, 4, 6.4, 1],
  [-34, -4.9, 4, 3.4, 4.1, 0],
  [-22.1, -6.2, 3.4, 3.1, 4.2, 2],
  [-17.6, -6.3, 3.8, 3.9, 3.5, 1],
  [-51, -13, 5.2, 4, 7, 2],
  [-44, -12.6, 4, 4, 6, 0],
  [-39, -12, 4, 5, 8, 1],
  [-33, -13, 4, 3.5, 6.2, 1],
  [-24, -14, 3.8, 4, 7.3, 2],
  [-18.8, -13, 3.7, 4.2, 6.7, 0],
  [-14.6, -11.4, 2.65, 3.2, 3.2, 1],
  [13.8, -4.6, 3.4, 2.7, 3.25, 0],
  [17.75, -5, 3.6, 3.5, 4.4, 1],
  [22, -6.8, 3.8, 3.6, 5.9, 1],
  [32, -4.4, 4.2, 3.3, 4.75, 1],
  [37, -5, 4.6, 3.4, 5.35, 0],
  [13.6, -11, 3.8, 3.2, 5.4, 2],
  [18.3, -12.1, 4, 4, 6.2, 1],
  [24, -12.6, 4.5, 3.5, 6.9, 0],
  [29.3, -11, 4.4, 3.7, 5.6, 1],
  [35, -12, 4.8, 4, 7.4, 0],
])
  house(x, z, w, d, h, k);
for (let x = -76; x < 65; x += 3.8 + random() * 1.8) {
  if (Math.abs(x) < 9) continue;
  house(
    x,
    -20 - random() * 3,
    3 + random(),
    3.5,
    2.6 + random() * 4,
    Math.floor(random() * 4),
  );
}
function hill(z, h, col, seed) {
  const r = rng(seed),
    pts = [[-85, -1]];
  for (let x = -85; x <= 85; x += 2) {
    pts.push([
      x,
      h +
        1.7 * Math.sin(x * 0.13 + seed) +
        1.1 * Math.sin(x * 0.29) +
        r() * 0.68,
    ]);
  }
  pts.push([85, -1]);
  panel(town, 0, 0, z, pts, 0.12, col);
}
hill(-41, 8.5, "#8fa89a", 55);
hill(-35, 7, "#779889", 91);
hill(-31, 5, "#90a988", 22);
function tree(x, z, size, color, activeAt = null) {
  const g = group(activeAt == null ? town : world, x, 0.08, z);
  const shades = [color, pick(["#7f9b66", "#9eae72", "#84a178"])];
  box(g, 0, size * 0.3, 0, 0.15 * size, size * 0.6, 0.14 * size, "#98775b");
  for (let face = 0; face < 2; face++) {
    const leaf = group(g, 0, 0, 0);
    leaf.rotation.y = 0.26 + face * 1.57;
    const crown = [],
      N = 28;
    for (let i = 0; i < N; i++) {
      const a = (TAU * i) / N,
        r =
          1 +
          0.085 * Math.sin(a * 6 + 0.7) +
          0.085 * Math.cos(a * 4) +
          random() * 0.065;
      crown.push([
        Math.cos(a) * 0.53 * size * r,
        (0.85 + 0.57 * Math.sin(a) * r) * size,
      ]);
    }
    panel(leaf, 0, 0, -0.035, crown, 0.07, shades[face]);
    beam(
      leaf,
      [0, 0.25 * size, 0.065],
      [0.04 * size, 0.92 * size, 0.065],
      0.05 * size,
      0.028,
      "#97875e",
    );
    for (let i = 0; i < 12; i++) {
      const yy = (0.61 + random() * 0.68) * size,
        xx = (random() - 0.5) * 0.66 * size;
      const s = 0.12 * size * (0.7 + random() * 0.6),
        c = pick(["#c5c486", "#a7b47a", "#628b6a"]);
      panel(
        leaf,
        xx,
        yy,
        0.049,
        [
          [0, 0],
          [s * 0.18, s * 0.48],
          [s * 0.85, s * 0.65],
          [s, s * 0.6],
          [s * 0.72, s * 0.1],
        ],
        0.016,
        c,
      );
    }
  }
  if (activeAt != null) {
    bake(g);
    fold(g, activeAt);
  }
}
for (let x = -62; x < 55; x += 2.1 + random() * 1.6) {
  if (Math.abs(x) < 8.9) continue;
  const z = -1.9 - random() * 1.9;
  if ((x > 23 && x < 31) || (x > -30 && x < -26)) continue;
  tree(
    x,
    z,
    1.05 + random() * 0.72,
    pick(["#698c68", "#7a9869", "#95a771"]),
    x > -25 && x < 21 ? (x + 28) * 0.37 : null,
  );
}
for (let i = 0; i < 180; i++) {
  const z = -29 + random() * 54,
    s = random() < 0.5 ? -1 : 1,
    x = bank(z) + s * (8.8 + random() * 3.5);
  if (Math.abs(z - roadZ(x)) < 3.4) continue;
  tree(x, z, 0.48 + random() * 0.95, pick(["#77956e", "#95a675", "#9aa974"]));
}
for (const side of [-1, 1])
  for (let j = 0; j < 57; j++) {
    const x = side * (12 + random() * 40),
      z = (j % 2 === 0 ? 1 : -1) * (8 + random() * 11);
    if (z < 0) continue;
    tree(x, z, 1.1 + random() * 2.05, pick(["#769168", "#759073", "#91a371"]));
  }
// The breakfast shop uses a real recessed arcade, a fabric-paper valance and a stack of steamers.
const shop = group(town, 26.8, 0, -2.48);
box(shop, 0, 1.7, -0.55, 5.3, 3.4, 2.65, "#dbb58d");
box(shop, 0, 3.52, 0.02, 5.65, 0.24, 3.9, "#7c9989");
for (const x of [-2.42, 2.42]) {
  box(shop, x, 1.21, 1.48, 0.24, 2.44, 0.24, cream);
  box(shop, x, 0.21, 1.48, 0.36, 0.42, 0.37, "#a08a73");
}
for (const x of [-1.55, 0.04, 1.55]) {
  box(shop, x, 1.08, 0.805, 1.35, 1.96, 0.1, "#56736a");
  box(shop, x, 1.31, 0.875, 1.12, 1.03, 0.035, "#a1b6a2");
  box(shop, x, 1.32, 0.91, 0.05, 1.05, 0.03, cream);
}
label(shop, 0, 2.9, 1.76, 5.19, 0.91, "永 和 豆 漿", "#a53e32", "#fff0c4", {
  sub: "YONGHE  •  SOY MILK",
  frame: true,
});
const canopy = group(world, 26.8, 2.49, -0.72);
for (let i = 0; i < 15; i++) {
  const c = i % 2 ? "#e7d8b7" : "#be6550",
    x = (i - 7) * 0.352;
  const m = box(canopy, x, -0.15, 0.42, 0.35, 0.08, 0.94, c);
  m.rotation.x = 0.31;
  panel(
    canopy,
    x,
    -0.31,
    0.86,
    [
      [-0.175, 0],
      [0.175, 0],
      [0.175, -0.16],
      [0.12, -0.22],
      [-0.09, -0.22],
      [-0.175, -0.16],
    ],
    0.045,
    c,
  );
}
bake(canopy);
fold(canopy, 18.15, -1.38);
for (const x of [-2.12, 2.13]) {
  box(shop, x, 2.22, 1.56, 0.027, 0.4, 0.026, kraft);
  cyl(shop, x, 1.9, 1.57, 0.21, 0.29, 0.31, "#c8583f", 8);
  cyl(shop, x, 1.66, 1.57, 0.29, 0.18, 0.18, "#bd4e39", 8);
  cyl(shop, x, 1.53, 1.57, 0.1, 0.1, 0.09, gold);
  box(shop, x, 1.41, 1.57, 0.035, 0.19, 0.035, red);
}
box(shop, -0.76, 0.66, 1.68, 2.7, 0.15, 0.78, "#925e46");
box(shop, -0.76, 0.28, 1.65, 2.36, 0.57, 0.55, red);
for (let k = 0; k < 3; k++) {
  cyl(shop, -1.22, 0.83 + 0.15 * k, 1.73, 0.36, 0.35, 0.145, "#d0a563", 14);
  cyl(shop, -1.22, 0.86 + 0.15 * k, 1.73, 0.368, 0.368, 0.032, "#9a704a", 14);
}
for (const x of [-0.62, -0.26, 0.1])
  cyl(shop, x, 0.84, 1.83, 0.13, 0.075, 0.17, cream, 12);
const blade = group(world, 29.25, 0.05, -0.52);
box(blade, 0, 2.22, 0, 0.12, 4.42, 0.12, "#726e57");
label(blade, 0, 3.6, 0.09, 0.7, 2.38, "燒餅油條", "#347a70", "#ffebbc", {
  vertical: true,
});
bake(blade);
fold(blade, 17.38);
function scooter(x, z, angle, c) {
  const s = group(town, x, 0.1, z);
  s.rotation.y = angle;
  for (const dx of [-0.4, 0.43]) {
    cyl(s, dx, 0.23, 0, 0.23, 0.23, 0.15, dark, 10).rotation.x = Math.PI / 2;
    cyl(s, dx, 0.23, 0.081, 0.11, 0.11, 0.02, cream, 10).rotation.x =
      Math.PI / 2;
  }
  panel(
    s,
    0,
    0,
    -0.13,
    [
      [-0.57, 0.35],
      [-0.52, 0.62],
      [-0.2, 0.7],
      [0, 0.59],
      [0.05, 0.37],
      [0.24, 0.37],
      [0.35, 0.88],
      [0.47, 0.9],
      [0.51, 0.68],
      [0.43, 0.3],
      [0.11, 0.26],
      [-0.24, 0.33],
    ],
    0.27,
    c,
  );
  box(s, -0.24, 0.71, 0, 0.53, 0.11, 0.3, dark);
  box(s, 0.42, 0.92, 0, 0.15, 0.12, 0.42, cream);
}
scooter(23.8, -0.95, -0.28, "#82a398");
scooter(31.1, -0.44, 0.22, "#bf6957");
scooter(-20.7, -2.03, 0.4, jade);
function bridgeSign(x, side) {
  const z = roadZ(x) + side * 2.42,
    y = roadY(x);
  box(town, x, y + 0.55, z, 0.19, 1.11, 0.23, "#9c9b83");
  label(
    town,
    x,
    y + 1.16,
    z + 0.13,
    1.91,
    0.65,
    "福 和 橋",
    "#42796e",
    "#f8e9b9",
  );
}
bridgeSign(-8.4, -1);
bridgeSign(7.7, -1);
label(town, 16.2, 2.4, -2.46, 2.57, 0.82, "永和區", "#42766e", "#fbebbc", {
  sub: "YONGHE DISTRICT",
});
for (const x of [15.3, 17.1])
  box(town, x, 1.14, -2.55, 0.1, 2.4, 0.1, "#858673");
const taxi = group(world);
const tire = "#3d4947";
const wheelGroups = [];
for (const x of [-0.82, 0.86])
  for (const z of [-0.55, 0.55]) {
    const wh = group(taxi, x, 0.36, z);
    wheelGroups.push(wh);
    cyl(wh, 0, 0, 0, 0.337, 0.337, 0.19, tire, 16).rotation.x = Math.PI / 2;
    const s = Math.sign(z);
    cyl(wh, 0, 0, 0.105 * s, 0.195, 0.195, 0.026, "#d9c8a4", 12).rotation.x =
      Math.PI / 2;
    cyl(wh, 0, 0, 0.126 * s, 0.086, 0.086, 0.023, "#658077", 8).rotation.x =
      Math.PI / 2;
    box(wh, 0.108, 0.035, 0.139 * s, 0.07, 0.035, 0.017, "#8c8c77");
  }
const body = [
  [-1.38, 0.43],
  [-1.34, 0.76],
  [-1.12, 0.85],
  [-0.77, 0.86],
  [-0.45, 1.38],
  [-0.23, 1.47],
  [0.4, 1.45],
  [0.86, 0.94],
  [1.28, 0.84],
  [1.41, 0.72],
  [1.39, 0.43],
  [1.23, 0.38],
  [1.15, 0.58],
  [1, 0.69],
  [0.74, 0.7],
  [0.59, 0.6],
  [0.52, 0.39],
  [-0.48, 0.39],
  [-0.58, 0.59],
  [-0.73, 0.69],
  [-0.96, 0.68],
  [-1.09, 0.56],
  [-1.17, 0.39],
];
panel(taxi, 0, 0, -0.54, body, 1.08, "#e6a123");
for (const s of [-1, 1]) {
  const z = s * 0.552;
  panel(
    taxi,
    0,
    0,
    z,
    [
      [-0.68, 0.89],
      [-0.41, 1.32],
      [-0.27, 1.38],
      [-0.08, 1.38],
      [-0.08, 0.89],
    ],
    0.018,
    "#456f70",
  );
  panel(
    taxi,
    0,
    0,
    z,
    [
      [0.005, 0.89],
      [0.005, 1.38],
      [0.354, 1.36],
      [0.751, 0.92],
    ],
    0.02,
    "#507d7c",
  );
  box(taxi, 0, 0.835, z, 0.99, 0.038, 0.035, "#f8d470");
  box(taxi, -0.175, 0.767, z, 0.17, 0.037, 0.036, dark);
  box(taxi, 0.57, 0.94, z * 1.09, 0.18, 0.115, 0.14, "#d59627");
  for (let i = 0; i < 7; i++)
    box(
      taxi,
      -0.43 + i * 0.13,
      0.51 + (i % 2) * 0.056,
      z,
      0.102,
      0.054,
      0.032,
      "#61594a",
    );
}
const windshield = box(taxi, 0.627, 1.183, 0, 0.036, 0.65, 0.92, "#577f7c");
windshield.rotation.z = 0.694;
const rear = box(taxi, -0.599, 1.113, 0, 0.028, 0.51, 0.91, "#78948a");
rear.rotation.z = -0.57;
box(taxi, 0.02, 1.54, 0, 0.47, 0.2, 0.33, "#ffe0a0");
label(taxi, 0.02, 1.55, 0.177, 0.45, 0.17, "TAXI", "#ffe0a0", "#4c554b", {
  frame: false,
});
for (const z of [-0.355, 0.355]) {
  box(taxi, 1.377, 0.69, z, 0.064, 0.164, 0.244, "#fff0c2");
  box(taxi, -1.35, 0.67, z, 0.08, 0.153, 0.23, "#af483a");
}
box(taxi, 1.405, 0.48, 0, 0.09, 0.097, 1.02, "#c0bca2");
box(taxi, -1.381, 0.49, 0, 0.08, 0.094, 1.02, "#b9b8a0");
const birds = [];
for (let i = 0; i < 4; i++) {
  const g = group(world),
    wings = [];
  for (const s of [-1, 1]) {
    const p = group(g);
    wings.push(p);
    panel(
      p,
      0,
      0,
      0,
      [
        [0, 0],
        [s * 0.26, 0.2],
        [s * 0.56, 0.26],
        [s * 0.34, 0.04],
        [s * 0.09, -0.055],
      ],
      0.045,
      "#f2e5c9",
    );
  }
  birds.push({ g, wings });
}
bake(town);
const drive = glideSchedule({
  duration: 24,
  fps: 120,
  holdStart: 1.45,
  easeIn: 2.7,
  easeOut: 3.2,
  holdEnd: 1.9,
  dips: [{ at: 0.57, amount: 0.17, width: 0.1 }],
});
function pose(t) {
  const u = drive(t),
    x = -28.9 + 55.35 * u,
    z = roadZ(x) + 1.0 + 0.31 * S(0.88, 1, u);
  taxi.position.set(x, roadY(x) + 0.043, z);
  taxi.rotation.y = -Math.atan(0.147 * Math.cos(0.14 * x));
  taxi.rotation.z = Math.atan((roadY(x + 0.04) - roadY(x - 0.04)) / 0.08);
  for (const wh of wheelGroups) wh.rotation.z = (-55.35 * u) / 0.337;
  for (const h of hinges) h.p.rotation.x = h.angle * hingeAngle(t - h.t);
  birds.forEach(({ g, wings }, i) => {
    g.position.set(
      -3.2 + 1.42 * i + 0.34 * (t - 12),
      2.45 + 0.25 * Math.sin(t + i) + 0.34 * (i % 2),
      -7 + i * 1.64 + 0.24 * t,
    );
    g.rotation.y = -0.42;
    wings.forEach(
      (w, j) => (w.rotation.z = (j ? 1 : -1) * Math.sin(t * 3.2 + i) * 0.29),
    );
  });
  const close = S(1.3, 7.3, t),
    end = S(15.4, 21.9, t);
  const target = [
    x + 1.05 - 0.95 * end,
    6.95 * (1 - close) + 0.85 + 0.44 * end,
    -2.1 * (1 - close) + roadZ(x) * 0.39 - 0.5 * end,
  ];
  const pos = polarCameraPos({
    target,
    azim: 0.48 - 0.99 * S(2, 13, t) + 0.8 * end,
    pitchDeg:
      29 +
      4 * close -
      6 * Math.sin((Math.PI * close) / 2) * (1 - end) +
      4 * end,
    dist: 42.3 - 22.6 * close - 3.8 * end,
    time: t,
    drift: 0.035,
  });
  camera.position.set(...pos);
  camera.lookAt(...target);
  camera.updateMatrixWorld();
}
function chapter(t) {
  if (t < 7.9) return ["台北 101", "信義出發", "TAIPEI 101", 0, 7.9];
  if (t < 16.3) return ["福和橋", "跨越新店溪", "FUHE BRIDGE", 7.9, 16.3];
  return ["永和", "巷口的豆漿店", "YONGHE", 16.3, 24.5];
}
const lens = document.createElement("canvas"),
  lensCtx = lens.getContext("2d");
function paint(t) {
  pose(t);
  renderer.render(world, camera);
  const W = output.width,
    H = output.height;
  ctx.drawImage(renderer.domElement, 0, 0, W, H);
  const lw = lens.width,
    lh = lens.height;
  lensCtx.globalCompositeOperation = "copy";
  lensCtx.drawImage(renderer.domElement, 0, 0, lw, lh);
  lensCtx.globalCompositeOperation = "destination-in";
  const focus = lensCtx.createLinearGradient(0, 0, 0, lh);
  for (const [at, opacity] of [
    [0, 0.91],
    [0.13, 0.44],
    [0.34, 0],
    [0.73, 0],
    [0.91, 0.35],
    [1, 0.8],
  ])
    focus.addColorStop(at, "rgba(0,0,0," + opacity + ")");
  lensCtx.fillStyle = focus;
  lensCtx.fillRect(0, 0, lw, lh);
  ctx.drawImage(lens, 0, 0, W, H);
  // The low-contrast paper caption is printed onto a strip cut from the same stock.
  const [title, subtitle, en, start, end] = chapter(t),
    a = (start ? S(start, start + 0.45, t) : 1) * (1 - S(end - 0.45, end, t));
  ctx.save();
  ctx.scale(W / 1280, H / 720);
  ctx.globalAlpha = a;
  const l = 37,
    top = 605,
    w = 252,
    h = 82;
  ctx.fillStyle = "#3a3e352d";
  ctx.fillRect(l + 3, top + 4, w, h);
  ctx.fillStyle = "#f4e9cf";
  ctx.beginPath();
  ctx.moveTo(l, top + 1);
  ctx.lineTo(l + w - 4, top);
  ctx.lineTo(l + w, top + h - 2);
  ctx.lineTo(l + 1, top + h);
  ctx.fill();
  ctx.fillStyle = "#bc513c";
  ctx.fillRect(l + 1, top + 1, 5, h - 3);
  ctx.fillStyle = "#596a5e";
  ctx.font = "600 12px sans-serif";
  ctx.fillText(en.split("").join(" "), l + 18, top + 22);
  ctx.fillStyle = "#243f39";
  ctx.font = 'bold 29px "Noto Serif CJK TC",serif';
  ctx.fillText(title, l + 17, top + 61);
  ctx.font = '15px "Noto Sans CJK TC",sans-serif';
  ctx.textAlign = "right";
  ctx.fillStyle = "#625f50";
  ctx.fillText(subtitle, l + w - 13, top + 59);
  ctx.restore();
}
function resize() {
  const r = output.getBoundingClientRect(),
    d = Math.min(devicePixelRatio, 1.5);
  output.width = Math.max(32, Math.round(r.width * d));
  output.height = Math.max(18, Math.round(r.height * d));
  renderer.setSize(output.width, output.height, false);
  lens.width = Math.round(output.width / 5);
  lens.height = Math.round(output.height / 5);
}
let now = 0,
  playing = false,
  origin = 0,
  request = 0;
const play = document.querySelector("#play"),
  seek = document.querySelector("#seek"),
  time = document.querySelector("#time"),
  music = document.querySelector("#music");
function update(t) {
  now = Math.max(0, Math.min(24, t));
  paint(now);
  seek.value = now;
  time.textContent =
    "0:" + String(Math.floor(now)).padStart(2, "0") + " / 0:24";
}
function stop() {
  playing = false;
  cancelAnimationFrame(request);
  music.pause();
  play.textContent = now >= 24 ? "重播" : "播放";
}
function tick(ts) {
  if (!playing) return;
  update((ts - origin) / 1000);
  if (now >= 24) {
    stop();
    return;
  }
  request = requestAnimationFrame(tick);
}
play.onclick = () => {
  if (playing) {
    stop();
    return;
  }
  if (now >= 24) update(0);
  origin = performance.now() - now * 1000;
  music.currentTime = now;
  music.play().catch(() => {});
  playing = true;
  play.textContent = "暫停";
  request = requestAnimationFrame(tick);
};
seek.oninput = () => {
  update(Number(seek.value));
  origin = performance.now() - now * 1000;
  music.currentTime = now;
};
window.addEventListener("resize", () => {
  resize();
  update(now);
});
resize();
update(0);
window.paperFilm = { draw: update, duration: 24 };
