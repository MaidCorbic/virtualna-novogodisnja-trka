(() => {
  "use strict";
  const panel = document.getElementById("baric-notice");
  if (!panel) return;
  const close = document.getElementById("baric-notice-close");
  const prev = document.getElementById("baric-notice-prev");
  const next = document.getElementById("baric-notice-next");
  const count = document.getElementById("baric-notice-page-count");
  const topline = panel.querySelector(".baric-notice__topline > span");
  const pages = [...panel.querySelectorAll("[data-baric-page]")];
  let current = 0;
  let previousScrollY = 0;
  let previousBodyPosition = "";
  let previousBodyTop = "";
  let previousBodyWidth = "";

  const lockPageScroll = () => {
    previousScrollY = window.scrollY || window.pageYOffset || 0;
    previousBodyPosition = document.body.style.position;
    previousBodyTop = document.body.style.top;
    previousBodyWidth = document.body.style.width;
    document.body.style.position = "fixed";
    document.body.style.top = "-" + previousScrollY + "px";
    document.body.style.width = "100%";
    document.documentElement.classList.add("baric-notice-open");
  };
  const unlockPageScroll = () => {
    document.body.style.position = previousBodyPosition;
    document.body.style.top = previousBodyTop;
    document.body.style.width = previousBodyWidth;
    document.documentElement.classList.remove("baric-notice-open");
    window.scrollTo(0, previousScrollY);
  };

  const render = () => {
    pages.forEach((page, index) => {
      const active = index === current;
      page.classList.toggle("is-active", active);
      page.hidden = !active;
    });
    prev.disabled = current === 0;
    next.disabled = current === pages.length - 1;
    count.textContent = String(current + 1).padStart(2, "0") + " / " + String(pages.length).padStart(2, "0");
    if (topline) topline.textContent = pages[current]?.dataset.noticeLabel || "OBAVIJEST ORGANIZATORA";
  };
  const dismiss = () => {
    // Close only for the current page view. A reload starts a fresh view
    // and displays the notice again on desktop and mobile.
    panel.hidden = true;
    unlockPageScroll();
  };
  close.addEventListener("click", dismiss);
  prev.addEventListener("click", () => { current = Math.max(0, current - 1); render(); });
  next.addEventListener("click", () => { current = Math.min(pages.length - 1, current + 1); render(); });
  panel.addEventListener("keydown", (event) => {
    if (event.key === "Escape") dismiss();
    if (event.key === "ArrowRight") { current = Math.min(pages.length - 1, current + 1); render(); }
    if (event.key === "ArrowLeft") { current = Math.max(0, current - 1); render(); }
  });
  // Remove the legacy seven-day dismissal preference, if an earlier
  // version of the notice stored one. It must never suppress future visits.
  try { localStorage.removeItem("vnt27-baric-notice-dismissed-until"); } catch {}
  render();
  window.setTimeout(() => {
    panel.hidden = false;
    lockPageScroll();
    close?.focus({ preventScroll: true });
  }, 500);
})();