import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from "./supabase-config.js";

const root = document.querySelector("#activity-gallery");
if (root) {
  const grid = root.querySelector("[data-gallery-grid]");
  const status = root.querySelector("[data-gallery-status]");
  const counter = root.querySelector("[data-gallery-counter]");
  const previous = root.querySelector("[data-gallery-prev]");
  const next = root.querySelector("[data-gallery-next]");
  const endpoint = SUPABASE_URL + "/functions/v1/public-activity-gallery";
  let busy = false;
  let refreshTimer = 0;
  let slideTimer = 0;
  let activeIndex = 0;
  let paused = false;
  let items = [];

  const labelFor = (type) => ({
    running: "Trčanje", walking: "Hodanje", hiking: "Planinarenje",
    cycling: "Biciklizam", swimming: "Plivanje", ferata: "Ferata", other: "Aktivnost"
  })[type] || "Aktivnost";

  function updateCounter() {
    if (counter) counter.textContent = items.length ? (activeIndex + 1) + " / " + items.length : "0 / 0";
    if (previous) previous.disabled = items.length < 2;
    if (next) next.disabled = items.length < 2;
  }

  function goTo(index, smooth = true) {
    const cards = [...grid.querySelectorAll(".activity-gallery-card")];
    if (!cards.length) return;
    activeIndex = (index + cards.length) % cards.length;
    const card = cards[activeIndex];
    grid.scrollTo({ left: card.offsetLeft - grid.offsetLeft, behavior: smooth ? "smooth" : "auto" });
    updateCounter();
  }

  function stopAutoplay() {
    window.clearInterval(slideTimer);
    slideTimer = 0;
  }

  function startAutoplay() {
    stopAutoplay();
    if (paused || items.length < 2 || document.hidden || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    slideTimer = window.setInterval(() => goTo(activeIndex + 1), 4800);
  }

  function openLightbox(src, alt) {
    let overlay = root.querySelector(".activity-gallery-lightbox");
    if (!overlay) {
      overlay = document.createElement("div");
      overlay.className = "activity-gallery-lightbox";
      overlay.hidden = true;
      overlay.setAttribute("role", "dialog");
      overlay.setAttribute("aria-modal", "true");
      overlay.setAttribute("aria-label", "Uvećana fotografija");
      const close = document.createElement("button");
      close.className = "activity-gallery-close";
      close.type = "button";
      close.textContent = "×";
      close.setAttribute("aria-label", "Zatvori fotografiju");
      const image = document.createElement("img");
      image.alt = "";
      overlay.append(close, image);
      root.append(overlay);
      close.addEventListener("click", () => { overlay.hidden = true; startAutoplay(); });
      overlay.addEventListener("click", (event) => { if (event.target === overlay) { overlay.hidden = true; startAutoplay(); } });
      document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && !overlay.hidden) { overlay.hidden = true; startAutoplay(); }
      });
    }
    stopAutoplay();
    const image = overlay.querySelector("img");
    image.src = src;
    image.alt = alt;
    overlay.hidden = false;
  }

  function render(nextItems) {
    items = nextItems.filter(item => item?.signed_url);
    grid.replaceChildren();
    activeIndex = 0;
    if (!items.length) {
      const empty = document.createElement("p");
      empty.className = "activity-gallery-empty";
      empty.textContent = "Fotografije će se pojaviti ovdje nakon odobrenja aktivnosti.";
      grid.append(empty);
      updateCounter();
      return;
    }
    items.forEach((item) => {
      const card = document.createElement("article");
      card.className = "activity-gallery-card";
      card.dataset.participant = item.display_name || "Učesnik";
      const button = document.createElement("button");
      button.type = "button";
      button.setAttribute("aria-label", "Uvećaj fotografiju");
      const image = document.createElement("img");
      image.src = item.signed_url;
      image.alt = item.display_name ? "Fotografija učesnika " + item.display_name : "Fotografija učesnika Virtualne novogodišnje trke";
      image.loading = "lazy";
      image.decoding = "async";
      image.addEventListener("error", () => {
        card.remove();
        items = items.filter(entry => entry.id !== item.id);
        activeIndex = Math.min(activeIndex, Math.max(0, items.length - 1));
        updateCounter();
      }, { once: true });
      button.append(image);
      button.addEventListener("click", () => openLightbox(item.signed_url, image.alt));
      const caption = document.createElement("div");
      caption.className = "activity-gallery-caption";
      const name = document.createElement("strong");
      name.textContent = item.display_name || "Učesnik";
      caption.append(name);
      card.append(button, caption);
      grid.append(card);
    });
    updateCounter();
    startAutoplay();
  }

  async function load() {
    if (busy) return;
    busy = true;
    try {
      const response = await fetch(endpoint, {
        method: "GET",
        headers: { apikey: SUPABASE_PUBLISHABLE_KEY, Accept: "application/json" },
        cache: "no-store"
      });
      if (!response.ok) throw new Error("Gallery request failed");
      const payload = await response.json();
      render(Array.isArray(payload.items) ? payload.items : []);
      status.textContent = payload.items?.length
        ? "Fotografije učesnika · " + payload.items.length + (payload.items.length === 1 ? " uspomena" : " uspomena")
        : "Galerija se puni novim fotografijama.";
      root.dataset.state = "ready";
      window.clearTimeout(refreshTimer);
      refreshTimer = window.setTimeout(load, 50 * 60 * 1000);
    } catch (error) {
      console.warn("Galerija trenutno nije dostupna.", error);
      if (!grid.children.length) {
        const empty = document.createElement("p");
        empty.className = "activity-gallery-empty";
        empty.textContent = "Galerija trenutno nije dostupna. Pokušaj ponovo kasnije.";
        grid.append(empty);
      }
      status.textContent = "Učitavanje fotografija nije uspjelo.";
      root.dataset.state = "error";
      window.clearTimeout(refreshTimer);
      refreshTimer = window.setTimeout(load, 60 * 1000);
    } finally {
      busy = false;
    }
  }

  previous?.addEventListener("click", () => { goTo(activeIndex - 1); startAutoplay(); });
  next?.addEventListener("click", () => { goTo(activeIndex + 1); startAutoplay(); });
  grid.addEventListener("scroll", () => {
    const cards = [...grid.querySelectorAll(".activity-gallery-card")];
    if (!cards.length) return;
    const nearest = cards.reduce((best, card, index) => {
      const distance = Math.abs((card.offsetLeft - grid.offsetLeft) - grid.scrollLeft);
      return distance < best.distance ? { index, distance } : best;
    }, { index: 0, distance: Infinity });
    activeIndex = nearest.index;
    updateCounter();
  }, { passive: true });
  root.addEventListener("pointerenter", () => { paused = true; stopAutoplay(); });
  root.addEventListener("pointerleave", () => { paused = false; startAutoplay(); });
  root.addEventListener("focusin", () => { paused = true; stopAutoplay(); });
  root.addEventListener("focusout", (event) => {
    if (!root.contains(event.relatedTarget)) { paused = false; startAutoplay(); }
  });
  document.addEventListener("visibilitychange", () => document.hidden ? stopAutoplay() : startAutoplay());
  load();
}
