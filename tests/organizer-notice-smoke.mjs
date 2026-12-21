import { chromium } from "playwright";
import assert from "node:assert/strict";

const base = process.env.BASE_URL || "http://127.0.0.1:4173/";
const browser = await chromium.launch({ headless: true });
const errors = [];
try {
  const desktop = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  desktop.on("pageerror", error => errors.push(error.stack || error.message));
  await desktop.goto(base, { waitUntil: "domcontentloaded" });
  const dialog = desktop.locator("#baric-notice");
  await dialog.waitFor({ state: "visible", timeout: 7000 });

  // The current organizer notice is a single full-screen changelog reader,
  // not the retired nine-page in-modal navigation experience.
  assert.equal(await desktop.locator("[data-baric-page]").count(), 1, "one changelog page is embedded");
  const reportFrame = desktop.locator(".report-fullscreen__frame");
  assert.equal(await reportFrame.getAttribute("src"), "./changelog.html", "the current changelog is embedded");
  assert.equal(await reportFrame.getAttribute("title"), "Kompletan dnevnik izvještaja");
  await reportFrame.waitFor({ state: "visible" });
  const desktopClose = desktop.locator("#baric-notice-close");
  const desktopCloseBounds = await desktopClose.boundingBox();
  assert.ok(desktopCloseBounds && desktopCloseBounds.x >= 0 && desktopCloseBounds.y >= 0
    && desktopCloseBounds.x + desktopCloseBounds.width <= 1441
    && desktopCloseBounds.y + desktopCloseBounds.height <= 1001,
    "desktop close control stays inside the viewport: " + JSON.stringify(desktopCloseBounds));
  await desktopClose.evaluate(button => button.click());
  await dialog.waitFor({ state: "hidden" });
  assert.equal(await desktop.evaluate(() => localStorage.getItem("vnt27-whats-new-seen-v1")), "1",
    "dismissal persists for this browser");
  // The changelog iframe may keep the load event pending; DOMContentLoaded is sufficient here.
  await desktop.reload({ waitUntil: "domcontentloaded", timeout: 30000 });
  await desktop.waitForTimeout(700);
  assert.equal(await dialog.isVisible(), false, "dismissal persists after reload");
  await desktop.close();

  for (const width of [320, 360, 390, 760]) {
    const mobile = await browser.newPage({ viewport: { width, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    mobile.on("pageerror", error => errors.push(error.stack || error.message));
    await mobile.goto(base, { waitUntil: "domcontentloaded" });
    const notice = mobile.locator("#baric-notice");
    await notice.waitFor({ state: "visible", timeout: 7000 });
    assert.equal(await mobile.locator("[data-baric-page]").count(), 1, "one changelog page at " + width);
    const bounds = await mobile.locator("#baric-notice .report-fullscreen__dialog").evaluate(el => {
      const r = el.getBoundingClientRect();
      return { left: r.left, right: r.right, width: r.width, viewport: document.documentElement.clientWidth };
    });
    assert.ok(bounds.left >= -1 && bounds.right <= bounds.viewport + 1,
      "full-screen notice fits viewport " + width + ": " + JSON.stringify(bounds));
    const mobileClose = mobile.locator("#baric-notice-close");
    const mobileCloseBounds = await mobileClose.boundingBox();
    assert.ok(mobileCloseBounds && mobileCloseBounds.x >= 0 && mobileCloseBounds.y >= 0
      && mobileCloseBounds.x + mobileCloseBounds.width <= width + 1
      && mobileCloseBounds.y + mobileCloseBounds.height <= 845,
      "mobile close control stays inside viewport " + width + ": " + JSON.stringify(mobileCloseBounds));
    await mobileClose.evaluate(button => button.click());
    await notice.waitFor({ state: "hidden" });
    await mobile.close();
  }
  assert.deepEqual(errors, [], "no uncaught page errors");
  console.log("Organizer notice checks passed: embedded changelog, desktop dismissal and persistence, mobile widths 320/360/390/760, and no uncaught page errors.");
} finally {
  await browser.close();
}
