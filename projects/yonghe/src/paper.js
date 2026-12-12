import * as T from "three";
export { T };
export const PI = Math.PI,
  { sin, cos } = Math;
export const cream = "#fff2cd",
  ink = "#203844",
  red = "#df4029",
  gold = "#f5af39",
  wood = "#915034",
  green = "#24836e",
  blue = "#467783",
  paper = "#f8e1b6";
export const clamp = (x) => Math.max(0, Math.min(1, x));
export function ease(x) {
  x = clamp(x);
  return x * x * (3 - 2 * x);
}
export function spring(x) {
  return (
    ease(x * 1.48) +
    0.05 *
      sin(clamp((x - 0.48) / 0.52) * PI * 2) *
      sin(PI * clamp((x - 0.48) / 0.52))
  );
}
let seed = 1341;
export function rnd() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}
export const pick = (a) => a[Math.floor(rnd() * a.length)];
function put(p, o, x, y, z) {
  p.add(o);
  o.position.set(x, y, z);
  return o;
}
export const group = (p, x = 0, y = 0, z = 0) => put(p, new T.Group(), x, y, z);
const stock = new T.MeshLambertMaterial({
  vertexColors: true,
  side: T.DoubleSide,
});
const materials = new Map();
export function mat(color) {
  if (color.isMaterial) return color;
  if (!materials.has(color))
    materials.set(
      color,
      new T.MeshLambertMaterial({ color, side: T.DoubleSide }),
    );
  return materials.get(color);
}
export function mesh(p, geo, col, x = 0, y = 0, z = 0) {
  let m = put(p, new T.Mesh(geo, mat(col)), x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
}
const cube = new T.BoxGeometry();
export function box(p, x, y, z, w, h, d, c) {
  let m = mesh(p, cube, c, x, y, z);
  m.scale.set(w, h, d);
  return m;
}
export function cut(p, pts, c, x = 0, y = 0, z = 0, d = 0.032) {
  let shape = new T.Shape(pts.map(([x, y]) => new T.Vector2(x, y)));
  let g = new T.ExtrudeGeometry(shape, {
    depth: d,
    bevelEnabled: false,
    curveSegments: 5,
  });
  return mesh(p, g, c, x, y, z - d / 2);
}
const drums = new Map();
export function disc(p, x, y, z, r, c, d = 0.036, n = 24) {
  if (!drums.has(n))
    drums.set(n, new T.CylinderGeometry(1, 1, 1, n).rotateX(PI / 2));
  let m = mesh(p, drums.get(n), c, x, y, z);
  m.scale.set(r, r, d);
  return m;
}
export function beam(p, x, y, X, Y, z, w, d, c) {
  let m = box(
    p,
    (x + X) / 2,
    (y + Y) / 2,
    z,
    Math.hypot(X - x, Y - y),
    w,
    d,
    c,
  );
  m.rotation.z = Math.atan2(Y - y, X - x);
  return m;
}
// Collapse rigid groups to a single draw. Keep individual hinges and printed signs independent.
export function batch(p) {
  const pos = [],
    nor = [],
    rgb = [],
    v = new T.Vector3(),
    matrix = new T.Matrix4(),
    normal = new T.Matrix3(),
    parts = [];
  p.updateWorldMatrix(true, true);
  let inv = p.matrixWorld.clone().invert();
  p.traverse((m) => {
    if (
      !m.isMesh ||
      m.material.map ||
      m.material.vertexColors ||
      m.material.transparent
    )
      return;
    parts.push(m);
    matrix.multiplyMatrices(inv, m.matrixWorld);
    normal.getNormalMatrix(matrix);
    let {
        index,
        attributes: { position, normal: n },
      } = m.geometry,
      c = m.material.color;
    for (let i = 0; i < (index || position).count; i++) {
      let j = index ? index.getX(i) : i;
      v.fromBufferAttribute(position, j).applyMatrix4(matrix);
      pos.push(v.x, v.y, v.z);
      v.fromBufferAttribute(n, j).applyNormalMatrix(normal);
      nor.push(v.x, v.y, v.z);
      rgb.push(c.r, c.g, c.b);
    }
  });
  parts.forEach((m) => m.removeFromParent());
  if (pos.length) {
    let g = new T.BufferGeometry();
    for (let [k, a] of Object.entries({
      position: pos,
      normal: nor,
      color: rgb,
    }))
      g.setAttribute(k, new T.Float32BufferAttribute(a, 3));
    return mesh(p, g, stock);
  }
}
export function print(
  p,
  x,
  y,
  z,
  w,
  h,
  text,
  bg,
  fg = cream,
  vertical = false,
) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(250 * w);
  canvas.height = Math.round(250 * h);
  let ctx = canvas.getContext("2d"),
    W = canvas.width,
    H = canvas.height;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = fg;
  ctx.lineWidth = 3;
  ctx.strokeRect(8, 8, W - 16, H - 16);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = fg;
  const size =
    Math.min(
      W / (vertical ? 1 : text.length),
      H / (vertical ? text.length : 1),
    ) * 0.8;
  ctx.font =
    "900 " +
    size +
    'px "Noto Sans CJK TC","PingFang TC","Microsoft JhengHei",sans-serif';
  if (vertical)
    [...text].forEach((s, i) =>
      ctx.fillText(s, W / 2, (H * (i + 0.54)) / text.length),
    );
  else ctx.fillText(text, W / 2, H * 0.55, W * 0.91);
  let map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  box(p, x, y, z - 0.04, w + 0.035, h + 0.035, 0.075, wood);
  return mesh(
    p,
    new T.PlaneGeometry(w, h),
    new T.MeshLambertMaterial({ map }),
    x,
    y,
    z + 0.002,
  );
}
export function shadow(p, x, y, z, w, d, alpha = 0.26) {
  let c = document.createElement("canvas");
  c.width = c.height = 64;
  let ctx = c.getContext("2d"),
    g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "#422420");
  g.addColorStop(0.58, "#422420aa");
  g.addColorStop(1, "#42242000");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  let o = mesh(
    p,
    new T.PlaneGeometry(w, d),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(c),
      transparent: true,
      depthWrite: false,
      opacity: alpha,
    }),
    x,
    y,
    z,
  );
  o.rotation.x = -PI / 2;
  o.castShadow = o.receiveShadow = false;
  return o;
}
