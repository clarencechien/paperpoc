// Coordinates are stage units, ordered like the stops on the southbound trip.
export const chapters = [
  [0, "臺北出發", "重慶南路三段"],
  [9.2, "中正橋", "跨越新店溪"],
  [18.7, "世界豆漿大王", "永和路二段"],
  [22.3, "捷運頂溪站", "中和新蘆線 · O04"],
  [25.5, "韓國街", "中興街口"],
  [30.2, "樂華夜市", "永平路口"],
  [33.8, "永貞路", "往中安街"],
  [38, "四號公園", "中和 · 八二三紀念公園"],
];
export const duration = 44;
export function distance(t) {
  const u = Math.min(36, Math.max(0, t - 4));
  const s = u < 1 ? (u * u) / 2 : u > 34 ? 34.5 - (36 - u) ** 2 / 4 : u - 0.5;
  return s * 2.5;
}
export const track = (x) =>
  x < 33 ? 0 : 1.45 * (1 - Math.cos(Math.min(2 * Math.PI, (x - 33) * 0.119)));
export const angle = (x) => -Math.atan((track(x + 0.1) - track(x - 0.1)) * 5);
export const bridge = (x) => x >= 9 && x < 33;
