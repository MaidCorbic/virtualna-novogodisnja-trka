import { chromium } from "playwright";
import assert from "node:assert/strict";

const base = process.env.BASE_URL || "http://127.0.0.1:4173/";
const browser = await chromium.launch({ headless: true });
const checks = [
  { name: "desktop", width: 1440, height: 1000, columns: 1 },
  { name: "mobile", width: 390, height: 844, columns: 1 },
  { name: "small-mobile", width: 320, height: 720, columns: 1 }
];

try {
  for (const check of checks) {
    const page = await browser.newPage({ viewport: { width: check.width, height: check.height }, deviceScaleFactor: 1 });
    await page.goto(base, { waitUntil: "domcontentloaded" });
    await page.locator("#rokovi .date-row").first().waitFor({ state: "visible", timeout: 15000 });
    await page.locator("#pocetak .hero-timeline-list li").first().waitFor({ state: "visible" });
    await page.waitForFunction(() => document.querySelector('link[rel="stylesheet"][href*="race-street-timeline.css"]')?.media === "all", null, { timeout: 10000 });

    const audit = await page.evaluate(() => {
      const timeline = document.querySelector("#rokovi .date-timeline");
      const cards = [...document.querySelectorAll("#rokovi .date-row")];
      const hero = document.querySelector("#pocetak .hero-timeline");
      const style = getComputedStyle(timeline);
      const heroStyle = getComputedStyle(hero);
      const bounds = [timeline, ...cards, hero].map(node => {
        const rect = node.getBoundingClientRect();
        return { left: rect.left, right: rect.right, width: rect.width, scrollWidth: node.scrollWidth, clientWidth: node.clientWidth };
      });
      const matchingBackgroundRules = [];
      for (const sheet of [...document.styleSheets]) {
        let rules;
        try { rules = [...sheet.cssRules]; } catch { continue; }
        for (const rule of rules) {
          if (rule.selectorText && (hero.matches(rule.selectorText) || document.querySelector("#rokovi").matches(rule.selectorText)) && (rule.style?.background || rule.style?.backgroundImage)) {
            matchingBackgroundRules.push({ source: sheet.href || "inline", selector: rule.selectorText, background: rule.style.background, backgroundImage: rule.style.backgroundImage, important: rule.style.getPropertyPriority("background-image") });
          }
        }
      }
      return {
        columns: style.gridTemplateColumns.split(" ").length,
        cardCount: cards.length,
        heroMilestones: document.querySelectorAll("#pocetak .hero-timeline-list li").length,
        heroBackground: heroStyle.backgroundImage,
        heroMatches: hero.matches("#pocetak .hero-timeline"),
        heroInlineStyle: hero.getAttribute("style"),
        heroBorder: heroStyle.borderColor,
        heroPadding: heroStyle.padding,
        sectionMatches: document.querySelector("#rokovi").matches("#rokovi.dates-section"),
        sectionInlineStyle: document.querySelector("#rokovi").getAttribute("style"),
        matchingBackgroundRules,
        sectionBackground: getComputedStyle(document.querySelector("#rokovi")).backgroundImage,
        stylesheetLoaded: [...document.styleSheets].some(sheet => sheet.href?.includes("race-street-timeline.css")),
        bounds,
        viewport: document.documentElement.clientWidth
      };
    });

    console.log("STREET_ART_DEBUG " + check.name + " " + JSON.stringify(audit));
    assert.equal(audit.stylesheetLoaded, true, check.name + ": street-art stylesheet is loaded");
    assert.equal(audit.columns, check.columns, check.name + ": schedule uses the intended responsive column count");
    assert.equal(audit.cardCount, 4, check.name + ": all four schedule milestones remain present");
    assert.equal(audit.heroMilestones, 3, check.name + ": all three hero milestones remain present");
    assert.ok(audit.heroBackground.includes("28, 39, 41"), check.name + ": hero timeline has the street-art surface");
    assert.ok(audit.sectionBackground.includes("21, 29, 32"), check.name + ": full schedule has the street-art surface");
    for (const rect of audit.bounds) {
      assert.ok(rect.left >= -1 && rect.right <= audit.viewport + 1, check.name + ": timeline stays inside the viewport: " + JSON.stringify(rect));
      assert.ok(rect.scrollWidth <= rect.clientWidth + 2, check.name + ": timeline content does not overflow its container: " + JSON.stringify(rect));
    }

    await page.screenshot({ path: "artifacts/street-art-timeline-" + check.name + ".png", fullPage: false });
    console.log("STREET_ART_TIMELINE " + check.name + " " + JSON.stringify(audit));
    await page.close();
  }
} finally {
  await browser.close();
}
