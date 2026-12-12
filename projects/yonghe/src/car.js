import {
  T,
  PI,
  group,
  mesh,
  box,
  cut,
  disc,
  beam,
  batch,
  shadow,
  cream,
  ink,
  gold,
  ease,
  spring,
  cos,
  sin,
} from "./paper";
import { inked } from "./prints";

const enamel = "#ce3326",
  garnet = "#82291d",
  trim = "#e8c783",
  rubber = "#212326",
  blue = "#255663",
  seat = "#b57039";
const acetate = new T.MeshLambertMaterial({
  color: "#72bfca",
  transparent: true,
  opacity: 0.34,
  depthWrite: false,
  side: T.DoubleSide,
});
// All profiles lie on the card's own XY plane. Inner contours are real holes.
function contour(points) {
  return points.map(([x, y]) => new T.Vector2(x, y));
}
function panel(p, points, holes, c, z = 0, depth = 0.022) {
  const shape = new T.Shape(contour(points));
  shape.holes = holes.map((pts) => new T.Path(contour(pts)));
  const geo = new T.ExtrudeGeometry(shape, {
    depth,
    steps: 1,
    bevelEnabled: false,
  });
  const m = mesh(p, geo, c, 0, 0, z - depth / 2);
  if (c === acetate) m.castShadow = false;
  return m;
}
function rect(x, y, w, h, r = 0.02) {
  return [
    [x + r, y],
    [x + w - r, y],
    [x + w, y + r],
    [x + w, y + h - r],
    [x + w - r, y + h],
    [x + r, y + h],
    [x, y + h - r],
    [x, y + r],
  ];
}
function glazing(p, rim, hole, s = 1) {
  panel(p, rim, [hole], ink, s * 0.022, 0.018);
  panel(p, hole, [], acetate, 0, 0.002);
}
function label(p, x, y, z, w, h, text, bg, fg) {
  const map = inked(
    "type" + text,
    (g) => {
      g.fillStyle = bg;
      g.fillRect(0, 0, 512, 512);
      g.strokeStyle = fg;
      g.lineWidth = 9;
      g.strokeRect(6, 14, 500, 484);
      g.fillStyle = fg;
      g.translate(256, 260);
      g.scale(h / w, 1);
      g.font = '900 363px "Noto Sans CJK TC",sans-serif';
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(text, 0, 0, (458 * w) / h);
    },
    512,
    128,
  );
  mesh(
    p,
    new T.PlaneGeometry(w, h),
    new T.MeshLambertMaterial({ map }),
    x,
    y,
    z,
  );
}
function wheel(p, s) {
  for (const [r, z, d, c] of [
    [0.241, 0, 0.123, rubber],
    [0.255, 0.011, 0.091, "#302f2b"],
    [0.229, 0.065, 0.02, rubber],
    [0.197, 0.077, 0.009, trim],
    [0.185, 0.084, 0.009, cream],
    [0.151, 0.092, 0.013, "#746748"],
    [0.139, 0.102, 0.014, cream],
    [0.084, 0.109, 0.01, gold],
    [0.065, 0.118, 0.015, enamel],
    [0.035, 0.128, 0.01, trim],
  ])
    disc(p, 0, 0, s * z, r, c, d, 32);
  for (let j = 0; j < 24; j++) {
    const a = (j * PI) / 12;
    box(
      p,
      0.251 * cos(a),
      0.251 * sin(a),
      0.006 * s,
      0.008,
      0.016,
      0.108,
      ink,
    ).rotation.z = a;
    if (j % 3 === 0)
      disc(p, 0.11 * cos(a), 0.11 * sin(a), s * 0.112, 0.019, ink, 0.009, 8);
  }
  batch(p);
}
function side(p, s, wheels) {
  const arches = (x) =>
    Array.from({ length: 15 }, (_, j) => [
      x - 0.285 * cos((j * PI) / 14),
      0.283 * sin((j * PI) / 14),
    ]);
  cut(
    p,
    [
      [-1, 0],
      ...arches(-0.66),
      ...arches(0.66),
      [1, 0],
      [1, 0.426],
      [0.95, 0.48],
      [0.7, 0.48],
      [-1, 0.48],
    ],
    enamel,
  );
  const rear = rect(-0.94, 0.534, 0.63, 0.49, 0.046),
    front = [
      [-0.215, 0.535],
      [0.593, 0.535],
      [0.328, 1.024],
      [-0.215, 1.024],
    ];
  panel(
    p,
    [
      [-1, 0.48],
      [0.7, 0.48],
      [0.35, 1.09],
      [-0.96, 1.09],
      [-1, 1.03],
    ],
    [rear, front],
    cream,
  );
  glazing(p, rear, rect(-0.904, 0.571, 0.558, 0.417, 0.04), s);
  glazing(
    p,
    front,
    [
      [-0.18, 0.57],
      [0.534, 0.57],
      [0.301, 0.99],
      [-0.18, 0.99],
    ],
    s,
  );
  for (const x of [-0.62, 0.32])
    box(p, x, 0.778, s * 0.025, 0.025, 0.432, 0.014, trim);
  for (let i = 0; i < 2; i++) {
    const x = i ? 0.105 : -0.73;
    cut(
      p,
      [
        [x, 0.579],
        [x + 0.043, 0.579],
        [x + 0.18, 0.98],
        [x + 0.137, 0.98],
      ],
      acetate,
      0,
      0,
      s * 0.009,
      0.002,
    ).castShadow = false;
  }
  for (const x of [-0.66, 0.66]) {
    const edge = arches(x);
    for (let i = 1; i < edge.length; i++)
      beam(p, ...edge[i - 1], ...edge[i], s * 0.025, 0.036, 0.063, trim);
    const axle = group(p, x, -0.018, s * 0.028);
    axle.scale.x = 1.12 / 1.16;
    const tire = group(axle);
    wheel(tire, s);
    wheels.push(tire);
  }
  for (const [y, h, c] of [
    [0.471, 0.025, trim],
    [0.437, 0.018, cream],
    [0.056, 0.045, garnet],
    [0.018, 0.029, trim],
  ])
    box(p, 0, y, s * 0.021, y > 0.4 ? 1.966 : 0.733, h, 0.017, c);
  for (let x of [-0.269, 0.349])
    box(p, x, 0.236, s * 0.031, 0.013, 0.451, 0.012, garnet);
  box(p, -0.164, 0.38, s * 0.046, 0.125, 0.028, 0.036, ink);
  box(p, -0.164, 0.39, s * 0.069, 0.128, 0.019, 0.012, trim);
  // Winged letter badge die-cut in three colours.
  disc(p, 0.032, 0.222, 0.03 * s, 0.143, garnet, 0.013, 24);
  for (let j = 0; j < 3; j++)
    box(
      p,
      0.032,
      0.255 - j * 0.036,
      0.045 * s,
      0.499 - 0.055 * j,
      0.022,
      0.012,
      trim,
    );
  disc(p, 0.032, 0.222, 0.057 * s, 0.123, cream, 0.012, 24);
  box(p, 0.032, 0.219, 0.068 * s, 0.162, 0.101, 0.01, enamel);
  for (let j of [-1, 1])
    beam(
      p,
      0.032,
      0.211,
      0.032 + j * 0.081,
      0.27,
      s * 0.077,
      0.012,
      0.008,
      cream,
    );
  if (s > 0)
    label(p, -0.675, 0.364, 0.033, 0.48, 0.129, "永和郵車", enamel, cream);
  for (let j = 0; j < 4; j++)
    box(
      p,
      0.82 + j * 0.034,
      0.36,
      s * 0.036,
      0.012,
      0.098,
      0.022,
      garnet,
    ).rotation.z = -0.2;
  box(p, 0.469, 0.571, s * 0.099, 0.033, 0.036, 0.18, ink);
  box(p, 0.468, 0.637, s * 0.196, 0.072, 0.154, 0.121, garnet);
  box(p, 0.509, 0.64, s * 0.196, 0.019, 0.133, 0.107, enamel);
  box(p, 0.424, 0.64, s * 0.196, 0.008, 0.125, 0.098, blue);
  for (let j = -5; j < 6; j++)
    box(p, j * 0.17, 0.082, -s * 0.023, 0.094, 0.014, 0.01, trim);
  batch(p);
}
function frontEnd(nose, hood, glass, back) {
  for (const [p, sign] of [
    [nose, 1],
    [back, -1],
  ]) {
    box(p, 0, 0.234, 0, 0.034, 0.468, 1.093, enamel);
    box(p, sign * 0.062, 0.05, 0, 0.11, 0.089, 1.17, trim);
    box(p, sign * 0.121, 0.037, 0, 0.012, 0.024, 1.16, ink);
    const fascia = group(p);
    fascia.rotation.y = (sign * PI) / 2;
    for (let s of [-1, 1]) {
      box(fascia, s * 0.39, 0.062, 0.133, 0.06, 0.146, 0.033, ink);
      for (const [z, r, c] of [
        [0.035, 0.128, garnet],
        [0.055, 0.109, trim],
        [0.073, 0.092, ink],
        [0.088, 0.081, sign > 0 ? cream : enamel],
        [0.102, 0.052, sign > 0 ? "#fff9e4" : gold],
      ])
        disc(fascia, 0.386 * s, 0.303, z, r, c, 0.023, 18);
      box(fascia, 0.468 * s, 0.155, 0.042, 0.084, 0.051, 0.039, gold);
    }
    label(fascia, 0, 0.102, 0.13, 0.382, 0.116, "YH-234", cream, ink);
  }
  box(nose, 0.024, 0.297, 0, 0.043, 0.222, 0.48, ink);
  for (let i = -2; i <= 2; i++)
    box(nose, 0.052, 0.295 + i * 0.045, 0, 0.012, 0.014, 0.463, trim);
  box(nose, 0.068, 0.303, 0, 0.02, 0.073, 0.075, garnet);
  box(hood, 0, 0.15, 0, 0.032, 0.304, 1.09, enamel);
  for (const s of [-1, 1])
    box(hood, 0.023, 0.155, 0.418 * s, 0.016, 0.277, 0.016, trim);
  const wind = group(glass);
  wind.rotation.y = PI / 2;
  const aperture = rect(-0.49, 0.049, 0.98, 0.597, 0.039);
  panel(wind, rect(-0.55, 0, 1.1, 0.703, 0.026), [aperture], cream);
  glazing(wind, aperture, rect(-0.461, 0.075, 0.922, 0.542, 0.037));
  box(wind, 0, 0.346, 0.036, 0.022, 0.59, 0.015, trim);
  for (let x of [-0.295, 0.115]) {
    beam(wind, x, 0.064, x + 0.146, 0.147, 0.061, 0.016, 0.015, ink);
    beam(wind, x - 0.048, 0.125, x + 0.314, 0.167, 0.065, 0.017, 0.012, rubber);
  }
  const rear = group(back, 0, 0, 0);
  rear.rotation.y = -PI / 2;
  const opening = rect(-0.467, 0.535, 0.934, 0.489, 0.05);
  panel(rear, rect(-0.55, 0.46, 1.1, 0.63), [opening], cream);
  glazing(rear, opening, rect(-0.428, 0.568, 0.856, 0.418, 0.036));
  for (const p of [back, glass, hood, nose]) batch(p);
}
function cabin(car) {
  box(car, 0, 0, 0, 1.97, 0.032, 1.043, garnet);
  box(car, 0, 0.023, 0, 1.912, 0.017, 0.97, "#615041");
  for (let s of [-1, 1]) {
    for (let j = -5; j <= 5; j++)
      box(car, j * 0.174, 0.039, s * 0.464, 0.092, 0.01, 0.018, cream);
  }
  batch(car);
  const seats = [];
  for (const x of [-0.53, 0.065]) {
    const bench = group(car, x, 0.041, 0);
    box(bench, 0, 0.074, 0, 0.361, 0.132, 0.879, seat);
    for (let j = -3; j <= 3; j++)
      box(bench, 0, 0.146, 0.118 * j, 0.36, 0.018, 0.021, trim);
    batch(bench);
    const back = group(bench, -0.166, 0.143, 0);
    for (const s of [-1, 1]) {
      box(back, 0, 0.204, s * 0.22, 0.071, 0.425, 0.417, seat);
      for (let j = 1; j <= 4; j++)
        box(back, 0.039, j * 0.082, s * 0.22, 0.01, 0.012, 0.386, trim);
      box(back, 0, 0.476, s * 0.22, 0.098, 0.139, 0.298, "#894125");
      box(back, 0, 0.404, s * 0.22, 0.045, 0.122, 0.047, trim);
    }
    batch(back);
    seats.push({ bench, back });
  }
  const dash = group(car, 0.61, 0.038, 0);
  box(dash, 0, 0.21, 0, 0.204, 0.438, 1.012, blue);
  box(dash, -0.015, 0.444, 0, 0.269, 0.04, 1.01, ink);
  box(dash, -0.168, 0.373, -0.248, 0.143, 0.057, 0.055, trim);
  const steering = group(dash, -0.244, 0.404, -0.248);
  steering.rotation.y = PI / 2;
  steering.rotation.x = -0.41;
  for (let j = 0; j < 14; j++) {
    const a = (j * PI) / 7,
      b = a + PI / 7;
    beam(
      steering,
      0.137 * cos(a),
      0.137 * sin(a),
      0.137 * cos(b),
      0.137 * sin(b),
      0,
      0.022,
      0.026,
      ink,
    );
  }
  box(steering, 0, 0, 0, 0.25, 0.02, 0.02, trim);
  disc(steering, 0, 0, 0, 0.045, gold);
  batch(dash);
  return (t) => {
    const u = spring((t - 1.6) / 0.96);
    for (const { bench, back } of seats) {
      bench.scale.y = 0.08 + 0.92 * u;
      back.rotation.z = ((u - 1) * PI) / 2 + 0.128 * u;
    }
    dash.rotation.z = ((1 - u) * PI) / 2;
  };
}
function roof(top) {
  // roof XY becomes vehicle XZ after the last fold
  box(top, -0.325, 0.55, 0, 1.43, 1.173, 0.041, trim);
  box(top, -0.325, 0.55, -0.028, 1.391, 1.129, 0.031, cream);
  for (let j = -3; j <= 3; j++)
    box(top, -0.32, 0.55 + 0.142 * j, -0.047, 1.286, 0.023, 0.012, "#efd9ac");
  for (let s of [-1, 1]) {
    box(top, -0.32, 0.55 + 0.51 * s, -0.053, 1.362, 0.034, 0.018, enamel);
    for (let x of [-0.84, -0.193]) {
      box(top, x, 0.55 + s * 0.405, -0.088, 0.073, 0.06, 0.083, ink);
      box(top, x, 0.55, -0.114, 0.047, 0.912, 0.036, "#62513c");
    }
    box(top, -0.516, 0.55 + s * 0.411, -0.142, 0.807, 0.033, 0.048, trim);
  }
  batch(top);
  const mail = group(top, -0.516, 0.55, -0.135);
  for (const [y, d, h, c] of [
    [-0.176, 0.374, 0.224, "#ca803f"],
    [0.214, 0.354, 0.151, "#deb469"],
  ]) {
    box(mail, 0, y, -h / 2, 0.642, d, h, c);
    box(mail, 0, y, -h - 0.011, 0.659, d + 0.015, 0.035, "#ebbe81");
    for (const x of [-0.218, 0.218]) {
      box(mail, x, y, -h / 2 - 0.019, 0.027, d + 0.026, h + 0.044, garnet);
      box(mail, x, y, -h - 0.046, 0.031, d + 0.029, 0.009, cream);
    }
    box(mail, 0, y, -h - 0.05, 0.664, 0.015, 0.009, cream);
    box(mail, -0.068, y - 0.06, -h - 0.052, 0.211, 0.091, 0.006, cream);
    for (let j = 0; j < 3; j++)
      box(
        mail,
        -0.084,
        y - 0.039 - 0.021 * j,
        -h - 0.057,
        0.139,
        0.01,
        0.008,
        ink,
      );
  }
  batch(mail);
  return (t) => (mail.scale.z = 0.035 + 0.965 * spring((t - 3.48) / 0.72));
}
export function toy(parent) {
  const root = group(parent),
    car = group(root),
    wheels = [];
  root.name = "永和郵車";
  root.scale.set(1.16, 1.12, 1.11);
  shadow(root, 0, 0.012, 0, 3.12, 1.945, 0.68);
  const inside = cabin(car);
  const sides = [1, -1].map((s) => {
    const p = group(car, 0, 0, 0.55 * s);
    side(p, s, wheels);
    return p;
  });
  const back = group(car, -1, 0, 0),
    nose = group(car, 1, 0, 0);
  const hood = group(nose, 0, 0.48, 0),
    glass = group(hood, 0, 0.3, 0);
  frontEnd(nose, hood, glass, back);
  const top = group(sides[1], 0, 1.09, 0);
  const load = roof(top);
  return (t, x, z, yaw) => {
    root.position.set(x, 0, z);
    root.rotation.y = yaw;
    car.position.y = 0.214 + 0.059 * ease((t - 0.36) / 0.64);
    sides.forEach(
      (o, i) =>
        (o.rotation.x =
          ((1 - spring((t - 0.52 - i * 0.33) / 1.28)) * (i ? -1 : 1) * PI) / 2),
    );
    back.rotation.z = ((1 - spring((t - 1.37) / 1.08)) * PI) / 2;
    nose.rotation.z = (-(1 - spring((t - 1.6) / 1.04)) * PI) / 2;
    hood.rotation.z = (spring((t - 2.05) / 0.88) * PI) / 2;
    glass.rotation.z = -spring((t - 2.39) / 0.94) * Math.atan2(0.61, 0.35);
    top.rotation.x = (spring((t - 2.92) / 1.04) * PI) / 2;
    inside(t);
    load(t);
    wheels.forEach((o) => (o.rotation.z = -x / (0.255 * 1.12)));
  };
}
