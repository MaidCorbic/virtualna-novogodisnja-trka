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

    const launcher = page.locator("#wishes-launcher");
    const dismiss = page.locator("#wishes-launcher-dismiss");
    assert.ok(await launcher.isVisible(), width + "px: wishes launcher is visible on load");
    assert.equal(await page.locator("#snow-globe-overlay").count(), 0, width + "px: removed snow globe is not rendered");
    assert.notEqual(await page.evaluate(() => getComputedStyle(document.documentElement).overflowY), "hidden", width + "px: page scrolling is not locked");

    if (width <= 900) {
      assert.equal(await dismiss.isVisible(), false, width + "px: floating dismiss control is hidden on phones");
    } else {
      assert.ok(await dismiss.isVisible(), width + "px: dismiss control remains available on desktop");
      await dismiss.click({ force: true });
      await page.waitForFunction(() => document.querySelector("#wishes-launcher")?.hidden === true);
      assert.equal(await dismiss.evaluate(node => node.hidden), true, width + "px: dismiss control hides the floating launcher");
      await page.reload({ waitUntil: "domcontentloaded" });
      await page.waitForFunction(() => document.querySelector("#wishes-launcher")?.hidden === false);
    }

    assert.ok(await launcher.isVisible(), width + "px: launcher remains available");
    assert.equal(await page.locator(".wishes-tuzla-hero img").getAttribute("alt"), "Panonska jezera i panorama Tuzle");
    assert.match(await page.locator(".wishes-tuzla-hero img").getAttribute("src"), /Tuzla_Pannonica\.jpg/);
    assert.match(await page.locator(".wishes-tuzla-hero figcaption").textContent(), /CC BY-SA 4.0/);

    await launcher.click();
    assert.equal(await page.locator("#new-year-wishes-dialog").evaluate(node => node.open), true, width + "px: launcher opens the wishes wall");
    await page.locator("#wishes-dialog-close").click();
    assert.equal(await page.locator("#new-year-wishes-dialog").evaluate(node => node.open), false, width + "px: wishes wall closes correctly");

    await context.close();
    console.log("PASS wishes launcher and Tuzla image at " + width + "px");
  }
} finally {
  await browser.close();
}
