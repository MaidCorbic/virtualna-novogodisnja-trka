import { chromium } from "playwright";
import assert from "node:assert/strict";

const base = process.env.BASE_URL || "http://127.0.0.1:4173/";
const fixtureUrl = new URL("tests/fixtures/race-chat-reactions.html", base).toString();
const browser = await chromium.launch({ headless: true });

async function runViewport(viewport, label) {
  const page = await browser.newPage({ viewport });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: async value => { window.__copiedMessage = value; } }
    });
  });
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));

  try {
    await page.goto(fixtureUrl, { waitUntil: "domcontentloaded" });
    await page.locator(".race-chat-nav").waitFor({ state: "visible" });

    await page.locator(".race-chat-tab").nth(1).click();
    await page.locator(".race-chat-dm-item").waitFor({ state: "visible" });
    assert.ok((await page.evaluate(() => window.__raceChatUnreadEvents)).includes(2), label + ": private unread count is published for the launcher badge");
    await page.locator(".race-chat-dm-open").click();
    await page.locator(".race-chat-dm-message").first().waitFor({ state: "visible" });
    assert.equal(await page.locator(".race-chat-dm-day").count(), 1,
      label + ": private message history has a date separator");
    assert.ok(await page.locator(".race-chat-dm-message.is-grouped").count() > 0,
      label + ": consecutive messages are visually grouped");
    const jumpLatest = page.locator(".race-chat-dm-jump-latest");
    await jumpLatest.waitFor({ state: "hidden" });
    await page.locator(".race-chat-dm-feed").evaluate(node => { node.scrollTop = 0; node.dispatchEvent(new Event("scroll")); });
    await jumpLatest.waitFor({ state: "visible" });
    await jumpLatest.click();
    await jumpLatest.waitFor({ state: "hidden" });
    const lastMessage = page.locator(".race-chat-dm-message").last();
    await lastMessage.locator(".race-chat-dm-copy").click();
    assert.equal(await page.evaluate(() => window.__copiedMessage),
      "Odličan rezultat! Vidimo se na sljedećem treningu.",
      label + ": message copy control copies only the message text");

    const notificationButton = page.locator(".race-chat-notification-button");
    const notificationPanel = page.locator(".race-chat-notification-panel");
    await notificationButton.click();
    await notificationPanel.waitFor({ state: "visible" });
    await page.keyboard.press("Escape");
    await notificationPanel.waitFor({ state: "hidden" });
    assert.equal(await notificationButton.evaluate(node => document.activeElement === node), true,
      label + ": Escape closes notifications and restores focus to its trigger");
    await page.keyboard.press("Control+k");
    assert.equal(await page.locator(".race-chat-dm-conversation-search").evaluate(node => document.activeElement === node), true,
      label + ": Ctrl+K focuses private conversation search");
    if (viewport.width <= 640) {
      await page.locator(".race-chat-dm-open").first().click();
      await page.locator(".race-chat-dm-message").first().waitFor({ state: "visible" });
    }

    const panel = page.locator(".race-messenger-panel");
    const themeToggle = page.locator(".race-messenger-theme-toggle");
    await themeToggle.waitFor({ state: "visible" });
    assert.equal(await panel.getAttribute("data-theme"), "dark", label + ": premium dark theme is the default");
    const premiumSurface = await page.locator(".race-chat-dm-main").evaluate(node => getComputedStyle(node).backgroundImage);
    assert.ok(premiumSurface.includes("#0a1723") || premiumSurface.includes("10, 23, 35"), label + ": premium night palette is applied to the private chat surface");
    await themeToggle.click();
    assert.equal(await panel.getAttribute("data-theme"), "light", label + ": theme toggle activates light mode");
    assert.equal(await themeToggle.getAttribute("aria-pressed"), "false", label + ": light theme state is exposed accessibly");
    assert.equal(await page.evaluate(() => localStorage.getItem("race-chat-theme")), "light", label + ": theme preference is persisted");
    await themeToggle.click();
    assert.equal(await panel.getAttribute("data-theme"), "dark", label + ": theme toggle restores premium dark mode");
    const panelBox = await panel.boundingBox();
    assert.ok(panelBox && panelBox.width <= viewport.width + 1,
      label + ": chat panel fits the viewport");

    if (viewport.width >= 1100) {
      const desktop = page.locator(".race-chat-desktop-layout");
      assert.equal(await desktop.evaluate(node => getComputedStyle(node).display), "grid",
        label + ": desktop uses the three-column community workspace");
      assert.ok(await page.locator(".race-chat-desktop-sidebar").isVisible(),
        label + ": desktop navigation sidebar is visible");
      assert.ok(await page.locator(".race-chat-desktop-roster").isVisible(),
        label + ": desktop live participant sidebar is visible");
      const rosterSearch = page.locator(".race-chat-roster-search");
      await rosterSearch.fill("0042");
      assert.equal(await page.locator(".race-chat-roster-person").count(), 1,
        label + ": roster search matches a start number");
      await rosterSearch.fill("amar");
      assert.equal(await page.locator(".race-chat-roster-person").count(), 1,
        label + ": roster search matches a public display name");
      await rosterSearch.fill("nepostojeći");
      assert.equal(await page.locator(".race-chat-roster-person").count(), 0,
        label + ": roster search shows no unrelated participants");
      await rosterSearch.fill("");
      assert.equal(await page.locator(".race-chat-roster-person").count(), 3,
        label + ": clearing roster search restores all active participants");
    }

    if (viewport.width <= 640) {
      assert.ok(await page.locator(".race-chat-nav").isVisible(),
        label + ": mobile retains the conversation navigation after desktop layout is introduced");
      assert.equal(await page.locator(".race-chat-dm-sidebar").isVisible(), false,
        label + ": mobile thread view hides the conversation list");
      assert.equal(await page.locator(".race-chat-dm-main").isVisible(), true,
        label + ": mobile thread view shows the open conversation");
      await page.locator(".race-chat-dm-back").click();
      assert.equal(await page.locator(".race-chat-dm-sidebar").isVisible(), true,
        label + ": back button returns to the conversation list");
      assert.equal(await page.locator(".race-chat-dm-main").isVisible(), false,
        label + ": mobile list view hides the thread");
      await page.locator(".race-chat-dm-open").click();
      await page.locator(".race-chat-dm-message").first().waitFor({ state: "visible" });
    } else {
      const layout = await page.locator(".race-chat-dm-layout").evaluate(node => ({
        display: getComputedStyle(node).display,
        columns: getComputedStyle(node).gridTemplateColumns,
        sidebar: node.querySelector(".race-chat-dm-sidebar").getBoundingClientRect().width,
        main: node.querySelector(".race-chat-dm-main").getBoundingClientRect().width
      }));
      assert.equal(layout.display, "grid", label + ": desktop uses a two-column Messenger layout");
      assert.ok(layout.sidebar > 0 && layout.main > 0, label + ": desktop list and message pane are both visible");
    }

    const thumbsUp = page.locator(".race-chat-dm-reaction").filter({ hasText: "👍 2" });
    await thumbsUp.waitFor({ state: "visible" });
    await lastMessage.locator(".race-chat-dm-add-reaction").click();
    await lastMessage.locator(".race-chat-dm-reaction-picker").waitFor({ state: "visible" });
    await lastMessage.locator(".race-chat-dm-reaction-choice").filter({ hasText: "❤️" }).click();

    const heartReaction = page.locator(".race-chat-dm-reaction").filter({ hasText: "❤️ 1" });
    await heartReaction.waitFor({ state: "visible" });
    assert.equal(await heartReaction.getAttribute("aria-pressed"), "true",
      label + ": added reaction is marked as the current participant's reaction");

    await heartReaction.click();
    await page.waitForFunction(() =>
      !Array.from(document.querySelectorAll(".race-chat-dm-reaction"))
        .some(node => node.textContent.includes("❤️"))
    );
    const calls = await page.evaluate(() => window.__raceChatCalls.filter(call => call.action === "dm_react"));
    assert.equal(calls.length, 2, label + ": adding and removing a reaction call the backend exactly once each");
    assert.ok(calls.every(call =>
      call.conversation_id === "11111111-1111-4111-8111-111111111111" &&
      call.message_id === "22222222-2222-4222-8222-222222222222" &&
      call.reaction === "❤️"
    ), label + ": reaction requests are scoped to the selected message and conversation");
    assert.deepEqual(pageErrors, [], label + ": private reactions render without browser runtime errors");
  } finally {
    await page.close();
  }
}

try {
  await runViewport({ width: 1280, height: 900 }, "desktop-1280");
  await runViewport({ width: 1440, height: 900 }, "desktop-1440");
  await runViewport({ width: 1920, height: 1080 }, "desktop-1920");
  await runViewport({ width: 390, height: 844 }, "mobile");
  console.log("PASS: private chat reactions, conversation switching and responsive layout on desktop and mobile.");
} finally {
  await browser.close();
}
