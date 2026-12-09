import { chromium } from "playwright";
import assert from "node:assert/strict";

const base = process.env.BASE_URL || "http://127.0.0.1:4173/";
const browser = await chromium.launch({ headless: true });

async function mockStats(page) {
  let calls = 0;
  await page.route("**/rest/v1/rpc/get_public_event_stats*", async route => {
    calls += 1;
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      headers: { "access-control-allow-origin": "*" },
      body: JSON.stringify({ participants: 28, kilometres: 80, clubs: 16, club_members: 17 })
    });
  });
  return () => calls;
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
    const getCalls = await mockStats(page);

    const response = await page.goto(new URL("index.html", base).toString(), {
      waitUntil: "domcontentloaded",
      timeout: 30000
    });
    assert.ok(response && response.ok(), "Homepage responds at " + width + "px");

    const section = page.locator("#fontana-zelja");
    await section.waitFor({ state: "attached" });
    await section.scrollIntoViewIfNeeded();
    await page.waitForFunction(() => {
      const node = document.querySelector("#fontana-zelja");
      return node && node.dataset.state === "ready";
    }, null, { timeout: 15000 });

    assert.equal(await section.locator("svg.wish-fountain-art__drawing").count(), 1,
      "One scalable hand-drawn vector scene is rendered");
    assert.equal(await section.locator('svg [data-wish-landmark="barok"]').count(), 1,
      "The historic Barok façade is represented in the square scene");
    assert.equal(await section.locator('svg [data-wish-landmark="carsijska-dzamija"]').count(), 1,
      "The Čaršijska mosque silhouette is represented in the square scene");
    assert.equal(await section.locator("svg [data-wish-fountain-basin]").count(), 1,
      "The central circular fountain basin is rendered");
    assert.equal(await section.locator("svg .wish-fountain-art__stecak-rosettes > g").count(), 7,
      "Stećak-inspired stone rosettes are carved around the fountain wall");
    assert.equal(await section.locator("svg .wish-fountain-art__water-jet").count(), 13,
      "The basin contains a natural group of separate water jets");

    assert.equal(await section.locator("canvas").count(), 0,
      "The fountain does not use a canvas or continuous drawing loop");
    assert.equal(await section.locator("form,input,textarea,select").count(), 0,
      "The fountain does not ask participants for more personal data");
    assert.equal(await section.locator("[data-wish-kilometres]").textContent(), "80",
      "Approved kilometres are displayed from the shared public stats RPC");
    assert.equal(await section.locator("[data-wish-participants]").textContent(), "28",
      "Approved participant total is displayed");
    assert.equal(await section.locator("[data-wish-target-kilometres]").textContent(), "112 km",
      "The collective minimum is calculated as 4 km per approved participant");
    assert.equal(await section.locator("[data-wish-progress-value]").textContent(), "71%",
      "Progress is calculated from the real aggregates");
    const waterY = Number(await section.locator("#wish-fountain-water-fill").getAttribute("y"));
    assert.ok(waterY < 498, "The fountain waterline rises with approved kilometres");
    assert.ok(await section.locator('[data-wish-milestone="25"]').evaluate(node => node.classList.contains("is-reached")),
      "The 25% community milestone is illuminated");
    assert.ok(await section.locator('[data-wish-milestone="50"]').evaluate(node => node.classList.contains("is-reached")),
      "The 50% community milestone is illuminated");
    assert.equal(await section.locator('[data-wish-milestone="75"]').evaluate(node => node.classList.contains("is-reached")),
      false, "Future milestones remain inactive");

    const layout = await section.evaluate(node => {
      const frame = node.querySelector(".wish-fountain-art__frame").getBoundingClientRect();
      const box = node.getBoundingClientRect();
      return {
        sectionWidth: box.width,
        sectionScrollWidth: node.scrollWidth,
        sceneWidth: frame.width,
        viewportWidth: document.documentElement.clientWidth,
        sceneInside: frame.left >= box.left - 1 && frame.right <= box.right + 1
      };
    });
    assert.ok(layout.sceneInside, "The illustration remains inside its responsive panel");
    assert.ok(layout.sectionScrollWidth <= layout.sectionWidth + 1,
      "The fountain section does not create horizontal overflow");
    assert.ok(layout.sceneWidth <= layout.viewportWidth,
      "The scene never exceeds the device viewport");

    // Decorative SVG motion is active only while the scene is near the viewport.
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForFunction(() => {
      const node = document.querySelector("#fontana-zelja");
      return node && !node.classList.contains("is-in-view");
    }, null, { timeout: 5000 });
    assert.equal(await section.evaluate(node => node.classList.contains("is-in-view")), false,
      "Fountain animations pause when the section leaves the viewport");

    await section.scrollIntoViewIfNeeded();
    await page.waitForFunction(() => document.querySelector("#fontana-zelja")?.classList.contains("is-in-view"), null, { timeout: 5000 });
    assert.equal(getCalls(), 1, "Re-entering the viewport does not make another statistics request");
    await context.close();
    console.log("PASS Wish Fountain responsive layout and live stats at " + width + "px");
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
  const reducedSection = reducedPage.locator("#fontana-zelja");
  await reducedSection.scrollIntoViewIfNeeded();
  await reducedPage.waitForFunction(() => document.querySelector("#fontana-zelja")?.dataset.state === "ready", null, { timeout: 15000 });
  const animationNames = await reducedSection.locator(".wish-fountain-art__water-jet, .wish-fountain-art__sparkle").evaluateAll(nodes =>
    nodes.map(node => getComputedStyle(node).animationName)
  );
  assert.ok(animationNames.every(name => name === "none"),
    "Reduced-motion preference disables every decorative fountain animation");
  await reducedContext.close();
  console.log("PASS Wish Fountain reduced-motion accessibility");
} finally {
  await browser.close();
}
