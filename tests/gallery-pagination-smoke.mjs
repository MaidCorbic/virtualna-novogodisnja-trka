import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const base = process.env.BASE_URL || "http://127.0.0.1:4173/";
const browser = await chromium.launch({ headless: true });
const png = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/pWQAAAAASUVORK5CYII=";
const requests = [];
// Keep the local CORS allowlist covered by the same browser smoke workflow.
const edgeFunction = await readFile(new URL("../supabase/functions/public-activity-gallery/index.ts", import.meta.url), "utf8");
assert.ok(edgeFunction.includes('"http://127.0.0.1:4173"'), "local browser smoke origin is allowed by gallery CORS");
assert.ok(edgeFunction.includes('"http://localhost:4173"'), "localhost browser smoke origin is allowed by gallery CORS");

try {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  await page.addInitScript(() => localStorage.setItem("vnt27-whats-new-seen-v1", "1"));
  await page.route("**/functions/v1/public-activity-gallery*", async route => {
    const url = new URL(route.request().url());
    requests.push({ limit: url.searchParams.get("limit"), offset: url.searchParams.get("offset") });
    const items = Number(url.searchParams.get("offset")) === 0
      ? [{ id: "one", display_name: "Amina", signed_url: png, thumbnail_url: png }, { id: "two", display_name: "Haris", signed_url: png, thumbnail_url: png }]
      : [{ id: "three", display_name: "Lejla", signed_url: png, thumbnail_url: png }];
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({
      items, total: 3, next_offset: Number(url.searchParams.get("offset")) + items.length,
      has_more: Number(url.searchParams.get("offset")) + items.length < 3
    }) });
  });
  const response = await page.goto(new URL("index.html", base).toString(), { waitUntil: "domcontentloaded", timeout: 30000 });
  assert.ok(response?.ok(), "mobile homepage loads");
  const section = page.locator("#activity-gallery");
  await section.scrollIntoViewIfNeeded();
  await page.waitForFunction(() => document.querySelectorAll("#activity-gallery .activity-gallery-card").length === 2);
  assert.equal(await page.locator("[data-gallery-load-more]").isVisible(), true, "load-more control appears when more photos exist");
  assert.deepEqual(requests[0], { limit: "24", offset: "0" }, "mobile starts with a small 24-photo page");
  await page.locator("[data-gallery-load-more]").click();
  await page.waitForFunction(() => document.querySelectorAll("#activity-gallery .activity-gallery-card").length === 3);
  assert.equal(await page.locator("[data-gallery-load-more]").isVisible(), false, "load-more control hides at the end");
  assert.deepEqual(requests[1], { limit: "24", offset: "2" }, "next page requests only the next slice");
  await context.close();
  console.log("PASS progressive mobile gallery loading");
} finally {
  await browser.close();
}
