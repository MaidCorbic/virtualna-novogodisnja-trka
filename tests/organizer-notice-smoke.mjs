import { chromium } from "playwright";
import assert from "node:assert/strict";

const base = process.env.BASE_URL || "http://127.0.0.1:4173/";
const browser = await chromium.launch({ headless: true });
const errors = [];
try {
  const desktop = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  desktop.on("pageerror", error => errors.push(error.stack || error.message));
  await desktop.goto(base, { waitUntil: "domcontentloaded" });

  assert.equal(await desktop.locator("#baric-notice").count(), 0,
    "the report journal is no longer mounted as a homepage modal");
  assert.equal(await desktop.locator('script[src*="baric-notice.js"]').count(), 0,
    "the automatic notice script is not loaded on the homepage");
  assert.equal(await desktop.locator('a[href="./changelog.html"]').count(), 2,
    "the dedicated journal is linked from the main navigation and footer");

  const journal = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  journal.on("pageerror", error => errors.push(error.stack || error.message));
  await journal.goto(new URL("./changelog.html", base).href, { waitUntil: "domcontentloaded" });
  await journal.locator("main h1").waitFor({ state: "visible" });
  assert.match(await journal.locator("main h1").innerText(), /dnevnik razvoja/i);
  assert.equal(await journal.locator("main > article[id^='dan']").count(), 11,
    "all eleven daily entries remain in the journal");
  assert.equal(await journal.locator("main nav a[href^='#dan']").count(), 11,
    "date navigation links to every timeline entry");
  const timeline = await journal.locator("main > article#dan20").evaluate(el => {
    const style = getComputedStyle(el);
    return {
      leftBorder: style.borderLeftWidth,
      radius: style.borderRadius,
      marker: getComputedStyle(el, "::before").content,
      width: el.getBoundingClientRect().width
    };
  });
  assert.ok(timeline.width > 0, "timeline entry is rendered");
  assert.notEqual(timeline.marker, "none", "timeline marker is present");
  assert.ok(parseFloat(timeline.radius) > 0, "timeline entries use rounded cards");
  assert.equal(await journal.locator('a.back[href="./index.html"]').count(), 1,
    "the journal offers a clear route back to the homepage");
  await desktop.close();
  await journal.close();

  for (const width of [320, 360, 390, 760]) {
    const mobile = await browser.newPage({
      viewport: { width, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2
    });
    mobile.on("pageerror", error => errors.push(error.stack || error.message));
    await mobile.goto(new URL("./changelog.html", base).href, { waitUntil: "domcontentloaded" });
    await mobile.locator("main > article#dan20").waitFor({ state: "visible" });
    const bounds = await mobile.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
      main: document.querySelector("main").getBoundingClientRect().width
    }));
    assert.ok(bounds.scrollWidth <= bounds.clientWidth + 1,
      "journal has no horizontal overflow at " + width + ": " + JSON.stringify(bounds));
    assert.equal(await mobile.locator("main > article[id^='dan']").count(), 11,
      "all eleven timeline entries remain available at " + width);
    await mobile.close();
  }
  assert.deepEqual(errors, [], "no uncaught page errors");
  console.log("Report journal checks passed: no homepage modal, dedicated navigation links, eleven timeline entries, date navigation, desktop and mobile widths 320/360/390/760.");
} finally {
  await browser.close();
}
