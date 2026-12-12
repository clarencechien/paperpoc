import { score, sampleRate } from "../src/music.js";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync, unlinkSync, rmdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const dir = mkdtempSync(join(tmpdir(), "yonghe-audio-"));
const track = join(dir, "score.f32");
writeFileSync(track, Buffer.from(score().buffer));
try {
  const ff = spawnSync(
    "ffmpeg",
    [
      "-loglevel",
      "error",
      "-y",
      "-i",
      "Yonghe.mp4",
      "-f",
      "f32le",
      "-ar",
      String(sampleRate),
      "-ac",
      "1",
      "-i",
      track,
      "-c:v",
      "copy",
      "-c:a",
      "aac",
      "-b:a",
      "128k",
      "-movflags",
      "+faststart",
      "Paper-Yonghe.mp4",
    ],
    { stdio: "inherit" },
  );
  if (ff.error) throw ff.error;
  if (ff.status !== 0) throw new Error("Audio mix failed");
} finally {
  unlinkSync(track);
  rmdirSync(dir);
}
