import { T, cream } from "./paper";
import shopURL from "../../../data/atelier/facades.jpg?inline";
import detailURL from "../../../data/atelier/details.jpg?inline";
import brickURL from "../../../data/atelier/brick.png?inline";
import paperURL from "../../../data/paper.png?inline";

let shops, details, brick, stock;
export async function loadPrints() {
  [shops, details, brick, stock] = await Promise.all(
    [shopURL, detailURL, brickURL, paperURL].map(async (src) => {
      const im = new Image();
      im.src = src;
      await im.decode();
      return im;
    }),
  );
}
const cache = new Map();
export function inked(id, paint, width = 512, height = 512) {
  if (cache.has(id)) return cache.get(id);
  let c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  const g = c.getContext("2d", { willReadFrequently: true });
  g.scale(width / 512, height / 512);
  paint(g);
  g.save();
  g.globalCompositeOperation = "source-atop";
  g.globalAlpha = 0.115;
  g.drawImage(stock, 0, 0, 512, 512);
  g.restore();
  const m = new T.CanvasTexture(c);
  m.colorSpace = T.SRGBColorSpace;
  m.anisotropy = 4;
  cache.set(id, m);
  return m;
}
function piece(g, atlas, id, y0 = 0, y1 = 1) {
  g.drawImage(
    atlas,
    (id % 3) * 512 + 3,
    Math.floor(id / 3) * 512 + 3 + 506 * y0,
    506,
    (y1 - y0) * 506,
    0,
    0,
    512,
    512,
  );
}
export const facade = (id, y0 = 0, y1 = 1) =>
  inked("f" + [id, y0, y1], (g) => piece(g, shops, id, y0, y1));
export const detail = (id) => inked("d" + id, (g) => piece(g, details, id));
export const foliage = (id) =>
  inked("leaf" + id, (g) => {
    piece(g, details, 3);
    const d = g.getImageData(0, 0, 512, 512);
    for (let i = 0; i < d.data.length; i += 4) {
      let a = d.data;
      a[i + 3] = Math.min(a[i], a[i + 1], a[i + 2]) > 222 ? 0 : 255;
      a[i] *= [0.81, 1.03, 1.17, 0.78, 0.92][id];
      a[i + 1] *= [0.92, 1.04, 0.83, 0.99, 1.01][id];
    }
    g.putImageData(d, 0, 0);
  });
export const masonry = (color) =>
  inked("wall" + color, (g) => {
    g.fillStyle = color;
    g.fillRect(0, 0, 512, 512);
    g.globalCompositeOperation = "multiply";
    g.globalAlpha = 0.43;
    g.drawImage(brick, 0, 0, 512, 512);
    g.globalAlpha = 1;
    g.globalCompositeOperation = "source-over";
  });
export const reverse = (color) =>
  inked(
    "w" + color,
    (g) => {
      g.fillStyle = cream;
      g.fillRect(0, 0, 512, 512);
      g.lineWidth = 26;
      g.strokeStyle = color;
      g.strokeRect(8, 8, 496, 496);
      g.lineWidth = 6;
      g.strokeRect(33, 33, 446, 446);
      g.fillStyle = color;
      g.beginPath();
      g.arc(155, 250, 41, 0, Math.PI * 2);
      g.fill();
    },
    256,
    256,
  );
export function banner(text, color, fg = cream, vertical = false) {
  return inked(
    "sign" + [text, color, fg, vertical],
    (g) => {
      g.fillStyle = color;
      g.fillRect(0, 0, 512, 512);
      g.lineWidth = 5;
      g.strokeStyle = fg;
      g.strokeRect(7, 12, 498, 488);
      g.translate(256, 265);
      if (vertical) g.scale(1, 1 / text.length);
      else g.scale(1 / text.length, 1);
      g.fillStyle = fg;
      g.textBaseline = "middle";
      g.textAlign = "center";
      g.font = '900 357px "Noto Sans CJK TC","Microsoft JhengHei",sans-serif';
      if (vertical)
        [...text].forEach((c, i) =>
          g.fillText(c, 0, (i - (text.length - 1) / 2) * 468),
        );
      else g.fillText(text, 0, 0, 482 * text.length);
    },
    vertical ? 144 : 768,
    vertical ? 512 : 144,
  );
}
export function paving(s, kind) {
  return inked("road" + s + kind, (g) => {
    let seed = 38111;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    g.fillStyle = "#555e62";
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 18000; i++) {
      g.fillStyle = rand() > 0.5 ? "#edd7ab2d" : "#141a2428";
      g.fillRect(rand() * 512, rand() * 512, rand() * 3 + 1, rand() * 3 + 1);
    }
    if (s < 0) {
      g.translate(512, 512);
      g.rotate(Math.PI);
    }
    g.fillStyle = "#f9c05a";
    g.fillRect(0, 8, 512, 9);
    g.fillStyle = "#f9f1d9";
    g.fillRect(0, 466, 512, 8);
    if (kind === "cross") {
      for (let j = 0; j < 6; j++) g.fillRect(124, 30 + j * 72, 264, 40);
    } else {
      if (kind === "arrow") {
        g.beginPath();
        g.moveTo(193, 213);
        g.lineTo(283, 213);
        g.lineTo(283, 173);
        g.lineTo(357, 230);
        g.lineTo(283, 287);
        g.lineTo(283, 247);
        g.lineTo(193, 247);
        g.fill();
      } else if (kind === "drain") {
        g.fillStyle = "#353f42";
        g.fillRect(207, 480, 90, 30);
        g.fillStyle = "#a89773";
        for (let j = 0; j < 10; j++) g.fillRect(210 + j * 9, 482, 4, 23);
      }
    }
    g.strokeStyle = "#272e324d";
    g.lineWidth = 2;
    g.strokeRect(0, 0, 512, 512);
  });
}

// Airmail edging and a stripe down the central dart, printed on both sides.
export function wing(c, solid) {
  return inked(
    "plane" + c + solid,
    (g) => {
      g.fillStyle = solid ? c : cream;
      g.fillRect(0, 0, 512, 512);
      g.fillStyle = solid ? cream : c;
      g.fillRect(0, 0, 512, 34);
      g.fillRect(0, 478, 512, 34);
      for (const y of [51, 461]) g.fillRect(0, y, 512, 7);
      for (const y of [115, 395]) {
        g.beginPath();
        g.arc(77, y, 31, 0, Math.PI * 2);
        g.fill();
      }
      g.beginPath();
      g.moveTo(0, 199);
      g.lineTo(512, 256);
      g.lineTo(0, 313);
      g.fill();
    },
    256,
    256,
  );
}
