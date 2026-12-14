import { raceSupabase } from "./supabase-client.js";

(() => {
  "use strict";
  const root = document.getElementById("my-progress-widget");
  if (!root) return;

  const panel = root.querySelector("#my-progress-panel");
  const toggle = root.querySelector("#my-progress-toggle");
  const close = root.querySelector("#my-progress-close");
  const dragHandle = root.querySelector("#my-progress-drag");
  const dragSurface = root.querySelector(".my-progress-widget__pill");
  const summary = root.querySelector("#my-progress-summary");
  const empty = root.querySelector("#my-progress-empty");
  const dataView = root.querySelector("#my-progress-data");
  const kmNode = root.querySelector("#my-progress-km");
  const track = root.querySelector("#my-progress-track");
  const fill = root.querySelector("#my-progress-fill");
  const remainingNode = root.querySelector("#my-progress-remaining");
  const approvedNode = root.querySelector("#my-progress-approved");
  const pendingNode = root.querySelector("#my-progress-pending");
  const registrationNode = root.querySelector("#my-progress-registration");
  const updatedNode = root.querySelector("#my-progress-updated");
  const refreshButton = root.querySelector("#my-progress-refresh");
  const sessionKey = "vnt27-participant-session";
  const positionKey = "vnt-my-progress-position-v1";
  const translations = {
    bs: {
      title: "MOJ NAPREDAK", check: "Otvori napredak", approved: "Odobrena",
      pending: "Na čekanju", rejected: "Odbijena", unknown: "Nije dostupno",
      km: "km", remaining: "Do cilja: ", reached: "Cilj od 4 km je ostvaren.",
      loading: "Učitavanje napretka…", updated: "Podaci su ažurirani.",
      noSession: "Za automatsko osvježavanje uključi pamćenje pristupa u provjeri statusa.",
      failed: "Napredak trenutno nije moguće učitati.", refresh: "Osvježi",
      refreshing: "Osvježavanje…", drag: "Pomjeri widget Moj napredak"
    },
    en: {
      title: "MY PROGRESS", check: "Open progress", approved: "Approved",
      pending: "Pending", rejected: "Rejected", unknown: "Unavailable",
      km: "km", remaining: "Remaining: ", reached: "The 4 km goal is complete.",
      loading: "Loading progress…", updated: "Progress updated.",
      noSession: "Enable session access in the status check to refresh automatically.",
      failed: "Progress is currently unavailable.", refresh: "Refresh",
      refreshing: "Refreshing…", drag: "Move My progress widget"
    },
    de: {
      title: "MEIN FORTSCHRITT", check: "Fortschritt", approved: "Genehmigt",
      pending: "Ausstehend", rejected: "Abgelehnt", unknown: "Nicht verfügbar",
      km: "km", remaining: "Noch: ", reached: "Das 4-km-Ziel ist erreicht.",
      loading: "Fortschritt wird geladen…", updated: "Fortschritt aktualisiert.",
      noSession: "Aktiviere den Sitzungszugriff bei der Statusprüfung für automatische Aktualisierung.",
      failed: "Fortschritt derzeit nicht verfügbar.", refresh: "Aktualisieren",
      refreshing: "Wird aktualisiert…", drag: "Widget Mein Fortschritt verschieben"
    }
  };
  const language = () => translations[(document.documentElement.lang || "bs").slice(0, 2)] || translations.bs;
  const formatKm = value => new Intl.NumberFormat(document.documentElement.lang || "bs-BA", {
    minimumFractionDigits: 2, maximumFractionDigits: 2
  }).format(Number(value) || 0);
  let currentRecord = null;
  let hasSession = false;
  let normalizedPosition = null;
  let drag = null;

  function statusLabel(value) {
    const copy = language();
    return ({ approved: copy.approved, pending: copy.pending, rejected: copy.rejected })[String(value || "").toLowerCase()] || copy.unknown;
  }

  function setExpanded(expanded) {
    root.dataset.minimized = String(!expanded);
    panel.hidden = !expanded;
    toggle.setAttribute("aria-expanded", String(expanded));
  }

  function render(record) {
    currentRecord = record ? { participant_code: record.participant_code, registration_status: record.registration_status, approved_kilometres: record.approved_kilometres, remaining_kilometres: record.remaining_kilometres, approved_activities: record.approved_activities, pending_activities: record.pending_activities } : null;
    const copy = language();
    if (!currentRecord) {
      summary.textContent = copy.check;
      empty.hidden = false;
      dataView.hidden = true;
      return;
    }
    const approvedKm = Math.max(0, Number(currentRecord.approved_kilometres) || 0);
    const progressKm = Math.min(4, approvedKm);
    const remainingKm = Math.max(0, Number(currentRecord.remaining_kilometres ?? (4 - approvedKm)) || 0);
    const percent = Math.min(100, Math.max(0, approvedKm / 4 * 100));
    summary.textContent = formatKm(approvedKm) + " / 4,00 km";
    kmNode.textContent = formatKm(approvedKm) + " km";
    fill.style.width = percent + "%";
    track.setAttribute("aria-valuenow", String(progressKm));
    remainingNode.textContent = remainingKm > 0 ? copy.remaining + formatKm(remainingKm) + " km" : copy.reached;
    approvedNode.textContent = String(Number(currentRecord.approved_activities) || 0);
    pendingNode.textContent = String(Number(currentRecord.pending_activities) || 0);
    registrationNode.textContent = statusLabel(currentRecord.registration_status);
    empty.hidden = true;
    dataView.hidden = false;
    updatedNode.textContent = hasSession ? copy.updated : copy.noSession;
  }

  async function refresh() {
    let saved = null;
    try { saved = JSON.parse(sessionStorage.getItem(sessionKey) || "null"); } catch {}
    if (!saved || typeof saved.code !== "string" || typeof saved.token !== "string" ||
        !/^VNT27-[0-9]{6}$/i.test(saved.code) || saved.token.length < 32 || saved.token.length > 200) {
      hasSession = false;
      refreshButton.hidden = true;
      if (!currentRecord) render(null);
      else updatedNode.textContent = language().noSession;
      return;
    }
    hasSession = true;
    refreshButton.hidden = false;
    refreshButton.disabled = true;
    refreshButton.textContent = language().refreshing;
    updatedNode.textContent = language().loading;
    try {
      const { data, error } = await raceSupabase.rpc("get_participant_status", {
        p_participant_code: saved.code,
        p_access_token: saved.token
      });
      if (error) throw error;
      const record = Array.isArray(data) ? data[0] : data;
      if (!record || !record.participant_code) throw new Error("Invalid participant response");
      render(record);
      updatedNode.textContent = language().updated;
    } catch (error) {
      updatedNode.textContent = language().failed;
      if (!currentRecord) render(null);
      console.warn("Moj napredak trenutno nije dostupan.", error);
    } finally {
      refreshButton.disabled = false;
      refreshButton.textContent = language().refresh;
    }
  }

  toggle.addEventListener("click", () => {
    const expanded = panel.hidden;
    setExpanded(expanded);
    if (expanded && !currentRecord) refresh();
  });
  close.addEventListener("click", () => setExpanded(false));
  refreshButton.addEventListener("click", refresh);
  document.addEventListener("race-participant-session-ended", () => {
    try { sessionStorage.removeItem(sessionKey); } catch {}
    hasSession = false;
    currentRecord = null;
    refreshButton.hidden = true;
    render(null);
    setExpanded(false);
  });
  document.addEventListener("race-participant-progress-updated", event => {
    if (!event.detail?.record) return;
    hasSession = (() => {
      try { return Boolean(sessionStorage.getItem(sessionKey)); } catch { return false; }
    })();
    refreshButton.hidden = !hasSession;
    render(event.detail.record);
    if (!hasSession) updatedNode.textContent = language().noSession;
  });
  document.addEventListener("race-language-change", () => {
    root.querySelectorAll(".my-progress-widget__eyebrow").forEach(node => { node.textContent = language().title; });
    refreshButton.textContent = language().refresh;
    if (currentRecord) render(currentRecord);
    else summary.textContent = language().check;
  });

  const mobileLayout = window.matchMedia("(max-width: 760px)");
  let suppressNextDragClick = false;

  function bounds() {
    const rect = root.getBoundingClientRect();
    return { rect, maxLeft: Math.max(8, innerWidth - rect.width - 8), maxTop: Math.max(8, innerHeight - rect.height - 8) };
  }
  function applyPosition(left, top, persist = false) {
    if (!mobileLayout.matches) return;
    const { maxLeft, maxTop } = bounds();
    const x = Math.min(Math.max(8, left), maxLeft);
    const y = Math.min(Math.max(8, top), maxTop);
    root.classList.add("is-user-positioned");
    root.style.setProperty("--my-progress-left", x + "px");
    root.style.setProperty("--my-progress-top", y + "px");
    normalizedPosition = {
      x: maxLeft > 8 ? (x - 8) / (maxLeft - 8) : 0,
      y: maxTop > 8 ? (y - 8) / (maxTop - 8) : 0
    };
    if (persist) {
      try { localStorage.setItem(positionKey, JSON.stringify(normalizedPosition)); } catch {}
    }
  }
  function restorePosition() {
    if (!mobileLayout.matches || !normalizedPosition) return;
    const { maxLeft, maxTop } = bounds();
    applyPosition(
      8 + normalizedPosition.x * Math.max(0, maxLeft - 8),
      8 + normalizedPosition.y * Math.max(0, maxTop - 8)
    );
  }
  try {
    const savedPosition = JSON.parse(localStorage.getItem(positionKey) || "null");
    if (savedPosition && Number.isFinite(savedPosition.x) && Number.isFinite(savedPosition.y)) {
      normalizedPosition = { x: Math.min(1, Math.max(0, savedPosition.x)), y: Math.min(1, Math.max(0, savedPosition.y)) };
      requestAnimationFrame(restorePosition);
    }
  } catch {}
  function startDrag(event) {
    if (!mobileLayout.matches || !event.isPrimary || (event.pointerType === "mouse" && event.button !== 0)) return;
    if (event.target.closest("#my-progress-close")) return;
    const rect = root.getBoundingClientRect();
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, left: rect.left, top: rect.top, moved: false };
    // Capture the actual button under the finger so a simple tap still activates it.
    const captureTarget = event.target.closest("button") || event.currentTarget;
    try { captureTarget.setPointerCapture(event.pointerId); } catch {}
  }
  // Listen once on the pill: the handle bubbles here, avoiding duplicate drag starts.
  dragSurface.addEventListener("pointerdown", startDrag);
  function finishDrag(event) {
    if (!drag || (event && event.pointerId !== drag.id)) return;
    const moved = drag.moved;
    drag = null;
    root.classList.remove("is-dragging");
    if (moved) {
      const rect = root.getBoundingClientRect();
      applyPosition(rect.left, rect.top, true);
      suppressNextDragClick = true;
      window.setTimeout(() => { suppressNextDragClick = false; }, 500);
    }
  }
  window.addEventListener("pointermove", event => {
    if (!drag || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 6) return;
    drag.moved = true;
    root.classList.add("is-dragging");
    if (event.cancelable) event.preventDefault();
    applyPosition(drag.left + dx, drag.top + dy);
  }, { passive: false });
  window.addEventListener("pointerup", finishDrag);
  window.addEventListener("pointercancel", finishDrag);
  root.addEventListener("click", event => {
    if (!suppressNextDragClick || !event.target.closest(".my-progress-widget__pill")) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    suppressNextDragClick = false;
  }, true);
  dragHandle.addEventListener("keydown", event => {
    if (!mobileLayout.matches) return;
    const step = event.shiftKey ? 32 : 12;
    const moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    const rect = root.getBoundingClientRect();
    applyPosition(rect.left + move[0], rect.top + move[1], true);
  });
  const correctPositionAfterLayout = () => {
    if (mobileLayout.matches && normalizedPosition) requestAnimationFrame(restorePosition);
    else if (!mobileLayout.matches) {
      root.classList.remove("is-user-positioned");
      root.style.removeProperty("--my-progress-left");
      root.style.removeProperty("--my-progress-top");
      drag = null;
    }
  };
  window.addEventListener("resize", correctPositionAfterLayout, { passive: true });
  window.addEventListener("orientationchange", correctPositionAfterLayout, { passive: true });
  if (window.visualViewport) window.visualViewport.addEventListener("resize", correctPositionAfterLayout, { passive: true });
  const handleBreakpoint = event => {
    if (!event.matches) {
      root.classList.remove("is-user-positioned");
      root.style.removeProperty("--my-progress-left");
      root.style.removeProperty("--my-progress-top");
      drag = null;
    } else if (normalizedPosition) requestAnimationFrame(restorePosition);
  };
  if (mobileLayout.addEventListener) mobileLayout.addEventListener("change", handleBreakpoint);
  else mobileLayout.addListener(handleBreakpoint);

  render(null);
  // Load participant data only after the visitor opens the widget.
})();
