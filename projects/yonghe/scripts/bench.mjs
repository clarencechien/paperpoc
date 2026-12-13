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
  page.setDefaultTimeout(90000);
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
  assert.equal(await page.locator("#models button").count(), 6);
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
  for (const [i, key] of ["shop", "station", "gate", "library"].entries()) {
    await click("#models button:nth-child(" + (3 + i) + ")");
    assert.equal(
      new URL(page.url()).hash,
      ["#soy", "#dingxi", "#lehua", "#library"][i],
    );
    assert(await page.locator("#reference").isVisible());
    assert(
      (await page.locator("#reference").getAttribute("href")).startsWith(
        i === 0 ? "https://github.com/" : "https://commons.wikimedia.org/",
      ),
    );
    await shot(key);
    await click("#solid");
    await shot(key === "shop" ? "counter" : key + "Detail");
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await click("#flat");
  await shot("smallLibrary");
  const tabs = await page.locator("#models").boundingBox(),
    exit = await page.locator("#back").boundingBox();
  assert(tabs.x + tabs.width <= exit.x);
  await click("#models button:first-child");
  await shot("small");
  await page.keyboard.press("Escape");
  assert(await page.locator("#play").isVisible());
  assert.equal(new URL(page.url()).hash, "");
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
    "Passed model detail link, orbit, six models, mobile and paused return",
  );
} finally {
  await browser.close();
}
