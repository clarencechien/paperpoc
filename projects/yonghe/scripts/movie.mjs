import { chromium } from "playwright-core";
import { readFileSync } from "node:fs";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { duration } from "../src/route.js";
const fps = Number(process.env.FPS || 15);
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: +process.env.W || 960, height: +process.env.H || 540 },
  });
  await page.addInitScript(() => {
    window.offline = true;
  });
  await page.evaluate(() => {
    window.offline = true;
  });
  await page.setContent(readFileSync("dist/index.html", "utf8"));
  await page.waitForFunction(() => typeof window.frame === "function");
  const enc = spawn(
    "ffmpeg",
    [
      "-loglevel",
      "error",
      "-y",
      "-f",
      "image2pipe",
      "-c:v",
      "mjpeg",
      "-r",
      String(fps),
      "-i",
      "-",
      "-c:v",
      "libx264",
      "-preset",
      "medium",
      "-crf",
      "21",
      "-pix_fmt",
      "yuv420p",
      "-movflags",
      "+faststart",
      "Yonghe.mp4",
    ],
    { stdio: ["pipe", "inherit", "inherit"] },
  );
  const start = Date.now();
  for (let i = 0; i < fps * duration; i++) {
    const b64 = await page.evaluate((t) => {
      window.frame(t);
      return document
        .querySelector("canvas")
        .toDataURL("image/jpeg", 0.96)
        .split(",")[1];
    }, i / fps);
    if (!enc.stdin.write(Buffer.from(b64, "base64")))
      await once(enc.stdin, "drain");
    if (i % fps === 0) console.log(i / fps, (Date.now() - start) / 1000);
  }
  enc.stdin.end();
  if ((await once(enc, "exit"))[0] !== 0) throw new Error("ffmpeg failed");
} finally {
  await browser.close();
}
