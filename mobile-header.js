(() => {
  "use strict";

  const header = document.querySelector(".site-header");
  const footer = document.querySelector(".site-footer");
  if (!header || !footer) return;

  const mobileQuery = window.matchMedia("(max-width: 760px)");
  let footerVisible = false;

  const applyHeaderVisibility = () => {
    const hide = mobileQuery.matches && footerVisible;
    header.classList.toggle("is-footer-visible", hide);
    header.setAttribute("aria-hidden", String(hide));
    if ("inert" in header) header.inert = hide;
  };

  const updateFooterVisibility = () => {
    if (!mobileQuery.matches) {
      footerVisible = false;
      applyHeaderVisibility();
      return;
    }
    const bounds = footer.getBoundingClientRect();
    const hideThreshold = Math.max(0, window.innerHeight * 0.88);
    footerVisible = bounds.top < hideThreshold && bounds.bottom > 0;
    applyHeaderVisibility();
  };

  window.addEventListener("scroll", updateFooterVisibility, { passive: true });
  window.addEventListener("resize", updateFooterVisibility, { passive: true });
  window.addEventListener("pageshow", updateFooterVisibility);

  const handleBreakpointChange = () => {
    updateFooterVisibility();
  };
  if (mobileQuery.addEventListener) mobileQuery.addEventListener("change", handleBreakpointChange);
  else mobileQuery.addListener(handleBreakpointChange);

  updateFooterVisibility();
})();
