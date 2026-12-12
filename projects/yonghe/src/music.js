import { duration } from "./route.js";
export const sampleRate = 32000;
// A quiet waltz, 22 measures of six eighth notes. The offline mix uses the same samples.
export function score() {
  const R = sampleRate,
    out = new Float32Array(duration * R),
    tau = 2 * Math.PI;
  let seed = 440;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 1073741824 - 1;
  }
  function note(start, key, amp, decay) {
    const rate = (tau * 440 * Math.pow(2, (key - 69) / 12)) / R,
      phase = random() * 0.21;
    const k = Math.round(R * start);
    for (let i = 0; i < Math.min(decay * 6 * R, out.length - k); i++) {
      const t = i / R,
        a = rate * i;
      const tone =
        Math.sin(a) +
        0.26 * Math.sin(a * 2.002 + phase) +
        0.13 * Math.sin(a * 3.001) * Math.exp(-6 * t) +
        0.04 * Math.sin(a * 5.01);
      out[k + i] += tone * amp * Math.exp(-t / decay) * Math.min(1, t * 75);
    }
  }
  const chords = [
    [50, 57, 62, 66],
    [47, 54, 59, 62],
    [43, 50, 59, 62],
    [45, 52, 57, 64],
    [50, 57, 61, 66],
    [42, 49, 57, 61],
    [43, 50, 55, 59],
    [45, 52, 57, 61],
  ];
  const tune = [
    [null, null, null, 69],
    [74, , , 73, 69],
    [71, , 74, , 76],
    [73, , , 69],
    [66, , 69, 74, , 76],
    [78, , 76, 73],
    [71, 69, , 67, , 66],
    [64, , 69],
    [74, , 78, , 81],
    [78, 76, , 74, 73],
    [71, , , 74, , 78],
    [76, , 73, , 69],
    [66, , 69, , 74],
    [73, , 69, 66],
    [67, , 71, , 74],
    [76, , , 73],
    [78, , 76, 74, , 69],
    [71, , 74, 78, , 76],
    [74, , 71, , 67],
    [69, , 73, 76],
    [74, , 69, , 66],
    [62],
  ];
  tune.forEach((bar, j) => {
    const chord = chords[j >= 20 ? 0 : j % 8];
    if (j < 21)
      [0, 1, 2, 1, 3, 2].forEach((v, k) =>
        note(
          j * 2 + k / 3,
          chord[v],
          k === 0 ? 0.086 : 0.036,
          k === 0 ? 0.69 : 0.38,
        ),
      );
    bar.forEach((key, k) => {
      if (key) note(j * 2 + k / 3, key, 0.091, j >= 20 ? 0.91 : 0.5);
    });
  });
  function rustle(t, amp) {
    let y = 0,
      h = 0;
    const k = Math.floor(t * R);
    for (let i = 0; i < 0.48 * R && k + i < out.length; i++) {
      let u = i / R;
      y = 0.74 * y + 0.26 * random();
      h = 0.97 * h + 0.03 * y;
      const env =
        Math.exp(-((u - 0.128) ** 2) / 0.0049) +
        0.58 * Math.exp(-((u - 0.257) ** 2) / 0.0014);
      out[k + i] += amp * env * (y - h);
    }
  }
  for (let t of [
    0.44, 0.91, 1.56, 2.21, 2.88, 3.54, 5.21, 6.55, 8.14, 10.21, 13.6, 16.95,
    20.88, 24.2, 28.72, 32.7, 36.87, 39.56,
  ])
    rustle(t, t < 4 ? 0.094 : 0.053);
  for (let i = 0; i < out.length; i++) {
    const echo = i > R * 0.163 ? 0.12 * out[i - Math.round(0.163 * R)] : 0;
    out[i] = Math.max(
      -1,
      Math.min(1, 1.32 * (out[i] + echo) * Math.min(1, (out.length - i) / R)),
    );
  }
  return out;
}
