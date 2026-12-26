import { chromium } from "playwright";
import assert from "node:assert/strict";

const base = process.env.BASE_URL || "http://127.0.0.1:4173/";
const browser = await chromium.launch({ headless: true });

async function openWall(page) {
  const response = await page.goto(new URL("index.html", base).toString(), {
    waitUntil: "load",
    timeout: 30000
  });
  assert.ok(response?.ok(), "homepage loads");
  await page.waitForFunction(() => {
    const stylesheet = [...document.querySelectorAll('link[rel="stylesheet"]')]
      .find(link => link.href.includes("wishes.css"));
    return stylesheet && stylesheet.media !== "print";
  }, null, { timeout: 10000 });
  const launcher = page.locator("#wishes-launcher");
  await launcher.waitFor({ state: "visible", timeout: 10000 });
  await launcher.click();
  await page.locator("#new-year-wishes-dialog").waitFor({ state: "visible" });
}

try {
  for (const width of [1440, 390, 320]) {
    const context = await browser.newContext({
      viewport: { width, height: 900 },
      isMobile: width <= 760,
      hasTouch: width <= 760
    });
    const page = await context.newPage();
    await page.addInitScript(() => localStorage.setItem("vnt27-whats-new-seen-v1", "1"));
    await page.route("**/rest/v1/rpc/**", async route => {
      const name = new URL(route.request().url()).pathname.split("/").pop();
      if (name === "get_guest_new_year_wish_status") {
        await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ submitted: false }) });
      } else if (name === "get_public_new_year_wishes") {
        await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ total: 0, wishes: [] }) });
      } else {
        await route.continue();
      }
    });
    await openWall(page);
    const alignment = await page.locator("#wishes-launcher").evaluate(button => {
      const rect = button.getBoundingClientRect();
      const spans = [...button.querySelectorAll(":scope > span")].map(node => {
        const item = node.getBoundingClientRect();
        return item.top + item.height / 2;
      });
      return {
        width: rect.width,
        right: rect.right,
        viewport: document.documentElement.clientWidth,
        centerDelta: Math.max(...spans) - Math.min(...spans)
      };
    });
    assert.ok(alignment.width >= 180, width + "px: launcher has a stable tap target");
    assert.ok(alignment.right <= alignment.viewport + 1, width + "px: launcher stays inside viewport");
    assert.ok(alignment.centerDelta <= 1.5, width + "px: launcher icon, label and count are vertically aligned");
    await context.close();
    console.log("PASS wishes launcher alignment at " + width + "px");
  }

  // Guest deletion: the browser-held guest key is checked server-side against its hash.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    const guestKey = "a5f4e3d2-c1b0-4987-8a76-1234567890ab";
    const calls = [];
    await page.addInitScript(key => {
      localStorage.setItem("vnt27-whats-new-seen-v1", "1");
      localStorage.setItem("vnt27-guest-wish-key", key);
    }, guestKey);
    await page.route("**/rest/v1/rpc/**", async route => {
      const name = new URL(route.request().url()).pathname.split("/").pop();
      const body = route.request().postDataJSON?.() || {};
      calls.push({ name, body });
      if (name === "get_guest_new_year_wish_status") {
        await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({
          submitted: true, id: "f5a7d4d2-8c3e-4c9a-9b9d-4a2a6c8f2027",
          status: "pending", wish_text: "Želim uspješnu novu godinu."
        }) });
      } else if (name === "get_public_new_year_wishes") {
        await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ total: 0, wishes: [] }) });
      } else if (name === "delete_guest_new_year_wish") {
        await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ deleted: true }) });
      } else {
        await route.continue();
      }
    });
    page.on("dialog", dialog => dialog.accept());
    await openWall(page);
    const remove = page.locator(".wish-owner-delete");
    await remove.waitFor({ state: "visible" });
    await remove.click();
    await page.waitForFunction(() => document.querySelector("#new-year-wish-status")?.textContent.includes("trajno obrisana"));
    const call = calls.find(item => item.name === "delete_guest_new_year_wish");
    assert.ok(call, "guest delete RPC is called");
    assert.equal(call.body.p_guest_key, guestKey, "guest key is sent to the owner-only RPC");
    assert.equal(await remove.isHidden(), true, "guest delete control disappears after deletion");
    assert.equal(await page.locator("#new-year-wish-form-wrap").isVisible(), true, "guest may submit a new wish after deletion");
    await context.close();
    console.log("PASS guest-owned wish deletion");
  }

  // Registered participant deletion: only the participant's code/token pair is sent.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    const participant = { code: "VNT-2027-1234", token: "participant-secret-token-for-test" };
    const calls = [];
    await page.addInitScript(value => {
      localStorage.setItem("vnt27-whats-new-seen-v1", "1");
      window.raceParticipantChatSession = value;
      sessionStorage.setItem("vnt27-participant-session", JSON.stringify(value));
    }, participant);
    await page.route("**/rest/v1/rpc/**", async route => {
      const name = new URL(route.request().url()).pathname.split("/").pop();
      const body = route.request().postDataJSON?.() || {};
      calls.push({ name, body });
      if (name === "get_my_new_year_wish_status") {
        await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({
          submitted: true, id: "a1b2c3d4-8c3e-4c9a-9b9d-4a2a6c8f2028",
          status: "approved", wish_text: "Moja želja.", created_at: new Date().toISOString(),
          editable_until: new Date(Date.now() + 60000).toISOString()
        }) });
      } else if (name === "get_public_new_year_wishes") {
        await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ total: 0, wishes: [] }) });
      } else if (name === "delete_my_new_year_wish") {
        await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ deleted: true }) });
      } else {
        await route.continue();
      }
    });
    page.on("dialog", dialog => dialog.accept());
    await openWall(page);
    const remove = page.locator(".wish-owner-delete");
    await remove.waitFor({ state: "visible" });
    await remove.click();
    await page.waitForFunction(() => document.querySelector("#new-year-wish-status")?.textContent.includes("trajno obrisana"));
    const call = calls.find(item => item.name === "delete_my_new_year_wish");
    assert.ok(call, "participant delete RPC is called");
    assert.equal(call.body.p_participant_code, participant.code);
    assert.equal(call.body.p_access_token, participant.token);
    assert.equal(await remove.isHidden(), true, "participant delete control disappears after deletion");
    await context.close();
    console.log("PASS registered participant-owned wish deletion");
  }
} finally {
  await browser.close();
}
