import { chromium } from "playwright";
import assert from "node:assert/strict";

const base = process.env.BASE_URL || "http://127.0.0.1:4173/";
const browser = await chromium.launch({ headless: true });

try {
  for (const width of [1440, 390, 320]) {
    const context = await browser.newContext({
      viewport: { width, height: 900 },
      isMobile: width <= 760,
      hasTouch: width <= 760
    });
    const page = await context.newPage();
    await page.addInitScript(() => localStorage.setItem("vnt27-whats-new-seen-v1", "1"));
    const response = await page.goto(new URL("index.html", base).toString(), {
      waitUntil: "domcontentloaded",
      timeout: 30000
    });
    assert.ok(response?.ok(), width + "px: homepage loads");
    assert.equal(await page.locator("#snow-globe-overlay").count(), 0, width + "px: removed snow globe is absent");
    assert.equal(await page.locator("[class*=snow-globe], [id*=snow-globe]").count(), 0, width + "px: no snow globe UI remains");
    assert.notEqual(
      await page.evaluate(() => getComputedStyle(document.documentElement).overflowY),
      "hidden",
      width + "px: page scrolling remains available"
    );
    assert.ok(await page.locator("#wishes-launcher").isVisible(), width + "px: wishes launcher remains visible");
    await context.close();
    console.log("PASS removed snow globe absence and normal scrolling at " + width + "px");
  }
} finally {
  await browser.close();
}
