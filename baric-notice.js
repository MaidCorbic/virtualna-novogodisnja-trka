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
  prev.addEventListener("click", () => { current = Math.max(0, current - 1); render(); });
  next.addEventListener("click", () => { current = Math.min(pages.length - 1, current + 1); render(); });
  panel.addEventListener("keydown", (event) => {
    if (event.key === "ArrowRight" && current < pages.length - 1) { current++; render(); }
    if (event.key === "ArrowLeft" && current > 0) { current--; render(); }
    if (event.key === "Tab") {
      const controls = [close, prev, next].filter(control => control && !control.disabled);
      const first = controls[0], last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  });
  // This is an organizer-only notice. Verify the active Supabase session and
  // server-side admin permissions; never show it to public visitors.
  const canViewAsAdmin = async () => {
    try {
      const { raceSupabase } = await import("./supabase-client.js");
      const { data: sessionData, error: sessionError } = await raceSupabase.auth.getSession();
      if (sessionError || !sessionData?.session?.user) return false;
      const { data: permissions, error: permissionError } = await raceSupabase.rpc("admin_get_my_permissions");
      if (permissionError || !permissions || typeof permissions !== "object") return false;
      return permissions.is_super_admin === true ||
        Object.entries(permissions).some(([key, value]) => key !== "is_super_admin" && value === true);
    } catch {
      return false;
    }
  };

  let dismissed = false;
  try { dismissed = sessionStorage.getItem(dismissedKey) === "1"; } catch {}
  render();
  if (!dismissed) {
    canViewAsAdmin().then((isAdmin) => {
      if (isAdmin) window.setTimeout(show, 500);
      else panel.hidden = true;
    });
  }
})();