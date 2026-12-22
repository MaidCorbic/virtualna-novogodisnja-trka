import { chromium } from "playwright";
import assert from "node:assert/strict";

const base = process.env.BASE_URL || "http://127.0.0.1:4173/";
const browser = await chromium.launch({ headless: true });
const png = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/pWQAAAAASUVORK5CYII=";
const galleryItems = [
  { id: "mobile-1", display_name: "Amina Test", signed_url: png, thumbnail_url: png },
  { id: "mobile-2", display_name: "Haris Test", signed_url: png, thumbnail_url: png }
];

try {
  for (const width of [320, 390, 430]) {
    const context = await browser.newContext({
      viewport: { width, height: 900 },
      isMobile: true,
      hasTouch: true,
      reducedMotion: "reduce"
    });
    const page = await context.newPage();
    await page.route("**/functions/v1/public-activity-gallery*", route =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ items: galleryItems })
      })
    );
    const response = await page.goto(new URL("index.html", base).toString(), {
      waitUntil: "domcontentloaded",
      timeout: 30000
    });
    assert.ok(response?.ok(), width + "px: homepage loads");
    const section = page.locator("#activity-gallery");
    await section.scrollIntoViewIfNeeded();
    await page.waitForFunction(() => document.querySelectorAll("#activity-gallery .activity-gallery-card").length === 2);
    const grid = page.locator("[data-gallery-grid]");
    const firstCard = page.locator(".activity-gallery-card").first();
    const metrics = await page.evaluate(() => {
      const section = document.querySelector("#activity-gallery");
      const grid = section.querySelector("[data-gallery-grid]");
      const card = section.querySelector(".activity-gallery-card");
      const image = card.querySelector("img");
      return {
        viewport: innerWidth,
        pageWidth: document.documentElement.scrollWidth,
        sectionWidth: section.getBoundingClientRect().width,
        gridWidth: grid.getBoundingClientRect().width,
        gridScrollWidth: grid.scrollWidth,
        cardWidth: card.getBoundingClientRect().width,
        imageRatio: image.getBoundingClientRect().width / image.getBoundingClientRect().height,
        snap: getComputedStyle(grid).scrollSnapType
      };
    });
    assert.ok(metrics.pageWidth <= width + 1, width + "px: no horizontal page overflow");
    assert.ok(metrics.sectionWidth <= width, width + "px: gallery fits the viewport");
    assert.ok(metrics.cardWidth > width * .68, width + "px: photo card is large and readable");
    assert.ok(metrics.imageRatio > .85 && metrics.imageRatio < 1.1, width + "px: portrait image ratio is preserved");
    assert.match(metrics.snap, /x mandatory/, width + "px: gallery supports native horizontal swipe snapping");
    assert.ok(metrics.gridScrollWidth > metrics.gridWidth, width + "px: multiple photos are swipeable");

    assert.match(await page.locator("[data-gallery-status]").textContent(), /2 uspomena/);
    await page.locator("[data-gallery-next]").click();
    await page.waitForFunction(() => document.querySelector("[data-gallery-counter]")?.textContent === "2 / 2");
    await firstCard.locator("button").click();
    const lightbox = page.locator(".activity-gallery-lightbox");
    await lightbox.waitFor({ state: "visible" });
    assert.equal(await lightbox.locator("img").getAttribute("alt"), "Fotografija učesnika Amina Test");
    await lightbox.locator(".activity-gallery-close").click();
    await lightbox.waitFor({ state: "hidden" });

    await context.close();
    console.log("PASS mobile activity gallery at " + width + "px");
  }
} finally {
  await browser.close();
}
