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

  if ("IntersectionObserver" in window) {
    const footerObserver = new IntersectionObserver((entries) => {
      footerVisible = entries.some((entry) => entry.isIntersecting && entry.intersectionRatio > 0);
      applyHeaderVisibility();
    }, {
      root: null,
      threshold: 0,
      rootMargin: "0px 0px 0px 0px"
    });
    footerObserver.observe(footer);
  } else {
    const updateFooterVisibility = () => {
      const bounds = footer.getBoundingClientRect();
      footerVisible = bounds.top < window.innerHeight && bounds.bottom > 0;
      applyHeaderVisibility();
    };
    window.addEventListener("scroll", updateFooterVisibility, { passive: true });
    window.addEventListener("resize", updateFooterVisibility, { passive: true });
    updateFooterVisibility();
  }

  const handleBreakpointChange = () => {
    if (!mobileQuery.matches) footerVisible = false;
    applyHeaderVisibility();
  };
  if (mobileQuery.addEventListener) mobileQuery.addEventListener("change", handleBreakpointChange);
  else mobileQuery.addListener(handleBreakpointChange);

  window.addEventListener("pageshow", () => {
    footerVisible = false;
    applyHeaderVisibility();
  });

  applyHeaderVisibility();
})();
