import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";

mkdirSync("artifacts", { recursive: true });
const base = process.env.BASE_URL || "http://127.0.0.1:4173/";
const browser = await chromium.launch({ headless: true });
const corsHeaders = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "POST, OPTIONS",
  "access-control-allow-headers": "authorization, apikey, content-type, x-client-info, accept-profile, content-profile, prefer, x-supabase-api-version",
  "content-type": "application/json; charset=utf-8"
};
const sampleActivities = [
  { activity_type: "running", distance_km: 5, activity_date: "2026-12-20", duration_seconds: 1500 },
  { activity_type: "walking", distance_km: 2, activity_date: "2026-12-20", duration_seconds: null },
  { activity_type: "hiking", distance_km: 3, activity_date: "2026-12-21", duration_seconds: null },
  { activity_type: "cycling", distance_km: 8, activity_date: "2026-12-21", duration_seconds: null },
  { activity_type: "running", distance_km: 4, activity_date: "2026-12-21", duration_seconds: 1040 },
  { activity_type: "running", distance_km: 5, activity_date: "2026-12-21", duration_seconds: 1250 },
  { activity_type: "walking", distance_km: 1.5, activity_date: "2026-12-21", duration_seconds: null },
  { activity_type: "swimming", distance_km: 2, activity_date: "2026-12-21", duration_seconds: null }
];
const performancePayload = {
  participant_code: "VNT27-000321",
  display_name: "Učesnik VNT27-000321",
  bib_number: 321,
  club_name: "Test klub",
  event_start_date: "2026-12-15",
  event_end_date: "2027-01-15",
  target_km: 4,
  total_km: 30.5,
  activity_count: 8,
  active_days: 8,
  average_pace_seconds_per_km: 250,
  average_speed_kmh: 14.4,
  vdot_score: 42.6,
  activities: sampleActivities
};

async function installRoutes(page, empty = false) {
  await page.route("**/rest/v1/rpc/get_participant_status*", route => route.fulfill({
    status: 200, headers: corsHeaders,
    body: JSON.stringify({
      participant_code: "VNT27-000321",
      display_name: "Učesnik VNT27-000321",
      registration_status: "approved",
      club_name: "Test klub",
      pending_activities: 0,
      approved_activities: empty ? 0 : 8,
      approved_kilometres: empty ? 0 : 30.5,
      remaining_kilometres: empty ? 4 : 0,
      achievement_approved: false,
      verification_id: null,
      activity_history: []
    })
  }));
  await page.route("**/rest/v1/rpc/get_participant_profile*", route => route.fulfill({
    status: 200, headers: corsHeaders,
    body: JSON.stringify({ city: "Tuzla", country: "Bosna i Hercegovina", club_name: "Test klub", public_name_consent: false })
  }));
  await page.route("**/rest/v1/rpc/get_participant_badges*", route => route.fulfill({
    status: 200, headers: corsHeaders, body: "[]"
  }));
  await page.route("**/rest/v1/rpc/get_participant_performance_card*", route => route.fulfill({
    status: 200, headers: corsHeaders,
    body: JSON.stringify(empty ? {
      participant_code: "VNT27-000321",
      display_name: "Učesnik VNT27-000321",
      bib_number: 321,
      event_start_date: "2026-12-15",
      event_end_date: "2027-01-15",
      target_km: 4,
      total_km: 0,
      activity_count: 0,
      active_days: 0,
      vdot_score: null,
      activities: []
    } : performancePayload)
  }));
}

