(() => {
  "use strict";

  const mobileQuery = window.matchMedia("(max-width: 760px), (hover: none) and (pointer: coarse)");
  const main = document.getElementById("glavni-sadrzaj");
  if (!mobileQuery.matches || !main) return;

  const storageKey = "vnt-mobile-last-section-v1";
  const sections = Array.from(main.querySelectorAll(":scope > section[id]"));
  if (!sections.length) return;

  const navigation = performance.getEntriesByType?.("navigation")?.[0];
  const legacyNavigation = performance.navigation;
  const isReload = navigation
    ? navigation.type === "reload"
    : Boolean(legacyNavigation && legacyNavigation.type === 1);

  const readSavedPosition = () => {
    try {
      const value = JSON.parse(sessionStorage.getItem(storageKey) || "null");
      if (!value || typeof value.id !== "string" || !Number.isFinite(value.offset)) return null;
      return value;
    } catch {
      return null;
    }
  };

  const findCurrentSection = () => {
    const probeOffset = Math.max(70, Math.min(110, window.innerHeight * 0.16));
    const probeY = window.scrollY + probeOffset;
    let selected = sections[0];

    for (const section of sections) {
      if (!section.getClientRects().length) continue;
      const top = section.getBoundingClientRect().top + window.scrollY;
      if (top > probeY) break;
      selected = section;
    }
    return selected;
  };

  const savePosition = () => {
    if (!mobileQuery.matches) return;
    const section = findCurrentSection();
    if (!section) return;

    const sectionTop = section.getBoundingClientRect().top + window.scrollY;
    const offset = Math.max(0, Math.min(section.scrollHeight, window.scrollY - sectionTop));
    try {
      sessionStorage.setItem(storageKey, JSON.stringify({
        id: section.id,
        offset: Math.round(offset),
        savedAt: Date.now()
      }));
    } catch {}
  };

  let scrollFrame = 0;
  let lastSavedAt = 0;
  const scheduleSave = () => {
    if (scrollFrame) return;
    scrollFrame = window.requestAnimationFrame(() => {
      scrollFrame = 0;
      const now = performance.now();
      if (now - lastSavedAt < 220) return;
      lastSavedAt = now;
      savePosition();
    });
  };

  window.addEventListener("scroll", scheduleSave, { passive: true });
  window.addEventListener("pagehide", savePosition);
  window.addEventListener("beforeunload", savePosition);

  // Restore only on an actual refresh. Normal links, explicit anchors and
  // back/forward navigation keep their native browser behaviour.
  if (!isReload) return;
  const saved = readSavedPosition();
  if (!saved) return;

  const target = sections.find((section) => section.id === saved.id);
  if (!target) return;

  let cancelled = false;
  let correctionTimer = 0;
  let resizeObserver = null;

  const stopCorrection = () => {
    cancelled = true;
    if (correctionTimer) window.clearTimeout(correctionTimer);
    resizeObserver?.disconnect();
    window.removeEventListener("touchstart", stopCorrection, true);
    window.removeEventListener("wheel", stopCorrection, true);
    window.removeEventListener("pointerdown", stopCorrection, true);
    window.removeEventListener("keydown", stopCorrection, true);
  };

  const restorePosition = () => {
    if (cancelled || !mobileQuery.matches) return;
    const sectionTop = target.getBoundingClientRect().top + window.scrollY;
    const maxOffset = Math.max(0, target.scrollHeight - 1);
    const offset = Math.min(Math.max(0, saved.offset), maxOffset);
    window.scrollTo({ top: Math.max(0, sectionTop + offset), behavior: "auto" });
  };

  const startCorrectionWindow = () => {
    if (cancelled) return;
    restorePosition();

    // Late-loading fonts and section data can shift content above the saved
    // section. Correct that shift briefly, but stop as soon as the user acts.
    if ("ResizeObserver" in window) {
      resizeObserver = new ResizeObserver(restorePosition);
      resizeObserver.observe(main);
    }
    correctionTimer = window.setTimeout(stopCorrection, 3600);
    window.addEventListener("touchstart", stopCorrection, { once: true, capture: true, passive: true });
    window.addEventListener("wheel", stopCorrection, { once: true, capture: true, passive: true });
    window.addEventListener("pointerdown", stopCorrection, { once: true, capture: true });
    window.addEventListener("keydown", stopCorrection, { once: true, capture: true });
  };

  window.addEventListener("pageshow", (event) => {
    if (event.persisted || cancelled) return;
    const waitForFonts = document.fonts?.ready || Promise.resolve();
    waitForFonts.catch(() => {}).then(() => {
      window.requestAnimationFrame(() => window.requestAnimationFrame(startCorrectionWindow));
    });
  }, { once: true });
})();
