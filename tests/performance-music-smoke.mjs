import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
const music = await readFile(new URL("../tuzla-music.js", import.meta.url), "utf8");
const countdown = await readFile(new URL("../new-year-countdown.js", import.meta.url), "utf8");
const markupForStyles = html.replace(/<noscript>[\s\S]*?<\/noscript>/gi, "");
const stylesheetLinks = [...markupForStyles.matchAll(/<link\b[^>]*>/gi)].map(match => match[0]).filter(link => /\brel=["']stylesheet["']/.test(link));
const blockingStyles = stylesheetLinks.filter(link => !/\bmedia=["']print["']/.test(link));
const deferredStyles = stylesheetLinks.filter(link => /\bmedia=["']print["']/.test(link));

assert.ok(deferredStyles.length >= 60, "expected at least 60 non-render-blocking stylesheets, got " + deferredStyles.length);
assert.ok(blockingStyles.length <= 15, "expected no more than 15 critical stylesheets, got " + blockingStyles.length);
assert.ok((html.match(/<noscript><link rel="stylesheet"/g) || []).length >= 60, "deferred stylesheets must retain no-JS fallbacks");
assert.match(music, /const videoId="JkNcIGeDqgE"/, "music player must restore the original Tuzla music selection");
assert.match(music, /Muzika Tuzle/, "music player must retain the original Tuzla title");
assert.doesNotMatch(music, /Billie Jean|Michael Jackson/, "the Billie Jean replacement must not remain");
assert.equal((html.match(/<noscript>/gi) || []).length, html.split("</noscript>").length - 1,
  "all noscript stylesheet fallbacks must be properly closed");
assert.match(music, /button\.addEventListener\(["']click["']/, "music must start only after an explicit click");
assert.match(music, /youtube-nocookie\.com\/embed\//, "music must use the privacy-enhanced official YouTube embed");
assert.match(countdown, /const frameInterval = 1000 \/ 24/, "fireworks must cap rendering at 24 FPS");
assert.match(countdown, /const count = mobile\.matches \? 14 : 20/, "fireworks must use a reduced particle count");
assert.match(countdown, /const limit = mobile\.matches \? 32 : 48/, "fireworks must cap active particles");
assert.match(countdown, /mobile\.matches \? 6000 : 4800/, "fireworks bursts must be less frequent");
assert.match(countdown, /ctx\.shadowBlur = 0/, "fireworks must avoid expensive per-particle glow filters");

const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage();
  await page.goto(process.env.BASE_URL || "http://127.0.0.1:4173/", { waitUntil: "domcontentloaded" });
  // A first-visit organizer changelog is modal and can intercept the music
  // player's click. Dismiss it in this isolated browser context before testing.
  const notice = page.locator("#baric-notice");
  if (await notice.isVisible().catch(() => false)) {
    const close = page.locator("#baric-notice-close");
    if (await close.isVisible().catch(() => false)) await close.evaluate(button => button.click());
    await notice.waitFor({ state: "hidden", timeout: 7000 });
  }
  assert.equal(await page.locator('iframe[src*="youtube-nocookie.com"]').count(), 0, "YouTube must not load before visitor interaction");
  const play = page.locator("#tuzla-music-play");
  await play.click();
  const frame = page.locator('#tuzla-music-player iframe[src*="JkNcIGeDqgE"]');
  await frame.waitFor({ state: "attached", timeout: 5000 });
  assert.match(await frame.getAttribute("src"), /autoplay=1/, "playback should start after the visitor clicks Play");
  assert.match(await page.locator("#tuzla-music-status").textContent(), /Ako reprodukcija ne počne/);
} finally {
  await browser.close();
}
console.log("Performance and music smoke checks passed: " + deferredStyles.length + " deferred styles, " + blockingStyles.length + " critical styles.");
