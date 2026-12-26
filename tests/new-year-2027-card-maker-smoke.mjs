import { chromium } from "playwright";
import assert from "node:assert/strict";

const base = process.env.BASE_URL || "http://127.0.0.1:4173/";
const browser = await chromium.launch({ headless: true });
const errors = [];

try {
  for (const width of [1440, 820, 390, 320]) {
    const mobile = width <= 760;
    const context = await browser.newContext({
      viewport: { width, height: 980 },
      isMobile: mobile,
      hasTouch: mobile,
      acceptDownloads: true,
      reducedMotion: "reduce"
    });
    const page = await context.newPage();
    await page.addInitScript(() => {
      // This suite covers the card maker, not the once-per-browser organizer modal.
      localStorage.setItem("vnt27-whats-new-seen-v1", "1");
      window.__ny27DownloadNames = [];
      window.__ny27PngBlobs = [];
      const nativeClick = HTMLAnchorElement.prototype.click;
      HTMLAnchorElement.prototype.click = function () {
        if (this.download) window.__ny27DownloadNames.push(this.download);
        return nativeClick.call(this);
      };
      const nativeCreateObjectURL = URL.createObjectURL.bind(URL);
      URL.createObjectURL = blob => {
        if (blob instanceof Blob && blob.type === "image/png") {
          window.__ny27PngBlobs.push({ type: blob.type, size: blob.size });
        }
        return nativeCreateObjectURL(blob);
      };
    });
    page.on("pageerror", error => errors.push(width + "px: " + error.message));
    const response = await page.goto(new URL("index.html", base).toString(), {
      waitUntil: "load",
      timeout: 30000
    });
    assert.ok(response?.ok(), width + "px: homepage loads");

    const maker = page.locator(".ny27-maker");
    await maker.waitFor({ state: "visible" });
    // Wait until the maker stylesheet has been applied before checking its palette.
    await page.waitForFunction(() => {
      const links = [...document.querySelectorAll('link[rel="stylesheet"]')];
      const applied = name => links.some(item => item.href.includes(name) && item.media !== "print");
      return applied("new-year-2027.css") && applied("site-responsive-final-cleanup.css");
    }, null, { timeout: 15000 });
    const headingColor = await maker.locator("h3").evaluate(node => getComputedStyle(node).color);
    const stickerColor = await maker.locator(".ny27-sticker").evaluate(node => getComputedStyle(node).color);
    assert.equal(headingColor, "rgb(215, 255, 0)", width + "px: maker heading uses acid green text (actual " + headingColor + ")");
    assert.equal(stickerColor, "rgb(255, 255, 255)", width + "px: Tvoj potez sticker uses white text (actual " + stickerColor + ")");
    await page.locator("#ny27-custom-message").fill("Neka 2027. bude godina hrabrih odluka i dobrih ljudi.");
    await page.locator("#ny27-custom-name").fill("Tuzla");
    for (const theme of ["blue", "red", "violet", "orange", "ice", "pink", "mono"]) {
      await page.locator("#ny27-custom-theme").selectOption(theme);
      assert.ok(await page.locator("#ny27-card").evaluate(node => getComputedStyle(node.querySelector(".ny27-card-front")).backgroundColor), width + "px: theme " + theme + " renders");
    }
    await page.locator("#ny27-custom-theme").selectOption("blue");
    assert.equal(await page.locator("#ny27-card-message").textContent(), "Neka 2027. bude godina hrabrih odluka i dobrih ljudi.");
    assert.equal(await page.locator("#ny27-card-signature").textContent(), "— Tuzla");
    assert.equal(await page.locator("#ny27-card").evaluate(node => getComputedStyle(node.querySelector(".ny27-card-front")).backgroundColor), "rgb(49, 87, 255)");
    const greetingCard = page.locator("#ny27-card");
    assert.equal(await greetingCard.getAttribute("tabindex"), "0", width + "px: greeting card is keyboard focusable");
    await greetingCard.focus();
    await page.keyboard.press("ArrowRight");
    assert.equal(await greetingCard.evaluate(node => node.classList.contains("is-flipped")), true, width + "px: ArrowRight flips the greeting card");
    await page.keyboard.press("Enter");
    assert.equal(await greetingCard.evaluate(node => node.classList.contains("is-flipped")), false, width + "px: Enter flips the greeting card back");
    assert.equal(await page.locator("#ny27-custom-theme option").count(), 8, width + "px: eight greeting themes are available");
    const cardRenderer = await page.locator("script[src*='new-year-2027.js']").getAttribute("src");
    assert.match(cardRenderer, /\?v=[^&]+/, width + "px: updated shared-preview export renderer is cache-busted");

    const layout = await page.evaluate(() => {
      const section = document.querySelector(".ny27-maker");
      const box = section.getBoundingClientRect();
      return {
        viewport: document.documentElement.clientWidth,
        document: document.documentElement.scrollWidth,
        makerWidth: section.clientWidth,
        makerScrollWidth: section.scrollWidth,
        controls: [...section.querySelectorAll("textarea,input,select,button")].map(el => {
          const r = el.getBoundingClientRect();
          return { left: r.left, right: r.right, width: r.width };
        }),
        headingVisible: section.querySelector("h3").getBoundingClientRect().width > 0,
        withinViewport: box.left >= -1 && box.right <= innerWidth + 1
      };
    });
    assert.ok(layout.document <= layout.viewport + 1, width + "px: no horizontal page overflow");
    assert.ok(layout.makerScrollWidth <= layout.makerWidth + 1, width + "px: maker has no internal horizontal overflow");
    assert.ok(layout.controls.every(control => control.left >= -1 && control.right <= width + 1), width + "px: maker controls fit viewport");
    assert.ok(layout.headingVisible && layout.withinViewport, width + "px: maker heading and container are visible");

    await page.locator("#ny27-download").click();
    await page.waitForFunction(() =>
      document.querySelector("#ny27-maker-status")?.textContent.includes("PNG čestitka je preuzeta.")
    );
    assert.ok(
      await page.evaluate(() => window.__ny27DownloadNames.includes("moja-cestitka-2027.png")),
      width + "px: export triggers a named PNG download link"
    );
    const png = await page.evaluate(() => window.__ny27PngBlobs.at(-1));
    assert.equal(png?.type, "image/png", width + "px: export creates a PNG blob");
    assert.ok(png.size > 10000, width + "px: exported PNG contains image data");

    await page.evaluate(() => {
      Object.defineProperty(navigator, "canShare", { configurable: true, value: () => false });
      Object.defineProperty(navigator, "share", { configurable: true, value: async () => { throw new Error("fallback should be used"); } });
    });
    await page.locator("#ny27-share-custom").click();
    await page.waitForFunction(() => document.querySelector("#ny27-maker-status")?.textContent.includes("PNG je preuzet"));
    assert.ok(await page.evaluate(() => window.__ny27DownloadNames.includes("moja-cestitka-2027.png")), width + "px: unsupported share falls back to a PNG download link");

    await page.screenshot({ path: `artifacts/new-year-card-maker-${width}.png`, fullPage: false });
    await context.close();
    console.log("PASS New Year card maker desktop/mobile at " + width + "px");
  }
  assert.deepEqual(errors, [], "no browser runtime errors");
} finally {
  await browser.close();
}
