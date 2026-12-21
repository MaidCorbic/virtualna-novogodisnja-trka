import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const base = process.env.BASE_URL || "http://127.0.0.1:4173/";
const supabaseRpc = "https://cuuroeapokapqdxclxku.supabase.co/rest/v1/rpc/get_public_new_year_wishes";
const sampleWishes = [{
  id: "f5a7d4d2-8c3e-4c9a-9b9d-4a2a6c8f2027",
  bib_number: 2027,
  wish_text: "Ove godine želim više zdravlja, dobrih koraka i lijepih trenutaka.",
  created_at: "2026-12-20T12:00:00.000Z",
  heart_count: 2,
  clap_count: 1,
  star_count: 0
}, {
  id: "a1b2c3d4-8c3e-4c9a-9b9d-4a2a6c8f2028",
  bib_number: 2028,
  wish_text: "=HYPERLINK(\"https://example.invalid\",\"formula test\")",
  created_at: "2026-12-19T12:00:00.000Z",
  heart_count: 0,
  clap_count: 0,
  star_count: 0
}];
const browser = await chromium.launch({ headless: true });
const errors = [];

try {
  for (const width of [1440, 390, 320]) {
    const context = await browser.newContext({
      viewport: { width, height: 900 },
      isMobile: width <= 760,
      hasTouch: width <= 760,
      acceptDownloads: true,
      reducedMotion: "reduce"
    });
    const page = await context.newPage();
    page.on("pageerror", error => errors.push(width + "px: " + error.message));
    await page.route(supabaseRpc, async route => {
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
    assert.match(await card.locator(".wish-card-text").textContent(), /više zdravlja/);

    const layout = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      document: document.documentElement.scrollWidth,
      dialog: document.querySelector(".wishes-dialog .new-year-wishes").scrollWidth,
      dialogClient: document.querySelector(".wishes-dialog .new-year-wishes").clientWidth
    }));
    assert.ok(layout.document <= layout.viewport + 1, width + "px: no page overflow");
    assert.ok(layout.dialog <= layout.dialogClient + 1, width + "px: wish wall has no horizontal overflow");

    const pngDownload = page.waitForEvent("download");
    await card.locator(".wish-download").click();
    const png = await pngDownload;
    assert.equal(png.suggestedFilename(), "zelja-2027-2027.png");
    const pngBytes = await readFile(await png.path());
    assert.equal(pngBytes.subarray(0, 8).toString("hex"), "89504e470d0a1a0a", width + "px: wish export is a valid PNG");
    assert.ok(pngBytes.length > 10000, width + "px: PNG contains rendered card data");

    const csvDownload = page.waitForEvent("download");
    await page.locator(".wishes-export-visible").click();
    const csv = await csvDownload;
    assert.equal(csv.suggestedFilename(), "zid-zelja-prikazane.csv");
    const csvText = await readFile(await csv.path(), "utf8");
    assert.ok(csvText.startsWith("\uFEFF"), width + "px: CSV includes UTF-8 BOM for spreadsheet compatibility");
    assert.match(csvText, /Broj učesnika/);
    assert.match(csvText, /Ove godine želim više zdravlja/);
    assert.match(csvText, /2027/);
    assert.match(csvText, /'=HYPERLINK/);
    assert.doesNotMatch(csvText, /,"=HYPERLINK/);

    await page.locator(".wishes-filter").selectOption("heart");
    assert.equal(await page.locator(".wish-card").count(), 1, width + "px: reaction filter updates the visible list");
    const filteredDownload = page.waitForEvent("download");
    await page.locator(".wishes-export-visible").click();
    const filteredCsv = await filteredDownload;
    const filteredText = await readFile(await filteredCsv.path(), "utf8");
    assert.match(filteredText, /više zdravlja/);
    assert.doesNotMatch(filteredText, /HYPERLINK/);

    await page.screenshot({ path: `artifacts/new-year-wishes-${width}.png`, fullPage: false });
    await context.close();
    console.log("PASS New Year wishes wall PNG/CSV at " + width + "px");
  }
  assert.deepEqual(errors, [], "no browser runtime errors");
} finally {
  await browser.close();
}
