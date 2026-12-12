import { chromium } from "playwright-core";
import { mkdirSync, readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { duration, distance, chapters } from "../src/route.js";
mkdirSync("frames", { recursive: true });
for (let i = 1; i < duration * 60; i++) {
  const dx = distance(i / 60) - distance((i - 1) / 60);
  assert(dx >= 0 && dx <= 2.501 / 60);
}
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1100, height: 680 },
  });
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e);
    console.error(e);
  });
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.setContent(readFileSync("dist/index.html", "utf8"));
  const shot = (name) => page.screenshot({ path: "frames/" + name + ".png" });
  const click = (selector) =>
    page.locator(selector).evaluate((el) => el.click());
  await shot("postcard");
  await page.locator("#start").click();
  await page.waitForFunction(
    () => document.querySelector("input").valueAsNumber > 0.1,
  );
  await click("#play");
  assert.equal(await page.locator("#play").getAttribute("title"), "播放");
  await click("#audio");
  await click("#stop");
  assert.equal(await page.locator("nav button").count(), chapters.length);
  await page.evaluate(() => {
    document.querySelector("nav button:nth-child(6)").click();
    document.querySelector("#play").click();
  });
  assert.equal(await page.locator("#stop strong").textContent(), "樂華夜市");
  await shot("player");
  await page.locator("input").fill("44");
  await click("#play");
  await page.waitForFunction(
    () => document.querySelector("input").valueAsNumber < 6,
  );
  await click("#play");
  await page.goto("about:blank");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.setContent(readFileSync("dist/index.html", "utf8"));
  await shot("mobile");
  await page.locator("#start").click();
  await click("#play");
  await page.locator("input").fill("43");
  await shot("phone-park");
  await page.goto("about:blank");
  await page.setViewportSize({ width: 960, height: 540 });
  await page.evaluate(() => (window.offline = true));
  await page.setContent(readFileSync("dist/index.html", "utf8"));
  for (let n of process.argv.slice(2).length
    ? process.argv.slice(2)
    : [0, 1.5, 4, 8.5, 12, 19.4, 23, 26.5, 31.2, 38, 44]) {
    await page.evaluate((t) => window.frame(+t), n);
    await shot(n);
  }
  assert.deepEqual(errors, []);
  console.log("Passed route, controls, mobile layout and frame capture");
} finally {
  await browser.close();
}
