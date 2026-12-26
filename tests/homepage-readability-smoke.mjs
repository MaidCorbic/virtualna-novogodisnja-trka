import { chromium } from "playwright";
import assert from "node:assert/strict";

const base = process.env.BASE_URL || "http://127.0.0.1:4173/";
const browser = await chromium.launch({ headless: true });
const viewports = [
  { name: "desktop", width: 1440, height: 1000 },
  { name: "laptop", width: 1024, height: 900 },
  { name: "tablet", width: 768, height: 900 },
  { name: "mobile", width: 390, height: 844 },
  { name: "small-mobile", width: 320, height: 720 }
];

try {
  for (const viewport of viewports) {
    const page = await browser.newPage({ viewport: { width: viewport.width, height: viewport.height } });
    await page.goto(base, { waitUntil: "domcontentloaded" });
    await page.locator("#rokovi .date-row").first().waitFor({ state: "visible" });
    await page.locator("#pocetak .hero-timeline-list li").first().waitFor({ state: "visible" });
    await page.waitForFunction(() => [...document.styleSheets].some(s => s.href?.includes("dates-mural-redesign.css")), null, { timeout: 10000 });

    const audit = await page.evaluate(() => {
      const rect = el => { const r = el.getBoundingClientRect(); return { left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height }; };
      const hero = document.querySelector("#pocetak .hero-timeline");
      const heroRows = [...hero.querySelectorAll(".hero-timeline-list li")].map(li => ({
        row: rect(li), date: rect(li.querySelector(".hero-timeline-date")), copy: rect(li.querySelector("p")),
        dateFont: parseFloat(getComputedStyle(li.querySelector(".hero-timeline-day")).fontSize),
        copyFont: parseFloat(getComputedStyle(li.querySelector("p")).fontSize)
      }));
      const dateRows = [...document.querySelectorAll("#rokovi .date-row")].map(li => ({
        row: rect(li), marker: rect(li.querySelector(".date-marker")), content: rect(li.children[1]), heading: rect(li.querySelector("h3")), copy: rect(li.querySelector("p")),
        overflow: getComputedStyle(li).overflow, copyFont: parseFloat(getComputedStyle(li.querySelector("p")).fontSize),
        scrollHeight: li.scrollHeight, clientHeight: li.clientHeight
      }));
      const leaderboard = document.querySelector("#poredak");
      const kicker = leaderboard.querySelector(".leaderboard-heading .section-kicker");
      const experience = document.querySelector("#ny27-experience");
      const experienceBackground = getComputedStyle(experience).backgroundColor;
      const experienceGrid = getComputedStyle(experience, "::before").backgroundImage;
      return {
        heroRows, dateRows,
        introPresent: !!document.querySelector("#dostava-aktivnosti .activity-submit-intro-line"),
        experienceBackground, experienceGrid,
        
        rankingWordBreak: getComputedStyle(kicker).wordBreak,
        rankingOverflowWrap: getComputedStyle(kicker).overflowWrap,
        rankingKickerWhiteSpace: getComputedStyle(kicker).whiteSpace,
        viewport: document.documentElement.clientWidth
      };
    });

    assert.equal(audit.introPresent, false, viewport.name + ": redundant post-registration paragraph is removed");
    assert.equal(audit.experienceBackground, "rgb(8, 10, 11)", viewport.name + ": 2027 greeting experience uses the intended dark canvas");
    assert.match(audit.experienceGrid, /linear-gradient/, viewport.name + ": greeting canvas retains its subtle grid texture");
    assert.equal(audit.heroRows.length, 3, viewport.name + ": all three calendar cards remain visible");
    assert.equal(audit.dateRows.length, 4, viewport.name + ": all four date cards remain visible");

    for (const row of audit.heroRows) {
      assert.ok(row.row.left >= -1 && row.row.right <= audit.viewport + 1, viewport.name + ": calendar card stays in viewport");
      assert.ok(row.copy.right <= row.row.right - 8, viewport.name + ": calendar copy stays inside its card");
      assert.ok(row.date.right <= row.row.right - 8, viewport.name + ": calendar date stays inside its card");
      if (viewport.width <= 760) {
        assert.ok(row.date.bottom + 5 <= row.copy.top + 1, viewport.name + ": date is clearly above the description");
      } else {
        assert.ok(row.date.right + 8 <= row.copy.left + 1, viewport.name + ": date and description do not overlap");
      }
      assert.ok(row.dateFont >= 15, viewport.name + ": calendar date is readable");
      assert.ok(row.copyFont >= 13, viewport.name + ": calendar description is readable");
    }

    for (const row of audit.dateRows) {
      assert.ok(row.row.left >= -1 && row.row.right <= audit.viewport + 1, viewport.name + ": date card stays in viewport");
      assert.ok(row.content.width > 100, viewport.name + ": date content has a full-width text column");
      assert.ok(row.marker.right + 5 <= row.content.left + 1, viewport.name + ": date marker and text column do not overlap");
      assert.ok(row.content.right <= row.row.right - 8, viewport.name + ": date content stays inside card");
      assert.ok(row.heading.left >= row.row.left + 8 && row.heading.right <= row.row.right - 8, viewport.name + ": date heading stays inside card");
      assert.ok(row.copy.left >= row.row.left + 8 && row.copy.right <= row.row.right - 8, viewport.name + ": date copy stays inside card");
      assert.equal(row.overflow, "visible", viewport.name + ": date card does not clip text");
      assert.ok(row.copyFont >= 11.5, viewport.name + ": date description font is readable");
    }

    if (viewport.width > 900) {
      assert.equal(audit.rankingWordBreak, "normal", viewport.name + ": public ranking does not break words character by character");
      assert.equal(audit.rankingOverflowWrap, "normal", viewport.name + ": public ranking avoids forced character wrapping");
      assert.equal(audit.rankingKickerWhiteSpace, "nowrap", viewport.name + ": public ranking kicker stays on one line");
    }

    console.log("HOMEPAGE_READABILITY " + viewport.name + " " + JSON.stringify(audit));
    await page.close();
  }
} finally {
  await browser.close();
}
