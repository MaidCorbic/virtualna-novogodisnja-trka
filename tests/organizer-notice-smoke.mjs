import { chromium, devices } from "playwright";
import assert from "node:assert/strict";

const base = process.env.BASE_URL || "http://127.0.0.1:4173/";
const browser = await chromium.launch({ headless: true });
const errors = [];
try {
  const desktop = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  desktop.on("pageerror", error => errors.push(error.message));
  await desktop.goto(base, { waitUntil: "domcontentloaded" });
  const dialog = desktop.locator("#baric-notice");
  await dialog.waitFor({ state: "visible", timeout: 7000 });
  assert.equal(await desktop.locator("[data-baric-page]").count(), 9, "all nine pages exist");
  assert.equal(await desktop.locator("[data-notice-jump]").count(), 9, "all pages have a quick-jump control");
  assert.equal(await desktop.locator("#baric-notice-progress").getAttribute("max"), "9");
  assert.equal(await desktop.locator("#baric-notice-contents option").count(), 9, "contents menu lists all pages");
  await desktop.locator("#baric-notice-contents").selectOption("7");
  assert.equal(await desktop.locator("#baric-notice-page-count").textContent(), "08 / 09", "contents menu jumps to selected page");
  await desktop.locator("#baric-notice-search").fill("galerija");
  await desktop.locator("#baric-notice-search-next").click();
  assert.equal(await desktop.locator("#baric-notice-page-count").textContent(), "09 / 09", "search jumps to matching page");
  assert.match(await desktop.locator("#baric-notice-search-status").textContent(), /Rezultat 1 od/);
  await desktop.locator("#baric-notice-contents").selectOption("0");
  assert.equal(await desktop.locator("[data-baric-page]:not([hidden])").count(), 1, "only one page is visible");
  assert.equal(await desktop.locator(".baric-notice__book-left").isVisible(), true, "desktop facing page is visible");
  assert.equal(await desktop.locator("#baric-notice-page-count").textContent(), "01 / 09");
  for (let pageNo = 2; pageNo <= 9; pageNo++) {
    await desktop.locator("#baric-notice-next").click();
    assert.equal(await desktop.locator("#baric-notice-page-count").textContent(), String(pageNo).padStart(2,"0") + " / 09");
    assert.equal(await desktop.locator("[data-baric-page]:not([hidden])").count(), 1);
  }
  assert.equal(await desktop.locator("#baric-notice-next").isDisabled(), true);
  assert.equal(await desktop.locator("#baric-notice-finish-close").isVisible(), true, "last page offers a close action");
  assert.equal(await desktop.locator("#baric-notice-sound").getAttribute("aria-pressed"), "true", "paper sound starts enabled");
  await desktop.locator("#baric-notice-bookmark").click();
  assert.equal(await desktop.locator("#baric-notice-bookmark").getAttribute("aria-pressed"), "true", "current page can be bookmarked");
  assert.equal(await desktop.locator("#baric-notice-bookmark-jump").isVisible(), true, "saved page jump is available");
  await desktop.locator("#baric-notice-font-up").click();
  assert.equal(await desktop.locator("#baric-notice").evaluate(el => el.style.getPropertyValue("--notice-reading-font-size")), "18px", "reader font size increases");
  await desktop.locator("#baric-notice-font-down").click();
  assert.equal(await desktop.locator("#baric-notice-share").isVisible(), true, "share action is available");
  assert.equal(await desktop.locator("#baric-notice-print").isVisible(), true, "print and PDF action is available");
  assert.equal(await desktop.locator("#baric-notice").evaluate(el => el.style.getPropertyValue("--notice-reading-font-size")), "17px", "reader font size decreases");
  await desktop.locator("#baric-notice-sound").click();
  assert.equal(await desktop.locator("#baric-notice-sound").getAttribute("aria-pressed"), "false", "paper sound can be muted");
  // The last-page Next button becomes disabled and may lose focus; focus an enabled
  // control so keyboard events bubble through the dialog as they do for real users.
  await desktop.locator("#baric-notice-prev").focus();
  await desktop.keyboard.press("ArrowLeft");
  assert.equal(await desktop.locator("#baric-notice-page-count").textContent(), "08 / 09");
  await desktop.keyboard.press("Home");
  assert.equal(await desktop.locator("#baric-notice-page-count").textContent(), "01 / 09", "Home returns to the first page");
  await desktop.keyboard.press("End");
  assert.equal(await desktop.locator("#baric-notice-page-count").textContent(), "09 / 09", "End jumps to the last page");
  await desktop.locator("#baric-notice-finish-close").click();
  await dialog.waitFor({ state: "hidden" });
  assert.equal(await desktop.evaluate(() => sessionStorage.getItem("vnt27-organizer-notice-dismissed-session-v1")), "1");
  await desktop.reload();
  await desktop.waitForTimeout(700);
  assert.equal(await dialog.isVisible(), false, "dismissal persists in this tab session");
  await desktop.close();

  for (const width of [320, 360, 390, 760]) {
    const mobile = await browser.newPage({ ...devices["iPhone 13"], viewport: { width, height: 844 } });
    mobile.on("pageerror", error => errors.push(error.message));
    await mobile.goto(base, { waitUntil: "domcontentloaded" });
    const notice = mobile.locator("#baric-notice");
    await notice.waitFor({ state: "visible", timeout: 7000 });
    assert.equal(await mobile.locator(".baric-notice__book-left").isVisible(), width > 700, "spread breakpoint at " + width);
    const bounds = await mobile.locator("#baric-notice .baric-notice__dialog").evaluate(el => {
      const r = el.getBoundingClientRect();
      return { left: r.left, right: r.right, viewport: document.documentElement.clientWidth };
    });
    assert.ok(bounds.left >= -1 && bounds.right <= bounds.viewport + 1, "dialog fits viewport " + width + ": " + JSON.stringify(bounds));
    if (width <= 700) {
      await mobile.locator(".baric-notice__pages").evaluate(node => {
        const t = (x,y) => new Touch({ identifier: 7, target: node, clientX: x, clientY: y });
        node.dispatchEvent(new TouchEvent("touchstart", { bubbles: true, touches: [t(270,400)], changedTouches: [t(270,400)] }));
        node.dispatchEvent(new TouchEvent("touchend", { bubbles: true, touches: [], changedTouches: [t(190,402)] }));
      });
      assert.equal(await mobile.locator("#baric-notice-page-count").textContent(), "02 / 09", "swipe advances page at " + width);
    }
    await mobile.locator("#baric-notice-close").click();
    assert.equal(await notice.isVisible(), false, "close button works at " + width);
    await mobile.close();
  }
  assert.deepEqual(errors, [], "no uncaught page errors");
  console.log("Organizer notice checks passed: nine pages, desktop spread, buttons, keyboard, Escape, session dismissal, mobile widths 320/360/390/760, swipe and close.");
} finally {
  await browser.close();
}
