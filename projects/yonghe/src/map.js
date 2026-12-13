import data from "./map.json";
import { chapters } from "./route";

// Match the centre of each shot to a point along the southbound polyline.
// The vehicle rests at the first and last point during the opening and coda.
const cues = [
  [4, 25.0256934],
  [12.9, 25.02055],
  [19.62, 25.01548],
  [23.1, 25.0127097],
  [26.64, 25.0122751],
  [31.3, 25.00866],
  [34.9, 25.0043589],
  [37, 25.0036193],
  [40, 25.0018526],
];
const { route } = data;
const lengths = [0];
for (let i = 1; i < route.length; i++) {
  const [x, y] = route[i],
    [X, Y] = route[i - 1];
  lengths.push(lengths[i - 1] + Math.hypot(X - x, Y - y));
}
const mix = (a, b, u) => a + (b - a) * u;
function interval(a, value) {
  const i = a.findIndex((x) => x >= value);
  if (i === 0) return [1, 0];
  if (i < 0) return [a.length - 1, 1];
  return [i, (value - a[i - 1]) / (a[i] - a[i - 1])];
}
const times = cues.map(([t]) => t);
const northToSouth = route.map((p) => p[1]);
const distances = cues.map(([, lat]) => {
  const [i, u] = interval(northToSouth, (25.027 - lat) * 11100);
  return mix(lengths[i - 1], lengths[i], u);
});
function point(t) {
  const [j, v] = interval(times, t);
  const [i, u] = interval(lengths, mix(distances[j - 1], distances[j], v));
  return route[i].map((n, k) => mix(route[i - 1][k], n, u));
}
export function mapPanel(menu) {
  const paper = document.createElement("div");
  paper.id = "map";
  paper.innerHTML = `<svg viewBox="0 0 141 322" role="img" aria-label="由重慶南路往南過中正橋，沿永和路接永貞路，再轉中安街">
 <rect width="141" height="322" fill="#f2e4c5"/>
 <path d="${data.park}" fill="#96b579"/>
 <path d="${data.library}" fill="#b77856"/>
 <path d="${data.pond}" fill="#549ba3"/>
 <path d="${data.river}" fill="none" stroke="#88c6c4" stroke-width="22"/>
 <path d="${data.streets}" fill="none" stroke="#fffaf0" stroke-width="1.6"/>
 <text x="8" y="74" fill="#23686a" font-size="11">新店溪</text>
 <path d="M14 29L18 15L22 29L18 26Z" fill="#154647"/>
 <text x="18" y="12" text-anchor="middle" fill="#154647" font-size="10">N</text>
 <polyline points="${route.map((p) => p.join(",")).join(" ")}" stroke="#b94227" stroke-width="3.2" fill="none" stroke-linejoin="round"/>
 ${chapters
   .map(([, name], i) => {
     const [x, y] = point(times[i === 7 ? 8 : i]);
     const left = i % 2 === 0;
     return `<g transform="translate(${x},${y})"><title>${name}</title><circle r="4" fill="#fff1d6" stroke="#a6331c" stroke-width="2"/>
 <text x="${left ? -9 : 9}" y="4" text-anchor="${left ? "end" : "start"}" fill="#793521" stroke="#fff1d6" stroke-width="2.5" paint-order="stroke" font-size="12" font-weight="bold">0${i + 1}</text></g>`;
   })
   .join("")}
 <circle id="here" r="5.8" fill="#154647" stroke="#fff" stroke-width="2"/>
 <text x="10" y="310" fill="#154647" font-size="11">約 2.9 km</text>
 </svg>`;
  const credit = document.createElement("a");
  credit.href = "https://www.openstreetmap.org/copyright";
  credit.target = "_blank";
  credit.rel = "noopener";
  credit.textContent = data.credit;
  menu.append(paper, credit);
  const dot = paper.querySelector("#here");
  return (t) => {
    const [x, y] = point(t);
    dot.setAttribute("cx", x);
    dot.setAttribute("cy", y);
  };
}
