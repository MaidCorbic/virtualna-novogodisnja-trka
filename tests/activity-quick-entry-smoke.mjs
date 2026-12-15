import { chromium } from "playwright";
import assert from "node:assert/strict";

const base = process.env.BASE_URL || "http://127.0.0.1:4173/";
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  await page.goto(base, { waitUntil: "domcontentloaded" });
  await page.locator("#dostava-aktivnosti").scrollIntoViewIfNeeded();
  const form = page.locator("#activity-submit-form");
  await form.waitFor({ state: "attached", timeout: 15000 });
  await page.waitForFunction(() => {
    const form = document.querySelector("#activity-submit-form");
    return Boolean(form && form.querySelector('[name="submission_method"]') && document.querySelector("#activity-quick-entry"));
  }, null, { timeout: 20000 });
  // The static CI server has no production Supabase settings. Open the form
  // only for UI testing, without modifying backend settings or submitting.
  // Avoid depending on a remote Supabase response in this isolated browser test.
  await form.evaluate(form => {
    const fieldset = form.querySelector("fieldset");
    if (fieldset) fieldset.disabled = false;
    form.dataset.activityWindowOpen = "true";
    const wizard = document.querySelector("#activity-form-wizard");
    const progress = document.querySelector("#activity-form-progress");
    const closed = document.querySelector("#activity-submit-closed");
    if (wizard) wizard.hidden = false;
    if (progress) progress.hidden = false;
    if (closed) closed.hidden = true;
    form.dispatchEvent(new CustomEvent("activity-window-state", { detail: { open: true } }));
  });

  const method = form.locator('[name="submission_method"]');
  assert.equal(await method.locator('option[value="quick"]').count(), 1);
  const quick = page.locator("#activity-quick-entry");
  const name = page.locator("#activity-quick-name");
  await method.evaluate(el => { el.value = "quick"; el.dispatchEvent(new Event("change", { bubbles: true })); });
  await page.waitForFunction(() => {
    const panel = document.querySelector("#activity-quick-entry");
    return Boolean(panel && !panel.hidden);
  }, null, { timeout: 5000 }).catch(() => {});
  const wizardState = await form.evaluate(form => ({
    method: form.elements.namedItem("submission_method")?.value,
    quickHidden: document.querySelector("#activity-quick-entry")?.hidden,
    wizardStep: form.dataset.wizardStep,
    wizardVisible: !document.querySelector("#activity-form-wizard")?.hidden,
    methodParent: form.elements.namedItem("submission_method")?.closest(".activity-wizard-panel")?.dataset.step
  }));
  if (wizardState.quickHidden) {
    console.error("Quick option did not open:", wizardState);
    await page.screenshot({ path: "artifacts/quick-entry-failure.png", fullPage: true });
  }
  await quick.waitFor({ state: "visible", timeout: 5000 });
  assert.equal(await name.isEnabled(), true);
  assert.equal(await name.getAttribute("required"), "");
  assert.ok(await quick.evaluate(el => el.closest('.activity-wizard-panel[data-step="1"]')));

  const state = await form.evaluate(f => ({
    proofRequired: f.elements.namedItem("proof").required,
    noteRequired: f.elements.namedItem("participant_note").required,
    emailRequired: f.elements.namedItem("activity_email").required,
    codeRequired: f.elements.namedItem("participant_code").required,
    tokenRequired: f.elements.namedItem("access_token").required,
    typeDisabled: f.elements.namedItem("activity_type").disabled,
    dateDisabled: f.elements.namedItem("activity_date").disabled,
    activityFieldsHidden: document.querySelector(".activity-submit-fields").hidden,
    emailHidden: document.querySelector("#activity-email-auth").hidden,
    codeTokenHidden: document.querySelector("#activity-legacy-access").hidden,
    proofHidden: document.querySelector("#activity-proof-field").hidden,
    quickRequiredFields: [...document.querySelector("#activity-quick-entry").querySelectorAll("input:required")].map(el => el.name)
  }));
  assert.deepEqual(state, {
    proofRequired:false, noteRequired:false, emailRequired:false, codeRequired:false, tokenRequired:false,
    typeDisabled:true, dateDisabled:true, activityFieldsHidden:true,
    emailHidden:true, codeTokenHidden:true, proofHidden:true,
    quickRequiredFields:["participant_name","distance_km"]
  });

  await name.fill("QA Test Participant");
  const progress = page.locator("#activity-form-progress-hint");
  await page.waitForFunction(() => /ime i broj kilometara/i.test(document.querySelector("#activity-form-progress-hint")?.textContent || ""));
  assert.match(await progress.textContent(), /ime i broj kilometara/i);

  await method.evaluate(el => { el.value = "manual"; el.dispatchEvent(new Event("change", { bubbles: true })); });
  assert.equal(await quick.isHidden(), true);
  assert.equal(await form.locator('[name="participant_note"]').evaluate(el => el.required), true);
  assert.equal(await form.locator('[name="proof"]').evaluate(el => el.required), false);

  await method.evaluate(el => { el.value = "evidence"; el.dispatchEvent(new Event("change", { bubbles: true })); });
  assert.equal(await form.locator('[name="proof"]').evaluate(el => el.required), true);

  await method.evaluate(el => { el.value = "quick"; el.dispatchEvent(new Event("change", { bubbles: true })); });
  await name.fill("QA Test Participant");
  await form.locator('[name="distance_km"]').fill("4");
  assert.ok(await form.locator('[name="activity_date"]').inputValue());
  assert.equal(await form.locator('[name="activity_type"]').inputValue(), "other");
  const next = page.locator(".activity-wizard-nav__next");
  await next.click();
  assert.equal(await page.locator('.activity-wizard-panel[data-step="2"]').isVisible(), false);
  assert.equal(await page.locator('.activity-wizard-panel[data-step="3"]').isVisible(), true);
  assert.equal(await page.locator("#activity-form-progress-count").textContent(), "2/2");
  assert.equal(await page.locator("#activity-form-step-2").isHidden(), true);
  assert.match(await progress.textContent(), /pregled|potvr/i);
  assert.equal(pageErrors.length, 0, "No browser runtime errors: " + pageErrors.join("; "));
  console.log("PASS: quick mode requires name plus standard activity details only, and advances without proof; manual and evidence requirements remain intact.");
} finally {
  await browser.close();
}
