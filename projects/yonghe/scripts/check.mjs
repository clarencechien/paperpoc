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
  page.setDefaultTimeout(90000);
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e);
    console.error(e);
  });
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.setContent(readFileSync("dist/index.html", "utf8"));
  await page.waitForFunction(() => typeof window.frame === "function");
  const shot = (name) => page.screenshot({ path: "frames/" + name + ".png" });
  const click = (selector) =>
    page.locator(selector).evaluate((el) => el.click());
  await shot("postcard");
  // Pause in the browser on the first visible progress. Waiting for a
  // second Playwright round trip can miss the entire clip under software GL.
  await page.evaluate(async () => {
    document.querySelector("#start").click();
    await new Promise((resolve, reject) => {
      const pause = () => {
        const t = document.querySelector("#rail input").valueAsNumber;
        if (t >= 44) return reject(new Error("Playback ended before pause"));
        if (t <= 0.1) return requestAnimationFrame(pause);
        document.querySelector("#play").click();
        resolve();
      };
      requestAnimationFrame(pause);
    });
  });
  assert.equal(await page.locator("#play").getAttribute("title"), "播放");
  await click("#audio");
  await click("#rate");
  assert.equal(await page.locator("#rate").textContent(), "0.5×");
  await click("#rate");
  await click("#stop");
  await shot("map");
  await page.locator("#rail input").fill("0");
  const before = +(await page.locator("#here").getAttribute("cy"));
  await page.locator("#rail input").fill("19");
  assert(+(await page.locator("#here").getAttribute("cy")) > before + 80);
  assert.equal(await page.locator("nav button").count(), chapters.length);
  await page.evaluate(() => {
    document.querySelector("nav button:nth-child(6)").click();
    document.querySelector("#play").click();
  });
  assert.equal(await page.locator("#stop strong").textContent(), "樂華夜市");
  await shot("player");
  const pausedAt = await page.locator("#rail input").inputValue();
  await click("#inspect");
  assert.equal(
    await page.locator('#models [aria-pressed="true"]').textContent(),
    "樂華夜市",
  );
  await click("#back");
  assert.equal(await page.locator("#rail input").inputValue(), pausedAt);
  assert.equal(await page.locator("#play").getAttribute("title"), "播放");
  await page.locator("#rail input").fill("44");
  const restarted = await page.evaluate(() => {
    const play = document.querySelector("#play");
    play.click();
    const time = document.querySelector("#rail input").valueAsNumber;
    play.click();
    return time;
  });
  assert.equal(restarted, 0);
  await page.goto("about:blank");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.setContent(readFileSync("dist/index.html", "utf8"));
  await page.waitForFunction(() => typeof window.frame === "function");
  await shot("mobile");
  await page.evaluate(() => {
    document.querySelector("#start").click();
    document.querySelector("#play").click();
  });
  await page.locator("#rail input").fill("43");
  await shot("phone-park");
  await click("#stop");
  assert(
    await page
      .locator("#menu")
      .evaluate((el) => el.scrollWidth <= el.clientWidth),
  );
  await shot("phone-map");
  await page.goto("about:blank");
  await page.setViewportSize({ width: 960, height: 540 });
  await page.evaluate(() => {
    window.offline = true;
    window.inspectScene = (scene) => (window.scene = scene);
  });
  await page.setContent(readFileSync("dist/index.html", "utf8"));
  await page.waitForFunction(() => typeof window.frame === "function");
  const continuity = await page.evaluate(() => {
    const result = [];
    window.frame(12);
    const fleet = window.scene.getObjectsByProperty("name", "paper:escort");
    if (fleet.length !== 15 || !fleet.every((m) => m.parent.visible))
      throw Error("Missing escort at bridge");
    window.frame(44);
    if (fleet.some((m) => m.parent.visible))
      throw Error("Escort still present at park");
    // Follow the first road segment and the shop half-front through touchdown
    // and scrub backwards. Compare live objects, not just screen pixels.
    for (const [role, at] of [
      ["road", 5.28],
      ["wall", 18.48],
      ["sign", 19.21],
    ]) {
      const target = () =>
        window.scene
          .getObjectsByProperty("name", "paper:" + role)
          .find((o) => Math.abs(o.userData.finish - at) < 0.01);
      window.frame(at - 1.55);
      const mesh = target(),
        { geometry, material } = mesh;
      const uv = geometry.attributes.uv,
        initial = geometry.attributes.position.array.slice();
      for (const t of [at - 0.86, at - 0.41, at + 0.3, at - 1.55]) {
        window.frame(t);
        if (
          mesh !== target() ||
          !mesh.parent.visible ||
          mesh.material !== material ||
          geometry !== mesh.geometry ||
          uv !== geometry.attributes.uv
        )
          throw Error("Replaced sheet: " + role);
        const moved = initial.some(
          (x, i) => Math.abs(x - geometry.attributes.position.array[i]) > 0.001,
        );
        if ((t === at + 0.3 && !moved) || (t === at - 1.55 && moved))
          throw Error("Unexpected pose: " + role);
      }
      result.push(role);
    }
    return result;
  });
  assert.deepEqual(continuity, ["road", "wall", "sign"]);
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
