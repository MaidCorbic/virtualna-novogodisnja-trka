import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from "./supabase-config.js";

const root = document.querySelector("#activity-gallery");
if (root) {
  const grid = root.querySelector("[data-gallery-grid]");
  const status = root.querySelector("[data-gallery-status]");
  const endpoint = SUPABASE_URL + "/functions/v1/public-activity-gallery";
  let busy = false;
  let refreshTimer = 0;

  const labelFor = (type) => ({
    running: "Trčanje", walking: "Hodanje", hiking: "Planinarenje",
    cycling: "Biciklizam", swimming: "Plivanje", ferata: "Ferata", other: "Aktivnost"
  })[type] || "Aktivnost";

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
      close.addEventListener("click", () => { overlay.hidden = true; });
      overlay.addEventListener("click", (event) => { if (event.target === overlay) overlay.hidden = true; });
      document.addEventListener("keydown", (event) => { if (event.key === "Escape") overlay.hidden = true; });
    }
    const image = overlay.querySelector("img");
    image.src = src;
    image.alt = alt;
    overlay.hidden = false;
  }

  function render(items) {
    grid.replaceChildren();
    if (!items.length) {
      const empty = document.createElement("p");
      empty.className = "activity-gallery-empty";
      empty.textContent = "Fotografije će se pojaviti ovdje nakon odobrenja aktivnosti.";
      grid.append(empty);
      return;
    }
    items.forEach((item) => {
      if (!item.signed_url) return;
      const card = document.createElement("article");
      card.className = "activity-gallery-card";
      const button = document.createElement("button");
      button.type = "button";
      button.setAttribute("aria-label", "Uvećaj fotografiju");
      const image = document.createElement("img");
      image.src = item.signed_url;
      image.alt = "Fotografija sa aktivnosti učesnika";
      image.loading = "lazy";
      image.decoding = "async";
      image.addEventListener("error", () => card.remove(), { once: true });
      button.append(image);
      button.addEventListener("click", () => openLightbox(item.signed_url, image.alt));
      const caption = document.createElement("div");
      caption.className = "activity-gallery-caption";
      const name = document.createElement("strong");
      name.textContent = item.display_name || "Učesnik";
      const type = document.createElement("span");
      type.textContent = labelFor(item.activity_type);
      caption.append(name, type);
      card.append(button, caption);
      grid.append(card);
    });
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
        ? "Fotografije odobrenih aktivnosti"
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
  load();
}
