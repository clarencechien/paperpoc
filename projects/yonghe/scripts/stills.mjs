import { chromium } from "playwright-core";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  mkdirSync("frames", { recursive: true });
  const p = await browser.newPage({ viewport: { width: 960, height: 540 } });
  p.on("pageerror", (e) => console.error(e));
  p.on("console", (m) => {
    if (m.type() === "error") console.log(m.text());
  });
  await p.evaluate(() => (window.offline = true));
  await p.setContent(readFileSync("dist/index.html", "utf8"));
  await p.waitForFunction(() => typeof window.frame === "function");
  for (const t of process.argv.slice(2)) {
    let img = await p.evaluate((time) => {
      window.frame(+time);
      return document
        .querySelector("canvas")
        .toDataURL("image/png")
        .split(",")[1];
    }, t);
    writeFileSync("frames/p" + t + ".png", Buffer.from(img, "base64"));
  }
} finally {
  await browser.close();
}
