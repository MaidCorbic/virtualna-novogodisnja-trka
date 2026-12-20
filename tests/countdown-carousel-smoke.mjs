import { chromium } from "playwright";
import assert from "node:assert/strict";

const base = process.env.BASE_URL || "http://127.0.0.1:4173/";
const browser = await chromium.launch({ headless: true });

try {
  for (const width of [1440, 390]) {
    const mobile = width <= 760;
    const context = await browser.newContext({
      viewport: { width, height: 900 },
      isMobile: mobile,
      hasTouch: mobile
    });
    const page = await context.newPage();
    page.on("pageerror", error => { throw error; });

    const response = await page.goto(new URL("index.html", base).toString(), {
      waitUntil: "domcontentloaded",
      timeout: 30000
    });
    assert.ok(response && response.ok(), "Homepage responds");

    const carousel = page.locator("#novagodina");
    const viewport = carousel.locator("[data-countdown-viewport]");
    const slides = carousel.locator("[data-countdown-slide]");
    await viewport.waitFor({ state: "visible" });
    await page.waitForFunction(() => document.querySelectorAll("#novagodina [data-countdown-slide]").length === 3);

    assert.equal(await slides.count(), 3, "Three full-size countdown panels are present");

    const fireworks = page.locator("#new-year-fireworks");
    await page.waitForTimeout(180);
    const fireworksState = await fireworks.evaluate(canvas => {
      const ctx = canvas.getContext("2d");
      const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let visiblePixels = 0;
      for (let i = 3; i < pixels.length; i += 4) if (pixels[i] > 0) visiblePixels++;
      const rect = canvas.getBoundingClientRect();
      return { width: canvas.width, height: canvas.height, visiblePixels, cssWidth: rect.width, cssHeight: rect.height };
    });
    assert.ok(fireworksState.width > 0 && fireworksState.height > 0,
      "Fireworks canvas has a real drawing buffer at " + width + "px");
    assert.ok(fireworksState.cssWidth > 0 && fireworksState.cssHeight > 0,
      "Fireworks canvas occupies the countdown panel at " + width + "px");
    assert.ok(fireworksState.visiblePixels > 0,
      "New Year fireworks paint visible pixels immediately at " + width + "px");
    assert.equal(await slides.nth(0).getAttribute("data-countdown-target"), "2027-01-01T00:00:00+01:00");
    assert.equal(await slides.nth(1).getAttribute("data-countdown-target"), "2026-12-25T00:00:00+01:00");
    assert.equal(await slides.nth(2).getAttribute("data-countdown-target"), "2027-01-07T00:00:00+01:00");

    for (const slide of await slides.all()) {
      assert.equal(await slide.evaluate(node => node.classList.contains("new-year-countdown__panel")), true,
        "Each event is a full-size original countdown panel");
      assert.equal(await slide.locator(".new-year-countdown__timer .new-year-countdown__unit").count(), 4,
        "Each panel has the same four countdown units");
      assert.equal(await slide.locator(".new-year-countdown__content").count(), 1,
        "Each panel uses the original countdown content layout");
    }

    const visualStyles = await slides.evaluateAll(nodes => nodes.map(node => {
      const style = getComputedStyle(node);
      const heading = getComputedStyle(node.querySelector("[data-countdown-title]"));
      return {
        radius: style.borderRadius,
        minHeight: style.minHeight,
        padding: style.padding,
        headingFont: heading.fontFamily,
        headingSize: heading.fontSize,
        background: style.backgroundImage
      };
    }));
    for (const key of ["radius", "minHeight", "padding", "headingFont", "headingSize"]) {
      assert.ok(visualStyles.every(style => style[key] === visualStyles[0][key]),
        "All countdown panels share the original CSS property: " + key);
    }
    assert.equal(new Set(visualStyles.map(style => style.background)).size, 3,
      "Each full-size countdown panel has a distinct background");

    const holidayStyles = await slides.nth(1).evaluateAll(nodes => nodes.map(node => {
      const unit = node.querySelector(".new-year-countdown__unit");
      const number = unit.querySelector("strong");
      const label = unit.querySelector("span");
      return {
        title: getComputedStyle(node.querySelector("[data-countdown-title]")).color,
        titleAccent: getComputedStyle(node.querySelector("[data-countdown-title] em")).color,
        copy: getComputedStyle(node.querySelector("[data-countdown-copy]")).color,
        number: getComputedStyle(number).color,
        label: getComputedStyle(label).color,
        unitRadius: getComputedStyle(unit).borderRadius,
        unitBackground: getComputedStyle(unit).backgroundImage,
        unitBackdrop: [getComputedStyle(unit).backdropFilter, getComputedStyle(unit).webkitBackdropFilter].join(" | "),
        unitBackdropDeclared: unit.style.backdropFilter || unit.style.getPropertyValue("-webkit-backdrop-filter")
      };
    }));
    const orthodoxStyles = await slides.nth(2).evaluate(node => {
      const unit = node.querySelector(".new-year-countdown__unit");
      return {
        title: getComputedStyle(node.querySelector("[data-countdown-title]")).color,
        titleAccent: getComputedStyle(node.querySelector("[data-countdown-title] em")).color,
        copy: getComputedStyle(node.querySelector("[data-countdown-copy]")).color,
        number: getComputedStyle(unit.querySelector("strong")).color,
        label: getComputedStyle(unit.querySelector("span")).color,
        unitRadius: getComputedStyle(unit).borderRadius,
        unitBackground: getComputedStyle(unit).backgroundImage,
        unitBackdrop: getComputedStyle(unit).backdropFilter,
        unitBackdropDeclared: unit.style.backdropFilter || unit.style.getPropertyValue("-webkit-backdrop-filter")
      };
    });
    for (const holiday of [...holidayStyles, orthodoxStyles]) {
      for (const key of ["title", "titleAccent", "copy", "number", "label"]) {
        assert.equal(holiday[key], "rgb(255, 255, 255)", "Christmas countdown " + key + " is white");
      }
      assert.ok(Number.parseFloat(holiday.unitRadius) >= 12,
        "Christmas timer tiles retain rounded styling at every responsive breakpoint");
      assert.ok(holiday.unitBackground.includes("linear-gradient"),
        "Christmas timer tiles use a translucent gradient");
      assert.ok(String(holiday.unitBackdropDeclared || "").includes("blur"),
        "Christmas timer tiles declare the glass blur enhancement: " + holiday.unitBackdropDeclared);
    }

    const navigation = carousel.locator("[data-countdown-position]");
    const previous = carousel.locator("[data-countdown-prev]");
    const next = carousel.locator("[data-countdown-next]");
    assert.equal(await navigation.textContent(), "01 / 03");

    if (mobile) {
      assert.equal(await previous.isVisible(), false, "Previous arrow is hidden on phones");
      assert.equal(await next.isVisible(), false, "Next arrow is hidden on phones");
      assert.equal(await carousel.locator(".new-year-countdown__swipe-hint").count(), 0,
        "No navigation helper text is shown beneath the countdown");
      assert.equal(await viewport.evaluate(node => getComputedStyle(node).touchAction), "pan-y",
        "Horizontal swipe support preserves vertical page scrolling");
      await viewport.evaluate(node => {
        const rect = node.getBoundingClientRect();
        const startX = rect.left + rect.width * .82;
        const endX = rect.left + rect.width * .18;
        const y = rect.top + rect.height / 2;
        node.dispatchEvent(new PointerEvent("pointerdown", {
          bubbles: true, pointerId: 7, pointerType: "touch", isPrimary: true,
          clientX: startX, clientY: y
        }));
        node.dispatchEvent(new PointerEvent("pointerup", {
          bubbles: true, pointerId: 7, pointerType: "touch", isPrimary: true,
          clientX: endX, clientY: y
        }));
      });
      assert.equal(await navigation.textContent(), "02 / 03", "A left swipe advances to Catholic Christmas");
      await viewport.evaluate(node => {
        const rect = node.getBoundingClientRect();
        const startX = rect.left + rect.width * .18;
        const endX = rect.left + rect.width * .82;
        const y = rect.top + rect.height / 2;
        node.dispatchEvent(new PointerEvent("pointerdown", {
          bubbles: true, pointerId: 8, pointerType: "touch", isPrimary: true,
          clientX: startX, clientY: y
        }));
        node.dispatchEvent(new PointerEvent("pointerup", {
          bubbles: true, pointerId: 8, pointerType: "touch", isPrimary: true,
          clientX: endX, clientY: y
        }));
      });
      assert.equal(await navigation.textContent(), "01 / 03", "A right swipe returns to New Year");
    } else {
      assert.equal(await previous.isVisible(), true, "Previous arrow is visible on desktop");
      assert.equal(await next.isVisible(), true, "Next arrow is visible on desktop");
      const arrowBox = await next.boundingBox();
      assert.ok(arrowBox && arrowBox.width >= 48 && arrowBox.height >= 48,
        "Desktop navigation arrows are enlarged to at least 48px");
      const navBox = await carousel.locator(".new-year-countdown__navigation").boundingBox();
      const viewportBox = await viewport.boundingBox();
      assert.ok(navBox && viewportBox &&
        Math.abs((navBox.x + navBox.width / 2) - (viewportBox.x + viewportBox.width / 2)) <= 1,
        "Desktop countdown arrows and counter are centred under the panel");
      await next.click();
      assert.equal(await navigation.textContent(), "02 / 03");
      assert.equal(await slides.nth(1).getAttribute("aria-hidden"), "false");
      assert.equal(await slides.nth(0).getAttribute("aria-hidden"), "true");

      await next.click();
      assert.equal(await navigation.textContent(), "03 / 03");
      assert.equal(await slides.nth(2).locator("[data-countdown-eyebrow]").textContent(), "PRAVOSLAVNI BOŽIĆ · 7. JANUAR");

      await next.click();
      assert.equal(await navigation.textContent(), "01 / 03", "Next navigation loops back to New Year");
      await previous.click();
      assert.equal(await navigation.textContent(), "03 / 03", "Previous navigation loops to the last countdown");
    }

    const medalCopyWeight = await page.locator(".registration-cta-recognition").evaluate(node => Number(getComputedStyle(node).fontWeight));
    assert.ok(medalCopyWeight >= 700, "Current registration recognition sentence is bold");

    if (!mobile) {
      const shortcutBackgrounds = await page.locator("#zona-za-ucesnike .participant-action").evaluateAll(nodes =>
        nodes.map(node => getComputedStyle(node).backgroundImage)
      );
      assert.equal(shortcutBackgrounds.length, 6, "The participant zone has six current shortcut actions");
      assert.ok(shortcutBackgrounds[1].includes("linear-gradient"),
        "Middle participant shortcut retains a gradient");
      assert.notEqual(shortcutBackgrounds[1], shortcutBackgrounds[0],
        "Middle participant shortcut is visually distinct from the first");
      assert.notEqual(shortcutBackgrounds[1], shortcutBackgrounds[2],
        "Middle participant shortcut is visually distinct from the third");
    }

    const footerAlignment = await page.locator(".site-footer .footer-bottom").evaluate(node => {
      const copyright = node.querySelector(".footer-copyright").getBoundingClientRect();
      const date = node.querySelector("#footer-updated-date").getBoundingClientRect();
      const row = node.getBoundingClientRect();
      return {
        centerDelta: Math.abs((copyright.top + copyright.height / 2) - (date.top + date.height / 2)),
        rightGap: Math.abs(row.right - date.right),
        grid: getComputedStyle(node).display
      };
    });
    assert.ok(["grid", "flex"].includes(footerAlignment.grid), "Footer uses a responsive aligned row layout");
    assert.ok(footerAlignment.centerDelta <= 2, "Footer update date is vertically centred against the copyright");
    assert.ok(footerAlignment.rightGap <= 2, "Footer update date is aligned to the right edge");



    await context.close();
    console.log("PASS full-size countdown carousel at " + width + "px");
  }
} finally {
  await browser.close();
}
