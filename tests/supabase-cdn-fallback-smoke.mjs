import { chromium } from "playwright";
import assert from "node:assert/strict";

const base = process.env.BASE_URL || "http://127.0.0.1:4173/";
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage();
  await page.route("https://esm.sh/**", route => route.abort());
  await page.route("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.57.4/+esm", route => route.fulfill({
    status: 200,
    contentType: "text/javascript",
    body: `export function createClient(url, key, options) {
      return { url, key, options, auth: { getUser: async () => ({ data: { user: null } }) } };
    }`
  }));

  await page.goto(base, { waitUntil: "domcontentloaded" });
  const result = await page.evaluate(async () => {
    const module = await import("./supabase-client.js?cdn-fallback-test=1");
    return {
      exportedClient: typeof module.raceSupabase?.auth?.getUser === "function",
      globalClient: window.raceSupabase === module.raceSupabase,
      url: module.raceSupabase?.url,
      keyPresent: Boolean(module.raceSupabase?.key)
    };
  });

  assert.equal(result.exportedClient, true, "Supabase client exports after primary CDN failure");
  assert.equal(result.globalClient, true, "legacy global points to the same client");
  assert.equal(result.url, "https://cuuroeapokapqdxclxku.supabase.co");
  assert.equal(result.keyPresent, true);
  console.log("PASS: Supabase client falls back to jsDelivr when esm.sh is unavailable.");
} finally {
  await browser.close();
}
