import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const base = process.env.BASE_URL || "http://127.0.0.1:4173/";
const supabaseRpc = "https://cuuroeapokapqdxclxku.supabase.co/rest/v1/rpc/get_public_new_year_wishes";
const sampleWishes = [{
  id: "f5a7d4d2-8c3e-4c9a-9b9d-4a2a6c8f2027",
  bib_number: 2027,
  wish_text: ("Ove godine želim više zdravlja, dobrih koraka i lijepih trenutaka. ").repeat(10).slice(0, 500),
  created_at: "2026-12-20T12:00:00.000Z",
  heart_count: 2,
  clap_count: 1,
  star_count: 0,
  reaction_people: { heart: ["Učesnik #2031", "Amina K."], clap: ["Učesnik #2032"], star: [] }
}, {
  id: "a1b2c3d4-8c3e-4c9a-9b9d-4a2a6c8f2028",
  bib_number: 2028,
  wish_text: "=HYPERLINK(\"https://example.invalid\",\"formula test\")",
  created_at: "2026-12-19T12:00:00.000Z",
  heart_count: 0,
  clap_count: 0,
  star_count: 0
}, {
  id: "b2c3d4e5-8c3e-4c9a-9b9d-4a2a6c8f2029",
  bib_number: 2029,
  wish_text: "Želim da moja porodica i prijatelji budu sretni.",
  created_at: "2026-12-17T12:00:00.000Z",
  heart_count: 0,
  clap_count: 0,
  star_count: 0
}, {
  id: "c3d4e5f6-8c3e-4c9a-9b9d-4a2a6c8f2030",
  bib_number: 2030,
  wish_text: "Želim uspjeh na poslu, ostvarenje ciljeva i napredak.",
  created_at: "2026-12-18T12:00:00.000Z",
  heart_count: 0,
  clap_count: 0,
  star_count: 0
}, {
  id: "d4e5f6a7-8c3e-4c9a-9b9d-4a2a6c8f2031",
  bib_number: 2031,
  wish_text: "Želim mnogo putovanja, mora i novih avantura.",
  created_at: "2026-12-16T12:00:00.000Z",
  heart_count: 0,
  clap_count: 0,
  star_count: 0
}];
const browser = await chromium.launch({ headless: true });
const errors = [];
let publicWishCalls = 0;
let currentReaction = "heart";
const reactionCalls = [];

