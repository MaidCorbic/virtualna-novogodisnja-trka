import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import assert from "node:assert/strict";

const base = process.env.BASE_URL || "http://127.0.0.1:4173/";
const allRows = Array.from({ length: 11 }, (_, index) => ({
  rank_no: index + 1,
  display_name: "Test participant " + (index + 1),
  total_km: (30 - index).toFixed(2),
  activity_count: 11 - index,
  colour_key: "test-key-" + (index + 1),
  bib_number: index + 1,
  colour_hue: (index * 37) % 360,
  club_name: "Test club",
  total_count: 11,
  is_new: index === 6
}));

const browser = await chromium.launch({ headless: true });
try {
  for (const width of [1440, 390]) {
    const mobile = width <= 760;
    const context = await browser.newContext({
      viewport: { width, height: 900 },
      isMobile: mobile,
      hasTouch: mobile,
      reducedMotion: "reduce"
    });
    const page = await context.newPage();
    const requests = [];
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));

    await page.route("**/rest/v1/rpc/get_public_rankings", async route => {
      const payload = JSON.parse(route.request().postData() || "{}");
      requests.push(payload);
      const offset = Math.max(0, Number(payload.p_offset) || 0);
      const limit = Math.max(1, Number(payload.p_limit) || 6);
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(allRows.slice(offset, offset + limit))
      });
    });
    await page.route("**/rest/v1/rpc/get_public_club_leaderboard", route =>
      route.fulfill({ status: 200, contentType: "application/json", body: "[]" })
    );

    const response = await page.goto(new URL("index.html", base).toString(), {
      waitUntil: "domcontentloaded",
      timeout: 30000
    });
    assert.ok(response && response.ok(), "leaderboard-" + width + ": homepage responds");

    await page.locator("#rezultati").scrollIntoViewIfNeeded();
    await page.waitForFunction(
      () => document.querySelectorAll("#poredak tbody tr.leaderboard-participant-row").length === 10,
      null,
      { timeout: 15000 }
    );
    if (mobile) {
      const cardLayout = await page.locator("#poredak .leaderboard-table-wrap").evaluate(wrap => {
        const table = wrap.querySelector("table");
        const head = table?.querySelector("thead");
        const body = table?.querySelector("tbody");
        const row = body?.querySelector("tr");
        const cells = row ? [...row.querySelectorAll(":scope > td")] : [];
        const rowRect = row?.getBoundingClientRect();
        const wrapRect = wrap.getBoundingClientRect();
        return {
          wrapWidth: wrap.clientWidth,
          wrapScrollWidth: wrap.scrollWidth,
          viewportWidth: document.documentElement.clientWidth,
          pageScrollWidth: document.documentElement.scrollWidth,
          tableDisplay: table ? getComputedStyle(table).display : "",
          headClip: head ? getComputedStyle(head).clipPath : "",
          bodyDisplay: body ? getComputedStyle(body).display : "",
          rowDisplay: row ? getComputedStyle(row).display : "",
          gridAreas: row ? getComputedStyle(row).gridTemplateAreas : "",
          cellCount: cells.length,
          cellRects: cells.map(cell => {
            const rect = cell.getBoundingClientRect();
            return { left: rect.left, right: rect.right, width: rect.width, height: rect.height };
          }),
          rowRect: rowRect ? { left: rowRect.left, right: rowRect.right, width: rowRect.width } : null,
          wrapRect: { left: wrapRect.left, right: wrapRect.right, width: wrapRect.width },
          participantNameAndBib: row?.querySelector(".leaderboard-name-and-bib")
            ? getComputedStyle(row.querySelector(".leaderboard-name-and-bib")).display : "",
          clubHasLabel: Boolean(cells[4]?.dataset.label)
        };
      });
      console.log("LEADERBOARD_MOBILE_LAYOUT", JSON.stringify(cardLayout));
      assert.equal(cardLayout.tableDisplay, "block", "leaderboard-390: mobile table uses participant cards");
      assert.equal(cardLayout.headClip, "inset(50%)", "leaderboard-390: desktop column headings are visually clipped while card labels remain available");
      assert.equal(cardLayout.bodyDisplay, "grid", "leaderboard-390: participant cards are stacked vertically");
      assert.equal(cardLayout.rowDisplay, "grid", "leaderboard-390: each participant is rendered as a grid card");
      assert.equal(cardLayout.cellCount, 5, "leaderboard-390: all five participant fields remain present");
      assert.ok(cardLayout.gridAreas.includes('"rank name name"'), "leaderboard-390: rank and name share the first card row");
      assert.ok(cardLayout.gridAreas.includes('"club club club"'), "leaderboard-390: club occupies a full-width card row");
      assert.equal(cardLayout.clubHasLabel, true, "leaderboard-390: club value has a visible label");
      assert.ok(cardLayout.pageScrollWidth <= cardLayout.viewportWidth + 1, "leaderboard-390: the whole page has no horizontal overflow");
      assert.ok(cardLayout.cellRects.every(rect => rect.left >= cardLayout.rowRect.left - 1 && rect.right <= cardLayout.rowRect.right + 1), "leaderboard-390: no card field extends beyond the card boundaries");
      assert.ok(cardLayout.rowRect.left >= cardLayout.wrapRect.left - 1 && cardLayout.rowRect.right <= cardLayout.wrapRect.right + 1, "leaderboard-390: participant card stays inside its container");
      assert.ok(cardLayout.cellRects.every(rect => rect.width > 0 && rect.height > 0), "leaderboard-390: all five fields have visible dimensions");
      assert.equal(cardLayout.participantNameAndBib, "flex", "leaderboard-390: participant name and download controls wrap cleanly");
      await mkdir("artifacts", { recursive: true });
      await page.locator("#poredak").screenshot({ path: "artifacts/public-leaderboard-mobile-390.png" });
    }
    assert.equal(
      await page.locator("#poredak .leaderboard-new-badge").count(),
      1,
      "leaderboard-" + width + ": the genuinely new participant is marked on the first page"
    );
    assert.equal(
      await page.locator("#poredak tbody tr.leaderboard-participant-row").nth(6).locator(".leaderboard-new-badge").count(),
      1,
      "leaderboard-" + width + ": the NEW badge belongs to the actual recently registered participant"
    );
    assert.equal(
      await page.locator("#poredak .leaderboard-bib-download").count(),
      10,
      "leaderboard-" + width + ": every participant has a downloadable bib icon"
    );
    assert.equal(
      await page.locator("#poredak .leaderboard-diploma-icon").count(),
      10,
      "leaderboard-" + width + ": every participant has a diploma control"
    );
    assert.equal(
      await page.locator("#poredak .leaderboard-diploma-icon.is-available").count(),
      10,
      "leaderboard-" + width + ": users with at least 4 km can download the personalized diploma"
    );

    await page.evaluate(() => {
      window.__certificateNamesDrawn = [];
      window.__certificateNameAreas = [];
      const originalFillText = CanvasRenderingContext2D.prototype.fillText;
      const originalFillRect = CanvasRenderingContext2D.prototype.fillRect;
      CanvasRenderingContext2D.prototype.fillText = function (text, ...args) {
        window.__certificateNamesDrawn.push(String(text));
        return originalFillText.call(this, text, ...args);
      };
      CanvasRenderingContext2D.prototype.fillRect = function (x, y, width, height) {
        window.__certificateNameAreas.push({ x, y, width, height });
        return originalFillRect.call(this, x, y, width, height);
      };
    });
    const diplomaDownloadPromise = page.waitForEvent("download", { timeout: 10000 });
    await page.locator("#poredak .leaderboard-diploma-icon.is-available").first().click();
    const diplomaDownload = await diplomaDownloadPromise;
    assert.equal(
      diplomaDownload.suggestedFilename(),
      "diploma-test-participant-1.png",
      "leaderboard-" + width + ": downloaded diploma keeps the participant's name in the filename"
    );
    assert.ok(
      await page.evaluate(() => window.__certificateNamesDrawn.includes("Test participant 1")),
      "leaderboard-" + width + ": downloaded diploma prints the participant's own displayed full name"
    );
    assert.ok(
      await page.evaluate(() => window.__certificateNameAreas.some(area => area.y === 660 && area.height === 90)),
      "leaderboard-" + width + ": the name overlay stays below the 'dodjeljuje se' subtitle"
    );
    const bibLayout = await page.locator("#poredak .leaderboard-name-and-bib").first().evaluate(group => {
      const name = group.querySelector(".leaderboard-participant-name");
      const button = group.querySelector(".leaderboard-bib-download");
      const groupStyle = getComputedStyle(group);
      const preceding = button.previousElementSibling || name;
      const precedingRect = preceding.getBoundingClientRect();
      const buttonRect = button.getBoundingClientRect();
      return {
        display: groupStyle.display,
        direction: groupStyle.flexDirection,
        gap: parseFloat(groupStyle.columnGap),
        horizontalGap: buttonRect.left - precedingRect.right,
        buttonWidth: buttonRect.width,
        overlaps: buttonRect.left < precedingRect.right - 1
      };
    });
    assert.equal(bibLayout.display, "inline-flex", "leaderboard-" + width + ": name and bib use one aligned inline group");
    assert.equal(bibLayout.direction, "row", "leaderboard-" + width + ": bib stays on the same row as the name");
    assert.ok(bibLayout.horizontalGap >= 0 && bibLayout.horizontalGap <= 12, "leaderboard-" + width + ": bib sits neatly beside the name");
    assert.ok(bibLayout.buttonWidth >= 34, "leaderboard-" + width + ": bib icon keeps a clear touch target");
    assert.equal(bibLayout.overlaps, false, "leaderboard-" + width + ": name and bib do not overlap");

    const button = page.locator("#poredak .leaderboard-expand-more");
    await button.waitFor({ state: "visible", timeout: 5000 });
    assert.match(await button.textContent(), /10/, "leaderboard-" + width + ": load-more button explains the next batch");

    await button.click();
    await page.waitForFunction(
      () => document.querySelectorAll("#poredak tbody tr.leaderboard-participant-row").length === 11,
      null,
      { timeout: 10000 }
    );
    assert.equal(await page.locator("#poredak tbody tr.leaderboard-participant-row").first().locator("td").first().textContent(), "1");
    assert.equal(await page.locator("#poredak tbody tr.leaderboard-participant-row").last().locator("td").first().textContent(), "11");
    assert.equal(
      await page.locator("#poredak .leaderboard-new-badge").count(),
      1,
      "leaderboard-" + width + ": exactly one genuinely recent registration gets the NEW badge"
    );
    assert.equal(
      await page.locator("#poredak tbody tr.leaderboard-participant-row").nth(6).locator(".leaderboard-new-badge").count(),
      1,
      "leaderboard-" + width + ": NEW badge belongs to the new participant, not the whole loaded page"
    );

    await page.waitForFunction(() => document.querySelector("#poredak .leaderboard-expand-more")?.hidden === true);
    assert.equal(await page.locator("#poredak tbody tr").count(), 11, "leaderboard-" + width + ": no empty placeholder row is appended");

    const beforeRefresh = requests.length;
    const refresh = page.waitForResponse(response => response.url().includes("/rest/v1/rpc/get_public_rankings"));
    await page.evaluate(() => window.dispatchEvent(new Event("race-language-change")));
    await refresh;
    assert.ok(requests.length > beforeRefresh, "leaderboard-" + width + ": refresh request runs");
    assert.equal(
      await page.locator("#poredak tbody tr.leaderboard-participant-row").count(),
      11,
      "leaderboard-" + width + ": refresh does not collapse the already loaded list"
    );
    assert.deepEqual(errors, [], "leaderboard-" + width + ": no uncaught browser errors");
    console.log("PASS public leaderboard pagination at " + width + "px");
    await context.close();
  }
} finally {
  await browser.close();
}
