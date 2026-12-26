import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from "./supabase-config.js";

const root = document.querySelector("#activity-gallery");
if (root) {
  const grid = root.querySelector("[data-gallery-grid]");
  const status = root.querySelector("[data-gallery-status]");
  const shuffleButton = root.querySelector("[data-gallery-shuffle]");
  const loadMoreButton = root.querySelector("[data-gallery-load-more]");
  const endpoint = SUPABASE_URL + "/functions/v1/public-activity-gallery";
  let busy = false;
  let refreshTimer = 0;
  let items = [];
  let offset = 0;
  let total = 0;
  const pageSize = window.matchMedia("(max-width: 760px)").matches ? 24 : 48;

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
      image.draggable = false;
      image.decoding = "async";
      image.style.maxWidth = "min(88vw, 1100px)";
      image.style.maxHeight = "78dvh";
      image.style.objectFit = "contain";
      overlay.append(close, image);
      root.append(overlay);
      close.addEventListener("click", () => { overlay.hidden = true; });
      overlay.addEventListener("click", event => {
        if (event.target === overlay) overlay.hidden = true;
      });
      document.addEventListener("keydown", event => {
        if (event.key === "Escape" && !overlay.hidden) overlay.hidden = true;
      });
    }
    const image = overlay.querySelector("img");
    image.src = src;
    image.alt = alt;
    image.draggable = false;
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

  function shufflePhotos() {
    const cards = [...grid.querySelectorAll(".activity-gallery-card")];
    if (cards.length < 2) return;
    const originalOrder = cards.map(card => card.dataset.participant).join("|");
    for (let index = cards.length - 1; index > 0; index -= 1) {
      const other = Math.floor(Math.random() * (index + 1));
      [cards[index], cards[other]] = [cards[other], cards[index]];
    }
    if (cards.map(card => card.dataset.participant).join("|") === originalOrder) cards.push(cards.shift());
    cards.forEach((card, index) => {
      card.classList.remove("is-popping");
      card.style.setProperty("--photo-tilt", ((Math.random() * 5) - 2.5).toFixed(2) + "deg");
      card.style.setProperty("--photo-layer", String(index % 4));
      grid.append(card);
    });
    if (status) status.textContent = "Fotografije su promiješane · " + items.length + " uspomena";
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      grid.classList.remove("is-shuffling");
      void grid.offsetWidth;
      grid.classList.add("is-shuffling");
      window.setTimeout(() => grid.classList.remove("is-shuffling"), 520);
    }
  }

  function enableCardDragging(card, handle) {
    let active = false;
    const finish = () => {
      if (!active) return;
      active = false;
      card.classList.remove("is-dragging");
      if (status) status.textContent = "Redoslijed fotografija je prilagođen.";
    };
    handle.addEventListener("pointerdown", event => {
      if (event.button !== undefined && event.button !== 0) return;
      event.preventDefault();
      active = true;
      card.classList.add("is-dragging");
    });
    document.addEventListener("pointermove", event => {
      if (!active) return;
      const target = document.elementFromPoint(event.clientX, event.clientY)?.closest(".activity-gallery-card");
      if (!target || target === card || target.parentElement !== grid) return;
      const rect = target.getBoundingClientRect();
      const before = event.clientY < rect.top + rect.height / 2 ||
        (Math.abs(event.clientY - (rect.top + rect.height / 2)) < 8 && event.clientX < rect.left + rect.width / 2);
      grid.insertBefore(card, before ? target : target.nextSibling);
    }, { passive: true });
    document.addEventListener("pointerup", finish);
    document.addEventListener("pointercancel", finish);
    handle.addEventListener("keydown", event => {
      if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) return;
      event.preventDefault();
      const cards = [...grid.querySelectorAll(".activity-gallery-card")];
      const index = cards.indexOf(card);
      const next = event.key === "ArrowLeft" || event.key === "ArrowUp" ? index - 1 : index + 1;
      if (next < 0 || next >= cards.length) return;
      if (next < index) grid.insertBefore(card, cards[next]);
      else grid.insertBefore(card, cards[next].nextSibling);
      handle.focus();
      if (status) status.textContent = "Redoslijed fotografija je prilagođen.";
    });
  }

  function render(nextItems, append = false) {
    const pageItems = nextItems.filter(item => {
      if (!item?.signed_url) return false;
      const normalizedName = cleanDisplayName(item.display_name)
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLocaleLowerCase("bs")
        .replace(/[^a-z0-9]+/g, " ")
        .trim();
      return normalizedName !== "maid corbic";
    });
    items = append ? [...items, ...pageItems] : pageItems;
    if (!append) grid.replaceChildren();
    const startIndex = grid.querySelectorAll(".activity-gallery-card").length;
    if (!items.length) {
      const empty = document.createElement("p");
      empty.className = "activity-gallery-empty";
      empty.textContent = "Fotografije će se pojaviti ovdje nakon odobrenja aktivnosti.";
      grid.append(empty);
      if (shuffleButton) shuffleButton.disabled = true;
      if (status) status.textContent = "Galerija se puni novim fotografijama.";
      return;
    }
    pageItems.forEach((item, pageIndex) => {
      const index = startIndex + pageIndex;
      const card = document.createElement("article");
      card.className = "activity-gallery-card";
      const displayName = cleanDisplayName(item.display_name);
      card.dataset.participant = displayName;
      card.style.setProperty("--photo-tilt", ((index % 2 ? 1 : -1) * (1 + (index % 4) * .45)) + "deg");
      const button = document.createElement("button");
      button.type = "button";
      button.setAttribute("aria-label", "Otvori fotografiju učesnika " + displayName);
      const image = document.createElement("img");
      const thumbnailUrl = item.thumbnail_url || item.signed_url;
      image.src = thumbnailUrl;
      image.alt = "Fotografija učesnika " + displayName;
      const eagerCount = window.matchMedia("(max-width: 760px)").matches ? 1 : 2;
      image.loading = index < eagerCount ? "eager" : "lazy";
      image.decoding = "async";
      image.fetchPriority = index === 0 ? "high" : "low";
      image.width = 640;
      image.height = 720;
      image.sizes = "(max-width: 760px) 44vw, (max-width: 1100px) 28vw, 220px";
      image.addEventListener("error", () => {
        if (image.src === thumbnailUrl && item.signed_url && thumbnailUrl !== item.signed_url) {
          image.src = item.signed_url;
          return;
        }
        card.remove();
        items = items.filter(entry => entry.id !== item.id);
        if (status) status.textContent = "Fotografije u galeriji · " + items.length + " uspomena";
        if (shuffleButton) shuffleButton.disabled = items.length < 2;
      });
      button.append(image);
      button.addEventListener("click", () => {
        // Open the original in an accessible viewer on every device. The viewer
        // constrains the image to the viewport, including narrow touch screens.
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (!reduced && !window.matchMedia("(max-width: 760px)").matches) {
          card.classList.remove("is-popping");
          void card.offsetWidth;
          card.classList.add("is-popping");
          window.setTimeout(() => card.classList.remove("is-popping"), 620);
          window.setTimeout(() => openLightbox(item.signed_url, image.alt), 190);
          return;
        }
        openLightbox(item.signed_url, image.alt);
      });
      const caption = document.createElement("div");
      caption.className = "activity-gallery-caption";
      const dragHandle = document.createElement("button");
      dragHandle.type = "button";
      dragHandle.className = "activity-gallery-drag-handle";
      dragHandle.textContent = "⠿";
      dragHandle.setAttribute("aria-label", "Prevuci fotografiju ili koristi strelice za promjenu redoslijeda");
      dragHandle.title = "Prevuci za promjenu redoslijeda";
      const name = document.createElement("strong");
      name.textContent = displayName;
      caption.append(dragHandle, name);
      enableCardDragging(card, dragHandle);
      card.append(button, caption);
      grid.append(card);
    });
    if (shuffleButton) shuffleButton.disabled = items.length < 2;
    if (status) status.textContent = "Fotografije u galeriji · " + items.length + (total ? " od " + total : "") + " uspomena";
  }

  async function load(append = false) {
    if (busy) return;
    busy = true;
    try {
      if (loadMoreButton) loadMoreButton.disabled = true;
      const url = new URL(endpoint);
      url.searchParams.set("limit", String(pageSize));
      url.searchParams.set("offset", String(append ? offset : 0));
      const response = await fetch(url, {
        method: "GET",
        headers: { apikey: SUPABASE_PUBLISHABLE_KEY, Accept: "application/json" },
        cache: "no-store"
      });
      if (!response.ok) throw new Error("Gallery request failed");
      const payload = await response.json();
      const pageItems = Array.isArray(payload.items) ? payload.items : [];
      render(pageItems, append);
      offset = Number(payload.next_offset) || (append ? offset : 0) + pageItems.length;
      total = Number(payload.total) || offset;
      if (loadMoreButton) loadMoreButton.hidden = payload.has_more !== true;
      root.dataset.state = "ready";
      window.clearTimeout(refreshTimer);
      refreshTimer = window.setTimeout(() => load(false), 5 * 60 * 1000);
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
      if (loadMoreButton) loadMoreButton.hidden = true;
      refreshTimer = window.setTimeout(() => load(false), 60 * 1000);
    } finally {
      busy = false;
      if (loadMoreButton) loadMoreButton.disabled = false;
    }
  }

  shuffleButton?.addEventListener("click", shufflePhotos);
  loadMoreButton?.addEventListener("click", () => load(true));
  load();
}
