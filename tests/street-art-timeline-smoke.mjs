import { chromium } from "playwright";
import assert from "node:assert/strict";

const base = process.env.BASE_URL || "http://127.0.0.1:4173/";
const browser = await chromium.launch({ headless: true });
const checks = [
  { name: "desktop", width: 1440, height: 1000, columns: 2 },
  { name: "tablet", width: 820, height: 1000, columns: 2 },
  { name: "mobile-wide", width: 430, height: 844, columns: 1 },
  { name: "mobile", width: 390, height: 844, columns: 1 },
  { name: "mobile-compact", width: 375, height: 812, columns: 1 },
  { name: "small-mobile", width: 320, height: 720, columns: 1 }
];

try {
  for (const check of checks) {
    const page = await browser.newPage({ viewport: { width: check.width, height: check.height }, deviceScaleFactor: 1 });
    await page.goto(base, { waitUntil: "domcontentloaded" });
    await page.locator("#rokovi .date-row").first().waitFor({ state: "visible", timeout: 15000 });
    await page.locator("#pocetak .hero-timeline-list li").first().waitFor({ state: "visible" });
    await page.waitForFunction(() => [...document.styleSheets].some(sheet => sheet.href?.includes("dates-mural-redesign.css")), null, { timeout: 10000 });

    const audit = await page.evaluate(() => {
      const timeline = document.querySelector("#rokovi .date-timeline");
      const cards = [...document.querySelectorAll("#rokovi .date-row")];
      const hero = document.querySelector("#pocetak .hero-timeline");
      const style = getComputedStyle(timeline);
      const heroStyle = getComputedStyle(hero);
      const heroRows = [...hero.querySelectorAll(".hero-timeline-list li")].map(row => {
        const date = row.querySelector(".hero-timeline-date").getBoundingClientRect();
        const copy = row.querySelector("p").getBoundingClientRect();
        const box = row.getBoundingClientRect();
        return { dateRight: date.right, dateBottom: date.bottom, copyLeft: copy.left, copyTop: copy.top, copyRight: copy.right, rowLeft: box.left, rowRight: box.right };
      });
      const bounds = [timeline, ...cards, hero].map(node => {
        const rect = node.getBoundingClientRect();
        return { left: rect.left, right: rect.right, width: rect.width, scrollWidth: node.scrollWidth, clientWidth: node.clientWidth };
      });
      return {
        columns: style.gridTemplateColumns.split(" ").length,
        cardCount: cards.length,
        heroMilestones: document.querySelectorAll("#pocetak .hero-timeline-list li").length,
        heroRows,
        heroHeading: (() => { const r = hero.querySelector(".hero-timeline-heading").getBoundingClientRect(); return { left: r.left, right: r.right, width: r.width }; })(),
        heroBackground: heroStyle.backgroundImage,
        datesTitleFont: getComputedStyle(document.querySelector("#rokovi .dates-intro h2")).fontFamily,
        datesBodyFont: getComputedStyle(document.querySelector("#rokovi .date-row p")).fontFamily,
        metricsCount: document.querySelectorAll("#rokovi .dates-minimum").length,
        sectionBackground: getComputedStyle(document.querySelector("#rokovi")).backgroundImage,
        stylesheetLoaded: [...document.styleSheets].some(sheet => sheet.href?.includes("dates-mural-redesign.css")),
        bounds,
        viewport: document.documentElement.clientWidth
      };
    });

    assert.equal(audit.stylesheetLoaded, true, check.name + ": dates mural stylesheet is loaded");
    assert.equal(audit.columns, check.columns, check.name + ": schedule uses the intended responsive column count");
    assert.equal(audit.cardCount, 4, check.name + ": all four schedule milestones remain present");
    assert.equal(audit.heroMilestones, 3, check.name + ": all three hero milestones remain present");
    assert.ok(audit.heroBackground.includes("15, 22, 43") || audit.heroBackground.includes("12, 48, 58"), check.name + ": hero timeline retains the current mural surface");
    assert.ok(audit.heroHeading.left >= -1 && audit.heroHeading.right <= check.width + 1, check.name + ": timeline heading stays inside its panel");
    for (const row of audit.heroRows) {
      if (check.width <= 640) {
        assert.ok(row.dateBottom + 6 <= row.copyTop + 1, check.name + ": date sits clearly above its milestone text: " + JSON.stringify(row));
        assert.ok(row.copyLeft >= row.rowLeft + 10, check.name + ": milestone text has card-side breathing room: " + JSON.stringify(row));
      } else {
        assert.ok(row.dateRight + 4 <= row.copyLeft + 1, check.name + ": date and milestone text never overlap: " + JSON.stringify(row));
      }
      assert.ok(row.copyRight <= row.rowRight + 1, check.name + ": milestone text stays inside its card: " + JSON.stringify(row));
    }
    assert.ok(audit.sectionBackground.includes("7, 26, 41") || audit.sectionBackground.includes("16, 51, 72"), check.name + ": full schedule has the new mural surface");
    assert.equal(audit.metricsCount, 3, check.name + ": all three key date metrics remain visible");
    assert.match(audit.datesTitleFont, /Bangers/i, check.name + ": date headline uses the mural display font");
    assert.match(audit.datesBodyFont, /Sora/i, check.name + ": date copy uses the site body font");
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
