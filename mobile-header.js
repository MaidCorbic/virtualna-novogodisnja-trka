(() => {
  "use strict";

  const header = document.querySelector(".site-header");
  const footer = document.querySelector("footer.site-footer");
  if (!header || !footer) return;

  const menu = document.getElementById("glavna-navigacija");
  const menuButton = document.querySelector(".menu-toggle");
  const accessibilityPanel = document.getElementById("a11y-panel");
  let frame = 0;
  let lastFooterState = null;

  const setFooterState = visible => {
    const isVisible = Boolean(visible);
    if (isVisible === lastFooterState) return;
    lastFooterState = isVisible;
    const preserveOpenMenu = isVisible && menu?.classList.contains("is-open");
    header.classList.toggle("is-footer-visible", isVisible);
    if (preserveOpenMenu) header.classList.remove("is-footer-visible");
    header.setAttribute("aria-hidden", String(isVisible && !preserveOpenMenu));
    if ("inert" in header) header.inert = isVisible && !preserveOpenMenu;

    if (isVisible) {
      const menuIsOpen = menu?.classList.contains("is-open");
      if (menu && menuButton && !menuIsOpen) {
        menu.classList.remove("is-open");
        menuButton.setAttribute("aria-expanded", "false");
      } else if (menuIsOpen) {
        // Footer geometry can overlap a long mobile drawer while it is open; keep the drawer visible.
        header.classList.remove("is-footer-visible");
      }
      if (accessibilityPanel && !preserveOpenMenu) accessibilityPanel.open = false;
    }
  };

  // Geometry checks on every scroll/resize are the reliable source of truth.
  // IntersectionObserver is retained as an extra prompt for browsers that support it.
  const checkFooter = () => {
    frame = 0;
    const rect = footer.getBoundingClientRect();
    setFooterState(rect.top < window.innerHeight && rect.bottom > 0);
  };
  const scheduleCheck = () => {
    if (frame) return;
    frame = window.requestAnimationFrame(checkFooter);
  };

  const syncOpenMenu = () => {
    window.requestAnimationFrame(() => {
      const isOpen = menu?.classList.contains("is-open") || menuButton?.getAttribute("aria-expanded") === "true";
      if (isOpen) {
        header.classList.remove("is-footer-visible");
        header.setAttribute("aria-hidden", "false");
        if ("inert" in header) header.inert = false;
      } else {
        lastFooterState = null;
        scheduleCheck();
      }
    });
  };
  menuButton?.addEventListener("click", syncOpenMenu);
  if (menu && "MutationObserver" in window) {
    const menuStateObserver = new MutationObserver(syncOpenMenu);
    menuStateObserver.observe(menu, { attributes: true, attributeFilter: ["class"] });
  }

  window.addEventListener("scroll", scheduleCheck, { passive: true });
  window.addEventListener("resize", scheduleCheck, { passive: true });
  window.addEventListener("pageshow", scheduleCheck);
  window.addEventListener("load", scheduleCheck, { once: true });

  if ("IntersectionObserver" in window) {
    const footerObserver = new IntersectionObserver(scheduleCheck, { threshold: 0 });
    footerObserver.observe(footer);
  }

  scheduleCheck();
})();