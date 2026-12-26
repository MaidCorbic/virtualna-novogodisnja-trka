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
    await page.waitForFunction(() => [...document.querySelectorAll('link[rel="stylesheet"]')].some(link => link.href.includes("activity-gallery.css") && link.media !== "print"));
    const section = page.locator("#activity-gallery");
    await section.scrollIntoViewIfNeeded();
    await page.waitForFunction(() => document.querySelectorAll("#activity-gallery .activity-gallery-card").length === 3);
    await page.waitForFunction(() => {
      const image = document.querySelector("#activity-gallery .activity-gallery-card img");
      if (!image || !image.complete) return false;
      const rect = image.getBoundingClientRect();
      return rect.height > 0 && Math.abs(rect.width / rect.height - 1) < 0.05;
    });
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
    assert.ok(metrics.imageRatio > .85 && metrics.imageRatio < 1.1, width + "px: photo crop is near-square");
    assert.match(await page.locator("[data-gallery-status]").textContent(), /3 uspomena/);
    const before = await grid.locator(".activity-gallery-card").evaluateAll(nodes => nodes.map(node => node.dataset.participant).join("|"));
    await page.locator("[data-gallery-shuffle]").click();
    await page.waitForFunction(() => document.querySelector("[data-gallery-status]")?.textContent.includes("promiješane"));
    const after = await grid.locator(".activity-gallery-card").evaluateAll(nodes => nodes.map(node => node.dataset.participant).join("|"));
    assert.notEqual(after, before, width + "px: shuffle changes photo order");
    const card = grid.locator(".activity-gallery-card").first();
    const photoButton = card.locator('button[aria-label^="Otvori fotografiju"]');
    await photoButton.click();
    // Mobile intentionally keeps photos inline: a full-screen lightbox would
    // cover the gallery and make the compact Polaroid layout harder to browse.
    assert.equal(await card.isVisible(), true, width + "px: tapped photo remains in the gallery");
    assert.match(await photoButton.locator("img").getAttribute("alt"), /^Fotografija učesnika /);
    assert.equal(await page.locator(".activity-gallery-lightbox").count(), 0,
      width + "px: mobile photo tap does not create a desktop lightbox");
    await context.close();
    console.log("PASS Polaroid photo cluster at " + width + "px");
  }
} finally {
  await browser.close();
}
