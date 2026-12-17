import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";

const baseUrl = (process.env.BASE_URL || "http://127.0.0.1:4173/").replace(/\/?$/, "/");
mkdirSync("artifacts", { recursive: true });

const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(new URL("admin-redesign-prototype.html", baseUrl).toString(), { waitUntil: "networkidle" });

  assert.match(await page.title(), /Prototip admin panela/);
  assert.equal(await page.locator(".dashboard-heading h1").textContent().then(text => text.replace(/\s+/g, " ").trim()), "Pregled događaja.");
  assert.equal(await page.locator(".stat-card").count(), 11, "All 11 KPI cards should be present");

  const desktopColumns = await page.locator(".stats-grid").evaluate(node =>
    getComputedStyle(node).gridTemplateColumns.trim().split(/\s+/).length
  );
  assert.equal(desktopColumns, 4, "Desktop should show four headline KPI columns");
  const desktopOverflow = await page.evaluate(() =>
    document.documentElement.scrollWidth > document.documentElement.clientWidth
  );
  assert.equal(desktopOverflow, false, "Desktop prototype must not overflow horizontally");
  await page.screenshot({ path: "artifacts/admin-redesign-desktop.png", fullPage: true });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(100);
  const mobileColumns = await page.locator(".stats-grid").evaluate(node =>
    getComputedStyle(node).gridTemplateColumns.trim().split(/\s+/).length
  );
  assert.equal(mobileColumns, 2, "Mobile should show KPI cards in two columns");
  const mobileOverflow = await page.evaluate(() =>
    document.documentElement.scrollWidth > document.documentElement.clientWidth
  );
  assert.equal(mobileOverflow, false, "Mobile prototype must not overflow horizontally");
  await page.screenshot({ path: "artifacts/admin-redesign-mobile.png", fullPage: true });

  // The live admin header must retain its theme switch even on very narrow phones.
  await page.setViewportSize({ width: 320, height: 740 });
  const liveAdmin = await browser.newPage({ viewport: { width: 320, height: 740 } });
  await liveAdmin.goto(new URL("admin.html", baseUrl).toString(), { waitUntil: "domcontentloaded" });
  await liveAdmin.locator("#admin-theme-toggle").waitFor({ state: "visible" });
  const adminOverflow = await liveAdmin.evaluate(() =>
    document.documentElement.scrollWidth > document.documentElement.clientWidth
  );
  assert.equal(adminOverflow, false, "Live admin must not overflow at 320px");
  await liveAdmin.close();

  console.log("Admin redesign desktop/mobile checks passed.");
} finally {
  await browser.close();
}
