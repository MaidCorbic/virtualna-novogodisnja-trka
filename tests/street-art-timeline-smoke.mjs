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
    const page = await browser.newPage({
      viewport: { width: check.width, height: check.height },
      deviceScaleFactor: 1
    });
    await page.goto(base, { waitUntil: "domcontentloaded" });
    await page.locator("#rokovi .date-row").first().waitFor({ state: "visible", timeout: 15000 });
    await page.waitForFunction(
      () => [...document.styleSheets].some(sheet => sheet.href?.includes("dates-mural-redesign.css")),
      null,
      { timeout: 10000 }
    );

    const audit = await page.evaluate(() => {
      const rect = element => {
        const box = element.getBoundingClientRect();
        return {
          left: box.left,
          right: box.right,
          top: box.top,
          bottom: box.bottom,
          width: box.width,
          height: box.height,
          scrollWidth: element.scrollWidth,
          clientWidth: element.clientWidth
        };
      };
      const section = document.querySelector("#rokovi");
      const timeline = section.querySelector(".date-timeline");
      const cards = [...section.querySelectorAll(".date-row")];
      const metrics = [...section.querySelectorAll(".dates-minimum")];
      const heading = section.querySelector(".dates-intro h2");
      const copy = section.querySelector(".date-row p");
      const nodes = [section, timeline, ...cards, ...metrics];
      return {
        columns: getComputedStyle(timeline).gridTemplateColumns.split(" ").length,
        display: getComputedStyle(timeline).display,
        flexDirection: getComputedStyle(timeline).flexDirection,
        cardCount: cards.length,
        markerCount: section.querySelectorAll(".date-marker").length,
        metricsCount: metrics.length,
        explainerVisible: !!section.querySelector(".date-explainer"),
        titleFont: getComputedStyle(heading).fontFamily,
        bodyFont: getComputedStyle(copy).fontFamily,
        bodyFontSize: parseFloat(getComputedStyle(copy).fontSize),
        sectionBackground: getComputedStyle(section).backgroundImage,
        sectionBounds: rect(section),
        timelineBounds: rect(timeline),
        cards: cards.map(card => ({
          row: rect(card),
          marker: rect(card.querySelector(".date-marker")),
          content: rect(card.children[1]),
          heading: rect(card.querySelector("h3")),
          copy: rect(card.querySelector("p")),
          overflow: getComputedStyle(card).overflow,
          copyFontSize: parseFloat(getComputedStyle(card.querySelector("p")).fontSize)
        })),
        metricBounds: metrics.map(rect),
        viewport: document.documentElement.clientWidth
      };
    });

    if (check.width > 760) {
      assert.equal(audit.display, "flex", check.name + ": desktop timeline uses the final stacked card layout");
      assert.equal(audit.flexDirection, "column", check.name + ": desktop timeline cards remain in chronological order");
    } else {
      assert.equal(audit.display, "grid", check.name + ": mobile timeline uses the responsive grid layout");
      assert.equal(audit.columns, 1, check.name + ": mobile timeline uses one readable column");
    }
    assert.equal(audit.cardCount, 4, check.name + ": all four date milestones remain present");
    assert.equal(audit.markerCount, 4, check.name + ": all numbered markers remain visible");
    assert.equal(audit.metricsCount, 3, check.name + ": all three key metrics remain visible");
    assert.equal(audit.explainerVisible, true, check.name + ": the deadline reminder remains present");
    assert.match(audit.titleFont, /Bangers/i, check.name + ": headline uses the mural display font");
    assert.match(audit.bodyFont, /Sora/i, check.name + ": date copy uses the site body font");
    assert.ok(audit.bodyFontSize >= 12, check.name + ": date copy is readable");
    assert.ok(
      audit.sectionBackground.includes("7, 26, 41") || audit.sectionBackground.includes("16, 51, 72"),
      check.name + ": dates use the new mural surface"
    );

    for (const node of [audit.sectionBounds, audit.timelineBounds, ...audit.metricBounds]) {
      assert.ok(node.left >= -1 && node.right <= audit.viewport + 1,
        check.name + ": section content stays inside the viewport: " + JSON.stringify(node));
      assert.ok(node.scrollWidth <= node.clientWidth + 2,
        check.name + ": section content has no horizontal overflow: " + JSON.stringify(node));
    }

    for (const card of audit.cards) {
      assert.ok(card.row.left >= -1 && card.row.right <= audit.viewport + 1,
        check.name + ": date card stays inside the viewport: " + JSON.stringify(card.row));
      assert.ok(card.marker.right + 3 <= card.content.left + 1,
        check.name + ": marker does not overlap the text column: " + JSON.stringify(card));
      assert.ok(card.heading.left >= card.row.left + 8 && card.heading.right <= card.row.right - 8,
        check.name + ": date heading stays inside its card: " + JSON.stringify(card));
      assert.ok(card.copy.left >= card.row.left + 8 && card.copy.right <= card.row.right - 8,
        check.name + ": date description stays inside its card: " + JSON.stringify(card));
      assert.ok(card.copyFontSize >= 12,
        check.name + ": date description font stays readable: " + JSON.stringify(card));
      assert.equal(card.overflow, "visible",
        check.name + ": date card does not clip text");
      assert.ok(card.row.scrollWidth <= card.row.clientWidth + 2,
        check.name + ": date card has no horizontal overflow: " + JSON.stringify(card.row));
    }

    await page.screenshot({
      path: "artifacts/dates-mural-" + check.name + ".png",
      fullPage: false
    });
    console.log("DATES_MURAL " + check.name + " " + JSON.stringify(audit));
    await page.close();
  }
} finally {
  await browser.close();
}
