import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";

mkdirSync("artifacts", { recursive: true });

const base = process.env.BASE_URL || "http://127.0.0.1:4173/";
const browser = await chromium.launch({ headless: true });
const luminance = (rgb) => {
  const channels = String(rgb).match(/[0-9.]+/g)?.slice(0, 3).map(Number) || [];
  const linear = channels.map(value => {
    const channel = value / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return linear.length === 3 ? 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2] : 0;
};
const contrastRatio = (foreground, background) => {
  const a = luminance(foreground);
  const b = luminance(background);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
};
const corsHeaders = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "POST, OPTIONS",
  "access-control-allow-headers": "authorization, apikey, content-type, x-client-info, accept-profile, content-profile, prefer, x-supabase-api-version",
  "content-type": "application/json; charset=utf-8"
};

try {
  for (const viewport of [{ width: 1440, height: 1000 }, { width: 390, height: 844 }]) {
    const page = await browser.newPage({ viewport });
    const errors = [];
    const networkEvents = [];
    page.on("pageerror", error => errors.push(error.stack || error.message));
    page.on("request", request => {
      if (/activity-email-auth|rpc\/get_public_participant_activity_card/.test(request.url())) {
        networkEvents.push({ type: "request", method: request.method(), url: request.url() });
      }
    });
    page.on("requestfailed", request => {
      if (/activity-email-auth|rpc\/get_public_participant_activity_card/.test(request.url())) {
        networkEvents.push({ type: "failed", method: request.method(), url: request.url(), error: request.failure()?.errorText });
      }
    });

    await page.route("**/functions/v1/activity-email-auth**", async route => {
      if (route.request().method() === "OPTIONS") {
        return route.fulfill({ status: 200, headers: corsHeaders, body: "" });
      }
      const body = route.request().postDataJSON();
      if (body.action === "directory") {
        return route.fulfill({
          status: 200,
          headers: corsHeaders,
          body: JSON.stringify({
            success: true,
            participants: [
              { participant_code: "VNT27-000001", display_name: "Test Učesnik", bib_number: 1, vdot_score: 38.3 },
              { participant_code: "VNT27-000002", display_name: "Učesnik Bez Vremena", bib_number: 2, vdot_score: null }
            ]
          })
        });
      }
      return route.fulfill({
        status: 200, headers: corsHeaders,
        body: JSON.stringify({ success: false, error: "Unexpected test action" })
      });
    });

    await page.route("**/rest/v1/rpc/get_public_participant_activity_card*", async route => {
      if (route.request().method() === "OPTIONS") {
        return route.fulfill({ status: 200, headers: corsHeaders, body: "" });
      }
      return route.fulfill({
        status: 200,
        headers: corsHeaders,
        body: JSON.stringify({
          display_name: "Test Učesnik",
          bib_number: 1,
          event_start_date: "2026-12-15",
          event_end_date: "2027-01-15",
          total_km: 14.5,
          activity_count: 3,
          running_km_with_time: 7,
          running_duration_seconds: 2100,
          average_pace_seconds_per_km: 300,
          average_speed_kmh: 12,
          vdot_score: 38.3,
          estimated_vo2max: 38.3,
          activities: [
            { activity_type: "running", distance_km: 2, activity_date: "2026-12-15", duration_seconds: 600 },
            { activity_type: "running", distance_km: 5, activity_date: "2026-12-16", duration_seconds: 1500 },
            { activity_type: "walking", distance_km: 7.5, activity_date: "2026-12-17", duration_seconds: null }
          ]
        })
      });
    });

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
    // The public site may be temporarily gated during event setup; CI validates the
    // participant UI itself, so remove only the visual gate in this isolated test page.
    await page.locator("#race-temporary-lock").evaluate(el => el?.remove()).catch(() => {});
    documentLockCleanup: {
      await page.evaluate(() => {
        document.body.style.overflow = "";
        document.documentElement.classList.remove("race-temporary-locked");
      });
    }
    // Pingu is a floating assistant; keep it out of the dashboard interaction viewport.
    await page.locator("#pingu-mascot").evaluate(el => {
      if (el) el.remove();
    });
    // The report journal is now a separate page and does not overlay the homepage.
    const panel = page.locator("#provjera-statusa");
    await panel.evaluate(el => el.scrollIntoView({ block: "start", behavior: "instant" }));
    const search = page.locator('#participant-email-login-form input[name="participant_search"]');
    await search.scrollIntoViewIfNeeded();
    await search.fill("te");
    const options = page.locator(".participant-directory-option");
    await options.first().waitFor({ state: "visible", timeout: 8000 });
    assert.equal(await options.count(), 2, "directory shows both matching public participants");
    const option = options.first();
    assert.match(await option.innerText(), /Test Učesnik/);
    assert.match(await option.innerText(), /VDOT 38,3/, "participant suggestions include the calculated VDOT score");
    const optionNameStyle = await option.locator(".participant-directory-option__name").evaluate(el => ({ color: getComputedStyle(el).color, background: getComputedStyle(el.parentElement.parentElement).backgroundColor }));
    assert.ok(contrastRatio(optionNameStyle.color, optionNameStyle.background) >= 4.5, "participant name in the selection list has readable contrast");
    const unavailableVdot = options.nth(1).locator(".participant-directory-option__vdot");
    assert.equal(await unavailableVdot.innerText(), "VDOT —", "participants without timed running do not receive an invented score");
    const unavailableStyle = await unavailableVdot.evaluate(el => ({ color: getComputedStyle(el).color, background: getComputedStyle(el).backgroundColor }));
    assert.ok(contrastRatio(unavailableStyle.color, unavailableStyle.background) >= 4.5, "unavailable VDOT chip remains readable");
    await option.click();

    const card = page.locator(".public-progress-card");
    await card.waitFor({ state: "visible", timeout: 8000 });
    await page.waitForFunction(() => {
      const progressCard = document.querySelector(".public-progress-card");
      return progressCard && progressCard.dataset.state !== "loading";
    }, null, { timeout: 8000 }).catch(() => null);
    const cardState = await card.getAttribute("data-state");
    if (cardState !== "ready") {
      throw new Error("Participant progress did not load: state=" + cardState +
        "; message=" + (await card.innerText()) +
        "; network=" + JSON.stringify(networkEvents) +
        "; pageErrors=" + JSON.stringify(errors));
    }
    const renderedCardText = await card.innerText();
    assert.match(renderedCardText, /14[,.]5\s?km/i,
      "total distance is displayed from the server response; rendered card: " + renderedCardText);
    await card.getByText("VDOT procjena").waitFor({ state: "visible" });
    await card.locator(".public-progress-card__chart-panel").nth(0).waitFor({ state: "visible" });
    assert.equal(await card.locator(".public-progress-card__chart-panel").count(), 3, "weekly volume, pace trend and activity mix charts render");
    assert.ok(await card.locator(".public-progress-card__chart-panel").nth(0).locator(".race-chart-column").count() > 0, "weekly volume is shown as a time-based column chart");
    assert.equal(await card.locator(".public-progress-card__chart-panel").nth(1).locator(".race-chart-line").count(), 1, "pace history is rendered as a trend line");
    assert.ok(await card.locator(".public-progress-card__chart-panel").nth(2).locator(".race-chart-donut-segment").count() > 0, "activity mix is rendered as a distance-weighted donut");
    assert.match(await card.innerText(), /38,3/, "the detailed card shows the same VDOT estimate as participant search");
    assert.equal(await card.locator(".public-progress-card__history article").count(), 3, "history matches returned approved activities");
    assert.match(await card.innerText(), /5:00 min\/km/, "running pace is presented from the supplied duration and distance");
    assert.match(await card.innerText(), /12 km\/h/, "running speed is presented from the approved running data");
    assert.ok(await card.locator(".race-chart-bar-hit").count() > 0, "weekly bars expose keyboard/touch selection targets");
    await card.locator(".race-chart-bar-hit").first().click();
    assert.ok(await card.locator(".public-progress-card__chart-detail").first().innerText().then(text => /km/.test(text)), "selecting a week reveals its distance detail");
    assert.ok(await card.locator(".race-chart-point-hit").count() > 0, "pace points expose interactive selection targets");
    await card.locator(".race-chart-point-hit").last().click();
    assert.match(await card.locator(".public-progress-card__chart-detail").nth(1).innerText(), /5:00 min\/km/, "selecting a pace point reveals the selected run");
    assert.equal(await card.locator(".public-progress-card__training-day").count(), 0, "training calendar is intentionally excluded from the participant progress card");
    assert.equal(await card.locator(".public-progress-card__chart-legend-row").count(), 2, "activity chart legend is interactive");
    await card.locator(".public-progress-card__chart-legend-row").first().click();
    assert.equal(await card.locator(".public-progress-card__chart-legend-row").first().getAttribute("aria-pressed"), "true", "activity mix selection exposes its state accessibly");

    const headingColor = await panel.locator(".registration-card-heading h2").evaluate(el => getComputedStyle(el).color);
    const panelBackground = await panel.evaluate(el => getComputedStyle(el).backgroundImage);
    const inputStyle = await search.evaluate(el => ({
      color: getComputedStyle(el).color,
      background: getComputedStyle(el).backgroundColor
    }));
    assert.equal(headingColor, "rgb(251, 253, 255)", "participant section heading uses the high-contrast graphite theme");
    assert.notEqual(panelBackground, "none", "participant panel uses its dedicated race background");
    const inputContrast = contrastRatio(inputStyle.color, inputStyle.background);
    assert.ok(inputContrast >= 4.5,
      "search input text contrast is at least 4.5:1 (actual " + inputContrast.toFixed(2) + ":1)");
    const panelBox = await panel.boundingBox();
    assert.ok(panelBox && panelBox.width <= viewport.width, "participant panel fits the viewport without horizontal overflow");
    assert.deepEqual(errors, [], "participant progress has no browser runtime errors");
    await panel.screenshot({ path: `artifacts/participant-progress-${viewport.width}.png` });
    await page.close();
  }
  console.log("PASS: participant search, real-data dashboard rendering, chart data, text contrast and responsive layout on desktop and mobile.");
} finally {
  await browser.close();
}
