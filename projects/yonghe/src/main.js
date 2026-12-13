import { loadPrints } from "./prints";
import { player } from "./player";
import { studio } from "./lens";
import { toy } from "./car";
import { city } from "./city";
import { landscape } from "./landscape";
import { flight } from "./flight";
import { track, distance, angle } from "./route";
import { group, ease, sin } from "./paper";
const canvas = document.querySelector("canvas");
const pages = import.meta.env.MODE === "pages";
if (canvas.getContext("webgl2")) {
  loadPrints()
    .then(mount)
    .catch((error) => {
      console.error(error);
      document.getElementById("postcard").hidden = true;
      document.getElementById("error").hidden = false;
      document.querySelector("#error a").hidden = !pages;
    });
} else {
  document.getElementById("postcard").hidden = true;
  document.getElementById("error").hidden = false;
  document.querySelector("#error a").hidden = !pages;
}

function mount() {
  document.getElementById("editions").hidden =
    !pages || window.offline === true;
  if (window.offline) {
    document.body.classList.remove("cover");
    document.getElementById("postcard").hidden = true;
  }
  const { scene, draw, size, adapt } = studio(canvas);
  const world = group(scene),
    car = toy(world),
    land = landscape(world),
    town = city(world),
    fly = flight(world);
  window.frame = (t) => {
    let x = distance(t),
      z = track(x);
    car(t, x, z + 0.84 * ease((t - 4) / 2.6), angle(x));
    land(x, t);
    town(x, t);
    fly(t, x);
    let a = ease((t - 0.35) / 3.73),
      b = ease((t - 3.05) / 3.16),
      c = ease((t - 7) / 3) - ease((t - 15) / 3.4),
      d = ease((t - 34) / 9),
      lead = ease((t - 13.9) / 2.1) - ease((t - 18.7) / 2);
    const portrait = ease((t - 1.8) / 1.47) - ease((t - 3.96) / 1.26);
    const close =
      ease((t - 18.65) / 1.48) -
      ease((t - 24) / 1.75) +
      ease((t - 27.1) / 1.62) -
      ease((t - 31.7) / 1.9);
    const market = ease((t - 28.46) / 1.79) - ease((t - 32.34) / 1.76);
    draw(
      x + 1.65 * b - 1.22 * d + 1.38 * lead - 0.36 * close,
      0.12 + 0.54 * a + 0.62 * b + 0.413 * d + 0.12 * close + 0.378 * market,
      z - 0.32 + 0.37 * a - 0.71 * b - 2.12 * d - 1.04 * lead - 0.22 * close,
      12 +
        26 * a -
        20 * b +
        11 * sin(t * 0.52) * b -
        14 * d +
        portrait * 8 +
        close * 6,
      67 -
        41 * a +
        5 * b -
        3 * c -
        5 * d -
        portrait * 9 -
        7 * close -
        2 * market,
      13 -
        4.4 * a +
        8.1 * b +
        5.7 * c +
        5.45 * d +
        1.16 * b +
        1.46 * lead -
        portrait * 1.54 -
        3.96 * close +
        1.04 * market,
    );
  };
  if (window.offline && window.inspectScene) window.inspectScene(scene);
  if (!window.offline)
    player(window.frame, size, adapt, { scene, world, draw });
}
