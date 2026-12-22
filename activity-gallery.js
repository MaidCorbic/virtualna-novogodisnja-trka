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
  let activeIndex = 0;
  let items = [];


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

  function goToSlowly(index) {
    const cards = [...grid.querySelectorAll(".activity-gallery-card")];
    if (cards.length < 2) return;
    activeIndex = (index + cards.length) % cards.length;
    const target = cards[activeIndex].offsetLeft - grid.offsetLeft;
    const start = grid.scrollLeft;
    const distance = target - start;
    const duration = 2600;
    const startedAt = performance.now();

    function animate(now) {
      const progress = Math.min(1, (now - startedAt) / duration);
      const eased = progress < 0.5
        ? 4 * progress * progress * progress
        : 1 - Math.pow(-2 * progress + 2, 3) / 2;
      grid.scrollLeft = start + distance * eased;
      if (progress < 1) window.requestAnimationFrame(animate);
      else updateCounter();
    }

    window.requestAnimationFrame(animate);
    updateCounter();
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
      close.addEventListener("click", () => { overlay.hidden = true;  });
      overlay.addEventListener("click", (event) => { if (event.target === overlay) { overlay.hidden = true;  } });
      document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && !overlay.hidden) { overlay.hidden = true;  }
      });
    }
    
    const image = overlay.querySelector("img");
    image.src = src;
    image.alt = alt;
    overlay.hidden = false;
  }

  function cleanDisplayName(value) {
    return String(value || "Učesnik")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^\p{L}\p{N}\s.'’-]/gu, "")
      .replace(/\s+/g, " ")
      .trim() || "Učesnik";
  }

  function render(nextItems) {
    // Use every approved photo returned by the public gallery endpoint,
    // while excluding the organizer regardless of accents or decorative symbols.
    items = nextItems.filter(item => {
      if (!item?.signed_url) return false;
      const normalizedName = cleanDisplayName(item.display_name)
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLocaleLowerCase("bs")
        .replace(/[^a-z0-9]+/g, " ")
        .trim();
      return normalizedName !== "maid corbic";
    });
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
      const displayName = cleanDisplayName(item.display_name);
      card.dataset.participant = displayName;
      const button = document.createElement("button");
      button.type = "button";
      button.setAttribute("aria-label", "Uvećaj fotografiju");
      const image = document.createElement("img");
      const thumbnailUrl = item.thumbnail_url || item.signed_url;
      image.src = thumbnailUrl;
      image.alt = "Fotografija učesnika " + displayName;
      image.loading = items.indexOf(item) < 2 ? "eager" : "lazy";
      image.decoding = "async";
      image.fetchPriority = items.indexOf(item) < 2 ? "high" : "low";
      image.width = 640;
      image.height = 720;
      image.sizes = "(max-width: 760px) 68vw, (max-width: 900px) 30vw, 260px";
      image.addEventListener("error", () => {
        if (image.src === thumbnailUrl && item.signed_url && thumbnailUrl !== item.signed_url) {
          image.src = item.signed_url;
          return;
        }
        card.remove();
        items = items.filter(entry => entry.id !== item.id);
        activeIndex = Math.min(activeIndex, Math.max(0, items.length - 1));
        updateCounter();
      });
      button.append(image);
      button.addEventListener("click", () => openLightbox(item.signed_url, image.alt));
      const caption = document.createElement("div");
      caption.className = "activity-gallery-caption";
      const name = document.createElement("strong");
      name.textContent = displayName;
      caption.append(name);
      card.append(button, caption);
      grid.append(card);
    });
    updateCounter();
    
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
      if (status) status.textContent = items.length
        ? "Fotografije učesnika · " + items.length + " uspomena"
        : "Galerija se puni novim fotografijama.";
      root.dataset.state = "ready";
      window.clearTimeout(refreshTimer);
      refreshTimer = window.setTimeout(load, 5 * 60 * 1000);
    } catch (error) {
      console.warn("Galerija trenutno nije dostupna.", error);
      if (!grid.children.length) {
        const empty = document.createElement("p");
        empty.className = "activity-gallery-empty";
        empty.textContent = "Galerija trenutno nije dostupna. Pokušaj ponovo kasnije.";
        grid.append(empty);
      }
      if (status) status.textContent = "Učitavanje fotografija nije uspjelo.";
      root.dataset.state = "error";
      window.clearTimeout(refreshTimer);
      refreshTimer = window.setTimeout(load, 60 * 1000);
    } finally {
      busy = false;
    }
  }

  previous?.addEventListener("click", () => goTo(activeIndex - 1));
  next?.addEventListener("click", () => goTo(activeIndex + 1));

  // Advance one photo every 10 seconds with a gentle 2.6-second transition.
  // Pause while the visitor is interacting with the gallery or the page is hidden.
  window.setInterval(() => {
    // Keep mobile browsing fully user-controlled; desktop retains the gentle showcase rotation.
    if (window.matchMedia("(max-width: 760px)").matches) return;
    if (document.hidden || root.matches(":hover") || root.contains(document.activeElement)) return;
    if (root.querySelector(".activity-gallery-lightbox:not([hidden])")) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (items.length > 1) goToSlowly(activeIndex + 1);
  }, 10000);
  let scrollFrame = 0;
  grid.addEventListener("scroll", () => {
    if (scrollFrame) return;
    scrollFrame = window.requestAnimationFrame(() => {
      scrollFrame = 0;
      const cards = grid.querySelectorAll(".activity-gallery-card");
      if (!cards.length) return;
      let nearestIndex = 0;
      let nearestDistance = Infinity;
      cards.forEach((card, index) => {
        const distance = Math.abs(card.offsetLeft - grid.offsetLeft - grid.scrollLeft);
        if (distance < nearestDistance) { nearestDistance = distance; nearestIndex = index; }
      });
      activeIndex = nearestIndex;
      updateCounter();
    });
  }, { passive: true });
  load();
}
