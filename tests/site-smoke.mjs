import { chromium, devices } from "playwright";
import assert from "node:assert/strict";

const base = process.env.BASE_URL || "http://127.0.0.1:4173/virtualna-novogodisnja-trka/";
const browser = await chromium.launch({ headless: true });
const failures = [];
async function inspect(label, contextOptions) {
  const context = await browser.newContext(contextOptions);
  const page = await context.newPage();
  page.on("pageerror", error => failures.push(`${label}: JS error: ${error.message}`));
  page.on("response", response => {
    if (response.url().startsWith(base) && response.status() >= 400) {
      failures.push(`${label}: HTTP ${response.status()} ${response.url()}`);
    }
  });
  await page.goto(base, { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.waitForTimeout(1200);
  const metrics = await page.evaluate(() => ({
    width: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth,
    title: document.title,
    missingAnchors: [...document.querySelectorAll('a[href^="#"]')]
      .map(a => a.getAttribute("href").slice(1))
      .filter(id => id && !document.getElementById(id)),
    duplicateIds: [...document.querySelectorAll("[id]")].map(n => n.id)
      .filter((id, i, all) => all.indexOf(id) !== i),
    registrationDisabled: !!document.querySelector("#registration-form fieldset:disabled"),
    ageFieldPresent: !!document.querySelector('#registration-form input[name="age"][type="number"]'),
    activityDisabled: !!document.querySelector("#activity-submit-form fieldset:disabled"),
    minorOptionPresent: !!document.querySelector('input[name="is_minor"]'),
    ogImage: document.querySelector('meta[property="og:image"]')?.content || "",
    viewport: document.querySelector('meta[name="viewport"]')?.content || "",
    leaderboardPresent: !!document.querySelector("#poredak .leaderboard-table"),
    leaderboardColumns: document.querySelectorAll("#poredak .leaderboard-table thead th").length
  }));
  assert.ok(metrics.title.toLocaleLowerCase("bs").includes("virtualna novogodišnja trka"), `${label}: page title`);
  assert.deepEqual(metrics.missingAnchors, [], `${label}: broken in-page links`);
  assert.deepEqual(metrics.duplicateIds, [], `${label}: duplicate IDs`);
  assert.equal(metrics.registrationDisabled, false, `${label}: registration form should be enabled`);
  assert.ok(metrics.ageFieldPresent, `${label}: required participant age field is present`);
  assert.ok(metrics.activityDisabled, `${label}: activity submission must remain closed during pre-launch checks`);
  assert.equal(metrics.minorOptionPresent, false, `${label}: unverified minor registration must not be offered`);
  assert.ok(metrics.ogImage.endsWith("/assets/social-preview.svg"), `${label}: branded OG image configured`);
  assert.ok(metrics.viewport.includes("width=device-width"), `${label}: responsive viewport`);
  assert.ok(metrics.leaderboardPresent, `${label}: public leaderboard is present`);
  assert.equal(metrics.leaderboardColumns, 5, `${label}: leaderboard exposes five public columns including age`);
  assert.ok(metrics.scrollWidth <= metrics.width + 1, `${label}: horizontal overflow ${metrics.scrollWidth}px > ${metrics.width}px`);
  await page.screenshot({ path: `artifacts/${label}.png`, fullPage: true });
  await context.close();
}
async function inspectAuxiliary(route, selector) {
  const context = await browser.newContext({ viewport: { width: 1365, height: 900 } });
  const page = await context.newPage();
  page.on("pageerror", error => failures.push(`${route}: JS error: ${error.message}`));
  page.on("response", response => {
    if (response.url().startsWith(base) && response.status() >= 400) {
      failures.push(`${route}: HTTP ${response.status()} ${response.url()}`);
    }
  });
  const response = await page.goto(new URL(route, base).toString(), { waitUntil: "domcontentloaded", timeout: 30000 });
  assert.ok(response && response.ok(), `${route}: page response`);
  await page.locator(selector).waitFor({ state: "attached", timeout: 10000 });
  await page.waitForTimeout(500);
  assert.equal(await page.locator(selector).count(), 1, `${route}: expected primary form`);
  await context.close();
}

try {
  await inspect("desktop", { viewport: { width: 1440, height: 1000 } });
  await inspect("mobile", { ...devices["iPhone 13"] });
  await inspectAuxiliary("admin.html", "#login-form");
  await inspectAuxiliary("medal.html", "#medal-form");
  await inspectAuxiliary("reset-password.html", "#reset-form");
  if (failures.length) throw new Error(failures.join("\\n"));
  console.log("PASS: desktop/mobile smoke checks; no broken anchors, duplicate IDs, local asset errors, or horizontal overflow.");
} finally {
  await browser.close();
}
