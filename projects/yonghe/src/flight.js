import {
  T,
  PI,
  sin,
  cos,
  box,
  mesh,
  group,
  batch,
  mat,
  cream,
  red,
  ink,
  paper,
  gold,
  ease,
  clamp,
} from "./paper";
import { bridge, track, angle } from "./route";
// Six joined paper facets. Two centre pleats tuck below the wings in flight.
// At touchdown the same vertices open out to the corners of a road tile.
function glider(parent, accent, paves = false) {
  const root = group(parent),
    body = group(root);
  const geom = new T.BufferGeometry();
  const points = new T.Float32BufferAttribute(new Float32Array(18 * 3), 3);
  geom.setAttribute("position", points);
  const colors = new T.Float32BufferAttribute(new Float32Array(18 * 3), 3);
  geom.setAttribute("color", colors);
  const wings = mesh(
    body,
    geom,
    new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
  );
  wings.frustumCulled = false;
  const mix = (a, b, t) => a + (b - a) * t;
  const road = new T.Color("#79868b");
  const inks = [paper, cream, accent, "#deb985", "#fff8e2", accent].map(
    (c) => new T.Color(c),
  );
  const color = new T.Color();
  function fold(f) {
    let k = 0;
    for (let s of [-1, 1]) {
      const nose = [mix(0.98, 1.5, f), 0, 0],
        heel = [mix(-0.49, -1.5, f), -0.3 * (1 - f), 0];
      const elbow = [mix(-0.61, -1.5, f), 0.03 * (1 - f), s * mix(0.105, 1, f)];
      const tip = [mix(-0.85, -1.5, f), 0.17 * (1 - f), s * mix(0.76, 2.1, f)];
      const corner = [
        mix(-0.38, 1.5, f),
        0.133 * (1 - f),
        s * mix(0.425, 2.1, f),
      ];
      for (const tri of [
        [nose, heel, elbow],
        [nose, elbow, tip],
        [nose, tip, corner],
      ]) {
        color.copy(inks[k / 3]);
        if (paves) color.lerp(road, f);
        for (const v of tri) {
          points.setXYZ(k, ...v);
          colors.setXYZ(k++, color.r, color.g, color.b);
        }
      }
    }
    points.needsUpdate = colors.needsUpdate = true;
    geom.computeVertexNormals();
  }
  fold(0);
  return { root, body, fold };
}
export function flight(scene) {
  const tiles = [],
    escorts = [];
  for (let x = -7.5; x <= 97.5; x += 3) {
    const z = track(x),
      fixed = x < 6,
      river = bridge(x);
    const g = group(scene, x, 0, z);
    const road = group(g);
    box(road, 0, -0.094, 0, 3, 0.176, 4.23, river ? "#4c686e" : "#816f5d");
    box(road, 0, -0.019, 0, 3.001, 0.038, 4.2, "#79868b");
    for (let s of [-1, 1]) {
      box(road, 0, 0.007, s * 1.91, 3, 0.013, 0.05, cream);
      box(road, 0, 0.01, s * 0.057, 3, 0.015, 0.042, "#fed17a");
      if (!river) {
        box(road, 0, 0.018, s * 2.245, 3, 0.1, 0.406, cream);
        box(road, 0, 0.07, s * 2.113, 3, 0.01, 0.044, red);
      } else {
        box(road, 0, -0.121, s * 2.106, 3, 0.164, 0.097, cream);
        box(road, 0, 0.04, s * 2.052, 3, 0.087, 0.15, paper);
        for (let j = -2; j <= 2; j++)
          box(road, j * 0.6, 0.2, s * 2.057, 0.068, 0.37, 0.068, cream);
        for (let h of [0.19, 0.37])
          box(
            road,
            0,
            h,
            s * 2.062,
            3,
            0.052,
            0.078,
            h > 0.2 ? "#428894" : cream,
          );
      }
    }
    for (let i of [-1, 1])
      box(road, 0.74 * i, 0.008, -1, 0.73, 0.014, 0.055, cream);
    if ([43.5, 58.5, 73.5].includes(x))
      for (let j = -5; j <= 5; j++)
        box(road, 0, 0.018, j * 0.336, 1.4, 0.021, 0.19, cream);
    // Shear each edge to the same centreline sample as its neighbour.
    const pos = batch(road).geometry.attributes.position;
    for (let j = 0; j < pos.count; j++) {
      let u = pos.getX(j);
      pos.setZ(j, pos.getZ(j) + track(x + u) - z);
    }
    if (!fixed) tiles.push({ x, g, road, ...glider(g, "#fb783c", true) });
  }
  for (let i = 0; i < 5; i++)
    escorts.push(glider(scene, [red, gold, "#44979c", red, gold][i]));
  return function move(t, x) {
    for (const { x: X, g, road, root, fold } of tiles) {
      const lead =
        4.85 +
        8.8 * (ease((x - 5) / 13) - ease((x - 18) / 19)) +
        10 * ease((t - 35) / 7);
      const a = (X - x - lead) / 7.8,
        fly = clamp(a),
        f = ease(1 - a * 3.3);
      g.visible = a < 1.75;
      road.visible = a <= 0;
      root.visible = a > 0 && t > 2.65;
      if (root.visible && g.visible) {
        // Overtake the car, bank and settle on the centre line.
        root.position.set(
          -13 * a * a - 17 * (1 - ease((t - 2.65) / 2.95)),
          3.92 * ease(fly * 1.32) + 0.008,
          (1.1 + 1.48 * sin(X)) * sin(fly * 2.45) * fly,
        );
        root.rotation.y = angle(X) * (1 - fly);
        root.rotation.z = -0.51 * sin(fly * PI);
        root.rotation.x = 0.22 - 0.22 * f + 0.14 * sin(fly * PI * 1.6);
        fold(f);
      }
    }
    escorts.forEach(({ root }, i) => {
      const tm = t * 0.86 + i * 1.91,
        exit = ease((t - 38 - i * 0.28) / 3);
      const lead =
        [0.8, 3.4, -1.1, 2.39, -2.44][i] + 1.8 * sin(0.78 * tm) + exit * 17;
      const z = [-1.24, -0.74, 1.45, 1.73, -1.23][i] + 0.65 * cos(tm);
      const X = x + lead - 14 * (1 - ease((t - 2.8 - 0.29 * i) / 2.36));
      root.position.set(
        X,
        2.35 + 0.27 * i + 0.39 * sin(tm * 1.28) + exit * 3,
        track(X) + z,
      );
      root.scale.setScalar([0.94, 0.78, 0.77, 0.65, 0.79][i]);
      root.rotation.set(
        0.27 + 0.24 * sin(tm),
        angle(X) + 0.23 * sin(tm),
        0.17 * cos(tm * 1.28),
      );
    });
  };
}
// Builders fly past the shops in short relays, touching the foot of the facade.
export function messenger(scene, X, Z) {
  const { root } = glider(scene, "#2d9a98");
  root.scale.setScalar(0.78);
  return (x) => {
    let a = (X - x - 5.48) / 6.95;
    root.visible = a > 0 && a < 1.65;
    if (!root.visible) return;
    root.position.set(
      X - 10 * a * a,
      0.12 + 3.35 * ease(a),
      Z + (track(X) - Z) * ease(a),
    );
    root.rotation.set(0.38 * sin(a * PI), 0.42, -0.66 * sin(PI * clamp(a)));
  };
}
