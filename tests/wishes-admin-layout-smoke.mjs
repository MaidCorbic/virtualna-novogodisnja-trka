import { chromium } from "playwright";
import assert from "node:assert/strict";

const base = process.env.BASE_URL || "http://127.0.0.1:4173/";
const browser = await chromium.launch({ headless: true });

try {
  for (const width of [1440, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, isMobile: width <= 760, hasTouch: width <= 760 });
    await page.goto(new URL("admin.html", base).toString(), { waitUntil: "domcontentloaded", timeout: 30000 });
    await page.waitForFunction(() => [...document.styleSheets].some(sheet => sheet.href?.includes("wishes-admin.css")));
    const result = await page.evaluate(() => {
      const previous = document.querySelector("#admin-new-year-wishes");
      const panel = document.createElement("section");
      panel.id = "admin-new-year-wishes";
      panel.className = "panel data-panel wishes-admin-panel";
      panel.innerHTML = '<div class="table-wrap"><table><thead><tr><th>Odabir</th><th>Učesnik</th><th>Želja</th><th>Status</th><th>Radnje</th></tr></thead><tbody id="admin-wishes-body"><tr><td></td><td><strong>Gost</strong></td><td class="wish-admin-copy">Test želja</td><td class="wish-admin-status">Na čekanju</td><td class="row-actions"><button class="button">Objavi</button><button class="button">Obriši</button></td></tr></tbody></table></div>';
      previous.replaceWith(panel);
      const wrapper = panel.querySelector(".table-wrap");
      const table = panel.querySelector("table");
      const body = panel.querySelector("#admin-wishes-body");
      const actions = body.querySelector(".row-actions");
      const rect = wrapper.getBoundingClientRect();
      return {
        actionsDisplay: getComputedStyle(actions).display,
        tableMinWidth: parseFloat(getComputedStyle(table).minWidth),
        wrapperWidth: rect.width,
        wrapperClientWidth: wrapper.clientWidth,
        wrapperScrollWidth: wrapper.scrollWidth,
        pageWidth: document.documentElement.scrollWidth
      };
    });
    assert.equal(result.actionsDisplay, "table-cell", width + "px: action column remains a table cell");
    assert.ok(result.tableMinWidth >= 980, width + "px: table keeps readable column widths");
    assert.ok(result.wrapperWidth <= width + 1, width + "px: admin table wrapper fits viewport");
    if (width <= 760) assert.ok(result.wrapperScrollWidth > result.wrapperClientWidth, "mobile: table scrolls inside its own wrapper");
    assert.ok(result.pageWidth <= width + 2, width + "px: admin page has no horizontal overflow");
    await page.close();
    console.log("PASS wishes admin table layout at " + width + "px");
  }
} finally {
  await browser.close();
}
