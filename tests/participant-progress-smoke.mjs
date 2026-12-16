import { chromium } from "playwright";
import assert from "node:assert/strict";

const base = process.env.BASE_URL || "http://127.0.0.1:4173/";
const browser = await chromium.launch({ headless: true });
try {
  for (const viewport of [{ width: 1440, height: 1000 }, { width: 390, height: 844 }]) {
    const page = await browser.newPage({ viewport });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.route("**/functions/v1/activity-email-auth", async route => {
      if (route.request().method() !== "POST") return route.fulfill({ status: 200, body: "" });
      const body = route.request().postDataJSON();
      if (body.action === "directory") {
        return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({
          success: true, participants: [{ participant_code: "VNT27-000001", display_name: "Test Učesnik", bib_number: 1 }]
        }) });
      }
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ success: false }) });
    });
    await page.route("**/rest/v1/rpc/get_public_participant_activity_card", route => route.fulfill({
      status: 200, contentType: "application/json", body: JSON.stringify({
        display_name: "Test Učesnik", bib_number: 1, total_km: 12.5, activity_count: 2,
        average_pace_seconds_per_km: 360, average_speed_kmh: 10, estimated_vo2max: 45.2,
        activities: []
      })
    }));
    await page.goto(base, { waitUntil: "domcontentloaded" });
    const search = page.locator('#participant-email-login-form input[name="participant_search"]');
    await search.scrollIntoViewIfNeeded();
    await search.fill("te");
    await page.locator(".participant-directory-option").waitFor({ state: "visible", timeout: 8000 });
    await page.locator(".participant-directory-option").click();
    await page.locator(".public-progress-card").waitFor({ state: "visible", timeout: 8000 });
    await page.getByText("12,5 km").waitFor({ state: "visible" }).catch(async () => {
      await page.locator(".public-progress-card").getByText(/12,5/).waitFor({ state: "visible" });
    });
    assert.deepEqual(errors, [], "participant progress has no browser runtime errors");
    await page.close();
  }
  console.log("PASS: participant name search, selectable suggestions and progress card render on desktop and mobile.");
} finally {
  await browser.close();
}
