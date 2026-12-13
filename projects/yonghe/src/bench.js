// An on-demand workbench in the same WebGL context as the film.
import {
  group,
  mesh,
  T,
  PI,
  ease,
  disc,
  box,
  cream,
  ink,
  batch,
  shadow,
} from "./paper";
import { sheet } from "./flight";
import { inked, paving } from "./prints";
import { toy } from "./car";
import { exhibit } from "./city";
export const modelKeys = ["car", "plane", "soy", "dingxi", "lehua", "library"];
const sources = {
  soy: [
    "入口實景",
    "https://github.com/LynxTC/taipei-spot/blob/9eaebae422f17ccd1441800bfe9ee9d89c568177/assets/images/yonghe-soy-milk-king.jpg",
  ],
  dingxi: [
    "出口實景",
    "https://commons.wikimedia.org/wiki/File:Dingxi_Station_Exit.JPG",
  ],
  lehua: [
    "入口實景",
    "https://commons.wikimedia.org/wiki/File:Lehua_night_market.JPG",
  ],
  library: [
    "館舍鳥瞰",
    "https://commons.wikimedia.org/wiki/File:鳥瞰四號公園20100221.JPG",
  ],
};
const el = (id) => document.getElementById(id);
function mat(parent) {
  const map = inked("cutting-mat", (g) => {
    g.fillStyle = "#327c76";
    g.fillRect(0, 0, 512, 512);
    for (let j = 0; j <= 32; j++) {
      g.fillStyle = j % 4 ? "#a0e1ca29" : "#d5ead173";
      g.fillRect(j * 16, 0, j % 4 ? 0.59 : 1.2, 512);
      g.fillRect(0, j * 16, 512, j % 4 ? 0.59 : 1.2);
    }
    g.strokeStyle = "#fbedd139";
    g.lineWidth = 1.1;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(512, 512);
    g.stroke();
  });
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(35, 35);
  const floor = mesh(
    parent,
    new T.PlaneGeometry(175, 175),
    new T.MeshLambertMaterial({ map }),
    0,
    -0.165,
    0,
  );
  floor.rotation.x = -PI / 2;
  floor.castShadow = false;
  const base = group(parent);
  for (const [r, y, c] of [
    [2.797, -0.135, ink],
    [2.777, -0.099, "#af734b"],
    [2.78, -0.059, "#ddb680"],
    [2.773, -0.022, cream],
  ]) {
    disc(base, 0, y, 0, r, c, 0.041, 96).rotation.x = -PI / 2;
  }
  for (let i = 0; i < 120; i++) {
    const a = (i * PI) / 60;
    const tick = box(
      base,
      2.63 * Math.cos(a),
      0,
      2.63 * Math.sin(a),
      i % 5 ? 0.043 : 0.122,
      0.006,
      0.012,
      i % 5 ? "#c7a27d" : "#a45231",
    );
    tick.rotation.y = -a;
  }
  batch(base);
  shadow(parent, 0, -0.16, 0, 7.6, 7.6, 0.58);
  return base;
}
function road(parent) {
  const plane = sheet(parent, {
    x: 0,
    y: 0,
    z: 0,
    w: 3,
    d: 2.1,
    role: "sample",
    map: paving(1, "arrow"),
    finish: 1,
  });
  return (u) => {
    plane.fold(1 - u);
    plane.root.rotation.x = 0.47 * ease(u);
    plane.root.position.y = 0.016 + 1.14 * ease(u / 0.86);
  };
}
export function bench({ scene, world, draw }) {
  const canvas = document.querySelector("canvas"),
    panel = el("bench"),
    slider = el("fold");
  const holder = group(scene),
    base = mat(holder);
  const items = modelKeys.map(() => group(holder));
  const car = toy(items[0]),
    plane = road(items[1]);

  const tabs = [...el("models").children];
  const views = [
    [36, 21, "攤平", "立體"],
    [19, 36, "車道", "飛機"],
    [12, 13, "全景", "店面"],
    [-14, 12, "全景", "入口"],
    [12, 14, "全景", "牌樓"],
    [15, 16, "全景", "門廊"],
  ];
  let index = 0,
    yaw,
    pitch,
    drag,
    raf;
  function render() {
    const u = slider.valueAsNumber / 100;
    slider.style.setProperty("--p", 100 * u + "%");
    let center = 0,
      distance,
      focus,
      z = 0;
    const ratio = canvas.clientWidth / canvas.clientHeight;
    if (index === 0) {
      car(u * 4.22, 0, 0, 0);
      const up = ease(u / 0.56),
        lid = ease((u - 0.58) / 0.37);
      base.scale.setScalar(1.47 - 0.47 * up);
      distance = 14.9 - 4.92 * up - 3.8 * lid;
      focus = 0.16 + 1.12 * up - 0.476 * lid;
      z = -0.44 * (1 - up);
    } else if (index === 1) {
      plane(u);
      base.scale.setScalar(1);
      distance = 8.46 - 1.3 * u;
      focus = 0.15 + 0.925 * ease(u);
    } else {
      const [radius, near, level, detail, targetZ] = [
        [10.64, 5.96, 1.68, 0.79, 0.72],
        [10.47, 5.67, 1.624, 0.914, 0.82],
        [10.68, 7.14, 1.315, 1.306, 1.735],
        [9.64, 5.04, 1.14, 0.843, 1.04],
      ][index - 2];
      base.scale.setScalar(index === 4 ? 1.075 : 1);
      distance = radius * (1 - u) + near * u;
      focus = level * (1 - u) + detail * u;
      if (index === 5) center = -0.974 * u;
      z = targetZ * u;
    }
    draw(
      center,
      focus,
      z,
      yaw,
      pitch,
      distance *
        (ratio < 1 ? 0.974 : index === 0 ? 1.158 : index === 2 ? 1.094 : 1.03),
    );
  }
  function schedule() {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(render);
  }
  function share(key) {
    if (location.protocol === "https:" || location.protocol === "http:") {
      const url = new URL(location.href);
      url.hash = key;
      history.replaceState(history.state, "", url);
    }
  }
  function select(i) {
    index = i;
    const key = modelKeys[i];
    share(key);
    if (i >= 2 && !items[i].children.length) exhibit(items[i], key);
    const source = el("reference");
    source.hidden = !sources[key];
    if (sources[key]) {
      const [caption, link] = sources[key];
      source.href = link;
      source.textContent = caption + " ↗";
    }
    items.forEach((m, k) => {
      m.visible = k === i;
      tabs[k].setAttribute("aria-pressed", k === i);
    });
    const [a, b, l, r] = views[i];
    yaw = a;
    pitch = b;
    slider.value = i >= 2 ? 0 : 100;
    el("flat").textContent = l;
    el("solid").textContent = r;
    slider.setAttribute(
      "aria-label",
      tabs[i].textContent + "，" + l + "到" + r,
    );
    render();
  }
  tabs.forEach((b, i) => (b.onclick = () => select(i)));
  el("flat").onclick = () => {
    slider.value = 0;
    render();
  };
  el("solid").onclick = () => {
    slider.value = 100;
    render();
  };
  slider.oninput = schedule;
  function rotate(a, b) {
    yaw += a;
    pitch = Math.max(9, Math.min(87, pitch + b));
    schedule();
  }
  canvas.addEventListener("pointerdown", (e) => {
    if (panel.hidden || !e.isPrimary) return;
    canvas.setPointerCapture(e.pointerId);
    drag = [e.clientX, e.clientY];
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!drag || !e.isPrimary) return;
    rotate((drag[0] - e.clientX) * 0.435, (e.clientY - drag[1]) * 0.32);
    drag = [e.clientX, e.clientY];
  });
  canvas.addEventListener("lostpointercapture", () => (drag = null));
  function visible(show, selected = 0) {
    holder.visible = show;
    world.visible = !show;
    panel.hidden = !show;
    el("film").hidden = show;
    canvas.style.cursor = show ? "grab" : "";
    if (show) {
      select(selected);
      el("back").focus({ preventScroll: true });
    } else {
      share("");
      cancelAnimationFrame(raf);
      drag = null;
      el("inspect").focus({ preventScroll: true });
    }
  }
  return { visible, render, rotate };
}
