import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
mkdirSync("frames", { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1024, height: 624 },
  });
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e);
  });
  page.on("console", (m) => {
    if (m.type() === "error") {
      errors.push(m.text());
      console.error(m.text());
    }
  });
  await page.route("http://localhost/paperpoc/yonghe/**", (route) =>
    route.fulfill({ path: "dist/index.html" }),
  );
  await page.goto("http://localhost/paperpoc/yonghe/#car");
  await page.waitForSelector("#back");
  const shot = async (name) => {
    await page.evaluate(
      () =>
        new Promise((done) =>
          requestAnimationFrame(() => requestAnimationFrame(() => done())),
        ),
    );
    await page.screenshot({ path: "frames/p" + name + ".png" });
  };
  const click = (selector) => page.locator(selector).evaluate((e) => e.click());
  await shot("car");
  const before = await page.screenshot();
  await page.mouse.move(560, 320);
  await page.mouse.down();
  await page.mouse.move(178, 396, { steps: 3 });
  await page.mouse.up();
  await shot("rotate");
  assert(!before.equals(await page.screenshot()));
  await click("#models button:first-child");
  await page.locator("#fold").fill("50");
  await shot("inside");
  await click("#flat");
  await shot("net");
  await click("#models button:nth-child(2)");
  await shot("plane");
  await page.locator("#fold").fill("41");
  await shot("dart");
  await click("#flat");
  await shot("road");
  await click("#models button:last-child");
  await shot("shop");
  await click("#solid");
  await shot("counter");
  await page.setViewportSize({ width: 390, height: 844 });
  await click("#models button:first-child");
  await shot("small");
  await page.keyboard.press("Escape");
  assert(await page.locator("#play").isVisible());
  await page.waitForFunction(
    () => document.querySelector("#rail input").valueAsNumber > 0,
  );
  await page.evaluate(() => {
    document.querySelector("#play").click();
    document.querySelector("#inspect").click();
  });
  const paused = await page.locator("#rail input").inputValue();
  await click("#back");
  assert.equal(await page.locator("#rail input").inputValue(), paused);
  assert.equal(await page.locator("#play").getAttribute("title"), "播放");
  assert.deepEqual(errors, []);
  console.log(
    "Passed model detail link, orbit, three models, mobile and paused return",
  );
} finally {
  await browser.close();
}
