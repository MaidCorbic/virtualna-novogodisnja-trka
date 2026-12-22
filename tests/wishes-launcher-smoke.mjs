import { chromium } from "playwright";
import assert from "node:assert/strict";

const base = process.env.BASE_URL || "http://127.0.0.1:4173/";
const browser = await chromium.launch({ headless: true });
try {
  for (const width of [1440, 390, 320]) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, isMobile: width <= 760, hasTouch: width <= 760 });
    const page = await context.newPage();
    await page.addInitScript(() => { localStorage.setItem("vnt27-whats-new-seen-v1", "1"); window.__SNOW_GLOBE_TEST_DATE__ = "2026-12-22"; });
    const response = await page.goto(new URL("index.html", base).toString(), { waitUntil: "domcontentloaded", timeout: 30000 });
    assert.ok(response?.ok(), width + "px: homepage loads");
    const launcher = page.locator("#wishes-launcher");
    const dismiss = page.locator("#wishes-launcher-dismiss");
    assert.ok(await launcher.isVisible(), width + "px: wishes launcher is visible on load");
    const globe = page.locator("#snow-globe");
    await page.waitForFunction(() => document.querySelector("#snow-globe")?.dataset.ready === "true");
    assert.ok(await globe.isVisible(), width + "px: snow globe appears after page load");
    await page.locator("#snow-globe-shake").click();
    await page.waitForFunction(() => document.querySelector("#snow-globe")?.classList.contains("is-shaking"));
    await page.locator("#snow-globe-close").click();
    await page.waitForFunction(() => document.querySelector("#snow-globe")?.hidden === true);

    if (width <= 900) assert.equal(await dismiss.isVisible(), false, width + "px: floating X is hidden on phones");
    else assert.ok(await dismiss.isVisible(), width + "px: dismiss X remains available on desktop");
    assert.equal(await page.locator(".wishes-tuzla-hero img").getAttribute("alt"), "Panonska jezera i panorama Tuzle");
    assert.match(await page.locator(".wishes-tuzla-hero img").getAttribute("src"), /Tuzla_Pannonica\.jpg/);
    assert.match(await page.locator(".wishes-tuzla-hero figcaption").textContent(), /CC BY-SA 4.0/);
    if (width > 900) {
      await dismiss.click({ force: true });
      await page.waitForFunction(() => document.querySelector("#wishes-launcher")?.hidden === true);
      assert.equal(await dismiss.evaluate(node => node.hidden), true, width + "px: X hides the floating launcher");
      await page.reload({ waitUntil: "domcontentloaded" });
      await page.waitForFunction(() => document.querySelector("#wishes-launcher")?.hidden === false);
    }
    assert.ok(await launcher.isVisible(), width + "px: launcher returns after refresh");
    await context.close();
    console.log("PASS wishes launcher and Tuzla image at " + width + "px");
  }
} finally {
  await browser.close();
}
