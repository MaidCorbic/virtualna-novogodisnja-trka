import { chromium } from "playwright";
import assert from "node:assert/strict";

const base = process.env.BASE_URL || "http://127.0.0.1:4173/";
const projectUrl = "https://cuuroeapokapqdxclxku.supabase.co";
const browser = await chromium.launch({ headless: true });

try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const pageErrors = [];
  let submittedBody = "";

  page.on("pageerror", error => pageErrors.push(error.message));

  // Isolate the form regression test from production data and avoid sending a real activity.
  await page.route(`${projectUrl}/rest/v1/event_control_settings**`, route => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify([{
      event_name: "Virtualna novogodišnja trka",
      event_start_date: "2026-12-15",
      event_end_date: "2027-01-15",
      registration_start_date: "2026-12-01",
      registration_end_date: "2027-01-15",
      min_distance_km: 4,
      maintenance_mode: false,
      maintenance_message: ""
    }])
  }));
  await page.route(`${projectUrl}/rest/v1/rpc/list_activity_participants`, route => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify([
      { full_name: "QA Test Participant" },
      { full_name: "Another Test Participant" }
    ])
  }));
  await page.route(`${projectUrl}/functions/v1/submit-activity**`, async route => {
    submittedBody = (await route.request().postDataBuffer()).toString("utf8");
    await route.fulfill({
      status: 201,
      contentType: "application/json",
      body: JSON.stringify({
        success: true,
        submission_id: "f4000000-0000-4000-8000-000000000001",
        review_status: "pending",
        message: "Ručna prijava je zaprimljena i čeka pregled organizatora."
      })
    });
  });

  // Keep the unrelated organizer notice dismissed so it cannot intercept form controls.
  await page.addInitScript(() => localStorage.setItem("vnt27-whats-new-seen-v1", "1"));
  await page.goto(base, { waitUntil: "domcontentloaded" });
  await page.locator("#dostava-aktivnosti").scrollIntoViewIfNeeded();

  const form = page.locator("#activity-submit-form");
  const formTransport = await form.evaluate(node => ({ method: node.method, enctype: node.enctype, novalidate: node.noValidate }));
  assert.deepEqual(formTransport, { method: "post", enctype: "multipart/form-data", novalidate: false },
    "activity form must never fall back to GET or bypass required-field validation");
  await form.waitFor({ state: "attached", timeout: 15000 });
  await page.waitForFunction(() => {
    const form = document.querySelector("#activity-submit-form");
    const names = document.querySelector("#activity-quick-name");
    return form?.dataset.eventSettingsLoaded === "true"
      && form?.dataset.activityWindowOpen === "true"
      && names?.options.length > 1
      && form?.dataset.activityFormReady === "true"
      && form?.dataset.activitySubmitReady === "true";
  }, null, { timeout: 20000 });

  const state = await form.evaluate(form => {
    const field = name => form.elements.namedItem(name);
    const names = document.querySelector("#activity-quick-name");
    return {
      method: field("submission_method")?.value,
      nameVisible: !!names && !names.closest("#activity-quick-entry")?.hidden,
      nameEnabled: !!names && !names.disabled,
      nameRequired: !!names?.required,
      activityTypeEnabled: !field("activity_type")?.disabled,
      activityTypeRequired: !!field("activity_type")?.required,
      distanceRequired: !!field("distance_km")?.required,
      dateRequired: !!field("activity_date")?.required,
      proofRequired: !!field("proof")?.required,
      noteRequired: !!field("participant_note")?.required,
      declarationRequired: !!field("activity_declaration")?.required,
      credentialFieldsPresent: !!field("participant_code") || !!field("access_token")
    };
  });

  assert.deepEqual(state, {
    method: "manual",
    nameVisible: true,
    nameEnabled: true,
    nameRequired: true,
    activityTypeEnabled: true,
    activityTypeRequired: true,
    distanceRequired: true,
    dateRequired: true,
    proofRequired: false,
    noteRequired: false,
    declarationRequired: true,
    credentialFieldsPresent: false
  });

  await page.locator("#activity-quick-name").selectOption({ label: "QA Test Participant" });
  await form.locator('[name="activity_type"]').selectOption("running");
  await form.locator('[name="distance_km"]').fill("4");
  await form.locator('[name="activity_date"]').fill("2026-12-15");
  // Running submissions require a duration so the server can calculate pace.
  await form.locator('[name="duration"]').fill("32:15");
  await form.locator('[name="activity_declaration"]').check();

  assert.equal(await form.evaluate(node => node.reportValidity()), true,
    "the visible manual form is valid without an optional note or proof");

  await form.locator('button[type="submit"]').click();
  await page.locator("#activity-submit-result:not([hidden])").waitFor({ timeout: 10000 });

  assert.match(submittedBody, /name="submission_method"\r?\n\r?\nmanual/);
  assert.match(submittedBody, /QA Test Participant/);
  assert.match(submittedBody, /name="participant_name"/);
  assert.match(submittedBody, /name="activity_date"/);
  assert.match(submittedBody, /name="duration"\r?\n\r?\n32:15/);
  // Keep a regression guard for manual submissions that bypass the public
  // registration-date cohort while retaining the event activity window.
  const edgeSource = await (await import("node:fs/promises")).readFile(
    new URL("../supabase/functions/submit-activity/index.ts", import.meta.url), "utf8"
  );
  assert.match(edgeSource, /const manualEntry = submissionMethod === "manual"/);
  assert.match(edgeSource, /if \(!manualEntry && \(!validDateKey\(registrationDate\)/);
  assert.match(edgeSource, /const mainPeriod = manualEntry \|\| registrationDate <= mainPeriodEnd/);
  assert.doesNotMatch(submittedBody, /name="participant_code"/);
  assert.doesNotMatch(submittedBody, /name="access_token"/);

  assert.equal(await page.locator("#activity-submit-result").getAttribute("data-review-status"), "pending");
  assert.match(await page.locator("#activity-submit-result .activity-submit-status-pill").textContent(), /čeka pregled organizatora/);
  assert.match(await page.locator("#activity-submit-result .activity-submit-result__copy").textContent(), /Ručna prijava je zaprimljena/);
  assert.equal(pageErrors.length, 0, "no browser runtime errors: " + pageErrors.join("; "));

  console.log("PASS: manual activity form initializes, sends without non-existent credentials, and confirms pending review.");
} finally {
  await browser.close();
}
