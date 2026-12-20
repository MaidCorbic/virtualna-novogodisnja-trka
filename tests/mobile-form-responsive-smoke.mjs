import { chromium } from "playwright";
import assert from "node:assert/strict";

const base = process.env.BASE_URL || "http://127.0.0.1:4173/";
const browser = await chromium.launch({ headless: true });

try {
  for (const width of [320, 360, 390, 760]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    const pageErrors = [];
    page.on("pageerror", error => pageErrors.push(error.message));

    await page.goto(base, { waitUntil: "domcontentloaded" });
    await page.locator("#dostava-aktivnosti").waitFor({ state: "attached" });

    const metrics = await page.evaluate(() => {
      const visible = selector => [...document.querySelectorAll(selector)]
        .filter(node => node.getClientRects().length && getComputedStyle(node).display !== "none");
      const textFields = visible(
        "#activity-submit-form input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=file]), " +
        "#activity-submit-form select, #activity-submit-form textarea, " +
        "#registracijski-obrazac input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=file]), " +
        "#registracijski-obrazac select, #registracijski-obrazac textarea"
      );
      const checks = visible("#activity-submit-form input[type=checkbox], #registracijski-obrazac input[type=checkbox]");
      const proof = document.querySelector('#activity-submit-form input[name="proof"]');
      const fileButton = proof && getComputedStyle(proof, "::file-selector-button");
      return {
        viewport: window.innerWidth,
        bodyWidth: document.body.scrollWidth,
        textFontSizes: textFields.map(node => parseFloat(getComputedStyle(node).fontSize)),
        checkboxSizes: checks.map(node => ({
          width: Math.round(node.getBoundingClientRect().width),
          height: Math.round(node.getBoundingClientRect().height)
        })),
        proofMinHeight: proof ? parseFloat(getComputedStyle(proof).minHeight) : 0,
        proofTouchHeight: proof ? Math.round(proof.getBoundingClientRect().height) : 0,
        proofButtonMinHeight: fileButton ? parseFloat(fileButton.minHeight) : 0
      };
    });

    assert.ok(metrics.bodyWidth <= metrics.viewport + 1,
      `horizontal overflow at ${width}px: body=${metrics.bodyWidth}`);
    assert.ok(metrics.textFontSizes.length > 0, "form fields should be present");
    assert.ok(metrics.textFontSizes.every(size => size >= 16),
      `form field font-size should prevent iOS focus zoom at ${width}px: ${metrics.textFontSizes}`);
    assert.ok(metrics.checkboxSizes.length > 0, "registration and activity checkboxes should be present");
    assert.ok(metrics.checkboxSizes.every(size => size.width === 21 && size.height === 21),
      `checkbox dimensions should remain usable at ${width}px: ${JSON.stringify(metrics.checkboxSizes)}`);
    assert.ok(metrics.proofMinHeight >= 54 && metrics.proofTouchHeight >= 54,
      `proof upload should have a comfortable touch area at ${width}px: ${JSON.stringify({ minHeight: metrics.proofMinHeight, renderedHeight: metrics.proofTouchHeight })}`);
    assert.ok(metrics.proofButtonMinHeight >= 38, "native file picker button should remain touch-friendly");
    assert.equal(pageErrors.length, 0, "no browser runtime errors: " + pageErrors.join("; "));

    console.log(`PASS: mobile form controls at ${width}px`);
    await page.close();
  }
} finally {
  await browser.close();
}
