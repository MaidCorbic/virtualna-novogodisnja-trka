(() => {
  "use strict";

  // Santa is a time-based decoration in the sticky mobile header.
  // Scrolling must not hide the header or pause its animation.
  const header = document.querySelector(".site-header");
  if (!header) return;

  header.classList.remove("is-footer-visible");
  header.setAttribute("aria-hidden", "false");
  if ("inert" in header) header.inert = false;
})();
