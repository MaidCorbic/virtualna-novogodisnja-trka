import { raceSupabase } from "./supabase-client.js";

const host = document.querySelector("#zid-zelja");
const wishesDialog = document.querySelector("#new-year-wishes-dialog");
const wishesLauncher = document.querySelector("#wishes-launcher");
const wishesClose = document.querySelector("#wishes-dialog-close");
if (host && wishesDialog && wishesLauncher && wishesClose) {
  const openWishes = () => {
    if (!wishesDialog.open) wishesDialog.showModal();
    load(true).catch(error => say(error?.message || "Trenutno nije moguće učitati želje.", true));
    startAutoRefresh();
  };
  wishesLauncher.addEventListener("click", openWishes);
  const historyBookSection = document.querySelector("#tuzla-history-book");
  if (historyBookSection) {
    const syncHistoryBookContext = () => {
      const rect = historyBookSection.getBoundingClientRect();
      const intersectsViewport = rect.bottom > 0 && rect.top < window.innerHeight;
      wishesLauncher.classList.toggle("is-context-hidden", intersectsViewport);
    };
    // Use one synchronous geometry check on scroll/resize. Avoid a delayed
    // IntersectionObserver callback restoring a stale hidden state after a fast
    // programmatic scroll (notably on narrow mobile viewports).
    window.addEventListener("scroll", syncHistoryBookContext, { passive: true });
    window.addEventListener("resize", syncHistoryBookContext, { passive: true });
    syncHistoryBookContext();
  }

  document.querySelectorAll('#glavna-navigacija a[href="#new-year-wishes-dialog"]').forEach(link => {
    link.addEventListener("click", event => {
      event.preventDefault();
      openWishes();
    });
  });
  wishesClose.addEventListener("click", () => wishesDialog.close());
  wishesDialog.addEventListener("click", event => { if (event.target === wishesDialog) wishesDialog.close(); });
  const form = host.querySelector("#new-year-wish-form");
  const wrap = host.querySelector("#new-year-wish-form-wrap");
  const status = host.querySelector("#new-year-wish-status");
  const textarea = host.querySelector("#new-year-wish-text");
  const guestField = host.querySelector("#new-year-wish-guest-field");
  const guestNameInput = host.querySelector("#new-year-wish-guest-name");
  const grid = host.querySelector("#new-year-wishes-grid");
  const count = host.querySelector("#new-year-wishes-count");
  const counter = document.createElement("span");
  counter.className = "wish-character-count";
  counter.textContent = "0 / 500 znakova";
  counter.setAttribute("aria-hidden", "true");
  textarea.insertAdjacentElement("afterend", counter);
  const preview = document.createElement("section");
  preview.className = "wish-preview";
  preview.hidden = true;
  preview.setAttribute("aria-label", "Pregled želje prije slanja");
  const previewHeading = document.createElement("p");
  previewHeading.className = "wish-preview-heading";
  previewHeading.textContent = "Pregled objave";
  const previewText = document.createElement("p");
  previewText.className = "wish-preview-text";
  preview.append(previewHeading, previewText);
  counter.insertAdjacentElement("afterend", preview);
  const inspiration = document.createElement("button");
  inspiration.type = "button";
  inspiration.className = "wish-inspiration";
  inspiration.textContent = "Predloži mi ideju";
  inspiration.setAttribute("aria-label", "Dodaj ideju za novogodišnju želju");
  inspiration.setAttribute("aria-controls", "new-year-wish-text");
  const inspirationIdeas = [
    "Da u novoj godini pronađem više vremena za ono što me raduje.",
    "Da moja porodica i prijatelji budu zdravi, spokojni i nasmijani.",
    "Da hrabro napravim korak prema cilju koji dugo odgađam.",
    "Da upoznam nove ljude, otkrijem nova mjesta i stvorim lijepe uspomene.",
    "Da svaki dan pronađem razlog za zahvalnost i mali napredak.",
    "Da nova godina donese više dobrote, razumijevanja i zajedništva."
  ];
  let inspirationIndex = 0;
  inspiration.addEventListener("click", () => {
    const idea = inspirationIdeas[inspirationIndex % inspirationIdeas.length];
    inspirationIndex += 1;
    const current = textarea.value.trim();
    const next = current ? current + "\n" + idea : idea;
    if (next.length > 500) {
      say("Nema dovoljno prostora za ovu ideju. Skrati tekst ili je dodaj nakon što ga urediš.", true);
      return;
    }
    textarea.value = next;
    textarea.dispatchEvent(new Event("input", { bubbles: true }));
    textarea.focus();
    textarea.setSelectionRange(textarea.value.length, textarea.value.length);
    say("Ideja je dodana. Slobodno je izmijeni prije slanja.");
  });
  preview.insertAdjacentElement("afterend", inspiration);
  const updatePreview = () => {
    const value = textarea.value.trim();
    previewText.textContent = value;
    preview.hidden = value.length < 3;
  };
  const updateCounter = () => {
    const length = textarea.value.length;
    counter.textContent = length + " / 500 znakova";
    counter.classList.toggle("is-near-limit", length >= 250);
    counter.classList.toggle("is-at-limit", length >= 500);
  };
  textarea.addEventListener("input", () => { updateCounter(); updatePreview(); });
  updateCounter();
  updatePreview();

  const auth = () => {
    const a = window.raceParticipantChatSession;
    if (a?.code && a?.token) return { code: String(a.code), token: String(a.token) };
    try {
      const s = JSON.parse(sessionStorage.getItem("vnt27-participant-session") || "null");
      if (s?.code && s?.token) return { code: String(s.code), token: String(s.token) };
    } catch {}
    return null;
  };
  const getGuestKey = () => {
    const keyName = "vnt27-guest-wish-key";
    try {
      let key = localStorage.getItem(keyName);
      if (!key || !/^[a-f0-9-]{32,64}$/i.test(key)) {
        key = typeof crypto.randomUUID === "function" ? crypto.randomUUID() : Array.from(crypto.getRandomValues(new Uint8Array(24)), value => value.toString(16).padStart(2, "0")).join("");
        localStorage.setItem(keyName, key);
      }
      return key;
    } catch {
      return "";
    }
  };

  const el = (tag, className, value) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (value !== undefined) node.textContent = String(value);
    return node;
  };

  // Create a share-ready image locally; no participant data beyond the public bib number is included.
  const downloadWishCard = wish => {
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1350;
    const context = canvas.getContext("2d");
    if (!context) {
      say("Izvoz slike nije podržan u ovom pregledniku.", true);
      return;
    }
    context.fillStyle = "#080a0b";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = "#d7ff00";
    context.fillRect(64, 64, 952, 1222);
    context.fillStyle = "#080a0b";
    context.fillRect(92, 92, 896, 1166);
    context.fillStyle = "#3157ff";
    context.fillRect(92, 92, 896, 18);
    context.fillStyle = "#d7ff00";
    context.font = "900 25px Inter, system-ui, sans-serif";
    context.fillText("TUZLA / VIRTUALNA NOVOGODIŠNJA TRKA", 140, 190);
    context.fillStyle = "#f4f0e6";
    context.font = "900 76px Inter, system-ui, sans-serif";
    context.fillText("JEDNA ŽELJA.", 140, 330);
    context.fillStyle = "#d7ff00";
    context.fillText("NOVA GODINA.", 140, 420);
    context.fillStyle = "#f4f0e6";
    const words = String(wish.wish_text || "").trim().split(/\s+/).filter(Boolean);
    const maxTextWidth = 790;
    const textTop = 510;
    const textBottom = 1080;
    let fontSize = 46;
    let lines = [];
    let lineHeight = 0;
    while (fontSize >= 20) {
      context.font = "700 " + fontSize + "px Inter, system-ui, sans-serif";
      lines = [];
      let line = "";
      for (const word of words) {
        const candidate = line ? line + " " + word : word;
        if (context.measureText(candidate).width > maxTextWidth && line) {
          lines.push(line);
          line = word;
        } else line = candidate;
      }
      if (line) lines.push(line);
      lineHeight = Math.ceil(fontSize * 1.35);
      if (lines.length * lineHeight <= textBottom - textTop) break;
      fontSize -= 2;
    }
    context.font = "700 " + fontSize + "px Inter, system-ui, sans-serif";
    lineHeight = Math.ceil(fontSize * 1.35);
    lines.forEach((item, index) => {
      context.fillText(item, 140, textTop + fontSize + index * lineHeight, maxTextWidth);
    });
    context.fillStyle = "#d7ff00";
    context.fillRect(140, 1110, 800, 3);
    context.fillStyle = "#f4f0e6";
    context.font = "800 26px Inter, system-ui, sans-serif";
    context.fillText("UČESNIK #" + String(wish.bib_number), 140, 1175);
    context.fillStyle = "#aeb5b2";
    context.font = "600 20px Inter, system-ui, sans-serif";
    context.fillText("SRETNA 2027. / TUZLA", 140, 1220);
    const save = blob => {
      if (!blob) {
        say("Nije moguće pripremiti PNG sliku.", true);
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = el("a");
      link.href = url;
      link.download = "zelja-2027-" + String(wish.bib_number) + ".png";
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      say("PNG kartica želje je preuzeta.");
    };
    if (typeof canvas.toBlob === "function") canvas.toBlob(save, "image/png");
    else {
      try {
        const dataUrl = canvas.toDataURL("image/png");
        const link = el("a");
        link.href = dataUrl;
        link.download = "zelja-2027-" + String(wish.bib_number) + ".png";
        document.body.append(link);
        link.click();
        link.remove();
        say("PNG kartica želje je preuzeta.");
      } catch { say("Nije moguće izvesti PNG sliku.", true); }
    }
  };
  const say = (value, error = false) => {
    status.textContent = value;
    status.dataset.error = String(error);
  };
  const reactionTotal = wish =>
    ["heart", "clap", "star"].reduce((sum, key) => sum + (Number(wish[key + "_count"]) || 0), 0);

  let myWishReactions = new Map();
  async function loadMyWishReactions(participant = auth()) {
    if (!participant) {
      myWishReactions = new Map();
      const mineOption = filter.querySelector('option[value="mine"]');
      if (mineOption) mineOption.disabled = true;
      if (filter.value === "mine") filter.value = "all";
      return false;
    }
    try {
      const { data, error } = await raceSupabase.rpc("get_my_new_year_wish_reactions", {
        p_participant_code: participant.code,
        p_access_token: participant.token
      });
      if (error) throw error;
      myWishReactions = new Map((Array.isArray(data) ? data : [])
        .filter(item => item?.wish_id && ["heart", "clap", "star"].includes(item.reaction))
        .map(item => [String(item.wish_id), item.reaction]));
      const mineOption = filter.querySelector('option[value="mine"]');
      if (mineOption) mineOption.disabled = false;
      return true;
    } catch {
      myWishReactions = new Map();
      const mineOption = filter.querySelector('option[value="mine"]');
      if (mineOption) mineOption.disabled = true;
      if (filter.value === "mine") filter.value = "all";
      return false;
    }
  }

  // Keep wish notes stationary so long text never overlaps neighboring cards.
  // Search and sorting are entirely client-side; public RPC data remains unchanged.
  const toolbar = el("div", "wishes-toolbar");
  const searchLabel = el("label", "wishes-search-label", "Pretraži želje");
  const search = el("input", "wishes-search");
  search.type = "search";
  search.placeholder = "Tekst želje ili broj učesnika…";
  search.setAttribute("aria-label", "Pretraži želje po tekstu ili broju učesnika");
  searchLabel.append(search);

  const sortLabel = el("label", "wishes-control-label", "Prikaži");
  const sort = el("select", "wishes-sort");
  sort.setAttribute("aria-label", "Način sortiranja želja");
  for (const [value, label] of [["newest", "Najnovije"], ["oldest", "Najstarije"], ["popular", "Najviše reakcija"], ["least", "Najmanje reakcija"], ["alpha", "Abecedno A–Ž"], ["longest", "Najduže želje"], ["shortest", "Najkraće želje"]]) {
    const option = el("option", "", label);
    option.value = value;
    sort.append(option);
  }
  sortLabel.append(sort);

  const filterLabel = el("label", "wishes-control-label", "Vrsta reakcije");
  const filter = el("select", "wishes-filter");
  filter.setAttribute("aria-label", "Filtriraj želje po reakciji");
  for (const [value, label] of [["all", "Sve želje"], ["saved", "Sačuvane želje"], ["mine", "Na koje sam reagirao/la"], ["any", "Imaju reakcije"], ["none", "Bez reakcija"], ["heart", "Imaju srce"], ["clap", "Imaju aplauz"], ["star", "Imaju zvjezdicu"]]) {
    const option = el("option", "", label);
    option.value = value;
    filter.append(option);
  }
  filterLabel.append(filter);
  const dateFilterLabel = el("label", "wishes-control-label", "Period");
  const dateFilter = el("select", "wishes-date-filter");
  dateFilter.setAttribute("aria-label", "Filtriraj želje po datumu objave");
  for (const [value, label] of [["all", "Bilo kada"], ["today", "Danas"], ["week", "Posljednjih 7 dana"], ["month", "Posljednjih 30 dana"]]) {
    const option = el("option", "", label);
    option.value = value;
    dateFilter.append(option);
  }
  dateFilterLabel.append(dateFilter);
  const categoryLabel = el("label", "wishes-control-label", "Kategorija");
  const categoryFilter = el("select", "wishes-category-filter");
  categoryFilter.setAttribute("aria-label", "Filtriraj želje po kategoriji");
  for (const [value, label] of [["all", "Sve teme"], ["family", "Porodica"], ["health", "Zdravlje"], ["success", "Uspjeh"], ["travel", "Putovanja"], ["other", "Ostalo"]]) {
    const option = el("option", "", label);
    option.value = value;
    categoryFilter.append(option);
  }
  categoryLabel.append(categoryFilter);
  const clearSearch = el("button", "wishes-clear-search", "Očisti pretragu");
  clearSearch.type = "button";
  clearSearch.addEventListener("click", () => {
    search.value = "";
    render();
    search.focus();
  });
  const exportSaved = el("button", "wishes-export", "Izvezi sačuvane");
  exportSaved.type = "button";
  exportSaved.addEventListener("click", () => {
    const saved = wishes.filter(w => savedWishIds.has(String(w.id)));
    if (!saved.length) {
      say("Nema sačuvanih želja među trenutno učitanim objavama.", true);
      return;
    }
    const content = saved.map(w => "Učesnik #" + w.bib_number + "\n" + w.wish_text).join("\n\n");
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = el("a");
    link.href = url;
    link.download = "sacuvane-zelje.txt";
    link.click();
    URL.revokeObjectURL(url);
    say("Sačuvane želje su izvezene u tekstualnu datoteku.");
  });
  let visibleWishes = [];
  // CSV export is intentionally restricted to the authenticated admin dashboard.
  const printWishes = el("button", "wishes-print", "Štampaj prikazane");
  printWishes.type = "button";
  printWishes.addEventListener("click", () => {
    if (!grid.querySelector(".wish-card")) {
      say("Nema prikazanih želja za štampu.", true);
      return;
    }
    window.print();
  });
  const refresh = el("button", "wishes-refresh", "Osvježi želje");
  refresh.type = "button";
  refresh.setAttribute("aria-label", "Osvježi objavljene želje");
  const randomWish = el("button", "wishes-random", "Iznenadi me");
  randomWish.type = "button";
  randomWish.setAttribute("aria-label", "Prikaži nasumičnu želju među trenutno prikazanim željama");
  randomWish.addEventListener("click", () => {
    const cards = [...grid.querySelectorAll(".wish-card")];
    if (!cards.length) {
      say("Nema želja za prikaz u ovom izboru.", true);
      return;
    }
    for (const card of cards) card.classList.remove("wish-card-random");
    const chosen = cards[Math.floor(Math.random() * cards.length)];
    chosen.classList.add("wish-card-random");
    chosen.tabIndex = -1;
    chosen.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
    chosen.focus({ preventScroll: true });
    say("Izdvojena je jedna nasumična želja.");
  });
  const compactView = el("button", "wishes-compact-toggle", "Kompaktni prikaz");
  compactView.type = "button";
  compactView.setAttribute("aria-pressed", "false");
  compactView.addEventListener("click", () => {
    const compact = grid.classList.toggle("wishes-grid-compact");
    compactView.setAttribute("aria-pressed", String(compact));
    compactView.textContent = compact ? "Prošireni prikaz" : "Kompaktni prikaz";
    say(compact ? "Uključen je kompaktni prikaz." : "Vraćen je prošireni prikaz.");
  });
  const resetFilters = el("button", "wishes-reset", "Poništi filtere");
  resetFilters.type = "button";
  resetFilters.addEventListener("click", () => {
    search.value = "";
    sort.value = "newest";
    filter.value = "all";
    dateFilter.value = "all";
    categoryFilter.value = "all";
    render();
    say("Filteri su poništeni.");
  });
  const backToTop = el("button", "wishes-top", "Na vrh zida ↑");
  backToTop.type = "button";
  backToTop.addEventListener("click", () => {
    host.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  });
  const resultsSummary = el("p", "wishes-results-summary", "Učitavanje želja…");
  resultsSummary.setAttribute("aria-live", "polite");
  resultsSummary.setAttribute("aria-atomic", "true");
  toolbar.append(searchLabel, sortLabel, filterLabel, dateFilterLabel, categoryLabel, clearSearch, randomWish, compactView, exportSaved, printWishes, resetFilters, refresh, backToTop);
  grid.parentNode.insertBefore(toolbar, grid);
  toolbar.insertAdjacentElement("afterend", resultsSummary);

  const savedStorageKey = "vnt27-saved-wishes";
  let savedWishIds = new Set();
  try {
    const stored = JSON.parse(localStorage.getItem(savedStorageKey) || "[]");
    if (Array.isArray(stored)) savedWishIds = new Set(stored.filter(id => typeof id === "string"));
  } catch {}
  const persistSavedWishes = () => {
    try { localStorage.setItem(savedStorageKey, JSON.stringify([...savedWishIds])); }
    catch { say("Preglednik ne dozvoljava lokalno čuvanje želja.", true); }
  };

  let wishes = [];
  let totalWishes = 0;
  let loading = false;
  let autoRefreshTimer = null;
  const pageSize = 60;
  const autoRefreshInterval = 60000;
  const loadMore = el("button", "wishes-load-more", "Učitaj još želja");
  loadMore.type = "button";
  loadMore.hidden = true;
  grid.insertAdjacentElement("afterend", loadMore);

  function updateLoadMore() {
    loadMore.hidden = wishes.length >= totalWishes;
    loadMore.disabled = loading;
    loadMore.textContent = loading ? "Učitavanje…" : "Učitaj još želja";
    refresh.disabled = loading;
    refresh.textContent = loading ? "Osvježavanje…" : "Osvježi želje";
  }

  const wishCategories = [
    { value: "family", label: "Porodica", pattern: /(porodic|roditelj|majk|otac|brat|sestr|djec|suprug|partner|prijatelj|dom|bak|djed)/ },
    { value: "health", label: "Zdravlje", pattern: /(zdrav|bolest|oporav|lijec|snag|dugovjec|dobrobit)/ },
    { value: "success", label: "Uspjeh", pattern: /(uspjeh|posao|karijer|skol|fakult|cilj|napred|ostvar|novac|finans|pobjed|rezultat|ucen)/ },
    { value: "travel", label: "Putovanja", pattern: /(putov|putuj|more|planin|svijet|zemlj|grad|posjet|avantur|odmor|izlet|otput)/ }
  ];
  const wishCategoryLabels = Object.fromEntries([...wishCategories.map(item => [item.value, item.label]), ["other", "Ostalo"]]);
  function classifyWish(text) {
    const normalized = String(text || "").toLocaleLowerCase("bs").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    return wishCategories.find(category => category.pattern.test(normalized))?.value || "other";
  }
  function getWishOfDay(items) {
    if (!items.length) return null;
    const stable = [...items].sort((a, b) => String(a.id).localeCompare(String(b.id)));
    const now = new Date();
    const dayNumber = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000);
    return stable[dayNumber % stable.length];
  }

  function render() {
    const term = search.value.trim().toLocaleLowerCase("bs");
    let visible = wishes.filter(w => {
      const matchesText = !term ||
        String(w.wish_text || "").toLocaleLowerCase("bs").includes(term) ||
        String(w.bib_number ?? "").includes(term.replace(/^#/, "")) ||
        String(w.author_name || "").toLocaleLowerCase("bs").includes(term);
      const key = filter.value;
      const total = reactionTotal(w);
      const matchesReaction = key === "all" || (key === "saved" ? savedWishIds.has(String(w.id)) : key === "mine" ? myWishReactions.has(String(w.id)) : key === "any" ? total > 0 : key === "none" ? total === 0 : (Number(w[key + "_count"]) || 0) > 0);
      const created = Date.parse(w.created_at || "");
      const age = Date.now() - created;
      const period = dateFilter.value;
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);
      const matchesDate = period === "all" || (Number.isFinite(created) && age >= 0 && (period === "today" ? created >= todayStart.getTime() : age <= (period === "week" ? 7 * 86400000 : 30 * 86400000)));
      const matchesCategory = categoryFilter.value === "all" || classifyWish(w.wish_text) === categoryFilter.value;
      return matchesText && matchesReaction && matchesDate && matchesCategory;
    });
    if (sort.value === "popular") visible = [...visible].sort((a, b) => reactionTotal(b) - reactionTotal(a));
    else if (sort.value === "oldest") visible = [...visible].sort((a, b) => Date.parse(a.created_at || 0) - Date.parse(b.created_at || 0));
    else if (sort.value === "least") visible = [...visible].sort((a, b) => reactionTotal(a) - reactionTotal(b));
    else if (sort.value === "alpha") visible = [...visible].sort((a, b) => String(a.wish_text || "").localeCompare(String(b.wish_text || ""), "bs"));
    else if (sort.value === "longest") visible = [...visible].sort((a, b) => String(b.wish_text || "").length - String(a.wish_text || "").length);
    else if (sort.value === "shortest") visible = [...visible].sort((a, b) => String(a.wish_text || "").length - String(b.wish_text || "").length);

    visibleWishes = visible;
    resultsSummary.textContent = "Prikazano " + visible.length + " od " + wishes.length + " učitanih želja" + (totalWishes > wishes.length ? " (ukupno " + totalWishes + ")" : "");
    grid.replaceChildren();
    if (!visible.length) {
      grid.append(el("p", "wishes-empty", wishes.length
        ? "Nema želja koje odgovaraju odabranim kriterijima."
        : "Prve želje tek čekaju da budu otkrivene. Ostavi svoju!"));
      updateLoadMore();
      return;
    }
    const featured = visible.reduce((best, item) =>
      !best || reactionTotal(item) > reactionTotal(best) ? item : best, null);
    const wishOfDay = getWishOfDay(wishes);
    for (const w of visible) {
      const card = el("article", "wish-card");
      card.id = "zelja-" + w.id;
      card.append(el("span", "wish-category-tag", wishCategoryLabels[classifyWish(w.wish_text)]));
      const quote = el("p", "wish-card-text", w.wish_text);
      const authorName = w.author_name || (w.bib_number ? "Učesnik #" + w.bib_number : "Gost");
      const who = el("p", "wish-card-author", authorName);
      if (w.created_at) {
        const timestamp = Date.parse(w.created_at);
        if (Number.isFinite(timestamp)) {
          const date = el("time", "wish-card-date", new Intl.DateTimeFormat("bs-BA", { dateStyle: "medium", timeStyle: "short" }).format(new Date(timestamp)));
          date.dateTime = new Date(timestamp).toISOString();
          card.append(date);
        }
      }
      const reactions = el("div", "wish-reactions");
      const totalReactions = el("span", "wish-reaction-total", "Ukupno reakcija: " + reactionTotal(w));
      const save = el("button", "wish-save", savedWishIds.has(String(w.id)) ? "Sačuvano ★" : "Sačuvaj ☆");
      save.type = "button";
      save.setAttribute("aria-pressed", String(savedWishIds.has(String(w.id))));
      save.setAttribute("aria-label", (savedWishIds.has(String(w.id)) ? "Ukloni iz sačuvanih" : "Sačuvaj") + " želju: " + authorName);
      save.addEventListener("click", () => {
        const id = String(w.id);
        if (savedWishIds.has(id)) savedWishIds.delete(id);
        else savedWishIds.add(id);
        persistSavedWishes();
        render();
        say(savedWishIds.has(id) ? "Želja je sačuvana na ovom uređaju." : "Želja je uklonjena iz sačuvanih.");
      });
      const copy = el("button", "wish-copy", "Kopiraj tekst");
      copy.type = "button";
      copy.setAttribute("aria-label", "Kopiraj tekst želje učesnika broj " + w.bib_number);
      copy.addEventListener("click", async () => {
        try {
          if (!navigator.clipboard?.writeText) throw new Error("clipboard-unavailable");
          await navigator.clipboard.writeText(w.wish_text);
          say("Tekst želje je kopiran.");
        } catch {
          say("Kopiranje nije dostupno u ovom pregledniku.", true);
        }
      });
      const copyLink = el("button", "wish-copy-link", "Kopiraj link");
      copyLink.type = "button";
      copyLink.addEventListener("click", async () => {
        const url = window.location.origin + window.location.pathname + "#zelja-" + encodeURIComponent(w.id);
        try {
          if (!navigator.clipboard?.writeText) throw new Error("clipboard-unavailable");
          await navigator.clipboard.writeText(url);
          say("Direktni link želje je kopiran.");
        } catch { say("Kopiranje linka nije dostupno u ovom pregledniku.", true); }
      });
      const share = el("button", "wish-share", "Podijeli");
      share.type = "button";
      share.setAttribute("aria-label", "Podijeli želju učesnika broj " + w.bib_number);
      share.addEventListener("click", async () => {
        const shareUrl = window.location.origin + window.location.pathname + "#zelja-" + encodeURIComponent(w.id);
        const shareText = "Želja učesnika #" + w.bib_number + ": “" + w.wish_text + "”";
        try {
          if (typeof navigator.share === "function") {
            await navigator.share({ title: "Zid želja — Virtualna novogodišnja trka", text: shareText, url: shareUrl });
            say("Želja je spremna za dijeljenje.");
          } else if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(shareText + "\n" + shareUrl);
            say("Tekst želje i link kopirani su za dijeljenje.");
          } else {
            say("Dijeljenje nije podržano u ovom pregledniku.", true);
          }
        } catch (error) {
          if (error?.name !== "AbortError") say("Želju trenutno nije moguće podijeliti.", true);
        }
      });
      if (wishOfDay && String(w.id) === String(wishOfDay.id)) {
        card.classList.add("wish-card-day");
        card.append(el("span", "wish-day-label", "Želja dana"));
      }
      if (w === featured && reactionTotal(w) > 0) {
        card.classList.add("wish-card-featured");
        card.append(el("span", "wish-featured-label", "Izdvojena želja zajednice"));
      }
      for (const [key, symbol, label] of [["heart", "♥", "Srce"], ["clap", "👏", "Aplauz"], ["star", "★", "Zvjezdica"]]) {
        const active = myWishReactions.get(String(w.id)) === key;
        const button = el("button", "wish-reaction" + (active ? " is-active" : ""), symbol + " " + (Number(w[key + "_count"]) || 0));
        button.type = "button";
        button.setAttribute("aria-label", label + " — " + (active ? "ukloni reakciju" : "dodaj reakciju"));
        button.setAttribute("aria-pressed", String(active));
        button.title = active ? "Pritisni da ukloniš svoju reakciju" : "Pritisni da reagiraš";
        button.addEventListener("click", async () => {
          const participant = auth();
          if (!participant) {
            say("Za reakciju se prijavi u Zoni za učesnike. Gostujuće objave možeš čitati i dijeliti.", true);
            return;
          }
          button.disabled = true;
          try {
            const { data, error } = await raceSupabase.rpc("react_to_new_year_wish", {
              p_participant_code: participant.code,
              p_access_token: participant.token,
              p_wish_id: w.id,
              p_reaction: key
            });
            if (error) throw error;
            await loadMyWishReactions(participant);
            say(data?.active === false ? "Tvoja reakcija je uklonjena." : "Tvoja reakcija je objavljena.");
            await load();
          } catch (error) {
            say(error?.message || "Reakciju trenutno nije moguće sačuvati. Pokušaj ponovo.", true);
          } finally {
            button.disabled = false;
          }
        });
        reactions.append(button);
      }
      const reactionPeople = w.reaction_people && typeof w.reaction_people === "object" ? w.reaction_people : {};
      const peopleCount = reactionTotal(w);
      if (peopleCount > 0) {
        const peopleDetails = el("details", "wish-reaction-details");
        const peopleSummary = el("summary", "wish-reaction-summary", "Ko je reagirao? · " + peopleCount);
        peopleDetails.append(peopleSummary);
        for (const [key, symbol, label] of [["heart", "♥", "Srce"], ["clap", "👏", "Aplauz"], ["star", "★", "Zvjezdica"]]) {
          const people = Array.isArray(reactionPeople[key]) ? reactionPeople[key] : [];
          if (!people.length) continue;
          const row = el("div", "wish-reaction-people-row");
          row.append(el("span", "wish-reaction-people-label", symbol + " " + label));
          row.append(el("span", "wish-reaction-people-names", people.join(", ")));
          peopleDetails.append(row);
        }
        reactions.append(peopleDetails);
      } else {
        reactions.append(el("span", "wish-reaction-empty", "Još nema reakcija — budi prvi/a."));
      }
      const ownedWish = myWish && String(myWish.id) === String(w.id);
      const ownerEditUntil = ownedWish ? Date.parse(myWish.editable_until || "") : 0;
      if (ownedWish && Date.now() < ownerEditUntil) {
        const editOwn = el("button", "wish-edit-own", "Uredi želju");
        editOwn.type = "button";
        editOwn.addEventListener("click", () => {
          editTextarea.value = myWish.wish_text || w.wish_text;
          editPanel.hidden = false;
          renderEditCountdown();
          editPanel.scrollIntoView({ behavior: "smooth", block: "center" });
          editTextarea.focus();
        });
        reactions.append(editOwn);
      }
      const download = el("button", "wish-download", "Preuzmi PNG");
      download.type = "button";
      download.setAttribute("aria-label", "Preuzmi grafičku karticu želje: " + authorName);
      download.addEventListener("click", () => downloadWishCard(w));
      reactions.append(totalReactions, save, copy, copyLink, share, download);
      card.append(quote, who, reactions);
      grid.append(card);
    }
    updateLoadMore();
  }

  async function load(reset = true) {
    if (loading) return false;
    loading = true;
    const offset = reset ? 0 : wishes.length;
    updateLoadMore();
    const { data, error } = await raceSupabase.rpc("get_public_new_year_wishes", {
      p_limit: pageSize, p_offset: offset
    });
    if (error) {
      loading = false;
      updateLoadMore();
      if (reset) {
        count.textContent = "—";
        const triggerCount = document.querySelector("#new-year-wishes-trigger-count");
        if (triggerCount) triggerCount.textContent = "—";
        resultsSummary.textContent = "Objave trenutno nisu dostupne.";
        grid.replaceChildren(el("p", "wishes-empty", "Zid želja se trenutno aktivira. Pokušaj ponovo malo kasnije."));
        say("Trenutno nije moguće učitati objavljene želje.", true);
      } else say("Nije moguće učitati dodatne želje. Pokušaj ponovo.", true);
      return false;
    }
    const next = Array.isArray(data?.wishes) ? data.wishes : [];
    wishes = reset ? next : [...wishes, ...next];
    totalWishes = Number(data?.total) || 0;
    loading = false;
    count.textContent = String(totalWishes);
    const triggerCount = document.querySelector("#new-year-wishes-trigger-count");
    if (triggerCount) triggerCount.textContent = String(totalWishes);
    render();
    return true;
  }

  async function refreshLatest(announce = false) {
    if (loading) return false;
    loading = true;
    updateLoadMore();
    let response;
    try {
      response = await raceSupabase.rpc("get_public_new_year_wishes", {
        p_limit: pageSize, p_offset: 0
      });
    } catch {
      loading = false;
      updateLoadMore();
      if (announce) say("Trenutno nije moguće osvježiti zid želja.", true);
      return false;
    }
    const { data, error } = response;
    if (error) {
      loading = false;
      updateLoadMore();
      if (announce) say("Trenutno nije moguće osvježiti zid želja.", true);
      return false;
    }
    const latest = Array.isArray(data?.wishes) ? data.wishes : [];
    const latestIds = new Set(latest.map(wish => String(wish.id)));
    const older = wishes.filter(wish => !latestIds.has(String(wish.id)));
    totalWishes = Number(data?.total) || 0;
    wishes = totalWishes <= pageSize ? latest : [...latest, ...older];
    loading = false;
    count.textContent = String(totalWishes);
    const triggerCount = document.querySelector("#new-year-wishes-trigger-count");
    if (triggerCount) triggerCount.textContent = String(totalWishes);
    render();
    if (announce) say("Zid želja je osvježen.");
    return true;
  }

  function stopAutoRefresh() {
    if (autoRefreshTimer !== null) window.clearInterval(autoRefreshTimer);
    autoRefreshTimer = null;
  }

  function startAutoRefresh() {
    stopAutoRefresh();
    if (!wishesDialog.open || document.visibilityState !== "visible") return;
    autoRefreshTimer = window.setInterval(() => {
      if (wishesDialog.open && document.visibilityState === "visible") refreshLatest(false);
    }, autoRefreshInterval);
  }

  async function openSharedWish() {
    const match = window.location.hash.match(/^#zelja-([a-f0-9-]{36})$/i);
    if (!match) return;
    const targetId = "zelja-" + match[1];
    search.value = "";
    sort.value = "newest";
    filter.value = "all";
    render();
    while (!grid.querySelector("#" + targetId) && wishes.length < totalWishes) {
      const previousLength = wishes.length;
      await load(false);
      if (wishes.length === previousLength) break;
    }
    const target = grid.querySelector("#" + targetId);
    if (!target) { say("Ova želja više nije dostupna ili nije objavljena.", true); return; }
    target.classList.add("wish-card-linked");
    openWishes();
    target.scrollIntoView({ behavior: "smooth", block: "center" });
    target.setAttribute("tabindex", "-1");
    target.focus({ preventScroll: true });
  }

  let myWish = null;
  let myGuestWish = null;
  let editDeadline = 0;
  let editTimer = null;
  const ownerDeleteButton = el("button", "wish-owner-delete", "Obriši moju želju");
  ownerDeleteButton.type = "button";
  ownerDeleteButton.hidden = true;
  status.insertAdjacentElement("afterend", ownerDeleteButton);
  const editPanel = el("div", "wish-edit-panel");
  editPanel.hidden = true;
  editPanel.setAttribute("aria-live", "polite");
  const editLabel = el("label", "", "Uredi svoju želju (dostupno 15 minuta nakon slanja)");
  editLabel.htmlFor = "new-year-wish-edit-text";
  const editTextarea = el("textarea", "wish-edit-text");
  editTextarea.id = "new-year-wish-edit-text";
  editTextarea.maxLength = 500;
  editTextarea.rows = 3;
  const editCountdown = el("p", "wish-edit-countdown");
  const editButton = el("button", "wish-edit-save", "Sačuvaj izmjene");
  editButton.type = "button";
  const editCancel = el("button", "wish-edit-cancel", "Odustani");
  editCancel.type = "button";
  const editActions = el("div", "wish-edit-actions");
  editActions.append(editButton, editCancel);
  editPanel.append(editLabel, editTextarea, editCountdown, editActions);
  wrap.insertAdjacentElement("afterend", editPanel);
  const renderEditCountdown = () => {
    const remaining = Math.max(0, editDeadline - Date.now());
    const minutes = Math.floor(remaining / 60000);
    const seconds = Math.floor((remaining % 60000) / 1000);
    editCountdown.textContent = remaining > 0
      ? "Preostalo vrijeme: " + minutes + ":" + String(seconds).padStart(2, "0")
      : "Vrijeme za izmjenu je isteklo.";
    editButton.disabled = remaining <= 0;
    if (remaining <= 0) {
      editPanel.hidden = true;
      if (editTimer) window.clearInterval(editTimer);
      editTimer = null;
    }
  };
  editCancel.addEventListener("click", () => { editPanel.hidden = true; });
  ownerDeleteButton.addEventListener("click", async () => {
    const participant = auth();
    const guestKey = participant ? "" : getGuestKey();
    if (participant ? !myWish : !myGuestWish || !guestKey) return;
    if (!confirm("Trajno obrisati tvoju želju? Ovu radnju nije moguće poništiti.")) return;
    ownerDeleteButton.disabled = true;
    try {
      const result = participant
        ? await raceSupabase.rpc("delete_my_new_year_wish", {
            p_participant_code: participant.code, p_access_token: participant.token
          })
        : await raceSupabase.rpc("delete_guest_new_year_wish", { p_guest_key: guestKey });
      if (result.error) throw result.error;
      if (result.data?.deleted !== true) throw new Error("Želja nije pronađena ili više nije dostupna.");
      myWish = null;
      myGuestWish = null;
      if (editTimer) window.clearInterval(editTimer);
      editTimer = null;
      editPanel.hidden = true;
      ownerDeleteButton.hidden = true;
      wrap.hidden = false;
      if (guestField) guestField.hidden = Boolean(participant);
      await load(true);
      say("Tvoja želja je trajno obrisana. Možeš poslati novu.");
    } catch (error) {
      say(error?.message || "Brisanje želje nije uspjelo. Pokušaj ponovo.", true);
    } finally {
      ownerDeleteButton.disabled = false;
    }
  });
  editButton.addEventListener("click", async () => {
    const a = auth();
    const value = editTextarea.value.trim();
    if (!a || !myWish || Date.now() > editDeadline || value.length < 3 || value.length > 500) {
      say("Provjeri prijavu i tekst. Izmjena je dostupna samo prvih 15 minuta.", true);
      return;
    }
    editButton.disabled = true;
    const { data, error } = await raceSupabase.rpc("update_my_new_year_wish", {
      p_participant_code: a.code, p_access_token: a.token, p_wish_text: value
    });
    if (error) {
      say(error.message || "Izmjena nije sačuvana.", true);
      renderEditCountdown();
      return;
    }
    myWish.wish_text = data?.wish_text || value;
    editTextarea.value = myWish.wish_text;
    editPanel.hidden = true;
    say("Tvoja javna želja je ažurirana.");
    await load(true);
    await updateAuth();
  });

  async function updateAuth() {
    const a = auth();
    await loadMyWishReactions(a);
    render();
    if (editTimer) window.clearInterval(editTimer);
    editTimer = null;
    myWish = null;
    editPanel.hidden = true;
    if (!a) {
      myWish = null;
      wrap.hidden = false;
      if (guestField) guestField.hidden = false;
      const guestKey = getGuestKey();
      if (!guestKey) {
        myGuestWish = null;
        ownerDeleteButton.hidden = true;
        say("Želju možeš poslati kao gost, ali preglednik trenutno ne dozvoljava sigurno čuvanje gostujuće sesije.", true);
        return;
      }
      const guestStatus = await raceSupabase.rpc("get_guest_new_year_wish_status", { p_guest_key: guestKey });
      if (guestStatus.error) {
        myGuestWish = null;
        ownerDeleteButton.hidden = true;
        say("Trenutno ne možemo provjeriti gostujuću želju. Pokušaj ponovo kasnije.", true);
        return;
      }
      myGuestWish = guestStatus.data?.submitted ? guestStatus.data : null;
      if (myGuestWish) {
        wrap.hidden = true;
        ownerDeleteButton.hidden = false;
        say(myGuestWish.status === "pending"
          ? "Tvoja gostujuća želja čeka moderatorsko odobrenje. Možeš je obrisati u bilo kojem trenutku."
          : myGuestWish.status === "approved"
            ? "Tvoja gostujuća želja je objavljena. Možeš je obrisati u bilo kojem trenutku."
            : "Tvoja gostujuća želja nije odobrena. Možeš je obrisati i poslati novu.");
      } else {
        ownerDeleteButton.hidden = true;
        say("Želju možeš poslati i kao gost, bez registracije. Gostujuće objave čekaju moderatorsko odobrenje.");
      }
      return;
    }
    myGuestWish = null;
    ownerDeleteButton.hidden = true;
    if (guestField) guestField.hidden = true;
    wrap.hidden = true;
    say("Provjeravamo status tvoje želje…");
    const { data, error } = await raceSupabase.rpc("get_my_new_year_wish_status", {
      p_participant_code: a.code, p_access_token: a.token
    });
    if (error) {
      say("Trenutno ne možemo provjeriti status želje. Pokušaj ponovo kasnije.", true);
      return;
    }
    if (data?.submitted) {
      myWish = data;
      ownerDeleteButton.hidden = false;
      const until = Date.parse(data.editable_until || "");
      editDeadline = Number.isFinite(until) ? until : Date.parse(data.created_at || "") + 15 * 60 * 1000;
      if (Date.now() < editDeadline) {
        editTextarea.value = data.wish_text || "";
        editPanel.hidden = false;
        renderEditCountdown();
        editTimer = window.setInterval(renderEditCountdown, 1000);
        say("Tvoja želja je javno objavljena. Možeš je urediti u preostalom vremenu.");
      } else {
        say("Tvoja želja je javno objavljena. Vrijeme za izmjenu od 15 minuta je isteklo.");
      }
      render();
    } else {
      myWish = null;
      ownerDeleteButton.hidden = true;
      wrap.hidden = false;
      say("Možeš poslati jednu javnu želju za 2027.");
    }
  }

  loadMore.addEventListener("click", () => load(false));
  refresh.title = "Automatsko osvježavanje svakih 60 sekundi dok je zid otvoren.";
  refresh.addEventListener("click", async () => {
    const refreshed = await load(true);
    if (refreshed) say("Zid želja je osvježen.");
  });
  search.addEventListener("input", render);
  sort.addEventListener("change", render);
  filter.addEventListener("change", render);
  dateFilter.addEventListener("change", render);
  categoryFilter.addEventListener("change", render);
  wishesDialog.addEventListener("close", stopAutoRefresh);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && wishesDialog.open) startAutoRefresh();
    else stopAutoRefresh();
  });

  form.addEventListener("submit", async event => {
    event.preventDefault();
    const a = auth();
    const wish = textarea.value.trim();
    const guestName = guestNameInput?.value.trim() || "Gost";
    if (!a && (guestName.length < 2 || guestName.length > 32)) {
      say("Nadimak mora imati od 2 do 32 znaka.", true);
      return;
    }
    if (wish.length < 3 || wish.length > 500) {
      say("Želja mora imati od 3 do 500 znakova.", true);
      return;
    }
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    say("Šaljemo tvoju želju…");
    let result;
    try {
      result = a
        ? await raceSupabase.rpc("submit_new_year_wish", {
            p_participant_code: a.code, p_access_token: a.token, p_wish_text: wish
          })
        : await raceSupabase.rpc("submit_guest_new_year_wish", {
            p_guest_key: getGuestKey(), p_guest_name: guestName, p_wish_text: wish
          });
    } catch (error) {
      button.disabled = false;
      say(error?.message || "Veza trenutno nije dostupna. Pokušaj ponovo.", true);
      return;
    }
    button.disabled = false;
    if (result.error) {
      if (a) await updateAuth();
      if (!wrap.hidden) say(result.error.message || "Želja nije poslana.", true);
      return;
    }
    form.reset();
    updateCounter();
    updatePreview();
    wrap.hidden = true;
    if (a) {
      say("Tvoja želja je javno objavljena. U narednih 15 minuta možeš je urediti; možeš je i obrisati u bilo kojem trenutku.");
      await load(true);
      await updateAuth();
    } else {
      await updateAuth();
      say("Želja je zaprimljena. Biće objavljena na zidu nakon moderatorskog pregleda. Ako se predomisliš, možeš je obrisati.");
    }
  });

  document.addEventListener("race-participant-authenticated", updateAuth);
  document.addEventListener("race-participant-session-ended", () => {
    updateAuth().catch(error => say(error?.message || "Nije moguće provjeriti tvoju želju.", true));
  });
  updateAuth();
  load().then(openSharedWish);
  if (/^#zelja-[a-f0-9-]{36}$/i.test(window.location.hash)) openWishes();

}
