// Port of tools/flock.py's radial crease pattern, recut for rectangular paper.
// X follows the nose, +Z is the lower edge of the print. Angles in degrees.
import { Vector3 } from "three";
const rad = Math.PI / 180,
  X = new Vector3(1, 0, 0);
const ray = (a, s) => new Vector3(-Math.cos(rad * a), 0, s * Math.sin(rad * a));
function closed(t, start, end) {
  const u = Math.max(0, Math.min(1, (t - start) / (end - start)));
  return 1 - u * u * (3 - 2 * u);
}
export function pattern(w, d) {
  const nose = new Vector3(w / 2, 0, 0),
    triangles = [],
    uv = [];
  const corner = Math.atan2(d / 2, w) / rad;
  const cuts = [0, 7, 22.5, 38, 45, 52, 67.5, 83, 90];
  if (cuts.every((a) => Math.abs(a - corner) > 1e-6)) cuts.push(corner);
  cuts.sort((a, b) => a - b);
  for (const s of [-1, 1]) {
    const edge = (a) => {
      const v = ray(a, s);
      return v.multiplyScalar(Math.min(w / -v.x, d / 2 / Math.abs(v.z)));
    };
    for (let j = 1; j < cuts.length; j++) {
      const sector = (cuts[j - 1] + cuts[j]) / 2;
      let theta = sector;
      const axes = [];
      if (theta > 45) {
        axes.push([ray(45, s), s * 180, 0.615, 1]);
        theta = 90 - theta;
      }
      if (theta > 22.5) {
        axes.push([ray(22.5, s), -s * 180, 0.32, 0.615]);
        theta = 45 - theta;
      }
      if (theta > 7) axes.push([ray(7, s), -s * 103, 0, 0.32]);
      axes.push([X, -s * 83, 0, 0.32]);
      const pts = [new Vector3(), edge(cuts[j - 1]), edge(cuts[j])];
      if (s < 0) pts.reverse();
      for (const p of pts) uv.push(1 + p.x / w, 0.5 - p.z / d);
      triangles.push({ pts, axes });
    }
  }
  const tmp = new Vector3();
  function pose(t, output) {
    let i = 0;
    for (const { pts, axes } of triangles) {
      for (const p of pts) {
        tmp.copy(p);
        for (const [axis, angle, a, b] of axes)
          if (t < b) tmp.applyAxisAngle(axis, rad * angle * closed(t, a, b));
        tmp.add(nose).toArray(output, i);
        i += 3;
      }
    }
  }
  return { uv, pose };
}
