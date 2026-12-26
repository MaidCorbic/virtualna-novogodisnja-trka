import { chromium } from "playwright";
import assert from "node:assert/strict";

const base = process.env.BASE_URL || "http://127.0.0.1:4173/";
const browser = await chromium.launch({ headless: true });

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  const response = await page.goto(new URL("index.html", base).toString(), {
    waitUntil: "load",
    timeout: 30000
  });

  assert.ok(response?.ok(), "homepage loads");
  assert.equal(await page.locator("#novagodina").count(), 0,
    "the retired countdown carousel is not mounted on the current homepage");
  assert.equal(await page.locator("[data-countdown-viewport]").count(), 0,
    "the retired countdown carousel does not leave orphan viewport controls");
  assert.equal(await page.locator('script[src*="new-year-countdown"]').count(), 0,
    "the retired countdown carousel does not load its old script");
  assert.equal(pageErrors.length, 0, "no browser runtime errors: " + pageErrors.join("; "));

  console.log("PASS: retired countdown carousel is absent without orphan controls or runtime errors.");
} finally {
  await browser.close();
}
