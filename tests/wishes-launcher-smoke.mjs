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
    await page.waitForFunction(() => {
      const stylesheet = [...document.querySelectorAll('link[rel="stylesheet"]')]
        .find(link => link.href.includes("wishes.css"));
      return stylesheet && stylesheet.media !== "print";
    }, null, { timeout: 10000 });

    // The launcher is intentionally hidden while the history-book section is in view.
    // Move beyond that section before checking the floating shortcut.
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForFunction(() => {
      const section = document.querySelector("#tuzla-history-book");
      if (!section) return true;
      const rect = section.getBoundingClientRect();
      return rect.bottom <= 0 || rect.top >= window.innerHeight;
    }, null, { timeout: 10000 });

    const launcher = page.locator("#wishes-launcher");
    await page.waitForFunction(() => {
      const button = document.querySelector("#wishes-launcher");
      return button && getComputedStyle(button).visibility !== "hidden"
        && getComputedStyle(button).display !== "none";
    }, null, { timeout: 10000 });
    assert.ok(await launcher.isVisible(), width + "px: wishes launcher is available outside the history-book context");
    assert.equal(await page.locator("#snow-globe-overlay").count(), 0, width + "px: removed snow globe is not rendered");
    assert.notEqual(await page.evaluate(() => getComputedStyle(document.documentElement).overflowY), "hidden", width + "px: page scrolling is not locked");

    assert.equal(await page.locator("#wishes-launcher-dismiss").count(), 0, width + "px: inactive dismiss control is not rendered");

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
