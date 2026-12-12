import { pattern } from "../src/crease.js";
import assert from "node:assert/strict";
import { Vector3 } from "three";
for (const [w, d] of [
  [3, 2.1],
  [2.5, 2.5],
  [1.8, 3.1],
  [1.7, 0.49],
]) {
  const { pose, uv } = pattern(w, d),
    flat = new Float64Array(uv.length * 1.5),
    points = flat.slice();
  pose(1, flat);
  for (let i = 0; i < uv.length / 2; i++) {
    assert(Math.abs(uv[2 * i] - 0.5 - flat[i * 3] / w) < 1e-6);
    assert(Math.abs(uv[2 * i + 1] - 0.5 + flat[3 * i + 2] / d) < 1e-6);
  }
  const vec = (arr, i) => new Vector3().fromArray(arr, 3 * i);
  for (let n = 0; n <= 72; n++) {
    pose(n / 72, points);
    const edges = new Map();
    for (let i = 0; i < uv.length / 2; i++) {
      const j = i % 3 === 2 ? i - 2 : i + 1;
      const a = vec(points, i),
        b = vec(flat, i);
      assert(
        Math.abs(a.distanceTo(vec(points, j)) - b.distanceTo(vec(flat, j))) <
          1e-6,
      );
      const key = b
        .toArray()
        .map((x) => x.toFixed(5))
        .join();
      if (edges.has(key)) assert(a.distanceTo(edges.get(key)) < 1e-6);
      edges.set(key, a);
    }
  }
}
console.log(
  "All shared creases stay closed and all folded triangle edge lengths are invariant",
);
