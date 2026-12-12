import { loadPrints } from "./prints";
import { player } from "./player";
import { studio } from "./lens";
import { toy } from "./car";
import { city } from "./city";
import { landscape } from "./landscape";
import { flight } from "./flight";
import { track, distance, angle } from "./route";
import { ease, sin } from "./paper";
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
  const car = toy(scene),
    land = landscape(scene),
    town = city(scene),
    fly = flight(scene);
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
    draw(
      x + 1.65 * b - 1.22 * d + 1.38 * lead,
      0.12 + 0.54 * a + 0.62 * b + 0.03 * d,
      z - 0.32 + 0.37 * a - 0.71 * b - 1.43 * d - 1.04 * lead,
      12 + 26 * a - 20 * b + 11 * sin(t * 0.52) * b - 14 * d,
      67 - 41 * a + 5 * b - 3 * c + 4 * d,
      13 - 4.4 * a + 8.1 * b + 5.7 * c + 6.5 * d + 1.16 * b + 1.46 * lead,
    );
  };
  if (window.offline && window.inspectScene) window.inspectScene(scene);
  if (!window.offline) player(window.frame, size, adapt);
}
