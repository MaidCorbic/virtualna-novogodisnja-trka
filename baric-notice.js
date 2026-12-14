(() => {
  "use strict";
  const panel = document.getElementById("baric-notice");
  if (!panel) return;
  const close = document.getElementById("baric-notice-close");
  const prev = document.getElementById("baric-notice-prev");
  const next = document.getElementById("baric-notice-next");
  const count = document.getElementById("baric-notice-page-count");
  const pages = [...panel.querySelectorAll("[data-baric-page]")];
  const storageKey = "vnt27-baric-notice-dismissed-until";
  let current = 0;

  const render = () => {
    pages.forEach((page, index) => {
      const active = index === current;
      page.classList.toggle("is-active", active);
      page.hidden = !active;
    });
    prev.disabled = current === 0;
    next.disabled = current === pages.length - 1;
    count.textContent = String(current + 1).padStart(2, "0") + " / " + String(pages.length).padStart(2, "0");
  };
  const dismiss = () => {
    panel.hidden = true;
    try { localStorage.setItem(storageKey, String(Date.now() + 7 * 24 * 60 * 60 * 1000)); } catch {}
  };
  close.addEventListener("click", dismiss);
  prev.addEventListener("click", () => { current = Math.max(0, current - 1); render(); });
  next.addEventListener("click", () => { current = Math.min(pages.length - 1, current + 1); render(); });
  panel.addEventListener("keydown", (event) => {
    if (event.key === "Escape") dismiss();
    if (event.key === "ArrowRight") { current = Math.min(pages.length - 1, current + 1); render(); }
    if (event.key === "ArrowLeft") { current = Math.max(0, current - 1); render(); }
  });
  let dismissedUntil = 0;
  try { dismissedUntil = Number(localStorage.getItem(storageKey)) || 0; } catch {}
  render();
  if (Date.now() >= dismissedUntil) window.setTimeout(() => { panel.hidden = false; }, 1100);
})();