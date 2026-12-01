// Original three-phrase score, played on the Papercraft felt piano.
import { writeFileSync } from "node:fs";
import { synthFeltPiano } from "../vendor/papercraft/paper-music.js";
import { synthFlap } from "../vendor/papercraft/paper-sound.js";
const sr = 32000,
  duration = 32,
  out = new Float32Array(sr * duration),
  cache = new Map();
function mix(pcm, t, amp) {
  const start = Math.round(t * sr);
  for (let i = 0; i < pcm.length && start + i < out.length; i++)
    out[start + i] += pcm[i] * amp;
}
function note(t, key, amp) {
  if (!cache.has(key))
    cache.set(
      key,
      synthFeltPiano(key, key + 101, sr, { duration: 2.8, warmth: 1.05 }),
    );
  const pcm = cache.get(key);
  mix(pcm, t, amp);
  mix(pcm, t + 0.21, amp * 0.1);
  mix(pcm, t + 0.42, amp * 0.045);
}
const bass = [48, 53, 50, 55, 52, 53, 55, 48],
  melody = [
    [67, 69, 72],
    [69, 67, 64],
    [65, 69, 72],
    [74, 71, 67],
    [67, 64, 62],
    [65, 69, 72],
    [74, 71, 67],
    [64, 62, 60],
  ];
for (let i = 0; i < 8; i++) {
  const t = 0.28 + i * 3.88;
  note(t, bass[i], 0.27);
  note(t + 0.48, bass[i] + 7, 0.16);
  melody[i].forEach((n, j) =>
    note(t + [0.06, 0.95, 1.67][j], n, [0.37, 0.24, 0.34][j]),
  );
}
// A few close creases on the net, then overlapping rustles as the flocks pass.
for (const [i, t] of [1.15, 2.68, 3.64, 4.55, 5.22].entries())
  mix(synthFlap({ size: 0.55, seed: 19 + i, sr }), t, 0.027);
for (const [i, t] of [
  7.05, 8.82, 10.45, 12.25, 15.44, 17.32, 19.05, 21.4, 22.55, 26.44, 28.76,
  30.15,
].entries()) {
  for (let j = 0; j < 3; j++) {
    const seed = 71 + i * 3 + j;
    mix(
      synthFlap({ size: 0.24 + 0.08 * ((i + j) % 4), seed, sr }),
      t + [0, 0.17, 0.41][j],
      0.012 + 0.005 * (j === 1),
    );
  }
}
const peak = out.reduce((m, v) => Math.max(m, Math.abs(v)), 0.01),
  buf = Buffer.alloc(44 + out.length * 2);
buf.write("RIFF");
buf.writeUInt32LE(buf.length - 8, 4);
buf.write("WAVEfmt ", 8);
buf.writeUInt32LE(16, 16);
buf.writeUInt16LE(1, 20);
buf.writeUInt16LE(1, 22);
buf.writeUInt32LE(sr, 24);
buf.writeUInt32LE(sr * 2, 28);
buf.writeUInt16LE(2, 32);
buf.writeUInt16LE(16, 34);
buf.write("data", 36);
buf.writeUInt32LE(out.length * 2, 40);
out.forEach((v, i) =>
  buf.writeInt16LE(
    Math.round(
      ((23500 * v) / peak) * Math.min(1, (out.length - i) / (sr * 0.52)),
    ),
    44 + 2 * i,
  ),
);
writeFileSync(process.argv[2], buf);
