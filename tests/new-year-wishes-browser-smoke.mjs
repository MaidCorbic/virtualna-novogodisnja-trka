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
    await page.addInitScript(() => {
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
    const rotation = card.locator(".wish-card-tools button[aria-label*=\"Rotiraj\"]");
    await rotation.click();
    const rotationState = await card.evaluate(node => ({ angle: node.dataset.wallRotation, tilt: node.style.getPropertyValue("--wish-tilt") }));
    assert.equal(rotationState.angle, "2", width + "px: wish note rotation advances by two degrees");
    assert.equal(rotationState.tilt, "2deg", width + "px: wish note tilt is applied to the card");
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

    const csvBlobIndex = await page.evaluate(() => window.__wishExportBlobs.length);
    const csvDownload = width === 1440 ? page.waitForEvent("download") : null;
    await page.locator(".wishes-export-visible").click();
    let csvText;
    if (csvDownload) {
      const csv = await csvDownload;
      assert.equal(csv.suggestedFilename(), "zid-zelja-prikazane.csv");
      csvText = await readFile(await csv.path(), "utf8");
    } else {
      await page.waitForFunction(() => document.querySelector("#new-year-wish-status")?.textContent.includes("CSV izvoz je spreman"));
      csvText = await page.evaluate(async index => window.__wishExportBlobs[index]?.text() || "", csvBlobIndex);
    }
    const csvSignature = await page.evaluate(async index => {
      const blob = window.__wishExportBlobs[index];
      return Array.from(new Uint8Array(await blob.slice(0, 3).arrayBuffer()));
    }, csvBlobIndex);
    assert.deepEqual(csvSignature, [239, 187, 191], width + "px: CSV includes UTF-8 BOM for spreadsheet compatibility");
    assert.match(csvText, /Broj učesnika/);
    assert.match(csvText, /Ove godine želim više zdravlja/);
    assert.match(csvText, /2027/);
    assert.match(csvText, /'=HYPERLINK/);
    assert.doesNotMatch(csvText, /,"=HYPERLINK/);
    const csvDetails = await page.evaluate(index => ({
      type: window.__wishExportBlobs[index]?.type,
      filename: window.__wishExportLinks.at(-1)
    }), csvBlobIndex);
    assert.equal(csvDetails.type, "text/csv;charset=utf-8");
    assert.equal(csvDetails.filename, "zid-zelja-prikazane.csv");

    await page.locator(".wishes-filter").selectOption("heart");
    assert.equal(await page.locator(".wish-card").count(), 1, width + "px: reaction filter updates the visible list");
    const filteredBlobIndex = await page.evaluate(() => window.__wishExportBlobs.length);
    const filteredDownload = width === 1440 ? page.waitForEvent("download") : null;
    await page.locator(".wishes-export-visible").click();
    let filteredText;
    if (filteredDownload) {
      const filteredCsv = await filteredDownload;
      filteredText = await readFile(await filteredCsv.path(), "utf8");
    } else {
      await page.waitForFunction(() => document.querySelector("#new-year-wish-status")?.textContent.includes("1 trenutno prikazanih želja"));
      filteredText = await page.evaluate(async index => window.__wishExportBlobs[index]?.text() || "", filteredBlobIndex);
    }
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
