import { chromium } from "playwright";
import assert from "node:assert/strict";

const base = process.env.BASE_URL || "http://127.0.0.1:4173/";
const browser = await chromium.launch({ headless: true });
const png = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/pWQAAAAASUVORK5CYII=";
const galleryItems = [
  { id: "mobile-1", display_name: "Amina Test", signed_url: png, thumbnail_url: png },
  { id: "mobile-2", display_name: "Haris Test", signed_url: png, thumbnail_url: png },
  { id: "mobile-3", display_name: "Lejla Test", signed_url: png, thumbnail_url: png }
];

try {
  for (const width of [320, 390, 430]) {
    const context = await browser.newContext({
      viewport: { width, height: 900 }, isMobile: true, hasTouch: true, reducedMotion: "no-preference"
    });
    const page = await context.newPage();
    // Keep the unrelated organizer announcement modal from intercepting gallery controls.
    await page.addInitScript(() => localStorage.setItem("vnt27-whats-new-seen-v1", "1"));
    await page.route("**/functions/v1/public-activity-gallery*", route => route.fulfill({
      status: 200, contentType: "application/json", body: JSON.stringify({ items: galleryItems })
    }));
    const response = await page.goto(new URL("index.html", base).toString(), {
      waitUntil: "domcontentloaded", timeout: 30000
    });
    assert.ok(response?.ok(), width + "px: homepage loads");
    const section = page.locator("#activity-gallery");
    await section.scrollIntoViewIfNeeded();
    await page.waitForFunction(() => document.querySelectorAll("#activity-gallery .activity-gallery-card").length === 3);
    const grid = page.locator("[data-gallery-grid]");
    const metrics = await page.evaluate(() => {
      const section = document.querySelector("#activity-gallery");
      const grid = section.querySelector("[data-gallery-grid]");
      const card = section.querySelector(".activity-gallery-card");
      const image = card.querySelector("img");
      return {
        pageWidth: document.documentElement.scrollWidth,
        sectionWidth: section.getBoundingClientRect().width,
        gridWidth: grid.getBoundingClientRect().width,
        cardWidth: card.getBoundingClientRect().width,
        imageRatio: image.getBoundingClientRect().width / image.getBoundingClientRect().height,
        display: getComputedStyle(grid).display,
        overflowX: getComputedStyle(grid).overflowX
      };
    });
    assert.ok(metrics.pageWidth <= width + 1, width + "px: no horizontal page overflow");
    assert.ok(metrics.sectionWidth <= width, width + "px: gallery fits viewport");
    assert.equal(metrics.display, "grid", width + "px: photos form a loose group");
    assert.equal(metrics.overflowX, "visible", width + "px: drag/scroll carousel is disabled");
    assert.ok(metrics.cardWidth > 90, width + "px: Polaroid cards remain readable");
    assert.ok(await section.locator(".activity-gallery-caption strong").first().evaluate(node => parseFloat(getComputedStyle(node).fontSize) >= 17), width + "px: runner names are readable");
    assert.equal(await section.locator(".activity-gallery-eyebrow").evaluate(node => getComputedStyle(node).textAlign), "center", width + "px: sports community label is centered");
    assert.equal(await section.locator(".activity-gallery-drag-handle").count(), 3, width + "px: every card has a drag handle");
    const initialDragOrder = await grid.locator(".activity-gallery-card").evaluateAll(nodes => nodes.map(node => node.dataset.participant).join("|"));
    const dragResult = await page.evaluate(() => {
      const cards = [...document.querySelectorAll("#activity-gallery .activity-gallery-card")];
      const handle = cards[0].querySelector(".activity-gallery-drag-handle");
      const target = cards[2].getBoundingClientRect();
      const start = handle.getBoundingClientRect();
      handle.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0, clientX: start.left + start.width / 2, clientY: start.top + start.height / 2 }));
      document.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, clientX: target.left + target.width / 2, clientY: target.top + target.height - 2 }));
      document.dispatchEvent(new PointerEvent("pointerup", { bubbles: true }));
      return [...document.querySelectorAll("#activity-gallery .activity-gallery-card")].map(node => node.dataset.participant).join("|");
    });
    assert.notEqual(dragResult, initialDragOrder, width + "px: pointer drag reorders gallery cards");
    assert.ok(metrics.imageRatio > .85 && metrics.imageRatio < 1.1, width + "px: photo crop is near-square");
    assert.match(await page.locator("[data-gallery-status]").textContent(), /Redoslijed fotografija je prilagođen/);
    const before = await grid.locator(".activity-gallery-card").evaluateAll(nodes => nodes.map(node => node.dataset.participant).join("|"));
    await page.locator("[data-gallery-shuffle]").click();
    await page.waitForFunction(() => document.querySelector("[data-gallery-status]")?.textContent.includes("promiješane"));
    const after = await grid.locator(".activity-gallery-card").evaluateAll(nodes => nodes.map(node => node.dataset.participant).join("|"));
    assert.notEqual(after, before, width + "px: shuffle changes photo order");
    const card = grid.locator(".activity-gallery-card").first();
    await card.locator("button").click();
    await page.waitForFunction(() => document.querySelector(".activity-gallery-card.is-popping"));
    const lightbox = page.locator(".activity-gallery-lightbox");
    await lightbox.waitFor({ state: "visible" });
    assert.match(await lightbox.locator("img").getAttribute("alt"), /^Fotografija učesnika /);
    await lightbox.locator(".activity-gallery-close").click();
    await lightbox.waitFor({ state: "hidden" });
    await context.close();
    console.log("PASS Polaroid photo cluster at " + width + "px");
  }
} finally {
  await browser.close();
}
