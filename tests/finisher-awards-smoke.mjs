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
    page.on("pageerror", error => pageErrors.push(error.stack || error.message));

    const response = await page.goto(new URL("index.html", base).toString(), {
      waitUntil: "domcontentloaded",
      timeout: 30000
    });
    assert.ok(response && response.ok(), `awards-${width}: homepage responds`);

    await page.waitForFunction(() => {
      const link = document.querySelector('link[href*="finisher-awards-layout.css"]');
      const finalOverrides = document.querySelector('link[href*="desktop-stability-overrides.css"]');
      return !!link && !!link.sheet && link.media !== "print" &&
        !!finalOverrides && !!finalOverrides.sheet && finalOverrides.media !== "print";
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
    const metrics = await page.evaluate(() => {
      const grid = document.querySelector("#nagrade .finisher-awards-grid");
      const cards = [...document.querySelectorAll("#nagrade .finisher-award-card")];
      const media = [...document.querySelectorAll("#nagrade .finisher-award-media")];
      const images = [...document.querySelectorAll("#nagrade .finisher-award-media img")];
      return {
        cardCount: cards.length,
        gridDisplay: getComputedStyle(grid).display,
        gridColumns: getComputedStyle(grid).gridTemplateColumns,
        gridWidth: grid.getBoundingClientRect().width,
        pageWidth: document.documentElement.clientWidth,
        cardRects: cards.map(card => {
          const r = card.getBoundingClientRect();
          return { top: Math.round(r.top), left: Math.round(r.left), width: Math.round(r.width) };
        }),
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
            display: getComputedStyle(image).display,
            visibility: getComputedStyle(image).visibility,
            opacity: getComputedStyle(image).opacity,
            loaded: image.complete && image.naturalWidth > 0
          };
        })
      };
    });

    assert.equal(metrics.cardCount, 3, `awards-${width}: all three award cards are present`);
    await section.screenshot({ path: `artifacts/finisher-awards-${width}px.png` });
    const rows = [...new Set(metrics.cardRects.map(rect => rect.top))];
    const firstRowCount = metrics.cardRects.filter(rect => Math.abs(rect.top - metrics.cardRects[0].top) <= 2).length;
    const expectedFirstRowCount = width <= 640 ? 1 : width <= 1024 ? 2 : 3;
    assert.equal(metrics.gridDisplay, "grid", `awards-${width}: award container uses CSS grid`);
    assert.equal(firstRowCount, expectedFirstRowCount,
      `awards-${width}: correct number of cards in the first row: ${JSON.stringify(metrics.cardRects)}`);
    assert.equal(rows.length, width <= 640 ? 3 : width <= 1024 ? 2 : 1,
      `awards-${width}: correct number of card rows: ${JSON.stringify(metrics.cardRects)}`);
    assert.ok(metrics.gridWidth <= metrics.pageWidth + 1,
      `awards-${width}: award grid fits the viewport`);
    const expectedPanelHeight = width <= 640 ? Math.min(250, Math.max(205, width * 0.61)) : width >= 1025 ? 260 : 238;
    assert.ok(metrics.panels.every(height => Math.abs(height - expectedPanelHeight) <= 2),
      `awards-${width}: street-art panels use responsive artwork height: ${JSON.stringify(metrics.panels)} (expected ${expectedPanelHeight})`);
    assert.ok(metrics.images.every(image => image.loaded && image.insidePanel && image.objectFit === "contain" &&
      image.display !== "none" && image.visibility === "visible" && Number(image.opacity) > 0),
      `awards-${width}: all artwork loads and remains fully visible: ${JSON.stringify(metrics.images)}`);
    assert.ok(metrics.images.every(image => image.height >= (mobile ? 145 : 158)),
      `awards-${width}: award images are visibly larger than the previous reduced sizing: ${JSON.stringify(metrics.images)}`);
    assert.equal(pageErrors.length, 0, `awards-${width}: no uncaught page errors`);

    console.log(`PASS finisher award layout at ${width}px: ${JSON.stringify(metrics)}`);
    await context.close();
  }
} finally {
  await browser.close();
}
