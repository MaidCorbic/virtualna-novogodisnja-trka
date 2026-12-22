import { chromium } from "playwright";
import assert from "node:assert/strict";

const base = process.env.BASE_URL || "http://127.0.0.1:4173/";
const browser = await chromium.launch({ headless: true });
const guestCalls = [];
try {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, acceptDownloads: true });
  const page = await context.newPage();
  await page.addInitScript(() => localStorage.setItem("vnt27-whats-new-seen-v1", "1"));
  await page.route("**/rest/v1/rpc/**", async route => {
    const url = new URL(route.request().url());
    const name = url.pathname.split("/").pop();
    if (name === "get_public_new_year_wishes") {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ total: 0, wishes: [] }) });
      return;
    }
    if (name === "submit_guest_new_year_wish") {
      guestCalls.push(JSON.parse(route.request().postData() || "{}"));
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ id: "f5a7d4d2-8c3e-4c9a-9b9d-4a2a6c8f2027", status: "pending" }) });
      return;
    }
    await route.continue();
  });
  const response = await page.goto(new URL("index.html", base).toString(), { waitUntil: "domcontentloaded", timeout: 30000 });
  assert.ok(response?.ok(), "homepage loads");
  const launcher = page.locator("#wishes-launcher");
  await launcher.waitFor({ state: "visible" });
  await launcher.click();
  const dialog = page.locator("#new-year-wishes-dialog");
  await dialog.waitFor({ state: "visible" });
  await page.locator("#wishes-dialog-close").click();
  await dialog.waitFor({ state: "hidden" });
  await page.locator(".menu-toggle").click();
  const accessibilityButton = page.locator("#nav-a11y-open-mobile");
  await accessibilityButton.waitFor({ state: "visible" });
  assert.equal(await accessibilityButton.getAttribute("aria-controls"), "a11y-panel", "mobile accessibility button targets the shared accessibility panel");
  assert.equal(await accessibilityButton.getAttribute("aria-expanded"), "false", "accessibility panel starts closed");
  await accessibilityButton.click();
  const accessibilityPanel = page.locator("#a11y-panel");
  await page.waitForFunction(() => {
    const panel = document.querySelector("#a11y-panel");
    return panel && !panel.hidden && getComputedStyle(panel).display !== "none";
  });
  assert.equal(await accessibilityButton.getAttribute("aria-expanded"), "true", "mobile accessibility button reflects the open state");
  await page.locator("#a11y-panel-close").click();
  await page.waitForFunction(() => document.querySelector("#a11y-panel")?.hidden === true);
  assert.equal(await accessibilityButton.getAttribute("aria-expanded"), "false", "closing accessibility resets the trigger state");
  await page.locator(".menu-toggle").click();
  const menuLink = page.locator('#glavna-navigacija a[href="#new-year-wishes-dialog"]');
  await menuLink.waitFor({ state: "visible" });
  await menuLink.click();
  await dialog.waitFor({ state: "visible" });
  assert.equal(await dialog.evaluate(node => node.open), true, "Zid želja menu item opens the wishes dialog");
  await page.locator("#new-year-wish-guest-name").fill("Gost test");
  await page.locator("#new-year-wish-text").fill("Želim zdravlje i uspješnu novu godinu.");
  await page.locator('#new-year-wish-form button[type="submit"]').click();
  await page.waitForFunction(() => document.querySelector("#new-year-wish-status")?.textContent.includes("Želja je zaprimljena"));
  assert.equal(guestCalls.length, 1, "guest RPC is called once");
  assert.equal(guestCalls[0].p_guest_name, "Gost test");
  assert.equal(guestCalls[0].p_wish_text, "Želim zdravlje i uspješnu novu godinu.");
  assert.ok(String(guestCalls[0].p_guest_key || "").length >= 32, "guest key is supplied");
  await context.close();
  console.log("PASS wishes menu and guest submission");
} finally {
  await browser.close();
}
