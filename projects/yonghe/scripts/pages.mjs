import { chromium } from "playwright-core";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import assert from "node:assert/strict";

// Mount the release under a project prefix so a reference to /src or /film.mp4 fails.
const base = "http://localhost/paperpoc/";
const root = resolve("../..");
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1080, height: 660 },
  });
  page.setDefaultTimeout(90000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/*", (route) => {
    const url = route.request().url();
    if (!url.startsWith(base)) {
      errors.push(url);
      return route.abort();
    }
    const name = new URL(url).pathname.slice(new URL(base).pathname.length);
    return route.fulfill({
      path: resolve(
        root,
        name.endsWith("/") || !name ? name + "index.html" : name,
      ),
    });
  });
  await page.goto(base);
  assert.equal(await page.title(), "紙上歸途｜台北 101 經中正橋到永和");
  await page.setViewportSize({ width: 360, height: 780 });
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page.locator(".editions a").click();
  assert.equal(page.url(), base + "yonghe/");
  await page.waitForFunction(() => typeof window.frame === "function");
  await page.waitForSelector("#editions a");
  const links = await page
    .locator("#editions a")
    .evaluateAll((nodes) => nodes.map((a) => a.href));
  assert.deepEqual(links, [base, base + "yonghe/film.mp4"]);
  assert(readFileSync("../../yonghe/film.mp4").length > 0);
  await page.locator("#start").click();
  await page.waitForFunction(
    () => document.querySelector("input").valueAsNumber > 0,
  );
  assert(await page.locator("#editions").isHidden());
  await page.goto("about:blank");
  await page.goto(base + "yonghe/#library");
  await page.waitForSelector("#back");
  assert.equal(
    await page.locator('#models [aria-pressed="true"]').textContent(),
    "圖書館",
  );
  assert(
    (await page.locator("#reference").getAttribute("href")).includes(
      "四號公園",
    ),
  );
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type === "webgl2" ? null : original.call(this, type, ...args);
    };
  });
  await page.reload();
  await page.waitForSelector("#error a");
  assert.equal(
    await page.locator("#error a").evaluate((a) => a.href),
    links[1],
  );
  assert.deepEqual(errors, []);
  console.log("Passed project subpath, WebGL playback and video fallback");
} finally {
  await browser.close();
}
