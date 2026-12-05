(() => {
  "use strict";

  // Hide the sticky header while the footer is in view, so the bottom of the
  // page remains uncluttered. The header returns as soon as the footer leaves.
  const header = document.querySelector(".site-header");
  const footer = document.querySelector("footer.site-footer");
  if (!header || !footer) return;

  const menu = document.getElementById("glavna-navigacija");
  const menuButton = document.querySelector(".menu-toggle");

  const setFooterState = (visible) => {
    const isVisible = Boolean(visible);
    header.classList.toggle("is-footer-visible", isVisible);
    header.setAttribute("aria-hidden", String(isVisible));
    if ("inert" in header) header.inert = isVisible;

    if (isVisible && menu && menuButton) {
      menu.classList.remove("is-open");
      menuButton.setAttribute("aria-expanded", "false");
    }
  };

  setFooterState(false);

  if ("IntersectionObserver" in window) {
    const footerObserver = new IntersectionObserver((entries) => {
      const entry = entries[0];
      if (entry) setFooterState(entry.isIntersecting);
    }, { threshold: 0.01 });

    footerObserver.observe(footer);
  } else {
    let scheduled = false;
    const checkFooter = () => {
      scheduled = false;
      const rect = footer.getBoundingClientRect();
      setFooterState(rect.top < window.innerHeight && rect.bottom > 0);
    };
    window.addEventListener("scroll", () => {
      if (scheduled) return;
      scheduled = true;
      window.requestAnimationFrame(checkFooter);
    }, { passive: true });
    window.addEventListener("resize", checkFooter, { passive: true });
    checkFooter();
  }
})();
