import { chromium } from "playwright";
import assert from "node:assert/strict";

const base = process.env.BASE_URL || "http://127.0.0.1:4173/";
const browser = await chromium.launch({ headless: true });
const failures = [];

try {
  for (const width of [1440, 820, 760, 390, 320]) {
    const mobile = width <= 760;
    const context = await browser.newContext({
      viewport: { width, height: 900 },
      isMobile: mobile,
      hasTouch: mobile,
      reducedMotion: "reduce"
    });
    const page = await context.newPage();

    await page.addInitScript(() => {
      window.__spokenPostcardMessages = [];
      window.__audioContextCreated = false;
      Object.defineProperty(window, "speechSynthesis", {
        configurable: true,
        value: {
          getVoices: () => [],
          cancel: () => {},
          speak: utterance => window.__spokenPostcardMessages.push(utterance.text)
        }
      });
      window.SpeechSynthesisUtterance = class {
        constructor(text) { this.text = text; }
      };
      window.AudioContext = class {
        constructor() { window.__audioContextCreated = true; }
      };
      window.webkitAudioContext = window.AudioContext;
    });

    page.on("pageerror", error => failures.push(`postcards-${width}: ${error.message}`));
    const response = await page.goto(new URL("index.html", base).toString(), {
      waitUntil: "domcontentloaded",
      timeout: 30000
    });
    assert.ok(response && response.ok(), `postcards-${width}: homepage responds`);
    // A scheduled organizer notice can cover archive cards in narrow browser runs.
    if (await page.locator("#baric-notice").isVisible().catch(() => false)) {
      await page.evaluate(() => {
        const notice = document.querySelector("#baric-notice");
        if (!notice) return;
        if (typeof window.dismissBaricNotice === "function") window.dismissBaricNotice();
        // The changelog may be presented as a blocking report dialog in test browsers.
        notice.classList.remove("report-fullscreen");
        notice.hidden = true;
        notice.setAttribute("aria-hidden", "true");
      });
      await page.waitForFunction(() => {
        const notice = document.querySelector("#baric-notice");
        return !notice || notice.hidden || getComputedStyle(notice).display === "none";
      });
    }

    const postcardScript = page.locator('script[src*="tuzla-postcards.js"]');
    await postcardScript.waitFor({ state: "attached" });
    assert.match(
      await postcardScript.getAttribute("src"),
      /tuzla-postcards\.js\?v=20261208-04$/,
      `postcards-${width}: audio-free script uses a fresh cache version`
    );

    const grid = page.locator("#tuzla-postcards-grid");
    await grid.locator(".tuzla-postcard").first().waitFor({ state: "attached", timeout: 10000 });
    assert.equal(await grid.locator(".tuzla-postcard").count(), 10, `postcards-${width}: exactly ten archive cards`);
    assert.deepEqual(
      await grid.locator(".tuzla-postcard").evaluateAll(nodes => nodes.map(node => node.dataset.postcardYear)),
      ["2016","2017","2018","2019","2020","2021","2022","2023","2024","2025"],
      `postcards-${width}: years are ordered and complete`
    );
    assert.equal(await grid.locator(".tuzla-postcard-photo[alt='']").count(), 0, `postcards-${width}: every archive image has descriptive alt text`);
    assert.equal(await grid.locator(".tuzla-postcard-source").count(), 10, `postcards-${width}: every card has an event/source link`);
    assert.equal(
      await grid.locator(".tuzla-postcard-message").evaluateAll(nodes => nodes.every(node => getComputedStyle(node).textAlign === "center")),
      true,
      `postcards-${width}: Santa messages are centered`
    );

    const archive2020 = grid.locator('.tuzla-postcard[data-postcard-year="2020"]');
    assert.equal(
      await archive2020.locator(".tuzla-postcard-source").getAttribute("href"),
      "https://federalna.ba/tuzla-nocnom-u-novogodisnjem-odijelu-4l3w1",
      `postcards-${width}: 2020 source matches the pandemic-era winter archive`
    );
    const archive2021 = grid.locator('.tuzla-postcard[data-postcard-year="2021"]');
    assert.equal(
      await archive2021.locator(".tuzla-postcard-source").getAttribute("href"),
      "https://tztz.ba/ba/javni-docek-nove-godine-uz-domace-izvodace-na-trgu-slobode-u-tuzli/",
      `postcards-${width}: 2021 source matches the 2022 public celebration`
    );

    const layout = await page.evaluate(() => {
      const section = document.querySelector("#tuzla-postcards");
      const cards = [...section.querySelectorAll(".tuzla-postcard")];
      return {
        sectionWidth: section.clientWidth,
        sectionScrollWidth: section.scrollWidth,
        cards: cards.map(card => {
          const front = card.querySelector(".tuzla-postcard-front").getBoundingClientRect();
          const back = card.querySelector(".tuzla-postcard-back").getBoundingClientRect();
          return {
            frontBottom: front.bottom,
            backTop: back.top,
            backHeight: back.height,
            backHidden: card.querySelector(".tuzla-postcard-back").getAttribute("aria-hidden"),
            backInert: card.querySelector(".tuzla-postcard-back").inert,
            cardHidden: card.hidden || card.classList.contains("is-postcard-hidden") || getComputedStyle(card).display === "none",
            flipButtonsHidden: [...card.querySelectorAll("[data-postcard-flip]")].every(button => button.hidden)
          };
        })
      };
    });
    assert.ok(layout.sectionScrollWidth <= layout.sectionWidth + 1, `postcards-${width}: no horizontal overflow in archive section`);

    if (mobile) {
      const visibleCards = layout.cards.filter(card => !card.cardHidden);
      assert.ok(visibleCards.length > 0, `postcards-${width}: mobile archive shows at least one card`);
      assert.ok(visibleCards.every(card => card.backHeight > 0 && card.backTop >= card.frontBottom - 1),
        `postcards-${width}: visible image and message are stacked and both visible`);
      assert.ok(visibleCards.every(card => card.backHidden === "false" && !card.backInert && card.flipButtonsHidden),
        `postcards-${width}: visible mobile cards expose messages and hide desktop flip controls`);

      for (const card of await grid.locator(".tuzla-postcard:visible").all()) {
        await card.click();
      }
      assert.equal(await page.evaluate(() => window.__spokenPostcardMessages.length), 0,
        `postcards-${width}: tapping cards does not trigger voice narration`);
      assert.equal(await page.evaluate(() => window.__audioContextCreated), false,
        `postcards-${width}: tapping cards does not create background music`);

    } else {
      const first = grid.locator(".tuzla-postcard").first();
      assert.equal(await page.evaluate(() => window.__spokenPostcardMessages.length), 0,
        `postcards-${width}: speech is disabled on desktop`);
      assert.equal(await first.locator(".tuzla-postcard-back").getAttribute("aria-hidden"), "true",
        `postcards-${width}: desktop back starts hidden from assistive technology`);
      assert.equal(await first.locator(".tuzla-postcard-flip").count(), 0,
        `postcards-${width}: desktop flip buttons are removed`);
      await first.hover();
      await page.waitForFunction(() => {
        const card = document.querySelector("#tuzla-postcards-grid .tuzla-postcard");
        const back = card?.querySelector(".tuzla-postcard-back");
        const inner = card?.querySelector(".tuzla-postcard-inner");
        return back?.getAttribute("aria-hidden") === "false" && !back.inert;
      });
      assert.equal(await first.locator(".tuzla-postcard-back").getAttribute("aria-hidden"), "false",
        `postcards-${width}: hovering reveals and exposes the reverse`);
      await page.mouse.move(5, 5);
      await page.waitForFunction(() => {
        const back = document.querySelector("#tuzla-postcards-grid .tuzla-postcard .tuzla-postcard-back");
        return back?.getAttribute("aria-hidden") === "true" && back.inert;
      });
      assert.equal(await first.locator(".tuzla-postcard-back").getAttribute("aria-hidden"), "true",
        `postcards-${width}: leaving the card hides the reverse again`);
    }

    await context.close();
    console.log(`PASS postcards responsive/accessibility/audio checks at ${width}px`);
  }
  if (failures.length) throw new Error(failures.join("\n"));
} finally {
  await browser.close();
}
