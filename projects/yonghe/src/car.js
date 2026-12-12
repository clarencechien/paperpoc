import {
  PI,
  group,
  box,
  cut,
  disc,
  beam,
  batch,
  shadow,
  cream,
  ink,
  red,
  gold,
  blue,
  ease,
  spring,
} from "./paper.js";
export function toy(parent) {
  const root = group(parent),
    car = group(root),
    sides = [],
    wheels = [];
  shadow(root, 0, 0.012, 0, 3.1, 1.87, 0.58);
  box(car, 0, 0, 0, 2, 0.034, 1.08, red);
  box(car, 0, 0.024, 0, 1.94, 0.019, 1.02, "#a62b23");
  const roofLine = 1.09;
  const top = group(car),
    back = group(car, -1, 0, 0),
    nose = group(car, 1, 0, 0);
  const hood = group(nose, 0, 0.48, 0),
    glass = group(hood, 0, 0.3, 0);
  for (const s of [1, -1]) {
    const door = group(car, 0, 0, 0.55 * s);
    sides.push(door);
    cut(
      door,
      [
        [-1, 0],
        [1, 0],
        [1, 0.48],
        [0.7, 0.48],
        [0.35, roofLine],
        [-1, roofLine],
      ],
      red,
    );
    cut(
      door,
      [
        [-0.94, 0.49],
        [0.61, 0.49],
        [0.31, 1.035],
        [-0.94, 1.035],
      ],
      cream,
      0,
      0,
      s * 0.02,
      0.014,
    );
    cut(
      door,
      [
        [-0.23, 0.54],
        [0.525, 0.54],
        [0.27, 0.986],
        [-0.23, 0.986],
      ],
      ink,
      0,
      0,
      s * 0.035,
      0.016,
    );
    cut(
      door,
      [
        [-0.18, 0.58],
        [0.451, 0.58],
        [0.228, 0.945],
        [-0.18, 0.945],
      ],
      blue,
      0,
      0,
      s * 0.048,
      0.016,
    );
    cut(
      door,
      [
        [-0.15, 0.58],
        [-0.04, 0.58],
        [0.18, 0.945],
        [0.07, 0.945],
      ],
      "#94c5c2",
      0,
      0,
      s * 0.063,
      0.012,
    );
    box(door, -0.61, 0.76, s * 0.033, 0.55, 0.42, 0.02, ink);
    box(door, -0.61, 0.76, s * 0.048, 0.48, 0.35, 0.015, blue);
    box(door, 0, 0.115, s * 0.035, 1.97, 0.065, 0.02, cream);
    box(door, -0.23, 0.399, s * 0.042, 0.15, 0.036, 0.024, gold);
    box(door, 0.6, 0.54, s * 0.095, 0.145, 0.099, 0.14, red);
    // Little envelope printed on each door
    box(door, 0.074, 0.292, s * 0.048, 0.31, 0.195, 0.016, cream);
    for (let j of [-1, 1])
      beam(
        door,
        0.074,
        0.275,
        0.074 + j * 0.15,
        0.38,
        s * 0.061,
        0.016,
        0.01,
        red,
      );
    for (let x of [-0.66, 0.66]) {
      const tire = group(door, x, -0.018, s * 0.088);
      wheels.push(tire);
      disc(tire, 0, 0, 0, 0.255, ink, 0.138, 28);
      disc(tire, 0, 0, s * 0.079, 0.174, cream, 0.028);
      disc(tire, 0, 0, s * 0.098, 0.112, "#c16b3a", 0.016);
      disc(tire, 0, 0, s * 0.115, 0.074, gold, 0.024);
      for (let j = 0; j < 5; j++)
        disc(
          tire,
          0.142 * Math.cos(j * PI * 0.4),
          0.142 * Math.sin(j * PI * 0.4),
          s * 0.099,
          0.019,
          ink,
          0.01,
          8,
        );
      batch(tire);
    }
    box(door, -0.62, 0.76, -s * 0.022, 0.54, 0.4, 0.01, blue);
    cut(
      door,
      [
        [-0.23, 0.54],
        [0.525, 0.54],
        [0.27, 0.986],
        [-0.23, 0.986],
      ],
      blue,
      0,
      0,
      -s * 0.023,
      0.01,
    );
    for (let j = -5; j < 6; j++)
      box(door, j * 0.17, 0.055, -s * 0.023, 0.094, 0.017, 0.012, cream);
    batch(door);
  }
  // The roof is hinged along the far side.
  sides[1].add(top);
  top.position.y = roofLine;
  box(top, 0 - 0.325, 0.55, 0, 1.45, 1.19, 0.05, cream);
  box(top, -0.325, 0.55, -0.033, 1.33, 1.07, 0.025, "#ffe6ad");
  for (let s of [-1, 1])
    box(top, -0.325, 0.55 + 0.44 * s, -0.052, 1.37, 0.036, 0.012, red);
  box(back, 0, 0.545, 0, 0.03, 1.09, 1.08, red);
  box(back, -0.02, 0.76, 0, 0.022, 0.43, 0.93, cream);
  box(back, -0.037, 0.76, 0, 0.016, 0.35, 0.84, ink);
  box(nose, 0, 0.24, 0, 0.04, 0.48, 1.08, red);
  box(nose, 0.032, 0.167, 0, 0.033, 0.17, 0.46, ink);
  for (let i = -1; i <= 1; i++)
    box(nose, 0.054, 0.167 + 0.047 * i, 0, 0.014, 0.017, 0.39, cream);
  for (let s of [-1, 1]) {
    box(nose, 0.03, 0.263, 0.358 * s, 0.05, 0.21, 0.208, gold);
    box(nose, 0.07, 0.263, 0.358 * s, 0.045, 0.16, 0.159, cream);
    box(back, -0.04, 0.23, 0.43 * s, 0.038, 0.14, 0.12, gold);
  }
  for (let [panel, s] of [
    [nose, 1],
    [back, -1],
  ])
    box(panel, 0.066 * s, 0.045, 0, 0.115, 0.085, 1.16, cream);
  box(hood, 0, 0.15, 0, 0.028, 0.3, 1.08, red);
  box(glass, 0, 0.35, 0, 0.036, 0.703, 1.08, cream);
  box(glass, 0.021, 0.35, 0, 0.018, 0.61, 0.96, ink);
  box(glass, 0.035, 0.355, 0, 0.015, 0.536, 0.885, blue);
  box(glass, 0.048, 0.355, -0.24, 0.013, 0.53, 0.105, "#95c7c5");
  box(glass, 0.056, 0.355, 0, 0.019, 0.565, 0.036, cream);
  box(glass, -0.025, 0.35, 0, 0.012, 0.56, 0.92, blue);
  for (let s of [-1, 1])
    for (let j = -5; j < 6; j++)
      box(car, j * 0.174, 0.039, s * 0.467, 0.087, 0.01, 0.019, cream);
  for (const part of [top, back, glass, hood, nose]) batch(part);
  return function update(t, x, z, yaw) {
    root.position.set(x, 0, z);
    root.rotation.y = yaw;
    car.position.y = 0.192 + 0.081 * ease((t - 0.36) / 0.64);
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
    wheels.forEach((o) => (o.rotation.z = -x / 0.255));
  };
}
