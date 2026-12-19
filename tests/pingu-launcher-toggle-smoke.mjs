import { chromium } from "playwright";
import assert from "node:assert/strict";

const base = process.env.BASE_URL || "http://127.0.0.1:4173/";
const browser = await chromium.launch({ headless: true });
try {
  for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    const page = await browser.newPage({ viewport, isMobile: viewport.width < 500, hasTouch: viewport.width < 500 });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto(new URL("index.html", base).toString(), { waitUntil: "domcontentloaded" });
    await page.locator("#baric-notice").evaluate(el => { if (el) { el.hidden = true; el.style.display = "none"; el.setAttribute("aria-hidden", "true"); } });
    const launcher = page.locator("#pingu-mascot > .pingu-launcher");
    const panel = page.locator("#pingu-chat-panel");
    await panel.waitFor({ state: "hidden", timeout: 5000 });
    await launcher.waitFor({ state: "visible", timeout: 10000 });
    assert.equal(await launcher.getAttribute("aria-controls"), "pingu-chat-panel");
    assert.equal(await page.locator("#pingu-chat-panel .pingu-refresh svg").count(), 1, "refresh control uses a crisp vector icon");
    assert.equal(await page.locator("#pingu-chat-panel .pingu-close svg").count(), 1, "close control uses a crisp vector icon");
    const box = await launcher.boundingBox();
    assert.ok(box, "round Pingu launcher has a visible hit target");
    assert.ok(Math.abs(viewport.width - (box.x + box.width) - (viewport.width < 500 ? 12 : 16)) <= 2, "launcher stays aligned to the right viewport edge");
    assert.ok(Math.abs(viewport.height - (box.y + box.height) - (viewport.width < 500 ? 12 : 16)) <= 2, "launcher stays aligned to the bottom viewport edge");

    await launcher.click();
    await panel.waitFor({ state: "visible" });
    assert.equal(await launcher.getAttribute("aria-expanded"), "true");

    // The round launcher itself must remain clickable while the panel is open.
    const launcherPoint = await launcher.boundingBox();
    assert.ok(launcherPoint, "round launcher remains visible while panel is open");
    await page.mouse.click(launcherPoint.x + launcherPoint.width / 2, launcherPoint.y + launcherPoint.height / 2);
    await panel.waitFor({ state: "hidden" });
    assert.equal(await launcher.getAttribute("aria-expanded"), "false");

    await launcher.click();
    await panel.waitFor({ state: "visible" });
    await page.locator("#pingu-chat-panel [data-close]").click();
    await panel.waitFor({ state: "hidden" });
    assert.equal(await launcher.evaluate(el => document.activeElement === el), true, "closing with the X returns keyboard focus to the round launcher");

    await launcher.click();
    await panel.waitFor({ state: "visible" });
    await page.keyboard.press("Escape");
    await panel.waitFor({ state: "hidden" });
    assert.equal(await launcher.getAttribute("aria-expanded"), "false");
    assert.deepEqual(errors, [], "Pingu launcher toggle has no browser runtime errors");
    console.log(`PASS Pingu round launcher open/close at ${viewport.width}px`);
    await page.close();
  }
} finally {
  await browser.close();
}
