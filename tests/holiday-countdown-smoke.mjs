import { chromium } from "playwright";
import assert from "node:assert/strict";

const base = process.env.BASE_URL || "http://127.0.0.1:4173/";
const browser = await chromium.launch({ headless: true });

try {
  for (const width of [1440, 390]) {
    const mobile = width <= 760;
    const context = await browser.newContext({
      viewport: { width, height: 900 },
      isMobile: mobile,
      hasTouch: mobile
    });
    const page = await context.newPage();
    page.on("pageerror", error => { throw error; });

    const response = await page.goto(new URL("index.html", base).toString(), {
      waitUntil: "domcontentloaded",
      timeout: 30000
    });
    assert.ok(response && response.ok(), "Homepage responds");
    const carousel = page.locator("#holiday-countdowns");
    await carousel.waitFor({ state: "visible" });
    await page.waitForFunction(() => document.querySelectorAll("#holiday-countdowns [data-holiday-slide]").length === 2);

    assert.equal(await carousel.locator("[data-holiday-position]").textContent(), "01 / 02");
    assert.equal(await carousel.locator("[data-holiday-slide]").nth(0).getAttribute("data-holiday-target"), "2026-12-25T00:00:00+01:00");
    assert.equal(await carousel.locator("[data-holiday-slide]").nth(1).getAttribute("data-holiday-target"), "2027-01-07T00:00:00+01:00");

    await carousel.locator("[data-holiday-next]").click();
    assert.equal(await carousel.locator("[data-holiday-position]").textContent(), "02 / 02");
    assert.equal(await carousel.locator("[data-holiday-slide].is-active [data-holiday-title]").textContent(), "Pravoslavni Božić");

    await carousel.locator("[data-holiday-prev]").click();
    assert.equal(await carousel.locator("[data-holiday-position]").textContent(), "01 / 02");

    if (mobile) {
      const viewport = carousel.locator("[data-holiday-viewport]");
      await viewport.evaluate(node => {
        const bounds = node.getBoundingClientRect();
        const startX = bounds.left + bounds.width * 0.78;
        const endX = bounds.left + bounds.width * 0.20;
        const y = bounds.top + bounds.height / 2;
        node.dispatchEvent(new PointerEvent("pointerdown", {
          bubbles: true, pointerId: 1, pointerType: "touch", isPrimary: true,
          clientX: startX, clientY: y
        }));
        node.dispatchEvent(new PointerEvent("pointerup", {
          bubbles: true, pointerId: 1, pointerType: "touch", isPrimary: true,
          clientX: endX, clientY: y
        }));
      });
      assert.equal(await carousel.locator("[data-holiday-position]").textContent(), "02 / 02",
        "Mobile swipe advances to the Orthodox Christmas countdown");
    }

    await context.close();
    console.log("PASS holiday countdown carousel at " + width + "px");
  }
} finally {
  await browser.close();
}
