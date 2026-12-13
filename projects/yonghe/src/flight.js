import {
  T,
  PI,
  sin,
  cos,
  box,
  mesh,
  group,
  batch,
  cream,
  paper,
  red,
  gold,
  ease,
  clamp,
} from "./paper";
import { bridge, track, angle } from "./route";
import { pattern } from "./crease";
import { paving, reverse, wing } from "./prints";

const V = T.Vector3;
const skins = new Map();
function skin(map, back) {
  const key = map.uuid + back.uuid;
  if (!skins.has(key)) {
    const m = new T.MeshLambertMaterial({ map, side: T.DoubleSide });
    // UVs stay fixed throughout the fold. Only the reverse bears the flight stripes.
    m.onBeforeCompile = (shader) => {
      shader.uniforms.backInk = { value: back };
      // Folded layers can coincide at 180°. Bias only raster depth, never the vertices.
      shader.vertexShader =
        "attribute float stackBias;\n" +
        shader.vertexShader.replace(
          "#include <project_vertex>",
          `
     #include <project_vertex>
     gl_Position.z += stackBias * (float(gl_VertexID/3)+ (dot(normalMatrix * normal, -mvPosition.xyz)>0.0 ? 24. : 0.))*.00000029*gl_Position.w;
   `,
        );
      shader.fragmentShader =
        "uniform sampler2D backInk;\n" +
        shader.fragmentShader.replace(
          "#include <map_fragment>",
          `vec4 printColor = gl_FrontFacing ? texture2D(map, vMapUv) : texture2D(backInk,vMapUv);
    float rim=min(min(vMapUv.x,1.-vMapUv.x),min(vMapUv.y,1.-vMapUv.y));
    printColor.rgb*=.73+.27*smoothstep(.0,.009,rim);
    diffuseColor*=printColor;`,
        );
    };
    skins.set(key, m);
  }
  return skins.get(key);
}
// A single permanent piece. The front edge is the hinge for upright panels.
// Position and rotation are in the parent building's local coordinate system.
export function sheet(
  parent,
  {
    w,
    d,
    map,
    back,
    x,
    y,
    z,
    finish,
    phase = 0,
    turn = 0,
    rise = 0,
    tilt = 0,
    uv = [0, 0, 1, 1],
    accent = red,
    role = "wall",
    bend = null,
    span = 2.52,
    from = 1,
  },
) {
  const { pose, uv: coords } = pattern(w, d),
    geo = new T.BufferGeometry();
  const pos = new T.BufferAttribute(new Float32Array(coords.length * 1.5), 3);
  geo.setAttribute("position", pos);
  const bias = new T.BufferAttribute(new Float32Array(pos.count), 1);
  geo.setAttribute("stackBias", bias);

  geo.setAttribute(
    "uv",
    new T.Float32BufferAttribute(
      coords.map((v, i) => uv[i % 2] + v * (uv[2 + (i % 2)] - uv[i % 2])),
      2,
    ),
  );
  const root = group(parent),
    card = mesh(root, geo, skin(map, back || reverse(accent)));
  card.name = "paper:" + role;
  card.userData.finish = finish;
  card.frustumCulled = false;
  const target = new V(x, y, z),
    rot = new T.Quaternion().setFromEuler(new T.Euler(0, turn, tilt, "ZXY"));
  const fly = new T.Quaternion(),
    dock = new T.Quaternion(),
    offset = new V();
  let last = -1;
  function fold(f) {
    if (f === last) return;
    last = f;
    pose(f, pos.array);
    if (bend)
      for (let i = 0; i < pos.count; i++)
        pos.setZ(i, pos.getZ(i) + bend(pos.getX(i)) * ease((f - 0.65) / 0.35));
    // Once the last fold opens the print sits flush above its backing.
    // A constant clip-space offset would bury the sheet in distant views.
    bias.array.fill(1 - ease((f - 0.84) / 0.16));
    bias.needsUpdate = true;
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  }
  function frame(t) {
    const u = clamp(1 + (t - finish) / span);
    root.visible = u > 0;
    if (!root.visible) return;
    const f = ease((u - 0.412) / 0.39),
      approach = (1 - ease(u / 0.84)) ** 1.78,
      lift = ease((u - 0.79) / 0.21);
    fold(f);
    // The leading edge of a wall stays on the sill as the upper edge rises.
    const a = rise * lift;
    offset
      .set(0, ((sin(a) - sin(rise)) * d) / 2, ((cos(rise) - cos(a)) * d) / 2)
      .applyQuaternion(rot);
    root.position.copy(target).add(offset);
    const s = sin(phase),
      b = cos(phase);
    root.position.x -= from * (15.2 + 1.8 * b) * approach;
    root.position.z +=
      (1.6 + 2.6 * s) * approach +
      (role === "road" ? -0.36 : 1.35) * s * sin(PI * approach);
    root.position.y +=
      (role === "road" && finish < 5.9
        ? 1.74 * (1 - ease((u - 0.47) / 0.3))
        : 0) +
      (4.2 + b) * approach +
      (1.47 + 0.26 * s) * sin(PI * approach) +
      0.41 * d * sin(PI * f) +
      1.68 * (1 - ease((u - 0.45) / 0.36));
    fly.setFromEuler(
      new T.Euler(
        PI - 0.27 + 0.22 * sin(phase + 5 * u),
        from < 0 ? PI : 0.12 * s,
        -0.28 + 0.16 * sin(u * 5 + phase),
        "YXZ",
      ),
    );
    dock.setFromEuler(new T.Euler(a, 0, 0)).premultiply(rot);
    root.quaternion.copy(fly).slerp(dock, ease((u - 0.4) / 0.31));
  }
  return { root, frame, card, fold };
}
export function arrival(x) {
  return 4.5 + x / 2.5;
}
export function roadTime(x) {
  if (x < 9) return arrival(x) - 1.02;
  if (x < 36) return 7.39 + (x - 10.5) * 0.215;
  if (x < 39) return 15.72;
  return Math.min(40.7 + (x - 94) * 0.14, arrival(x) - 1.97);
}
export const formationSize = 15;
export function flight(scene) {
  const tiles = [],
    escorts = [];
  for (let x = -7.5; x <= 97.5; x += 3) {
    const z = track(x),
      fixed = x < 4,
      river = bridge(x),
      g = group(scene, x, 0, z);
    // Use the identical chord along every seam, even in bends.
    const left = track(x - 1.5),
      right = track(x + 1.5);
    const bend = (u) => left + (u / 3 + 0.5) * (right - left) - z;
    const finish = fixed ? -1 : roadTime(x);
    const halves = [];
    for (const s of [-1, 1]) {
      const kind = [43.5, 58.5, 73.5].includes(x)
        ? "cross"
        : (x + 1.5) % 9 === 0
          ? "arrow"
          : river
            ? "plain"
            : "drain";
      const end = finish + (s < 0 ? -0.38 : 0);
      const panel = sheet(g, {
        x: 0,
        y: 0,
        z: s * 1.05,
        w: 3,
        d: 2.1,
        map: paving(s, kind),
        accent: s > 0 ? red : "#147c75",
        finish: end,
        phase: x * 0.8 + s * 2.3,
        from: s < 0 && x > 32 ? -1 : 1,
        role: "road",
        bend,
        span: 2.35,
      });
      const base = group(g, 0, 0, s * 2.1);
      box(
        base,
        0,
        -0.105,
        -s * 1.05,
        3,
        0.19,
        2.1,
        river ? "#548288" : "#967046",
      );
      if (!river) {
        box(base, 0, 0.005, s * 0.175, 3, 0.085, 0.35, paper);
        box(base, 0, 0.054, s * 0.055, 3, 0.012, 0.066, red);
        for (let k = -2; k <= 2; k++)
          box(base, k * 0.6, 0.05, s * 0.175, 0.012, 0.009, 0.347, "#bfa67e");
      } else {
        box(base, 0, -0.115, 0, 3, 0.16, 0.083, cream);
        box(base, 0, 0.048, 0, 3, 0.11, 0.15, paper);
        for (let k = -3; k <= 3; k++)
          box(base, (k * 3) / 7, 0.194, 0, 0.046, 0.37, 0.054, cream);
        for (let h of [0.2, 0.35])
          box(base, 0, h, 0, 3, 0.051, 0.083, h > 0.25 ? "#458089" : cream);
      }
      const pos = batch(base).geometry.attributes.position;
      for (let i = 0; i < pos.count; i++)
        pos.setZ(i, pos.getZ(i) + bend(pos.getX(i)));
      halves.push({ panel, base, end, s });
    }
    tiles.push({ x, g, halves });
  }
  // Three flights of five. A V opens along the river, with its nearest
  // wing passing below the sight line between camera and car.
  for (let i = 0; i < formationSize; i++) {
    const squad = Math.floor(i / 5),
      j = i % 5;
    const accent = [red, "#087378", gold, "#214c65", "#c44b26"][
      (j + 2 * squad) % 5
    ];
    const w = [1.63, 1.48, 1.142][squad] * (j === 0 ? 1.09 : 0.92);
    const face = wing(accent, j === 0 || j === 3);
    const escort = sheet(scene, {
      x: 0,
      y: 0,
      z: 0,
      w,
      d: w * 1.35,
      map: face,
      back: face,
      accent,
      role: "escort",
    });
    escort.fold(0);
    escorts.push(escort.root);
  }
  return function move(t, x) {
    for (const tile of tiles) {
      tile.g.visible = Math.abs(tile.x - x) < 25;
      if (!tile.g.visible) continue;
      for (const { panel, base, end, s } of tile.halves) {
        panel.frame(t);
        const latch = ease((t - end + 0.49) / 0.48);
        base.visible = latch > 0;
        base.position.y = -(1 - latch) * 0.44;
        base.rotation.x = s * (latch - 1) * 0.36;
      }
    }
    escorts.forEach((root, i) => {
      const squad = Math.floor(i / 5),
        j = i % 5,
        rank = Math.ceil(j / 2),
        side = j === 0 ? 0 : j % 2 ? 1 : -1;
      const wave = 0.87 * t + 2.6 * squad,
        bank = wave + 0.55 * j;
      const enter = ease((t - 3.7 - squad * 0.56 - rank * 0.18) / 2.83);
      const exit = ease((t - 37.55 - 0.45 * rank - squad * 0.51) / 3.25);
      const river = ease((t - 7) / 2.7) - ease((t - 14) / 3.2);
      // Peel off above the roofline while passing the signs and the arcade.
      const flyover =
        ease((t - 17.82) / 1.88) -
        ease((t - 24.25) / 1.5) +
        ease((t - 28.55) / 1.65) -
        ease((t - 32.24) / 1.73) +
        ease((t - 36.75) / 2.2);
      const X =
        x +
        [1.21 - 0.75 * river - 2.75 * flyover, 8.18 + 0.532 * flyover, 5.33][
          squad
        ] -
        rank * [2.07, 2.1, 2.35][squad] +
        side * 0.78 +
        1.17 * sin(0.86 * wave - 0.24 * rank) +
        0.42 * sin(bank * 1.28) -
        17 * (1 - enter) +
        18 * exit;
      const y =
        [2.65 + 1.53 * river + 1.519 * flyover, 3.88 + 1.43 * flyover, 0.722][
          squad
        ] +
        0.25 * sin(bank * 1.38) +
        -side * 0.13 * rank +
        exit * 4.22;
      let z =
        [-0.31, -1.1 - 4.46 * river, 3.92][squad] +
        side * rank * 0.55 +
        0.39 * cos(bank);
      if (squad === 2)
        z +=
          1.29 * river + Math.max(0, -side) * rank * 0.398 + 0.34 * (1 - river);
      root.visible = enter > 0 && exit < 1;
      root.position.set(X, y, track(X) + z);
      root.rotation.set(
        0.53 + 0.26 * sin(bank * 1.37),
        angle(X) + 0.26 * sin(bank) + side * 0.09,
        0.145 * cos(bank * 1.18) + 0.32 * exit,
      );
    });
  };
}
