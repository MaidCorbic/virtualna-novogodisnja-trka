import { chromium } from "playwright";
import assert from "node:assert/strict";

const base = process.env.BASE_URL || "http://127.0.0.1:4173/";
const browser = await chromium.launch({ headless: true });

async function mockStats(page) {
  let calls = 0;
  let participants = 28;
  await page.route("**/rest/v1/rpc/get_public_event_stats*", async route => {
    calls += 1;
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      headers: { "access-control-allow-origin": "*" },
      body: JSON.stringify({ participants, kilometres: 80, clubs: 16, club_members: 17 })
    });
  });
  return {
    calls: () => calls,
    setParticipants: value => { participants = value; }
  };
}

try {
  for (const width of [1440, 1024, 768, 390, 320]) {
    const context = await browser.newContext({
      viewport: { width, height: 900 },
      isMobile: width <= 600,
      hasTouch: width <= 600
    });
    const page = await context.newPage();
    page.on("pageerror", error => { throw error; });
    const mock = await mockStats(page);

    const response = await page.goto(new URL("index.html", base).toString(), {
      waitUntil: "domcontentloaded",
      timeout: 30000
    });
    assert.ok(response && response.ok(), "Homepage responds at " + width + "px");

    const section = page.locator("#tuzla-puzzle");
    await section.waitFor({ state: "attached" });
    assert.equal(await page.locator("#fontana-zelja").count(), 0,
      "The old Wish Fountain section has been removed");
    assert.equal(await page.locator('a[href="#fontana-zelja"]').count(), 0,
      "The old Wish Fountain navigation link has been removed");
    assert.equal(await page.locator('link[href*="wish-fountain.css"]').count(), 0,
      "The old Wish Fountain stylesheet is no longer loaded");

    await section.scrollIntoViewIfNeeded();
    await page.waitForFunction(() => {
      const node = document.querySelector("#tuzla-puzzle");
      return node && node.dataset.state === "ready";
    }, null, { timeout: 15000 });

    assert.equal(await section.locator(".tuzla-puzzle-piece").count(), 60,
      "The panorama is divided into 60 automatic puzzle pieces");
    assert.equal(await section.locator(".tuzla-puzzle-piece.is-revealed").count(), 28,
      "The confirmed participant aggregate reveals one piece per participant");
    assert.equal(await section.locator("[data-puzzle-participants]").textContent(), "28",
      "The confirmed registration count is displayed");
    assert.equal(await section.locator("[data-puzzle-count]").textContent(), "28 / 60",
      "The number of revealed pieces is displayed");
    assert.equal(await section.locator("[data-puzzle-image-progress]").textContent(), "28 / 60",
      "The photo progress label matches the revealed pieces");
    assert.equal(await section.locator("[data-puzzle-progress-track]").getAttribute("aria-valuenow"), "47",
      "The progress indicator reflects the mosaic state");
    assert.ok(await section.locator('[data-puzzle-milestone="15"]').evaluate(node => node.classList.contains("is-reached")),
      "The 15-registration milestone is active");
    assert.equal(await section.locator('[data-puzzle-milestone="30"]').evaluate(node => node.classList.contains("is-reached")),
      false, "The 30-registration milestone is not active yet");
    assert.match(await section.locator(".tuzla-puzzle-photo").getAttribute("src"), /TZEKLR_2018\.jpg/,
      "The authentic panorama source is used");
    assert.equal(await section.locator('a[href*="creativecommons.org/licenses/by-sa/4.0"]').count(), 1,
      "The image license is attributed");
    const sectionButtons = await section.locator("button").evaluateAll(nodes =>
      nodes.map(node => ({ className: String(node.className), text: node.textContent.trim() }))
    );
    assert.ok(sectionButtons.every(button => button.className.split(/\s+/).includes("section-collapse-toggle")),
      "The puzzle adds no interactive buttons; only the site-wide section collapse control is present");
    assert.equal(await section.locator("canvas,form,input,textarea,select").count(), 0,
      "The puzzle requires no user input or additional personal data");

    const layout = await section.evaluate(node => {
      const frame = node.querySelector(".tuzla-puzzle-art__frame").getBoundingClientRect();
      const box = node.getBoundingClientRect();
      return {
        width: box.width,
        scrollWidth: node.scrollWidth,
        frameWidth: frame.width,
        viewportWidth: document.documentElement.clientWidth,
        frameInside: frame.left >= box.left - 1 && frame.right <= box.right + 1
      };
    });
    assert.ok(layout.frameInside, "The panorama remains inside its responsive panel");
    assert.ok(layout.scrollWidth <= layout.width + 1, "The puzzle creates no horizontal section overflow");
    assert.ok(layout.frameWidth <= layout.viewportWidth, "The panorama never exceeds the viewport");

    // A tab returning to the foreground triggers a background-only statistics refresh.
    mock.setParticipants(30);
    await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
    await page.waitForFunction(() =>
      document.querySelector("#tuzla-puzzle [data-puzzle-count]")?.textContent === "30 / 60"
    , null, { timeout: 5000 });
    assert.equal(await section.locator(".tuzla-puzzle-piece.is-revealed").count(), 30,
      "A new confirmed participant automatically reveals the next piece");
    assert.ok(await section.locator('[data-puzzle-milestone="30"]').evaluate(node => node.classList.contains("is-reached")),
      "The 30-registration milestone activates automatically");
    assert.equal(mock.calls(), 2,
      "The shared initial stats request and one explicit refresh are coalesced");

    await context.close();
    console.log("PASS Tuzla panorama puzzle at " + width + "px");
  }

  const reducedContext = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: "reduce"
  });
  const reducedPage = await reducedContext.newPage();
  await mockStats(reducedPage);
  await reducedPage.goto(new URL("index.html", base).toString(), {
    waitUntil: "domcontentloaded",
    timeout: 30000
  });
  const reducedSection = reducedPage.locator("#tuzla-puzzle");
  await reducedSection.scrollIntoViewIfNeeded();
  await reducedPage.waitForFunction(() => document.querySelector("#tuzla-puzzle")?.dataset.state === "ready", null, { timeout: 15000 });
  const motionDiagnostics = await reducedPage.evaluate(() => ({
    mediaMatches: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    elements: [...document.querySelectorAll("#tuzla-puzzle .tuzla-puzzle-piece, #tuzla-puzzle .tuzla-puzzle-progress__bar")].slice(0, 4).map(node => ({
      className: node.className,
      transitionDuration: getComputedStyle(node).transitionDuration,
      transitionProperty: getComputedStyle(node).transitionProperty,
      animationDuration: getComputedStyle(node).animationDuration
    }))
  }));
  console.log("PUZZLE_REDUCED_MOTION_DIAGNOSTICS", JSON.stringify(motionDiagnostics));
  assert.ok(motionDiagnostics.mediaMatches, "The browser reports the reduced-motion preference");
  assert.ok(motionDiagnostics.elements.every(item =>
    item.transitionDuration.split(",").every(duration => parseFloat(duration) === 0)
  ), "Reduced-motion preference disables puzzle transitions");
  await reducedContext.close();
  console.log("PASS Tuzla puzzle reduced-motion accessibility");
} finally {
  await browser.close();
}