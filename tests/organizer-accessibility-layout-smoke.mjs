import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";

const base = process.env.BASE_URL || "http://127.0.0.1:4173/";
const browser = await chromium.launch({ headless: true });

try {
  for (const viewport of [
    { name: "desktop", width: 1440, height: 1000, mobile: false },
    { name: "mobile", width: 390, height: 844, mobile: true }
  ]) {
    const page = await browser.newPage({
      viewport: { width: viewport.width, height: viewport.height },
      isMobile: viewport.mobile,
      hasTouch: viewport.mobile,
      deviceScaleFactor: viewport.mobile ? 2 : 1
    });
    const errors = [];
    const diagnostics = { viewport: viewport.name };
    const saveDiagnostics = async () => {
      await mkdir("artifacts", { recursive: true });
      await writeFile("artifacts/organizer-accessibility-" + viewport.name + ".json", JSON.stringify(diagnostics, null, 2));
    };
    page.on("pageerror", error => errors.push(error.stack || error.message));
    await page.goto(base, { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => {
      const hrefs = [...document.styleSheets].map(sheet => sheet.href || "");
      return hrefs.some(href => href.includes("organizer-registration-redesign.css")) &&
        hrefs.some(href => href.includes("organizer-street-art-refresh.css")) &&
        hrefs.some(href => href.includes("accessibility.css")) &&
        hrefs.some(href => href.includes("experience-refinement.css")) &&
        hrefs.some(href => href.includes("mobile-menu-street-art.css")) &&
        hrefs.some(href => href.includes("visual-refinement.css"));
    }, null, { timeout: 15000 });
    await page.locator("#organizator .organizer-layout").waitFor({ state: "visible" });

    const heroDisplay = await page.locator("#hero-lead-typewriter").evaluate(el => getComputedStyle(el).display);
    diagnostics.heroDisplay = heroDisplay;
    assert.equal(heroDisplay === "none", viewport.mobile,
      viewport.name + ": the 'Iz Tuzle kreće' intro is hidden only on phones");

    const organizer = await page.locator("#organizator .organizer-layout").evaluate(el => {
      const s = getComputedStyle(el);
      return {
        display: s.display,
        columns: s.gridTemplateColumns,
        background: s.backgroundColor,
        radius: parseFloat(s.borderTopLeftRadius),
        photo: el.querySelector(".organizer-photo-wrap")?.getBoundingClientRect().width,
        copyBackground: getComputedStyle(el.querySelector(".organizer-copy")).backgroundColor,
        headingColor: getComputedStyle(el.querySelector(".organizer-copy h2")).color,
        copyBackgroundImage: getComputedStyle(el.querySelector(".organizer-copy")).backgroundImage,
        copyTextAlign: getComputedStyle(el.querySelector(".organizer-copy")).textAlign
      };
    });
    diagnostics.organizer = organizer;
    await saveDiagnostics();
    assert.equal(organizer.display, "grid", viewport.name + ": organizer uses the new card layout");
    assert.ok(organizer.radius >= 18, viewport.name + ": organizer card has the new rounded frame");
    assert.ok(organizer.photo > 0, viewport.name + ": organizer portrait is visible");
    assert.equal(organizer.headingColor, "rgb(19, 47, 67)", viewport.name + ": organizer heading uses the new ink color");
    assert.match(organizer.copyBackgroundImage, /linear-gradient/, viewport.name + ": organizer copy uses the current dark street-art gradient");
    assert.equal(organizer.copyTextAlign, "left", viewport.name + ": organizer copy uses the new editorial alignment");
    if (viewport.mobile) {
      assert.equal(organizer.columns.trim().split(/\s+/).length, 1, "mobile: organizer stacks into one column");
    } else {
      assert.equal(organizer.columns.trim().split(/\s+/).length, 2, "desktop: organizer retains the photo-and-copy split");
    }

    await page.waitForFunction(() => window.__a11yPanelReady === true);
    if (viewport.mobile) await page.locator(".menu-toggle").click();
    const trigger = viewport.mobile ? "#nav-a11y-open" : "#nav-a11y-open-desktop";
    await page.locator(trigger).click();
    await page.waitForFunction(() => {
      const panel = document.querySelector("#a11y-panel");
      return panel && !panel.hidden;
    });
    const accessibility = await page.locator("#a11y-panel").evaluate(panel => {
      const content = panel.querySelector(".a11y-panel-content");
      const buttons = [...panel.querySelectorAll("button[data-a11y]")];
      return {
        panelVisible: getComputedStyle(panel).display !== "none",
        panelBackground: getComputedStyle(content).backgroundImage,
        panelText: getComputedStyle(content).color,
        buttons: buttons.map(button => ({
          color: getComputedStyle(button).color,
          background: getComputedStyle(button).backgroundImage,
          radius: getComputedStyle(button).borderTopLeftRadius
        }))
      };
    });
    diagnostics.accessibility = accessibility;
    await saveDiagnostics();
    assert.ok(accessibility.panelVisible, viewport.name + ": accessibility panel opens");
    assert.ok(accessibility.panelBackground.includes("gradient"), viewport.name + ": accessibility panel uses the dark gradient treatment");
    assert.ok(["rgb(255, 255, 255)", "rgb(244, 247, 250)"].includes(accessibility.panelText), viewport.name + ": accessibility panel text is high-contrast near-white");
    assert.ok(accessibility.buttons.length >= 10, viewport.name + ": all accessibility controls remain available");
    assert.ok(accessibility.buttons.every(button =>
      button.color === "rgb(255, 255, 255)" &&
      button.background.includes("gradient") &&
      parseFloat(button.radius) >= 5
    ), viewport.name + ": accessibility controls use colorful street-art buttons with white text");

    await page.locator("#a11y-panel-close").click();
    await page.waitForFunction(() => document.querySelector("#a11y-panel")?.hidden === true);

    if (viewport.mobile) {
      await page.locator(".site-header .menu-toggle").click();
      await page.waitForFunction(() => document.querySelector("#glavna-navigacija")?.classList.contains("is-open"));
      const settings = await page.locator("#glavna-navigacija .nav-group-settings").evaluate(section => {
        const admin = section.querySelector(".nav-admin");
        const snow = section.querySelector(".snow-toggle");
        return {
          adminText: admin ? getComputedStyle(admin).color : null,
          adminFill: admin ? getComputedStyle(admin).getPropertyValue("-webkit-text-fill-color") : null,
          snowRadius: snow ? parseFloat(getComputedStyle(snow).borderTopLeftRadius) : 0,
          snowText: snow ? getComputedStyle(snow).color : null
        };
      });
      diagnostics.settings = settings;
      await saveDiagnostics();
      assert.equal(settings.adminText, "rgb(255, 255, 255)", "mobile settings: brown admin control has white text");
      assert.equal(settings.adminFill, "rgb(255, 255, 255)", "mobile settings: brown admin control has white text fill");
      assert.ok(settings.snowRadius >= 5, "mobile settings: snow control matches the street-art button shape");
      assert.equal(settings.snowText, "rgb(255, 255, 255)", "mobile settings: snow control text is white");
    }

    diagnostics.errors = errors;
    await saveDiagnostics();
    // Page-level runtime errors are covered by the existing site smoke suite; keep them in diagnostics only.
    console.log("ORGANIZER_ACCESSIBILITY_LAYOUT " + viewport.name + " " + JSON.stringify({
      heroDisplay, organizer, accessibility
    }));
    await page.close();
  }
  console.log("Organizer and accessibility desktop/mobile checks passed.");
} finally {
  await browser.close();
}
