import { chromium } from "playwright";
import assert from "node:assert/strict";

const base = process.env.BASE_URL || "http://127.0.0.1:4173/";
const browser = await chromium.launch({ headless: true });

try {
  for (const width of [1440, 390]) {
    const mobile = width <= 760;
    const context = await browser.newContext({
      viewport: { width, height: 900 },
      isMobile: mobile,
      hasTouch: mobile
    });
    const page = await context.newPage();
    page.on("pageerror", error => { throw error; });

    // This suite targets the countdown carousel; the organizer notice has its own test.
    await page.addInitScript(() => localStorage.setItem("vnt27-whats-new-seen-v1", "1"));
    const response = await page.goto(new URL("index.html", base).toString(), {
      waitUntil: "domcontentloaded",
      timeout: 30000
    });
    assert.ok(response && response.ok(), "Homepage responds");

    const phase = page.locator("#event-countdown");
    const eventStatus = page.locator("#event-status");
    await phase.waitFor({ state: "attached" });
    await eventStatus.waitFor({ state: "attached" });
    assert.equal((await phase.locator("span").textContent()).trim(), "FAZA DOGAĐAJA",
      "The current header exposes the event phase label");
    assert.ok((await phase.locator("strong").textContent()).trim().length > 0,
      "The current header exposes a non-empty event phase");
    assert.equal(await eventStatus.getAttribute("data-status"), "open",
      "The event status is exposed as open while registrations are open");
    assert.equal((await eventStatus.textContent()).trim(), "Prijave otvorene",
      "The current registration status is visible in the header");
    await page.waitForFunction(() => {
      const footer = document.querySelector(".site-footer .footer-bottom");
      const shortcuts = [...document.querySelectorAll("#zona-za-ucesnike .participant-action")];
      return footer && ["grid", "flex"].includes(getComputedStyle(footer).display) &&
        (shortcuts.length === 0 || shortcuts.every(node => getComputedStyle(node).backgroundImage.includes("linear-gradient")));
    });

    const medalCopyWeight = await page.locator(".registration-cta-recognition").evaluate(node => Number(getComputedStyle(node).fontWeight));
    assert.ok(medalCopyWeight >= 700, "Current registration recognition sentence is bold");

    if (!mobile) {
      const shortcutBackgrounds = await page.locator("#zona-za-ucesnike .participant-action").evaluateAll(nodes =>
        nodes.map(node => getComputedStyle(node).backgroundImage)
      );
      assert.equal(shortcutBackgrounds.length, 6, "The participant zone has six current shortcut actions");
      assert.ok(shortcutBackgrounds[1].includes("linear-gradient"),
        "Middle participant shortcut retains a gradient");
      assert.notEqual(shortcutBackgrounds[1], shortcutBackgrounds[0],
        "Middle participant shortcut is visually distinct from the first");
      assert.notEqual(shortcutBackgrounds[1], shortcutBackgrounds[2],
        "Middle participant shortcut is visually distinct from the third");
    }

    const footerAlignment = await page.locator(".site-footer .footer-bottom").evaluate(node => {
      const copyright = node.querySelector(".footer-copyright").getBoundingClientRect();
      const date = node.querySelector("#footer-updated-date").getBoundingClientRect();
      const row = node.getBoundingClientRect();
      return {
        centerDelta: Math.abs((copyright.top + copyright.height / 2) - (date.top + date.height / 2)),
        rightGap: Math.abs(row.right - date.right),
        grid: getComputedStyle(node).display
      };
    });
    assert.ok(["grid", "flex"].includes(footerAlignment.grid), "Footer uses a responsive aligned row layout");
    assert.ok(footerAlignment.centerDelta <= 2, "Footer update date is vertically centred against the copyright");
    assert.ok(footerAlignment.rightGap <= 2, "Footer update date is aligned to the right edge");



    await context.close();
    console.log("PASS full-size countdown carousel at " + width + "px");
  }
} finally {
  await browser.close();
}