try {
  for (const width of [1440, 390, 320]) {
    currentReaction = "heart";
    reactionCalls.length = 0;
    const context = await browser.newContext({
      viewport: { width, height: 900 },
      isMobile: width <= 760,
      hasTouch: width <= 760,
      acceptDownloads: true,
      reducedMotion: "reduce"
    });
    const page = await context.newPage();
    await page.clock.install({ time: new Date("2026-12-22T12:00:00.000Z") });
    page.on("pageerror", error => errors.push(width + "px: " + error.message));
    await page.addInitScript(() => {
      const testParticipantSession = { code: "VNT-2027-0001", token: "a".repeat(40) };
      window.raceParticipantChatSession = testParticipantSession;
      sessionStorage.setItem("vnt27-participant-session", JSON.stringify(testParticipantSession));
      window.__wishExportBlobs = [];
      window.__wishExportLinks = [];
      const createObjectURL = URL.createObjectURL.bind(URL);
      URL.createObjectURL = blob => {
        window.__wishExportBlobs.push(blob);
        return createObjectURL(blob);
      };
      const anchorClick = HTMLAnchorElement.prototype.click;
      HTMLAnchorElement.prototype.click = function () {
        if (this.download) window.__wishExportLinks.push(this.download);
        return anchorClick.call(this);
      };
    });
    await page.route(/\/rest\/v1\/rpc\/(get_public_new_year_wishes|react_to_new_year_wish|get_my_new_year_wish_reactions|get_my_new_year_wish_status)$/, async route => {
      const headers = {
        "access-control-allow-origin": "*",
        "access-control-allow-methods": "POST, OPTIONS",
        "access-control-allow-headers": route.request().headers()["access-control-request-headers"] || "*",
        "content-type": "application/json"
      };
      if (route.request().method() === "OPTIONS") {
        await route.fulfill({ status: 204, headers });
        return;
      }
      const rpc = new URL(route.request().url()).pathname.split("/").at(-1);
      if (rpc === "get_my_new_year_wish_reactions") {
        await route.fulfill({ status: 200, headers, body: JSON.stringify(currentReaction ? [{ wish_id: sampleWishes[0].id, reaction: currentReaction }] : []) });
        return;
      }
      if (rpc === "get_my_new_year_wish_status") {
        await route.fulfill({ status: 200, headers, body: JSON.stringify({ submitted: false }) });
        return;
      }
      if (rpc === "react_to_new_year_wish") {
        const request = route.request().postDataJSON();
        reactionCalls.push(request);
        const wasActive = currentReaction === request.p_reaction;
        currentReaction = wasActive ? null : request.p_reaction;
        await route.fulfill({ status: 200, headers, body: JSON.stringify({ success: true, active: !wasActive, reaction: request.p_reaction }) });
        return;
      }
      publicWishCalls += 1;
      await route.fulfill({
        status: 200,
        headers,
        body: JSON.stringify({ total: sampleWishes.length, wishes: sampleWishes })
      });
    });

    const response = await page.goto(new URL("index.html", base).toString(), {
      waitUntil: "domcontentloaded",
      timeout: 30000
    });
    assert.ok(response?.ok(), width + "px: homepage loads");
    await page.locator("#wishes-launcher").click();
    const card = page.locator(".wish-card").first();
    await card.waitFor({ state: "visible", timeout: 20000 });
    await page.waitForFunction(() => document.querySelector('.wishes-filter option[value="mine"]')?.disabled === false);
    await page.locator(".wishes-filter").selectOption("mine");
    assert.equal(await page.locator(".wish-card").count(), 1, width + "px: personal reaction filter shows only wishes I reacted to");
    assert.equal(await page.locator(".wish-card").first().getAttribute("id"), "zelja-" + sampleWishes[0].id, width + "px: personal reaction filter matches my reaction state");
    await page.locator(".wishes-filter").selectOption("all");
    assert.match(await card.locator(".wish-card-text").textContent(), /više zdravlja/);
    const heartReaction = card.locator(".wish-reaction").nth(0);
    assert.equal(await heartReaction.getAttribute("aria-pressed"), "true", width + "px: existing participant reaction is shown as active");
    const peopleDetails = card.locator(".wish-reaction-details");
    assert.match(await peopleDetails.textContent(), /Ko je reagirao/);
    assert.match(await peopleDetails.textContent(), /Amina K\./);
    assert.match(await peopleDetails.textContent(), /Učesnik #2031/);
    await heartReaction.click();
    await page.waitForFunction(() => document.querySelector(".wish-card .wish-reaction")?.getAttribute("aria-pressed") === "false");
    const clapReaction = page.locator(".wish-card").first().locator(".wish-reaction").nth(1);
    await clapReaction.click();
    await page.waitForFunction(() => document.querySelectorAll(".wish-card .wish-reaction")[1]?.getAttribute("aria-pressed") === "true");
    assert.equal(reactionCalls.length, 2, width + "px: add/remove reaction actions reach the backend");
    assert.deepEqual(reactionCalls.map(call => call.p_reaction), ["heart", "clap"], width + "px: reaction changes carry the selected type");
    assert.equal(await page.locator(".wish-day-label").count(), 1, width + "px: exactly one wish is marked as wish of the day");
    assert.equal(await page.locator(".wish-category-tag").count(), sampleWishes.length, width + "px: every wish receives a theme label");
    for (const [category, label] of [["health", "Zdravlje"], ["family", "Porodica"], ["success", "Uspjeh"], ["travel", "Putovanja"], ["other", "Ostalo"]]) {
      await page.locator(".wishes-category-filter").selectOption(category);
      assert.equal(await page.locator(".wish-card").count(), 1, width + "px: " + label + " category filters correctly");
      assert.equal(await page.locator(".wish-category-tag").textContent(), label, width + "px: category label is displayed");
    }
    await page.locator(".wishes-category-filter").selectOption("all");
    const wishTextLayout = await card.evaluate(node => {
      const text = node.querySelector(".wish-card-text");
      const author = node.querySelector(".wish-card-author");
      const actions = node.querySelector(".wish-reactions");
      const cardRect = node.getBoundingClientRect();
      const textRect = text.getBoundingClientRect();
      const authorRect = author.getBoundingClientRect();
      const actionsRect = actions.getBoundingClientRect();
      return {
        length: text.textContent.length,
        overflowY: getComputedStyle(text).overflowY,
        maxHeight: getComputedStyle(text).maxHeight,
        lineClamp: getComputedStyle(text).webkitLineClamp,
        textInsideCard: textRect.left >= cardRect.left && textRect.right <= cardRect.right && textRect.bottom <= cardRect.bottom,
        textAuthorOverlap: textRect.bottom > authorRect.top + 1,
        authorActionsOverlap: authorRect.bottom > actionsRect.top + 1
      };
    });
    assert.equal(wishTextLayout.length, 500, width + "px: the full 500-character wish is rendered");
    assert.equal(wishTextLayout.overflowY, "visible", width + "px: wish text is not clipped by its own overflow");
    assert.equal(wishTextLayout.maxHeight, "none", width + "px: wish text has no height clamp");
    assert.equal(wishTextLayout.lineClamp, "none", width + "px: wish text is not line-clamped");
    assert.equal(wishTextLayout.textInsideCard, true, width + "px: wish text stays inside its card");
    assert.equal(wishTextLayout.textAuthorOverlap, false, width + "px: wish text does not overlap its author");
    assert.equal(wishTextLayout.authorActionsOverlap, false, width + "px: author does not overlap card actions");
    assert.equal(await page.locator(".wish-card-tools").count(), 0, width + "px: movable note controls cannot cover wish text");
    assert.equal(await page.locator("#new-year-wish-text").getAttribute("maxlength"), "500", width + "px: form exposes the 500-character limit");
    assert.ok(await page.locator(".wishes-dialog .new-year-wishes").evaluate(node => getComputedStyle(node, "::after").backgroundImage.includes("radial-gradient")), width + "px: dot texture is applied");

    const layout = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      document: document.documentElement.scrollWidth,
      dialog: document.querySelector(".wishes-dialog .new-year-wishes").scrollWidth,
      dialogClient: document.querySelector(".wishes-dialog .new-year-wishes").clientWidth
    }));
    assert.ok(layout.document <= layout.viewport + 1, width + "px: no page overflow");
    assert.ok(layout.dialog <= layout.dialogClient + 1, width + "px: wish wall has no horizontal overflow");

    const pngBlobIndex = await page.evaluate(() => window.__wishExportBlobs.length);
    const pngDownload = width === 1440 ? page.waitForEvent("download") : null;
    await card.locator(".wish-download").click();
    let pngDetails;
    if (pngDownload) {
      const png = await pngDownload;
      assert.equal(png.suggestedFilename(), "zelja-2027-2027.png");
      const pngBytes = await readFile(await png.path());
      assert.equal(pngBytes.subarray(0, 8).toString("hex"), "89504e470d0a1a0a", width + "px: wish export is a valid PNG");
      assert.ok(pngBytes.length > 1000, width + "px: PNG contains rendered card data");
    } else {
      await page.waitForFunction(() => document.querySelector("#new-year-wish-status")?.textContent.includes("PNG kartica želje je preuzeta."));
    }
    pngDetails = await page.evaluate(async index => {
      const blob = window.__wishExportBlobs[index];
      if (!blob) return null;
      return {
        type: blob.type,
        size: blob.size,
        signature: Array.from(new Uint8Array(await blob.slice(0, 8).arrayBuffer())),
        filename: window.__wishExportLinks.at(-1)
      };
    }, pngBlobIndex);
    assert.equal(pngDetails?.type, "image/png", width + "px: PNG blob MIME type");
    assert.ok(pngDetails.size > 1000, width + "px: PNG blob contains rendered card data");
    assert.deepEqual(pngDetails.signature, [137, 80, 78, 71, 13, 10, 26, 10], width + "px: PNG signature");
    assert.equal(pngDetails.filename, "zelja-2027-2027.png", width + "px: PNG download link was activated");

    assert.equal(await page.locator(".wishes-export-visible").count(), 0, width + "px: public wish wall does not expose CSV export");
    assert.equal(await page.locator(".wishes-export").count(), 1, width + "px: public saved-wishes text export remains available");
    await page.locator(".wishes-filter").selectOption("heart");
    assert.equal(await page.locator(".wish-card").count(), 1, width + "px: reaction filter updates the visible list");
    await page.locator(".wishes-reset").click();
    assert.equal(await page.locator(".wish-card").count(), sampleWishes.length, width + "px: reset filters button restores all wishes");
    await page.locator(".wishes-compact-toggle").click();
    assert.equal(await page.locator(".new-year-wishes-grid").evaluate(node => node.classList.contains("wishes-grid-compact")), true, width + "px: compact view button toggles the grid");
    await page.locator(".wishes-compact-toggle").click();
    await page.locator(".wishes-clear-search").click();
    await page.locator(".wishes-random").click();
    assert.equal(await page.locator(".wish-card-random").count(), 1, width + "px: random wish button highlights one card");
    await page.locator(".wishes-export").click();
    await page.waitForFunction(() => document.querySelector("#new-year-wish-status")?.textContent.includes("Nema sačuvanih želja"));
    await page.locator(".wishes-refresh").click();
    await page.waitForFunction(() => document.querySelector("#new-year-wish-status")?.textContent.includes("Zid želja je osvježen"));
    const automaticRefresh = page.waitForResponse(response => response.url() === supabaseRpc && response.request().method() === "POST");
    await page.clock.fastForward(60000);
    await automaticRefresh;
    await page.screenshot({ path: `artifacts/new-year-wishes-${width}.png`, fullPage: false });
    await page.locator("#wishes-dialog-close").click();
    const callsAfterClose = publicWishCalls;
    await page.clock.fastForward(120000);
    assert.equal(publicWishCalls, callsAfterClose, width + "px: automatic refresh stops when the wall closes");
    await context.close();
    console.log("PASS New Year wishes wall PNG/CSV at " + width + "px");
  }
  assert.deepEqual(errors, [], "no browser runtime errors");
} finally {
  await browser.close();
}
