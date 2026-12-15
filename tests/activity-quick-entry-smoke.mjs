import { chromium } from "playwright";
import assert from "node:assert/strict";

const base = process.env.BASE_URL || "http://127.0.0.1:4173/";
const browser = await chromium.launch({ headless: true });

try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  page.on("pageerror", error => { throw error; });
  await page.goto(base, { waitUntil: "domcontentloaded" });

  const section = page.locator("#dostava-aktivnosti");
  await section.scrollIntoViewIfNeeded();
  await page.locator("#activity-submit-form").waitFor({ state: "attached", timeout: 15000 });
  await page.waitForFunction(() => {
    const form = document.querySelector("#activity-submit-form");
    return form?.dataset.eventSettingsLoaded === "true";
  }, null, { timeout: 20000 });

  const form = page.locator("#activity-submit-form");
  const method = form.locator('[name="submission_method"]');
  assert.equal(await method.locator('option[value="quick"]').count(), 1, "third submission option exists");

  await method.selectOption("quick");
  const quick = page.locator("#activity-quick-entry");
  await quick.waitFor({ state: "visible" });
  const name = page.locator("#activity-quick-name");
  assert.equal(await name.isVisible(), true, "name field is visible");
  assert.equal(await name.isEnabled(), true, "name field is enabled");
  assert.equal(await name.getAttribute("required"), "", "name is required");

  const quickState = await form.evaluate(form => ({
    proofRequired: form.elements.namedItem("proof").required,
    noteRequired: form.elements.namedItem("participant_note").required,
    emailRequired: form.elements.namedItem("activity_email").required,
    codeRequired: form.elements.namedItem("participant_code").required,
    tokenRequired: form.elements.namedItem("access_token").required,
    emailSectionHidden: document.querySelector("#activity-email-auth").hidden,
    legacySectionHidden: document.querySelector("#activity-legacy-access").hidden,
    proofSectionHidden: document.querySelector("#activity-proof-field").hidden
  }));
  assert.deepEqual(quickState, {
    proofRequired: false,
    noteRequired: false,
    emailRequired: false,
    codeRequired: false,
    tokenRequired: false,
    emailSectionHidden: true,
    legacySectionHidden: true,
    proofSectionHidden: true
  }, "quick mode must require only the participant name (besides common activity fields)");

  await name.fill("Provjera Brzog Unosa");
  assert.equal(await name.inputValue(), "Provjera Brzog Unosa");
  assert.ok(await quick.evaluate(node => node.closest('[data-step="1"]')), "quick identity field belongs to the first wizard step");
  assert.match(await page.locator("#activity-form-progress-hint").textContent(), /ime i prezime/i);

  await method.selectOption("manual");
  assert.equal(await quick.isHidden(), true, "quick panel closes when leaving quick mode");
  assert.equal(await form.locator('[name="proof"]').evaluate(el => el.required), false, "manual mode does not require proof");
  assert.equal(await form.locator('[name="participant_note"]').evaluate(el => el.required), true, "manual mode still requires its note");

  await method.selectOption("evidence");
  assert.equal(await form.locator('[name="proof"]').evaluate(el => el.required), true, "evidence mode still requires proof");

  await method.selectOption("quick");
  await form.locator(".activity-wizard-panel[data-step=\"1\"]").waitFor({state:"visible"});
  await name.fill("Provjera Brzog Unosa");
  await form.locator('[name="activity_type"]').selectOption("running");
  await form.locator('[name="distance_km"]').fill("3");
  const activityDate = form.locator('[name="activity_date"]');
  const earliestDate = await activityDate.getAttribute("min");
  await activityDate.fill(earliestDate || "2026-12-15");
  await page.locator(".activity-wizard-panel[data-step=\"1\"]").waitFor({state:"visible"});
  const next = page.locator(".activity-wizard-nav__next");
  await next.click();
  assert.equal(await page.locator('[data-step="2"]').isVisible(), true, "quick mode can advance without evidence");
  assert.equal(await page.locator("#activity-proof-field").isHidden(), true, "proof upload is hidden in quick mode");
  await next.click();
  assert.equal(await page.locator('[data-step="3"]').isVisible(), true, "quick mode can reach the final review step");
  assert.match(await page.locator("#activity-form-progress-hint").textContent(), /pregled|potvr/i);

  console.log("PASS: quick, manual and evidence methods initialize independently; quick mode advances without proof.");
} finally {
  await browser.close();
}
