import { chromium } from "playwright";
import assert from "node:assert/strict";

const base = process.env.BASE_URL || "http://127.0.0.1:4173/";
const browser = await chromium.launch({ headless: true });
try {
  const opened = [];
  for (const day of ["2026-12-22", "2026-12-23", "2026-12-31"]) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    await page.addInitScript(value => { window.__SNOW_GLOBE_TEST_DATE__ = value; }, day);
    const response = await page.goto(new URL("index.html", base).toString(), { waitUntil: "domcontentloaded", timeout: 30000 });
    assert.ok(response?.ok(), day + ": homepage loads");
    await page.waitForFunction(() => document.querySelector("#snow-globe-overlay")?.dataset.ready === "true");
    const overlay = page.locator("#snow-globe-overlay");
    assert.ok(await overlay.isVisible(), day + ": daily reveal is shown");
    assert.equal(await page.locator("#baric-notice").isVisible(), false, day + ": announcement is deferred until the daily reveal is complete");
    assert.equal(await overlay.getAttribute("data-day"), String(Number(day.slice(-2))), day + ": correct date is selected");
    assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).overflowY), "hidden", day + ": background scroll is locked");
    assert.ok(await page.locator("#snow-globe-scratch").evaluate(node => node.width > 0 && node.height > 0), day + ": scratch surface is ready");
    const location = await page.locator("#snow-globe-day-caption").textContent();
    const image = await page.locator("#snow-globe-daily-image").getAttribute("src");
    assert.ok(location && image, day + ": photo and location are populated");
    opened.push({ day, location, image });
    if (day === "2026-12-23") {
      const scratch = page.locator("#snow-globe-scratch");
      const rect = await scratch.boundingBox();
      assert.ok(rect, "scratch surface has a visible box");
      for (const yOffset of [0.27, 0.43, 0.59, 0.75, 0.88]) {
        await page.mouse.move(rect.x + rect.width * 0.12, rect.y + rect.height * yOffset);
        await page.mouse.down();
        await page.mouse.move(rect.x + rect.width * 0.88, rect.y + rect.height * yOffset, { steps: 18 });
        await page.mouse.up();
      }
      await page.waitForFunction(() => document.querySelector("#snow-globe-overlay")?.classList.contains("is-revealed"), { timeout: 5000 });
      assert.ok(await page.locator("#snow-globe-continue").isVisible(), "scratching reveals the daily photo");
    } else {
      for (let i = 0; i < 3; i += 1) await page.locator("#snow-globe-shake").click();
      await page.waitForFunction(() => document.querySelector("#snow-globe-overlay")?.classList.contains("is-revealed"));
    }
    await page.locator("#snow-globe-continue").click();
    await page.waitForFunction(() => document.querySelector("#snow-globe-overlay")?.hidden === true);
    assert.equal(await page.evaluate(() => document.documentElement.classList.contains("snow-globe-open") || document.body.classList.contains("snow-globe-open")), false, day + ": page scroll lock is removed after reveal");
    await context.close();
  }
  assert.equal(new Set(opened.map(item => item.location)).size, 3, "each sampled date has a different Tuzla location");
  assert.equal(new Set(opened.map(item => item.image)).size, 3, "each sampled date uses a different photograph");
  console.log("PASS daily Tuzla snow globe dates, scratch/shake reveal and mobile scroll lock");
} finally {
  await browser.close();
}
