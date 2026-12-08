(() => {
  "use strict";

  const main = document.getElementById("glavni-sadrzaj");
  if (!main) return;

  // One shared key works across desktop and mobile. Read the former mobile
  // key as a fallback so existing visitors keep their saved location.
  const storageKey = "vnt-last-section-v2";
  const legacyStorageKey = "vnt-mobile-last-section-v1";
  const sections = [
    ...main.querySelectorAll(":scope > section[id]"),
    document.querySelector(".site-footer")
  ].filter(Boolean);
  if (!sections.length) return;

  const navigation = performance.getEntriesByType?.("navigation")?.[0];
  const legacyNavigation = performance.navigation;
  const isReload = navigation
    ? navigation.type === "reload"
    : Boolean(legacyNavigation && legacyNavigation.type === 1);

  const readSavedPosition = () => {
    try {
      const current = JSON.parse(sessionStorage.getItem(storageKey) || "null");
      const legacy = current || JSON.parse(sessionStorage.getItem(legacyStorageKey) || "null");
      if (!legacy || typeof legacy.id !== "string" || !Number.isFinite(legacy.offset)) return null;
      return legacy;
    } catch {
      return null;
    }
  };

  let restorationPending = false;

  const findCurrentSection = () => {
    const probeOffset = Math.max(90, Math.min(150, window.innerHeight * 0.18));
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
    if (restorationPending) return;
    const section = findCurrentSection();
    if (!section) return;
    const sectionTop = section.getBoundingClientRect().top + window.scrollY;
    const offset = Math.max(0, window.scrollY - sectionTop);
    const value = {
      id: section.id || "__site-footer",
      offset: Math.round(offset),
      savedAt: Date.now()
    };
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(value));
      // Keep the legacy key current for older open tabs during this release.
      sessionStorage.setItem(legacyStorageKey, JSON.stringify(value));
    } catch {}
  };

  let scrollFrame = 0;
  let lastSavedAt = 0;
  const scheduleSave = () => {
    if (scrollFrame) return;
    scrollFrame = window.requestAnimationFrame(() => {
      scrollFrame = 0;
      const now = performance.now();
      if (now - lastSavedAt < 180) return;
      lastSavedAt = now;
      savePosition();
    });
  };

  window.addEventListener("scroll", scheduleSave, { passive: true });
  window.addEventListener("pagehide", savePosition);
  window.addEventListener("beforeunload", savePosition);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") savePosition();
  });

  // Restore the saved reading position on hard reload and after browser back/forward
  // navigation when the browser did not preserve the page from its BFCache.
  const navigationType = navigation?.type || "";
  const isHistoryReturn = navigationType === "back_forward";
  // A normal reload/new visit must always begin at the page header.
  // Restoring an old session position on reload can land near the footer and
  // make the header and the top navigation/categories appear to have vanished.
  // Keep restoration only for browser back/forward navigation.
  if (!isHistoryReturn) return;
  const saved = readSavedPosition();
  if (!saved) return;

  const target = sections.find(section => (section.id || "__site-footer") === saved.id);
  if (!target) return;
  restorationPending = true;

  let cancelled = false;
  let correctionTimer = 0;
  let resizeObserver = null;

  const stopCorrection = () => {
    if (cancelled) return;
    cancelled = true;
    restorationPending = false;
    if (correctionTimer) window.clearTimeout(correctionTimer);
    resizeObserver?.disconnect();
    window.removeEventListener("touchstart", stopCorrection, true);
    window.removeEventListener("wheel", stopCorrection, true);
    window.removeEventListener("pointerdown", stopCorrection, true);
    window.removeEventListener("keydown", stopCorrection, true);
  };

  const restorePosition = () => {
    if (cancelled) return;
    const sectionTop = target.getBoundingClientRect().top + window.scrollY;
    const maxOffset = Math.max(0, target.scrollHeight - 1);
    const offset = Math.min(Math.max(0, saved.offset), maxOffset);
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    window.scrollTo({ top: Math.min(maxScroll, Math.max(0, sectionTop + offset)), behavior: "auto" });
  };

  const startCorrectionWindow = () => {
    if (cancelled) return;
    restorePosition();
    document.querySelector(".site-header")?.classList.add("santa-return-arrival");
    window.setTimeout(() => document.querySelector(".site-header")?.classList.remove("santa-return-arrival"), 1450);

    // Re-correct shifts from fonts, images and deferred section content.
    if ("ResizeObserver" in window) {
      resizeObserver = new ResizeObserver(restorePosition);
      resizeObserver.observe(main);
    }
    correctionTimer = window.setTimeout(stopCorrection, 4200);
    window.addEventListener("touchstart", stopCorrection, { once: true, capture: true, passive: true });
    window.addEventListener("wheel", stopCorrection, { once: true, capture: true, passive: true });
    window.addEventListener("pointerdown", stopCorrection, { once: true, capture: true });
    window.addEventListener("keydown", stopCorrection, { once: true, capture: true });
  };

  window.addEventListener("pageshow", event => {
    if (cancelled) return;
    if (event.persisted) {
      // BFCache keeps the exact scroll position, but re-trigger the festive
      // entrance cue without changing the restored scroll position.
      document.querySelector(".site-header")?.classList.add("santa-return-arrival");
      window.setTimeout(() => document.querySelector(".site-header")?.classList.remove("santa-return-arrival"), 1450);
      return;
    }
    const waitForFonts = document.fonts?.ready || Promise.resolve();
    waitForFonts.catch(() => {}).then(() => {
      window.requestAnimationFrame(() => window.requestAnimationFrame(startCorrectionWindow));
    });
  }, { once: true });
})();