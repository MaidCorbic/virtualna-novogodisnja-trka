(() => {
  "use strict";
  const panel = document.getElementById("baric-notice");
  if (!panel) return;
  const close = document.getElementById("baric-notice-close");
  const prev = document.getElementById("baric-notice-prev");
  const next = document.getElementById("baric-notice-next");
  const count = document.getElementById("baric-notice-page-count");
  const quickNav = document.getElementById("baric-notice-quick-nav");
  const contents = document.getElementById("baric-notice-contents");
  const searchInput = document.getElementById("baric-notice-search");
  const searchNext = document.getElementById("baric-notice-search-next");
  const searchStatus = document.getElementById("baric-notice-search-status");
  let searchMatches = [];
  let searchCursor = -1;
  const restart = document.getElementById("baric-notice-restart");
  const progress = document.getElementById("baric-notice-progress");
  const progressLabel = document.getElementById("baric-notice-progress-label");
  const progressKey = "vnt27-organizer-notice-last-page-v1";
  const quickDots = quickNav ? [...quickNav.querySelectorAll("[data-notice-jump]")] : [];
  const topline = panel.querySelector(".baric-notice__topline > span");
  const pages = [...panel.querySelectorAll("[data-baric-page]")];
  const pageViewport = panel.querySelector(".baric-notice__pages");
  const dismissedKey = "vnt27-organizer-notice-dismissed-session-v1";
  let current = 0;
  let previousBodyOverflow = "";
  let previousHtmlOverflow = "";
  let touchStartX = null;
  let touchStartY = null;
  let returnFocusTo = null;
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
    panel.dataset.currentPage = String(current + 1);
    if (progress) progress.value = current + 1;
    if (progressLabel) progressLabel.textContent = "Trenutna stranica: " + (current + 1) + " od " + pages.length;
    try { localStorage.setItem(progressKey, String(current)); } catch {}
    if (contents) contents.value = String(current);
    quickDots.forEach((dot, index) => {
      if (index === current) dot.setAttribute("aria-current", "page");
      else dot.removeAttribute("aria-current");
    });
  };
  const go = (direction) => {
    const target = current + direction;
    if (target < 0 || target >= pages.length) return;
    current = target;
    render(direction);
  };
  const dismiss = () => {
    panel.hidden = true;
    document.documentElement.classList.remove("baric-notice-open");
    document.documentElement.style.overflow = previousHtmlOverflow;
    document.body.style.overflow = previousBodyOverflow;
    try { sessionStorage.setItem(dismissedKey, "1"); } catch {}
    if (returnFocusTo && typeof returnFocusTo.focus === "function") returnFocusTo.focus({ preventScroll: true });
  };
  const show = () => {
    returnFocusTo = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    previousHtmlOverflow = document.documentElement.style.overflow;
    previousBodyOverflow = document.body.style.overflow;
    document.documentElement.classList.add("baric-notice-open");
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    panel.hidden = false;
    close.focus({ preventScroll: true });
  };
  close.addEventListener("click", dismiss);
  if (restart) restart.addEventListener("click", () => {
    current = 0;
    render(-1);
    pageViewport?.scrollTo({ top: 0, behavior: "smooth" });
  });
  if (contents) contents.addEventListener("change", () => {
    const target = Number(contents.value);
    if (!Number.isInteger(target) || target < 0 || target >= pages.length) return;
    const direction = target > current ? 1 : -1;
    current = target;
    render(direction);
  });
  const searchJournal = () => {
    const query = String(searchInput?.value || "").trim().toLocaleLowerCase("bs");
    if (!query) {
      if (searchStatus) searchStatus.textContent = "Unesi pojam za pretragu.";
      return;
    }
    if (!searchMatches.length || searchMatches[0].query !== query) {
      searchMatches = pages.flatMap((page, index) => page.textContent.toLocaleLowerCase("bs").includes(query) ? [{ index, query }] : []);
      searchCursor = -1;
    }
    if (!searchMatches.length) {
      if (searchStatus) searchStatus.textContent = "Nema rezultata za „" + query + "”.";
      return;
    }
    searchCursor = (searchCursor + 1) % searchMatches.length;
    const match = searchMatches[searchCursor];
    const direction = match.index > current ? 1 : -1;
    current = match.index;
    render(direction);
    if (searchStatus) searchStatus.textContent = "Rezultat " + (searchCursor + 1) + " od " + searchMatches.length + " · " + (pages[match.index].dataset.noticeLabel || "Stranica");
  };
  searchNext?.addEventListener("click", searchJournal);
  searchInput?.addEventListener("keydown", event => {
    if (event.key === "Enter") { event.preventDefault(); searchJournal(); }
  });
  prev.addEventListener("click", () => go(-1));
  next.addEventListener("click", () => go(1));
  quickDots.forEach(dot => dot.addEventListener("click", () => {
    const target = Number(dot.dataset.noticeJump);
    if (!Number.isInteger(target) || target < 0 || target >= pages.length || target === current) return;
    const direction = target > current ? 1 : -1;
    current = target;
    render(direction);
  }));
  panel.addEventListener("keydown", (event) => {
    if (event.key === "Escape") { event.preventDefault(); dismiss(); return; }
    if (event.key === "ArrowRight" || event.key === "PageDown") { event.preventDefault(); go(1); }
    if (event.key === "ArrowLeft" || event.key === "PageUp") { event.preventDefault(); go(-1); }
    if (event.key === "Home") { event.preventDefault(); current = 0; render(-1); }
    if (event.key === "End") { event.preventDefault(); current = pages.length - 1; render(1); }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "f") {
      event.preventDefault();
      searchInput?.focus();
    }
    if (event.key === "Tab") {
      const controls = [...panel.querySelectorAll('button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])')]
        .filter(control => !control.hidden && control.getClientRects().length);
      const first = controls[0], last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  });
  if (pageViewport) {
    pageViewport.addEventListener("touchstart", (event) => {
      if (event.touches.length !== 1) return;
      touchStartX = event.touches[0].clientX;
      touchStartY = event.touches[0].clientY;
    }, { passive: true });
    pageViewport.addEventListener("touchend", (event) => {
      if (touchStartX === null || !event.changedTouches.length) return;
      const dx = event.changedTouches[0].clientX - touchStartX;
      const dy = event.changedTouches[0].clientY - touchStartY;
      touchStartX = null;
      touchStartY = null;
      if (Math.abs(dx) < 55 || Math.abs(dx) < Math.abs(dy) * 1.25) return;
      const target = event.target instanceof Element ? event.target : null;
      if (target?.closest("a,button,input,select,textarea,[contenteditable=true]")) return;
      go(dx < 0 ? 1 : -1);
    }, { passive: true });
    pageViewport.addEventListener("touchcancel", () => {
      touchStartX = null;
      touchStartY = null;
    }, { passive: true });
  }
  // Public organizer announcement: show to every visitor once per browser session.
  try {
    const savedPage = Number(localStorage.getItem(progressKey));
    if (Number.isInteger(savedPage) && savedPage >= 0 && savedPage < pages.length) current = savedPage;
  } catch {}
  let dismissed = false;
  try { dismissed = sessionStorage.getItem(dismissedKey) === "1"; } catch {}
  render();
  if (!dismissed) window.setTimeout(show, 500);
})();
