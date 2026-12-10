import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";

const base = process.env.BASE_URL || "http://127.0.0.1:4173/";
const widths = [1440, 820, 390];
const browser = await chromium.launch({ headless: true });

await mkdir("artifacts", { recursive: true });

try {
  for (const width of widths) {
    const mobile = width <= 640;
    const context = await browser.newContext({
      viewport: { width, height: 1000 },
      isMobile: mobile,
      hasTouch: mobile,
      deviceScaleFactor: 1,
      reducedMotion: "reduce"
    });
    const page = await context.newPage();
    const pageErrors = [];
    page.on("pageerror", error => pageErrors.push(error.message));

    const response = await page.goto(new URL("index.html", base).toString(), {
      waitUntil: "domcontentloaded",
      timeout: 30000
    });
    assert.ok(response && response.ok(), `awards-${width}: homepage responds`);

    await page.waitForFunction(() => {
      const link = document.querySelector('link[href*="finisher-awards-layout.css?v=20261210-01"]');
      return !!link && !!link.sheet;
    }, undefined, { timeout: 15000 });

    const section = page.locator("#nagrade");
    await section.scrollIntoViewIfNeeded();
    await page.locator("#nagrade .finisher-award-media img").evaluateAll(images => {
      images.forEach(image => { image.loading = "eager"; });
    });
    await page.waitForFunction(() => {
      const images = [...document.querySelectorAll("#nagrade .finisher-award-media img")];
      return images.length === 3 && images.every(image => image.complete && image.naturalWidth > 0 && image.naturalHeight > 0);
    }, undefined, { timeout: 15000 });
    await page.waitForTimeout(120);

    const metrics = await page.evaluate(() => {
      const grid = document.querySelector("#nagrade .finisher-awards-grid");
      const cards = [...document.querySelectorAll("#nagrade .finisher-award-card")];
      const media = [...document.querySelectorAll("#nagrade .finisher-award-media")];
      const images = [...document.querySelectorAll("#nagrade .finisher-award-media img")];
      return {
        cardCount: cards.length,
        gridColumns: getComputedStyle(grid).gridTemplateColumns.trim().split(/\\s+/).length,
        gridWidth: grid.getBoundingClientRect().width,
        pageWidth: document.documentElement.clientWidth,
        panels: media.map(node => Math.round(node.getBoundingClientRect().height)),
        images: images.map((image, i) => {
          const r = image.getBoundingClientRect();
          const panel = media[i].getBoundingClientRect();
          return {
            width: Math.round(r.width),
            height: Math.round(r.height),
            insidePanel: r.left >= panel.left - 1 && r.right <= panel.right + 1 &&
              r.top >= panel.top - 1 && r.bottom <= panel.bottom + 1,
            objectFit: getComputedStyle(image).objectFit,
            loaded: image.complete && image.naturalWidth > 0
          };
        })
      };
    });

    assert.equal(metrics.cardCount, 3, `awards-${width}: all three award cards are present`);
    assert.equal(metrics.gridColumns, width <= 640 ? 1 : width <= 1024 ? 2 : 3,
      `awards-${width}: correct responsive card columns`);
    assert.ok(metrics.gridWidth <= metrics.pageWidth + 1,
      `awards-${width}: award grid fits the viewport`);
    const expectedPanelHeight = width <= 640 ? 162 : width <= 1024 ? 176 : 184;
    assert.ok(metrics.panels.every(height => Math.abs(height - expectedPanelHeight) <= 1),
      `awards-${width}: compact coloured panels use the intended height: ${JSON.stringify(metrics.panels)}`);
    assert.ok(metrics.images.every(image => image.loaded && image.insidePanel && image.objectFit === "contain"),
      `awards-${width}: all artwork loads and remains fully visible: ${JSON.stringify(metrics.images)}`);
    assert.ok(metrics.images.every(image => image.height >= (mobile ? 145 : 158)),
      `awards-${width}: award images are visibly larger than the previous reduced sizing: ${JSON.stringify(metrics.images)}`);
    assert.equal(pageErrors.length, 0, `awards-${width}: no uncaught page errors`);

    await section.screenshot({ path: `artifacts/finisher-awards-${width}px.png` });
    console.log(`PASS finisher award layout at ${width}px: ${JSON.stringify(metrics)}`);
    await context.close();
  }
} finally {
  await browser.close();
}
