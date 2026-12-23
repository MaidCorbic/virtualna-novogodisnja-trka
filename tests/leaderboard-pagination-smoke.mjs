import { chromium } from "playwright";
import { mkdir, readFile } from "node:fs/promises";
import assert from "node:assert/strict";

const base = process.env.BASE_URL || "http://127.0.0.1:4173/";
const leaderboardCss = await readFile(new URL("../public-leaderboard-winter-edition.css", import.meta.url), "utf8");
assert.match(leaderboardCss, /white-space: nowrap !important;/,
  "public leaderboard CSS must explicitly keep participant names on one line");
const allRows = Array.from({ length: 11 }, (_, index) => ({
  rank_no: index + 1,
  display_name: "Test participant " + (index + 1),
  total_km: (30 - index).toFixed(2),
  activity_count: 11 - index,
  average_pace_seconds_per_km: index === 0 ? 325 : null,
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
    page.on("pageerror", error => errors.push(error.stack || error.message));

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

    // The organizer changelog is tested independently; keep it dismissed here so it cannot cover leaderboard downloads.
    await page.addInitScript(() => localStorage.setItem("vnt27-whats-new-seen-v1", "1"));
    const response = await page.goto(new URL("index.html", base).toString(), {
      waitUntil: "domcontentloaded",
      timeout: 30000
    });
    assert.ok(response && response.ok(), "leaderboard-" + width + ": homepage responds");
    // The leaderboard stylesheet is intentionally non-render-blocking. Wait until
    // its expected header style is actually applied before measuring the layout.
    await page.waitForFunction(() => {
      const header = document.querySelector("#poredak .leaderboard-table thead th");
      return header && getComputedStyle(header).backgroundColor === "rgb(23, 59, 89)";
    }, null, { timeout: 10000 });
    // Wait for the remaining deferred page styles too; the date-card style is
    // loaded independently from the leaderboard stylesheet.
    await page.waitForLoadState("load", { timeout: 30000 });
    await page.waitForFunction(() => {
      const date = document.querySelector("#rokovi .date-registration h3");
      return date && getComputedStyle(date).color === "rgb(255, 255, 255)";
    }, null, { timeout: 15000 });
    const openingDateStyle = await page.locator("#rokovi .date-registration").evaluate(card => {
      const label = card.querySelector(".date-type");
      const date = card.querySelector("h3");
      const description = card.querySelector("p");
      return {
        background: getComputedStyle(card).backgroundImage,
        labelColor: getComputedStyle(label).color,
        labelWeight: Number(getComputedStyle(label).fontWeight),
        dateColor: getComputedStyle(date).color,
        dateWeight: Number(getComputedStyle(date).fontWeight),
        descriptionColor: getComputedStyle(description).color
      };
    });
    assert.equal(openingDateStyle.labelColor, "rgb(255, 255, 255)",
      "leaderboard-" + width + ": registration opening label is white");
    assert.ok(openingDateStyle.labelWeight >= 800,
      "leaderboard-" + width + ": registration opening label is bold");
    assert.equal(openingDateStyle.dateColor, "rgb(255, 255, 255)",
      "leaderboard-" + width + ": registration opening date is white");
    assert.ok(openingDateStyle.dateWeight >= 800,
      "leaderboard-" + width + ": registration opening date is bold");
    assert.notEqual(openingDateStyle.descriptionColor, "rgb(0, 0, 0)",
      "leaderboard-" + width + ": registration opening description remains readable on the dark card");

    await page.locator("#rezultati").scrollIntoViewIfNeeded();
    await page.waitForFunction(
      () => document.querySelectorAll("#poredak tbody tr.leaderboard-participant-row").length === 10,
      null,
      { timeout: 15000 }
    );
    const periodSelect = page.locator(".leaderboard-filter-period select");
    assert.equal(await periodSelect.count(), 1, "leaderboard-" + width + ": server-backed period filter is rendered");
    const sevenDayResponse = page.waitForResponse(response =>
      response.url().includes("/rest/v1/rpc/get_public_rankings") &&
      JSON.parse(response.request().postData() || "{}").p_period === "7d"
    );
    await periodSelect.selectOption("7d");
    await sevenDayResponse;
    assert.ok(requests.some(request => request.p_period === "7d"),
      "leaderboard-" + width + ": seven-day period is sent to the database RPC");
    const thirtyDayResponse = page.waitForResponse(response =>
      response.url().includes("/rest/v1/rpc/get_public_rankings") &&
      JSON.parse(response.request().postData() || "{}").p_period === "30d"
    );
    await periodSelect.selectOption("30d");
    await thirtyDayResponse;
    assert.ok(requests.some(request => request.p_period === "30d"),
      "leaderboard-" + width + ": thirty-day period is sent to the database RPC");
    const allTimeResponse = page.waitForResponse(response =>
      response.url().includes("/rest/v1/rpc/get_public_rankings") &&
      JSON.parse(response.request().postData() || "{}").p_period === "all"
    );
    await periodSelect.selectOption("all");
    await allTimeResponse;
    assert.ok(requests.some(request => request.p_period === "all"),
      "leaderboard-" + width + ": all-event period is sent to the database RPC");

    const minKmSelect = page.locator(".leaderboard-filter-km select");
    const fullFilteredResponse = page.waitForResponse(response => {
      if (!response.url().includes("/rest/v1/rpc/get_public_rankings")) return false;
      const payload = JSON.parse(response.request().postData() || "{}");
      return payload.p_offset === 0 && payload.p_limit === 50;
    });
    await minKmSelect.selectOption("25");
    await fullFilteredResponse;
    await page.waitForFunction(() => document.querySelectorAll("#poredak tbody tr.leaderboard-participant-row").length === 11, null, { timeout: 10000 });
    assert.equal(await page.locator("#poredak tbody tr.leaderboard-participant-row:visible").count(), 6,
      "leaderboard-" + width + ": minimum-kilometre filter includes participants beyond the first ten");
    assert.ok(requests.some(request => request.p_limit === 50 && request.p_offset === 0),
      "leaderboard-" + width + ": local filters fetch the complete ranking before filtering");
    const filterPanel = await page.locator("#poredak .leaderboard-smart-filters").evaluate(panel => {
      const rect = panel.getBoundingClientRect();
      const search = panel.querySelector('input[type="search"]');
      const km = panel.querySelector(".leaderboard-filter-km");
      return {
        width: rect.width,
        left: rect.left,
        right: rect.right,
        pageWidth: document.documentElement.clientWidth,
        pageScrollWidth: document.documentElement.scrollWidth,
        searchWidth: search.getBoundingClientRect().width,
        kmWidth: km.getBoundingClientRect().width,
        background: getComputedStyle(panel).backgroundImage,
        hiddenRows: [...document.querySelectorAll("#poredak tbody tr.leaderboard-participant-row")].filter(row => row.hidden || getComputedStyle(row).display === "none").length
      };
    });
    assert.equal(filterPanel.hiddenRows, 5,
      "leaderboard-" + width + ": filtered row visibility survives the post-load visibility refresh");
    assert.ok(filterPanel.searchWidth > 0 && filterPanel.kmWidth > 0,
      "leaderboard-" + width + ": search and numeric filters have visible controls");
    assert.ok(filterPanel.left >= -1 && filterPanel.right <= filterPanel.pageWidth + 1,
      "leaderboard-" + width + ": filter panel stays within the viewport");
    assert.ok(filterPanel.pageScrollWidth <= filterPanel.pageWidth + 1,
      "leaderboard-" + width + ": filter panel does not create horizontal page overflow");

    const restoredFirstPage = page.waitForResponse(response => {
      if (!response.url().includes("/rest/v1/rpc/get_public_rankings")) return false;
      const payload = JSON.parse(response.request().postData() || "{}");
      return payload.p_offset === 0 && payload.p_limit === 11;
    });
    await minKmSelect.selectOption("0");
    await restoredFirstPage;
    await page.waitForFunction(() => document.querySelectorAll("#poredak tbody tr.leaderboard-participant-row").length === 10, null, { timeout: 10000 });

    const activitySortResponse = page.waitForResponse(response => {
      if (!response.url().includes("/rest/v1/rpc/get_public_rankings")) return false;
      return JSON.parse(response.request().postData() || "{}").p_sort_by === "activities";
    });
    await page.locator('[data-leaderboard-sort="activities"]').click();
    await activitySortResponse;
    assert.equal(await page.locator('[data-leaderboard-sort="activities"]').getAttribute("aria-pressed"), "true",
      "leaderboard-" + width + ": activity ranking button becomes the selected mode");
    const kmSortResponse = page.waitForResponse(response => {
      if (!response.url().includes("/rest/v1/rpc/get_public_rankings")) return false;
      return JSON.parse(response.request().postData() || "{}").p_sort_by === "km";
    });
    await page.locator('[data-leaderboard-sort="km"]').click();
    await kmSortResponse;

    await page.waitForFunction(
      () => document.querySelectorAll("#poredak tbody tr.leaderboard-participant-row").length === 10,
      null,
      { timeout: 10000 }
    );
    const leaderboardVisual = await page.locator("#poredak").evaluate(section => {
      const header = section.querySelector(".leaderboard-table thead th");
      const name = section.querySelector(".leaderboard-table tbody tr.leaderboard-participant-row td:nth-child(2) .leaderboard-participant-name");
      const root = document.documentElement;
      return {
        headerBackground: header ? getComputedStyle(header).backgroundColor : "",
        headerColor: header ? getComputedStyle(header).color : "",
        nameColor: name ? getComputedStyle(name).color : "",
        nameWeight: name ? getComputedStyle(name).fontWeight : "",
        nameText: name ? name.textContent.trim() : "",
        nameTextOverflow: name ? getComputedStyle(name).textOverflow : "",
        lightPalette: root.dataset.palette === "light" || root.dataset.theme === "light"
      };
    });
    assert.equal(leaderboardVisual.headerBackground, "rgb(23, 59, 89)",
      "leaderboard-" + width + ": column header row uses the dark-blue band");
    assert.equal(leaderboardVisual.headerColor, "rgb(242, 198, 109)",
      "leaderboard-" + width + ": header labels use readable ochre text");
    assert.equal(leaderboardVisual.nameColor,
      leaderboardVisual.lightPalette ? "rgb(135, 87, 13)" : "rgb(242, 198, 109)",
      "leaderboard-" + width + ": participant names use high-contrast ochre text in the active palette");
    assert.equal(leaderboardVisual.nameWeight, "900",
      "leaderboard-" + width + ": participant names remain strongly emphasized");

    if (!mobile) {
      const desktopLayout = await page.locator("#poredak .leaderboard-table-wrap").evaluate(wrap => {
        const table = wrap.querySelector("table");
        const headers = [...(table?.querySelectorAll("thead th") || [])];
        const firstRow = table?.querySelector("tbody tr.leaderboard-participant-row");
        const cells = firstRow ? [...firstRow.querySelectorAll(":scope > td")] : [];
        const visible = node => {
          const rect = node.getBoundingClientRect();
          const style = getComputedStyle(node);
          return { width: rect.width, height: rect.height, display: style.display, visibility: style.visibility };
        };
        const wrapRect = wrap.getBoundingClientRect();
        return {
          viewportWidth: document.documentElement.clientWidth,
          pageScrollWidth: document.documentElement.scrollWidth,
          wrapWidth: wrap.clientWidth,
          wrapScrollWidth: wrap.scrollWidth,
          wrapRect: { left: wrapRect.left, right: wrapRect.right, width: wrapRect.width },
          table: table ? visible(table) : null,
          headerCount: headers.length,
          headers: headers.map(node => ({ text: node.textContent.trim(), ...visible(node) })),
          cellCount: cells.length,
          cells: cells.map(node => ({ text: node.textContent.trim(), ...visible(node) }))
        };
      });
      console.log("LEADERBOARD_DESKTOP_LAYOUT", JSON.stringify(desktopLayout));
      assert.equal(desktopLayout.headerCount, 6, "leaderboard-1440: desktop displays all six column headers");
      assert.equal(desktopLayout.cellCount, 6, "leaderboard-1440: desktop rows contain all six participant fields");
      assert.ok(desktopLayout.wrapWidth >= 900, "leaderboard-1440: leaderboard uses the available desktop content width");
      assert.ok(desktopLayout.table.width >= desktopLayout.wrapWidth - 2, "leaderboard-1440: table fills the desktop leaderboard viewport");
      assert.ok(desktopLayout.wrapScrollWidth <= desktopLayout.wrapWidth + 1, "leaderboard-1440: all six columns fit inside the desktop table viewport");
      assert.ok(desktopLayout.pageScrollWidth <= desktopLayout.viewportWidth + 1, "leaderboard-1440: page has no horizontal overflow");
      assert.ok(desktopLayout.headers.every(header => header.display !== "none" && header.visibility !== "hidden" && header.width > 0 && header.height > 0),
        "leaderboard-1440: every column header is visible");
      assert.ok(desktopLayout.cells.every(cell => cell.display !== "none" && cell.visibility !== "hidden" && cell.width > 0 && cell.height > 0),
        "leaderboard-1440: every participant field is visible");
      const participantNameLayout = await page.locator("#poredak .leaderboard-name-and-bib").first().evaluate(group => {
        const name = group.querySelector(".leaderboard-participant-name");
        const cell = group.closest("td");
        return {
          groupWidth: group.getBoundingClientRect().width,
          cellWidth: cell.getBoundingClientRect().width,
          flexWrap: getComputedStyle(group).flexWrap,
          nameWidth: name.getBoundingClientRect().width,
          nameScrollWidth: name.scrollWidth,
          nameTextOverflow: getComputedStyle(name).textOverflow,
            nameText: name.textContent.trim()
        };
      });
      assert.ok(participantNameLayout.cellWidth >= 285,
        "leaderboard-1440: participant column has enough room for names and controls");
      assert.equal(participantNameLayout.flexWrap, "wrap",
        "leaderboard-1440: participant controls can wrap below the full name");
      assert.ok(participantNameLayout.nameWidth > 0 &&
        participantNameLayout.nameScrollWidth <= participantNameLayout.nameWidth + 1,
        "leaderboard-1440: participant name is fully visible without clipping");
      assert.notEqual(participantNameLayout.nameTextOverflow, "ellipsis",
        "leaderboard-1440: participant name is not shortened with an ellipsis");
      await mkdir("artifacts", { recursive: true });
      await page.locator("#poredak").screenshot({ path: "artifacts/public-leaderboard-desktop-1440.png" });
    }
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
      assert.equal(cardLayout.tableDisplay, "table", "leaderboard-390: mobile retains the accessible data table");
      assert.equal(cardLayout.bodyDisplay, "table-row-group", "leaderboard-390: participant rows retain table semantics");
      assert.equal(cardLayout.rowDisplay, "table-row", "leaderboard-390: each participant remains a table row");
      assert.equal(cardLayout.cellCount, 6, "leaderboard-390: all six participant fields remain present");
      assert.ok(cardLayout.wrapScrollWidth > cardLayout.wrapWidth, "leaderboard-390: the full table remains horizontally scrollable on mobile");
      assert.ok(cardLayout.rowRect.right > cardLayout.wrapRect.right, "leaderboard-390: the row extends inside the scrollable viewport rather than shrinking into unreadable columns");
      assert.equal(await page.locator("#poredak tbody tr.leaderboard-participant-row").first().locator(".leaderboard-pace").textContent(), "5:25", "leaderboard-390: pace is formatted as minutes:seconds per kilometre");
      assert.equal(await page.locator("#poredak tbody tr.leaderboard-participant-row").first().locator(".leaderboard-bib-number").textContent(), "BR. 001", "leaderboard-390: participant start number remains visible");
      assert.ok(cardLayout.wrapRect.left >= -1 && cardLayout.wrapRect.right <= cardLayout.viewportWidth + 1, "leaderboard-390: the scroll viewport stays inside the phone screen");
      assert.ok(cardLayout.pageScrollWidth <= cardLayout.viewportWidth + 1, "leaderboard-390: horizontal table scrolling does not overflow the page");
      assert.ok(cardLayout.cellRects.filter((rect, index) => ![2, 4].includes(index)).every(rect => rect.width > 0 && rect.height > 0), "leaderboard-390: position, participant, kilometres and pace have visible dimensions");
      assert.equal(cardLayout.participantNameAndBib, "inline-flex", "leaderboard-390: participant name and download controls remain aligned");
      await mkdir("artifacts", { recursive: true });
      await page.locator("#poredak").screenshot({ path: "artifacts/public-leaderboard-mobile-390.png" });
    }
    assert.equal(
      await page.locator("#poredak tbody tr.leaderboard-participant-row").first().locator(".leaderboard-pace").textContent(),
      "5:25",
      "leaderboard-" + width + ": pace is displayed when approved running duration is available"
    );
    assert.equal(
      await page.locator("#poredak tbody tr.leaderboard-participant-row").nth(1).locator(".leaderboard-pace").textContent(),
      "—",
      "leaderboard-" + width + ": pace stays unavailable when no running duration exists"
    );
    assert.equal(
      await page.locator("#poredak tbody tr.leaderboard-participant-row").nth(2).locator(".leaderboard-pace").textContent(),
      "—",
      "leaderboard-" + width + ": missing/zero pace never renders as 0:00"
    );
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
      await page.locator("#poredak tbody tr.leaderboard-participant-row").nth(6).locator(".leaderboard-finisher-badge").count(),
      1,
      "leaderboard-" + width + ": a recent finisher keeps both the NEW and FINISHER badges"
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
    assert.equal(
      await page.locator("#poredak .leaderboard-bib-download:not(:disabled)").count(),
      10,
      "leaderboard-" + width + ": every approved participant can download any listed start number"
    );
    assert.equal(
      await page.locator("#poredak .leaderboard-diploma-icon:not(:disabled)").count(),
      10,
      "leaderboard-" + width + ": eligible finisher diploma controls are enabled"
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
