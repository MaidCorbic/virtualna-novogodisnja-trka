import assert from "node:assert/strict";
import { mkdirSync, readFileSync } from "node:fs";
import { chromium } from "playwright";

const baseUrl = (process.env.BASE_URL || "http://127.0.0.1:4173/").replace(/\/?$/, "/");
const adminSource = readFileSync(new URL("../admin.js", import.meta.url), "utf8");
const adminMarkup = readFileSync(new URL("../admin.html", import.meta.url), "utf8");
assert.match(adminMarkup, /id="stat-average-pace"/, "Admin dashboard must expose the average runner pace KPI");
assert.match(adminSource, /\.eq\("review_status","approved"\)[\s\S]*?\.eq\("activity_type","running"\)/, "Average pace must use approved running activities only");
assert.match(adminSource, /Math\.round\(seconds\/kilometres\)/, "Average pace must be weighted by total running distance");
assert.match(adminSource, /\.sort\(\(a,b\)=>b\.members-a\.members/, "Club center must sort clubs by member count descending");
mkdirSync("artifacts", { recursive: true });

const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(new URL("admin.html", baseUrl).toString(), { waitUntil: "networkidle" });
  await page.evaluate(() => {
    const login = document.querySelector("#login-panel");
    const dashboard = document.querySelector("#dashboard");
    if (login) login.hidden = true;
    if (dashboard) dashboard.hidden = false;
  });

  assert.match(await page.title(), /Administracija/);
  assert.equal(await page.locator(".dashboard-heading h1").textContent().then(text => text.replace(/\s+/g, " ").trim()), "Pregled događaja.");
  assert.equal(await page.locator(".stat-card").count(), 12, "All 12 KPI cards should be present");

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


  // Verify the real admin dashboard title is centered and scales on desktop/tablet/mobile.
  const liveAdmin = await browser.newPage({ viewport: { width: 1440, height: 960 } });
  await liveAdmin.goto(new URL("admin.html", baseUrl).toString(), { waitUntil: "domcontentloaded" });
  await liveAdmin.locator("#admin-theme-toggle").waitFor({ state: "visible" });
  await liveAdmin.waitForSelector("#admin-sidebar", { state: "attached", timeout: 10000 });
  assert.equal(await liveAdmin.locator("#stat-average-pace").count(), 1,
    "Real admin dashboard must render the average runner pace KPI");
  assert.match(await liveAdmin.locator("#stat-average-pace").evaluate(node => node.closest(".stat-card").textContent),
    /PROSJEČNI PEJS TRKAČA/,
    "Average pace KPI must have a clear label");

  for (const width of [1440, 768, 390, 320]) {
    await liveAdmin.setViewportSize({ width, height: width < 700 ? 844 : 960 });
    const titleStyle = await liveAdmin.locator(".dashboard-heading h1").evaluate(node => {
      const hero = node.closest(".dashboard-heading");
      const heroStyle = getComputedStyle(hero);
      return {
        align: getComputedStyle(node).textAlign,
        fontSize: parseFloat(getComputedStyle(node).fontSize),
        heroAlign: heroStyle.textAlign,
        display: heroStyle.display,
        direction: heroStyle.flexDirection
      };
    });
    assert.equal(titleStyle.align, "center", `Dashboard title should be centered at ${width}px`);
    assert.equal(titleStyle.heroAlign, "center", `Dashboard hero content should be centered at ${width}px`);
    assert.equal(titleStyle.display, "flex", `Dashboard hero should use the centered flex layout at ${width}px`);
    assert.equal(titleStyle.direction, "column", `Dashboard hero should stack title and actions at ${width}px`);
    assert.ok(titleStyle.fontSize >= (width < 400 ? 27 : width < 900 ? 39 : 60),
      `Dashboard title should scale proportionately at ${width}px; got ${titleStyle.fontSize}px`);
  }

  // Reveal the existing dashboard markup in this isolated smoke-test page only,
  // so responsive screenshots exercise the real layout without signing in or touching data.
  await liveAdmin.evaluate(() => {
    const login = document.querySelector("#login-panel");
    const dashboard = document.querySelector("#dashboard");
    if (login) login.hidden = true;
    if (dashboard) dashboard.hidden = false;
  });
  await liveAdmin.waitForTimeout(120);
  for (const width of [1440, 768, 390, 320]) {
    await liveAdmin.setViewportSize({ width, height: width < 700 ? 844 : 960 });
    const layout = await liveAdmin.locator(".dashboard-heading").evaluate(hero => {
      const heroRect = hero.getBoundingClientRect();
      const center = heroRect.left + heroRect.width / 2;
      const titleRect = hero.querySelector("h1").getBoundingClientRect();
      const copyRect = hero.querySelector(":scope > div:first-child").getBoundingClientRect();
      const action = hero.querySelector(".admin-heading-actions");
      const actionRect = action?.getBoundingClientRect();
      return {
        titleCenterDelta: Math.abs(titleRect.left + titleRect.width / 2 - center),
        copyCenterDelta: Math.abs(copyRect.left + copyRect.width / 2 - center),
        actionCenterDelta: actionRect ? Math.abs(actionRect.left + actionRect.width / 2 - center) : 0
      };
    });
    assert.ok(layout.titleCenterDelta <= 2, `Dashboard title must be visually centered at ${width}px: ${JSON.stringify(layout)}`);
    assert.ok(layout.copyCenterDelta <= 2, `Dashboard copy must be visually centered at ${width}px: ${JSON.stringify(layout)}`);
    assert.ok(layout.actionCenterDelta <= 2, `Dashboard actions must be visually centered at ${width}px: ${JSON.stringify(layout)}`);
    const overflow = await liveAdmin.evaluate(() =>
      document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    assert.equal(overflow, false, `Visible admin dashboard must not overflow at ${width}px`);
    if (width === 390) await liveAdmin.screenshot({ path: "artifacts/admin-sports-dashboard-mobile.png", fullPage: true });
    if (width === 1440) await liveAdmin.screenshot({ path: "artifacts/admin-sports-dashboard-desktop.png", fullPage: true });
  }
  await liveAdmin.close();

  console.log("Admin redesign desktop/mobile checks passed.");
} finally {
  await browser.close();
}
