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
  const soundToggle = document.getElementById("baric-notice-sound");
  const finishClose = document.getElementById("baric-notice-finish-close");
  const bookmarkButton = document.getElementById("baric-notice-bookmark");
  const bookmarkJump = document.getElementById("baric-notice-bookmark-jump");
  const fontDown = document.getElementById("baric-notice-font-down");
  const fontUp = document.getElementById("baric-notice-font-up");
  const shareButton = document.getElementById("baric-notice-share");
  const printButton = document.getElementById("baric-notice-print");
  const copyPageButton = document.getElementById("baric-notice-copy-page");
  const actionStatus = document.getElementById("baric-notice-action-status");
  const fontSizeKey = "vnt27-organizer-notice-font-size-v1";
  const bookmarkKey = "vnt27-organizer-notice-bookmark-v1";
  let fontSize = 17;
  let bookmarkedPage = null;
  let soundEnabled = true;
  let audioContext = null;
  let searchMatches = [];
  let searchCursor = -1;
  const restart = document.getElementById("baric-notice-restart");
  const progress = document.getElementById("baric-notice-progress");
  const progressLabel = document.getElementById("baric-notice-progress-label");
  const progressKey = "vnt27-organizer-notice-last-page-v1";
  const quickDots = quickNav ? [...quickNav.querySelectorAll("[data-notice-jump]")] : [];
  const topline = panel.querySelector(".baric-notice__topline > span");
  const pages = [...panel.querySelectorAll("[data-baric-page]")];
  const liveNoticeList = document.getElementById("baric-notice-live-list");
  const pageViewport = panel.querySelector(".baric-notice__pages");
  const dismissedKey = "vnt27-whats-new-seen-v1";
  let current = 0;
  let previousBodyOverflow = "";
  let previousHtmlOverflow = "";
  let touchStartX = null;
  let touchStartY = null;
  let returnFocusTo = null;
  const playPaperSound = () => {
    if (!soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      audioContext ||= new AudioCtx();
      if (audioContext.state === "suspended") audioContext.resume();
      const duration = 0.16, frames = Math.floor(audioContext.sampleRate * duration);
      const buffer = audioContext.createBuffer(1, frames, audioContext.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < frames; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / frames) * 0.22;
      const source = audioContext.createBufferSource();
      const filter = audioContext.createBiquadFilter();
      const gain = audioContext.createGain();
      filter.type = "lowpass"; filter.frequency.value = 1700;
      gain.gain.setValueAtTime(0.0001, audioContext.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.12, audioContext.currentTime + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + duration);
      source.buffer = buffer; source.connect(filter); filter.connect(gain); gain.connect(audioContext.destination);
      source.start(); source.stop(audioContext.currentTime + duration);
    } catch {}
  };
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
    if (finishClose) finishClose.hidden = current !== pages.length - 1;
    if (bookmarkButton) {
      const isBookmarked = bookmarkedPage === current;
      bookmarkButton.textContent = isBookmarked ? "★ Sačuvano" : "☆ Sačuvaj stranicu";
      bookmarkButton.setAttribute("aria-pressed", String(isBookmarked));
    }
    if (bookmarkJump) bookmarkJump.hidden = bookmarkedPage === null;
    panel.style.setProperty("--notice-reading-font-size", fontSize + "px");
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
    playPaperSound();
    render(direction);
  };
  const dismiss = () => {
    // Always force the dialog closed. The CSS hidden-state rule below is a
    // second independent guard against layout rules overriding [hidden].
    panel.hidden = true;
    panel.setAttribute("hidden", "");
    panel.setAttribute("aria-hidden", "true");
    panel.inert = true;
    panel.style.setProperty("display", "none", "important");
    document.documentElement.classList.remove("baric-notice-open");
    document.documentElement.style.overflow = previousHtmlOverflow;
    document.body.style.overflow = previousBodyOverflow;
    try { localStorage.setItem(dismissedKey, "1"); } catch {}
    if (returnFocusTo && typeof returnFocusTo.focus === "function") {
      try { returnFocusTo.focus({ preventScroll: true }); } catch { returnFocusTo.focus(); }
    }
  };
  // Expose one stable close action and bind it directly to both controls.
  // This avoids depending solely on delegated bubbling through nested UI.
  window.dismissBaricNotice = dismiss;
  if (close) close.onclick = event => { event.preventDefault(); dismiss(); };
  if (finishClose) finishClose.onclick = event => { event.preventDefault(); dismiss(); };
  const show = () => {
    returnFocusTo = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    previousHtmlOverflow = document.documentElement.style.overflow;
    previousBodyOverflow = document.body.style.overflow;
    document.documentElement.classList.add("baric-notice-open");
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    panel.style.removeProperty("display");
    panel.hidden = false;
    panel.removeAttribute("aria-hidden");
    panel.inert = false;
    close?.focus({ preventScroll: true });
  };
  const handleCloseActivation = event => {
    const target = event.target instanceof Element ? event.target : event.target?.parentElement;
    const closeControl = target?.closest("#baric-notice-close, #baric-notice-finish-close");
    if (!closeControl || !panel.contains(closeControl)) return;
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation?.();
    dismiss();
  };
  // Delegate at document capture level so close works even if a child layer
  // or another component intercepts bubbling inside the dialog.
  document.addEventListener("click", handleCloseActivation, true);
  close?.addEventListener("pointerup", handleCloseActivation, true);
  finishClose?.addEventListener("pointerup", handleCloseActivation, true);
  close?.addEventListener("click", handleCloseActivation, true);
  finishClose?.addEventListener("click", handleCloseActivation, true);
  soundToggle?.addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    soundToggle.setAttribute("aria-pressed", String(soundEnabled));
    soundToggle.textContent = soundEnabled ? "Zvuk: uključen" : "Zvuk: isključen";
    soundToggle.setAttribute("aria-label", soundEnabled ? "Isključi zvuk listanja" : "Uključi zvuk listanja");
    if (soundEnabled) playPaperSound();
  });
  const currentPageText = () => {
    const page = pages[current];
    return [page?.querySelector("h2")?.textContent || "Obavijest organizatora", page?.innerText || ""].join("\n\n").trim();
  };
  copyPageButton?.addEventListener("click", async () => {
    const text = currentPageText();
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        if (actionStatus) actionStatus.textContent = "Sadržaj stranice je kopiran.";
      } else {
        const field = document.createElement("textarea");
        field.value = text;
        field.setAttribute("readonly", "");
        field.style.position = "fixed";
        field.style.opacity = "0";
        document.body.appendChild(field);
        field.select();
        const copied = document.execCommand("copy");
        field.remove();
        if (actionStatus) actionStatus.textContent = copied ? "Sadržaj stranice je kopiran." : "Kopiranje nije podržano u ovom pregledniku.";
      }
    } catch {
      if (actionStatus) actionStatus.textContent = "Kopiranje trenutno nije uspjelo.";
    }
  });
  shareButton?.addEventListener("click", async () => {
    const title = pages[current]?.querySelector("h2")?.textContent || "Obavijest organizatora";
    const url = window.location.href.split("#")[0] + "#obavijest-organizatora";
    const payload = { title, text: currentPageText(), url };
    try {
      if (navigator.share) await navigator.share(payload);
      else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(payload.text + "\n\n" + url);
        if (actionStatus) actionStatus.textContent = "Tekst stranice i link su kopirani.";
      } else {
        if (actionStatus) actionStatus.textContent = "Dijeljenje nije podržano u ovom pregledniku.";
      }
    } catch (error) {
      if (error?.name !== "AbortError" && actionStatus) actionStatus.textContent = "Dijeljenje trenutno nije uspjelo.";
    }
  });
  printButton?.addEventListener("click", () => {
    const page = pages[current];
    if (!page) return;
    const printWindow = window.open("", "_blank", "width=900,height=700");
    if (!printWindow) {
      if (actionStatus) actionStatus.textContent = "Preglednik je blokirao prozor za štampu. Dozvoli iskačuće prozore pa pokušaj ponovo.";
      return;
    }
    const title = page.querySelector("h2")?.textContent || "Obavijest organizatora";
    printWindow.document.write("<!doctype html><html lang=\"bs\"><head><meta charset=\"utf-8\"><style>body{max-width:760px;margin:40px auto;padding:0 24px;color:#30291f;font:17px/1.65 Georgia,serif}h2{font-size:30px;line-height:1.2}p{margin:0 0 16px}strong{color:#183c55}@media print{body{margin:15mm auto}}</style></head><body>" + page.innerHTML + "</body></html>");
    printWindow.document.title = title;
    printWindow.document.close();
    printWindow.focus();
    printWindow.onload = () => printWindow.print();
    if (actionStatus) actionStatus.textContent = "Otvoren je prikaz za štampu ili čuvanje u PDF-u.";
  });
  bookmarkButton?.addEventListener("click", () => {
    bookmarkedPage = bookmarkedPage === current ? null : current;
    try {
      if (bookmarkedPage === null) localStorage.removeItem(bookmarkKey);
      else localStorage.setItem(bookmarkKey, String(bookmarkedPage));
    } catch {}
    render();
  });
  bookmarkJump?.addEventListener("click", () => {
    if (bookmarkedPage === null || !pages[bookmarkedPage]) return;
    const direction = bookmarkedPage > current ? 1 : -1;
    current = bookmarkedPage; playPaperSound(); render(direction);
  });
  const setFontSize = nextSize => {
    fontSize = Math.max(15, Math.min(22, nextSize));
    try { localStorage.setItem(fontSizeKey, String(fontSize)); } catch {}
    render();
  };
  fontDown?.addEventListener("click", () => setFontSize(fontSize - 1));
  fontUp?.addEventListener("click", () => setFontSize(fontSize + 1));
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
    playPaperSound();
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
    playPaperSound();
    render(direction);
    if (searchStatus) searchStatus.textContent = "Rezultat " + (searchCursor + 1) + " od " + searchMatches.length + " · " + (pages[match.index].dataset.noticeLabel || "Stranica");
  };
  searchNext?.addEventListener("click", searchJournal);
  searchInput?.addEventListener("keydown", event => {
    if (event.key === "Enter") { event.preventDefault(); searchJournal(); }
  });
  prev.addEventListener("click", () => go(-1));
  next.addEventListener("click", () => { if (pages.length <= 1) dismiss(); else go(1); });
  quickDots.forEach(dot => dot.addEventListener("click", () => {
    const target = Number(dot.dataset.noticeJump);
    if (!Number.isInteger(target) || target < 0 || target >= pages.length || target === current) return;
    const direction = target > current ? 1 : -1;
    current = target;
    playPaperSound();
    render(direction);
  }));
  panel.addEventListener("keydown", (event) => {
    if (event.key === "Escape") { event.preventDefault(); dismiss(); return; }
    if (event.key === "ArrowRight" || event.key === "PageDown") { event.preventDefault(); go(1); }
    if (event.key === "ArrowLeft" || event.key === "PageUp") { event.preventDefault(); go(-1); }
    if (event.key === "Home") { event.preventDefault(); current = 0; playPaperSound(); render(-1); }
    if (event.key === "End") { event.preventDefault(); current = pages.length - 1; playPaperSound(); render(1); }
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
  // Load and filter active organizer announcements from the existing public table.
  const liveSearch = document.getElementById("baric-notice-live-search");
  const liveFilter = document.getElementById("baric-notice-live-filter");
  const liveCount = document.getElementById("baric-notice-live-count");
  const liveRefresh = document.getElementById("baric-notice-live-refresh");
  const liveReset = document.getElementById("baric-notice-live-reset");
  let liveNotices = [];
  let liveLoading = false;
  const renderLiveNotices = () => {
    if (!liveNoticeList) return;
    const query = String(liveSearch?.value || "").trim().toLocaleLowerCase("bs");
    const category = liveFilter?.value || "all";
    const filtered = liveNotices.filter((notice) => {
      const matchesCategory = category === "all" || notice.notice_type === category;
      const haystack = [notice.title, notice.message].join(" ").toLocaleLowerCase("bs");
      return matchesCategory && (!query || haystack.includes(query));
    });
    liveNoticeList.replaceChildren();
    if (liveCount) liveCount.textContent = filtered.length + " od " + liveNotices.length + " obavijesti";
    if (!filtered.length) {
      const empty = document.createElement("p");
      empty.className = "baric-notice__note";
      empty.textContent = liveNotices.length ? "Nema obavijesti koje odgovaraju odabranim filterima." : "Trenutno nema novih aktivnih obavijesti. Sve važne novosti bit će objavljene na ovom mjestu.";
      liveNoticeList.appendChild(empty);
      return;
    }
    const labels = { info: "OBAVIJEST", success: "DOBRA VIJEST", warning: "VAŽNO", urgent: "HITNO" };
    filtered.forEach((notice) => {
      const article = document.createElement("article");
      article.className = "baric-notice__live-item";
      article.dataset.noticeType = notice.notice_type || "info";
      const meta = document.createElement("span");
      meta.className = "baric-notice__live-meta";
      const date = notice.created_at ? new Date(notice.created_at).toLocaleDateString("bs-BA", { day: "2-digit", month: "long", year: "numeric" }) : "";
      meta.textContent = (labels[notice.notice_type] || labels.info) + (date ? " · " + date : "");
      const heading = document.createElement("h3");
      heading.textContent = notice.title || "Obavijest organizatora";
      const message = document.createElement("p");
      message.textContent = notice.message || "";
      article.append(meta, heading, message);
      liveNoticeList.appendChild(article);
    });
  };
  const loadLiveNotices = async () => {
    if (!liveNoticeList || liveLoading) return;
    liveLoading = true;
    if (liveRefresh) { liveRefresh.disabled = true; liveRefresh.textContent = "Učitavanje…"; }
    try {
      const { raceSupabase } = await import("./supabase-client.js");
      const now = new Date().toISOString();
      const { data, error } = await raceSupabase.from("event_public_notices")
        .select("title,message,notice_type,starts_at,ends_at,created_at")
        .eq("is_active", true).lte("starts_at", now)
        .or("ends_at.is.null,ends_at.gt." + now)
        .order("created_at", { ascending: false }).limit(50);
      if (error) throw error;
      liveNotices = Array.isArray(data) ? data : [];
      renderLiveNotices();
    } catch (error) {
      console.warn("Aktuelne obavijesti organizatora nisu dostupne.", error);
      liveNoticeList.textContent = "Obavijesti trenutno nije moguće učitati. Pokušajte ponovo kasnije.";
      if (liveCount) liveCount.textContent = "Podaci nisu dostupni";
    } finally {
      liveLoading = false;
      if (liveRefresh) { liveRefresh.disabled = false; liveRefresh.textContent = "Osvježi obavijesti"; }
    }
  };
  liveSearch?.addEventListener("input", renderLiveNotices);
  liveFilter?.addEventListener("change", renderLiveNotices);
  liveRefresh?.addEventListener("click", loadLiveNotices);
  liveReset?.addEventListener("click", () => {
    if (liveSearch) liveSearch.value = "";
    if (liveFilter) liveFilter.value = "all";
    renderLiveNotices();
  });
  loadLiveNotices();
  window.setInterval(loadLiveNotices, 300000);

  // Public organizer announcement: show to every visitor once per browser session.
  try {
    const savedPage = Number(localStorage.getItem(progressKey));
    if (Number.isInteger(savedPage) && savedPage >= 0 && savedPage < pages.length) current = savedPage;
  } catch {}
  let dismissed = false;
  try { dismissed = localStorage.getItem(dismissedKey) === "1"; } catch {}
  render();
  if (!dismissed) window.setTimeout(show, 500);
})();
