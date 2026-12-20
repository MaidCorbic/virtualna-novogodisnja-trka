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
  const dismissedKey = "vnt27-organizer-notice-dismissed-session-v1";
  let current = 0;
  let previousBodyOverflow = "";
  let previousHtmlOverflow = "";
  const render = (direction = 0) => {
    pages.forEach((page, index) => {
      const active = index === current;
      page.classList.remove("is-turning-next", "is-turning-prev");
      page.classList.toggle("is-active", active);
      page.hidden = !active;
    });
    if (direction !== 0) {
      const activePage = pages[current];
      window.requestAnimationFrame(() => {
        activePage.classList.add(direction > 0 ? "is-turning-next" : "is-turning-prev");
      });
    }
    prev.disabled = current === 0;
    next.disabled = current === pages.length - 1;
    count.textContent = String(current + 1).padStart(2, "0") + " / " + String(pages.length).padStart(2, "0");
    if (topline) topline.textContent = pages[current]?.dataset.noticeLabel || "OBAVIJEST ORGANIZATORA";
  };
  const dismiss = () => {
    panel.hidden = true;
    document.documentElement.classList.remove("baric-notice-open");
    document.documentElement.style.overflow = previousHtmlOverflow;
    document.body.style.overflow = previousBodyOverflow;
    try { sessionStorage.setItem(dismissedKey, "1"); } catch {}
  };
  const show = () => {
    previousHtmlOverflow = document.documentElement.style.overflow;
    previousBodyOverflow = document.body.style.overflow;
    document.documentElement.classList.add("baric-notice-open");
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    panel.hidden = false;
    close.focus({ preventScroll: true });
  };
  close.addEventListener("click", dismiss);
  prev.addEventListener("click", () => {
    if (current > 0) { current--; render(-1); }
  });
  next.addEventListener("click", () => {
    if (current < pages.length - 1) { current++; render(1); }
  });
  panel.addEventListener("keydown", (event) => {
    if (event.key === "ArrowRight" && current < pages.length - 1) { current++; render(1); }
    if (event.key === "ArrowLeft" && current > 0) { current--; render(-1); }
    if (event.key === "Tab") {
      const controls = [close, prev, next].filter(control => control && !control.disabled);
      const first = controls[0], last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  });
  // Public organizer announcement: show to every visitor once per browser session.
  let dismissed = false;
  try { dismissed = sessionStorage.getItem(dismissedKey) === "1"; } catch {}
  render();
  if (!dismissed) window.setTimeout(show, 500);
})();