try {
  for (const viewport of [{ width: 1440, height: 1000 }, { width: 390, height: 844 }]) {
    const page = await browser.newPage({ viewport });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await installRoutes(page);
    await page.addInitScript(() => localStorage.setItem("vnt27-whats-new-seen-v1", "1"));
    // Keep the temporary public-site gate out of the isolated CI browser.
    // It is inserted asynchronously by the page module, so observe DOM/class changes.
    await page.addInitScript(() => {
      const unlockTestPage = () => {
        document.querySelector("#race-temporary-lock")?.remove();
        document.documentElement?.classList.remove("race-temporary-locked");
        if (document.body?.style.overflow === "hidden") document.body.style.overflow = "";
      };
      const observer = new MutationObserver(unlockTestPage);
      observer.observe(document, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["class", "style"]
      });
      unlockTestPage();
    });
    await page.goto(base, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(100);
    // CI exercises participant controls while the public event gate is active.
    // Remove the visual gate only in this isolated test page.
    await page.locator("#race-temporary-lock").evaluate(el => el?.remove()).catch(() => {});
    await page.evaluate(() => {
      document.body.style.overflow = "";
      document.documentElement.classList.remove("race-temporary-locked");
    });
    // Hide the floating assistant so it cannot intercept participant dashboard controls.
    await page.locator("#pingu-mascot").evaluate(el => {
      if (el) { el.hidden = true; el.style.display = "none"; el.setAttribute("aria-hidden", "true"); }
    });
    // The report journal is a separate page and does not cover the participant dashboard.
    const panel = page.locator("#provjera-statusa");
    await panel.evaluate(el => el.scrollIntoView({ block: "start", behavior: "instant" }));
    // This smoke test exercises the private controller directly; explicitly load its lazy module instead of racing the viewport observer.
    await page.evaluate(async () => { await import("./participant-status.js?v=20261223-03"); });
    await page.waitForFunction(() => document.querySelector("#participant-status-form")?.dataset.controllerReady === "true", null, { timeout: 10000 });
    const legacy = page.locator("details.participant-legacy-login");
    await legacy.locator("summary").click();
    await page.locator('#participant-status-form input[name="participant_code"]').fill("VNT27-000321");
    await page.locator('#participant-status-form input[name="access_token"]').fill("a".repeat(64));
    await page.locator('#participant-status-form button[type="submit"]').click();

    const result = page.locator("#participant-status-result");
    await result.waitFor({ state: "visible", timeout: 10000 });
    const center = result.locator(".participant-performance-center").first();
    await center.waitFor({ state: "visible", timeout: 10000 });
    await center.getByText("Tvoja trkačka analitika").waitFor({ state: "visible" });
    const visualTheme = await center.evaluate(el => {
      const styleOf = selector => {
        const node = el.querySelector(selector);
        if (!node) return null;
        const style = getComputedStyle(node);
        return {
          color: style.color,
          backgroundColor: style.backgroundColor,
          backgroundImage: style.backgroundImage,
          backdropFilter: style.backdropFilter || style.webkitBackdropFilter,
          whiteSpace: style.whiteSpace,
          fontSize: style.fontSize,
          overflowWrap: style.overflowWrap
        };
      };
      const outer = getComputedStyle(el);
      return {
        backgroundImage: outer.backgroundImage,
        backdropFilter: outer.backdropFilter || outer.webkitBackdropFilter,
        title: styleOf(".vnt-perf-title"),
        chart: styleOf(".vnt-perf-panel"),
        chartTitle: styleOf(".vnt-perf-panel__title"),
        stat: styleOf(".vnt-perf-stat"),
        statValue: styleOf(".vnt-perf-stat__value"),
        record: styleOf(".vnt-perf-record"),
        recordValue: styleOf(".vnt-perf-record__value"),
        range: styleOf(".vnt-perf-range")
      };
    });
    assert.match(visualTheme.backgroundImage, /radial-gradient/,
      "the Race Performance Center uses layered ambient gradients");
    assert.match(visualTheme.backgroundImage, /linear-gradient/,
      "the Race Performance Center uses a dark glass base gradient");
    assert.match(visualTheme.backdropFilter, /blur/,
      "the outer panel uses a frosted glass backdrop");
    const isLightText = color => {
      const channels = String(color).match(/[0-9]+/g)?.slice(0, 3).map(Number) || [];
      return channels.length === 3 && channels.every(channel => channel >= 220);
    };
    assert.ok(isLightText(visualTheme.title.color),
      "the main title has high-contrast near-white text");
    assert.match(visualTheme.chart.backgroundImage, /linear-gradient/,
      "chart cards use translucent gradient surfaces, not white panels");
    assert.ok(isLightText(visualTheme.chartTitle.color),
      "chart headings remain bright and readable on glass");
    assert.match(visualTheme.stat.backgroundImage, /linear-gradient/,
      "KPI cards use a layered glass surface");
    assert.ok(isLightText(visualTheme.statValue.color),
      "KPI values retain high contrast");
    assert.match(visualTheme.record.backgroundImage, /linear-gradient/,
      "record cards use an amber glass accent gradient");
    assert.ok(isLightText(visualTheme.recordValue.color),
      "personal record values remain readable on dark glass");
    assert.equal(visualTheme.range.whiteSpace, "nowrap",
      "period labels stay on one line on mobile and desktop");
    assert.equal(visualTheme.statValue.whiteSpace, "nowrap",
      "KPI values never split inside their numeric unit");
    if (viewport.width <= 760) {
      assert.equal(visualTheme.statValue.fontSize, "16px",
        "mobile KPI values use a compact readable size");
    }
    assert.equal(await center.locator(".vnt-perf-range").count(), 4, "period selector exposes 7, 14, 30 day and event views");
    assert.equal(await center.locator(".vnt-perf-stat").count(), 3, "period comparison presents distance, activity count and active days");
    assert.equal(await center.locator(".vnt-perf-record").count(), 6, "personal records section has six data-backed records");
    assert.equal(await center.locator(".vnt-perf-insight").count() >= 3, true, "race insights are generated from approved activity data");
    assert.ok(await center.locator(".vnt-perf-hit").count() > 0, "daily and weekly charts expose interactive touch/keyboard targets");
    assert.ok(await center.locator(".vnt-perf-legend__item").count() >= 4, "activity mix has interactive categories");
    assert.match(await center.innerText(), /42[,.]6/, "VDOT estimate is shown from the secure RPC response in the active locale");
    assert.doesNotMatch(await center.innerText(), /M12/, "Bosnian dates use readable month abbreviations rather than unsupported ICU placeholders");

    await center.locator('.vnt-perf-range[data-range="7"]').click();
    assert.equal(await center.locator('.vnt-perf-range[data-range="7"]').getAttribute("aria-pressed"), "true", "selected period state is accessible");
    assert.ok(await center.locator(".vnt-perf-chart-detail").count() >= 2, "selected chart points show details");
    const dayHit = center.locator(".vnt-perf-hit").first();
    assert.ok((await dayHit.getAttribute("style") || "").includes("fill:rgba(255,255,255,.002)"), "SVG chart hit area has a real, near-transparent fill for reliable pointer input");
    await dayHit.evaluate((element) => element.dispatchEvent(new MouseEvent("click", {
      bubbles: true, cancelable: true, view: window
    })));
    assert.equal(await dayHit.getAttribute("aria-pressed"), "true", "the chart click handler marks the selected day");
    assert.match(await center.locator(".vnt-perf-chart-detail").first().innerText(), /km/, "selecting a day reveals approved distance");
    await dayHit.evaluate((element) => element.dispatchEvent(new KeyboardEvent("keydown", {
      key: "Enter", bubbles: true, cancelable: true
    })));
    assert.equal(await dayHit.getAttribute("aria-pressed"), "true", "the keyboard handler preserves the selected day state");
    await center.locator(".vnt-perf-legend__item").first().click();
    assert.equal(await center.locator(".vnt-perf-legend__item").first().getAttribute("aria-pressed"), "true", "activity mix selection exposes its state");

    await page.evaluate(() => {
      document.documentElement.lang = "en";
      document.dispatchEvent(new Event("race-language-change"));
    });
    await center.getByText("Your running analytics").waitFor({ state: "visible" });
    await page.evaluate(() => {
      document.documentElement.lang = "de";
      document.dispatchEvent(new Event("race-language-change"));
    });
    await center.getByText("Deine Laufanalyse").waitFor({ state: "visible" });
    await page.evaluate(() => {
      document.documentElement.lang = "bs";
      document.dispatchEvent(new Event("race-language-change"));
    });
    await center.getByText("Tvoja trkačka analitika").waitFor({ state: "visible" });

    const centerBox = await center.boundingBox();
    assert.ok(centerBox && centerBox.width <= viewport.width, "performance center fits the desktop/mobile viewport");
    const overflow = await center.evaluate(el => el.scrollWidth > el.clientWidth + 1);
    assert.equal(overflow, false, "performance center has no internal horizontal overflow");
    assert.deepEqual(errors, [], "private analytics panel has no browser runtime errors");
    await panel.screenshot({ path: `artifacts/participant-performance-${viewport.width}.png` });
    await page.close();
  }

  const emptyPage = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const emptyErrors = [];
  emptyPage.on("pageerror", error => emptyErrors.push(error.message));
  await installRoutes(emptyPage, true);
  await emptyPage.addInitScript(() => localStorage.setItem("vnt27-whats-new-seen-v1", "1"));
  await emptyPage.goto(base, { waitUntil: "domcontentloaded" });
  // The homepage no longer mounts the report journal as a modal.
  await emptyPage.locator("#provjera-statusa").evaluate(el => el.scrollIntoView({ block: "start", behavior: "instant" }));
  await emptyPage.locator("details.participant-legacy-login summary").click();
  await emptyPage.locator('#participant-status-form input[name="participant_code"]').fill("VNT27-000321");
  await emptyPage.locator('#participant-status-form input[name="access_token"]').fill("a".repeat(64));
  await emptyPage.locator('#participant-status-form button[type="submit"]').click();
  const emptyCenter = emptyPage.locator("#participant-status-result .participant-performance-center").first();
  await emptyCenter.waitFor({ state: "visible", timeout: 10000 });
  assert.equal(await emptyCenter.locator(".vnt-perf-record").count(), 6, "empty profiles retain stable record layout");
  assert.ok(await emptyCenter.locator(".vnt-perf-empty").count() >= 2, "empty profiles receive explicit chart states");
  assert.deepEqual(emptyErrors, [], "empty data does not cause runtime errors");
  await emptyPage.close();

  console.log("PASS: private token-authenticated Race Performance Center, periods, charts, records, insights, localization, responsive layout and empty-state behavior.");
} finally {
  await browser.close();
}
