(() => {
  "use strict";

  const nav = document.getElementById("glavna-navigacija");
  const main = document.getElementById("glavni-sadrzaj");
  if (!nav || !main) return;

  const links = Array.from(nav.querySelectorAll('a[href^="#"]'));
  const entries = [];
  const seen = new Set();

  links.forEach((link) => {
    const raw = link.getAttribute("href");
    if (!raw || raw === "#") return;
    let id;
    try { id = decodeURIComponent(raw.slice(1)); } catch (_) { id = raw.slice(1); }
    const target = document.getElementById(id);
    if (!target || !main.contains(target) || seen.has(id)) return;
    seen.add(id);
    entries.push({ id, target });
  });

  // Navigation groups are organized by purpose, not page order. Sort targets
  // by their actual position in the document before determining the active one.
  entries.sort((a, b) => {
    if (a.target === b.target) return 0;
    return a.target.compareDocumentPosition(b.target) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
  });

  if (!entries.length) return;

  const header = document.querySelector(".site-header");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  // Keep native anchor navigation, but account for the sticky/fixed header.
  const updateOffset = () => {
    const headerHeight = header ? Math.ceil(header.getBoundingClientRect().height) : 0;
    const offset = Math.max(76, headerHeight + 14);
    document.documentElement.style.setProperty("--scrollspy-offset", offset + "px");
    document.documentElement.style.scrollPaddingTop = offset + "px";
  };

  let activeId = "";
  let ticking = false;

  const setActive = (id) => {
    if (!id) return;
    const changed = id !== activeId;
    activeId = id;

    links.forEach((link) => {
      let linkId = "";
      try { linkId = decodeURIComponent((link.getAttribute("href") || "").slice(1)); }
      catch (_) { linkId = (link.getAttribute("href") || "").slice(1); }

      const active = linkId === id;
      link.classList.toggle("is-scrollspy-active", active);
      if (active) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });

    // Keep the address-bar fragment synchronized with the section in view.
    // replaceState avoids adding one browser-history entry for every section
    // crossed while scrolling and does not trigger a page reload or hashchange.
    const nextHash = "#" + encodeURIComponent(id);
    if (changed && window.location.hash !== nextHash) {
      window.history.replaceState(
        window.history.state,
        "",
        window.location.pathname + window.location.search + nextHash
      );
    }
  };

  const updateActiveSection = () => {
    ticking = false;
    const marker = (header ? header.getBoundingClientRect().bottom : 0) + 115;
    let current = entries[0];

    for (const entry of entries) {
      const rect = entry.target.getBoundingClientRect();
      if (rect.top <= marker) current = entry;
      else break;
    }

    // At the very bottom, keep the final in-page destination active.
    const nearBottom = window.scrollY + window.innerHeight >=
      document.documentElement.scrollHeight - 4;
    if (nearBottom) current = entries[entries.length - 1];

    setActive(current.id);
  };

  const requestUpdate = () => {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(updateActiveSection);
  };

  // A click should update the highlight immediately; the scroll handler then
  // keeps it synchronized while the page moves.
  nav.addEventListener("click", (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || !nav.contains(link)) return;
    const id = link.getAttribute("href").slice(1);
    if (document.getElementById(id)) setActive(id);
  });

  window.addEventListener("scroll", requestUpdate, { passive: true });
  window.addEventListener("resize", () => {
    updateOffset();
    requestUpdate();
  }, { passive: true });
  window.addEventListener("hashchange", requestUpdate);
  window.addEventListener("load", requestUpdate, { once: true });

  // Smooth scrolling is disabled automatically for users who request reduced motion.
  document.documentElement.classList.toggle("scrollspy-reduced-motion", reducedMotion.matches);
  if (reducedMotion.addEventListener) {
    reducedMotion.addEventListener("change", (event) => {
      document.documentElement.classList.toggle("scrollspy-reduced-motion", event.matches);
    });
  }

  updateOffset();
  requestUpdate();
  window.setTimeout(requestUpdate, 250);
})();