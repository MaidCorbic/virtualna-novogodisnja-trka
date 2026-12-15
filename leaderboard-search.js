import { raceSupabase } from "./supabase-client.js";

(() => {
  const input = document.getElementById("leaderboard-search-input");
  const results = document.getElementById("leaderboard-search-results");
  const status = document.getElementById("leaderboard-search-status");
  const clear = document.getElementById("leaderboard-search-clear");
  if (!input || !results || !status || !clear) return;

  const cache = new Map();
  const PAGE_SIZE = 50;
  const MAX_ROWS = 10000;
  const MAX_VISIBLE_RESULTS = 30;
  const CACHE_TTL = 120000;
  let timer = 0;
  let requestId = 0;

  function setStatus(message, state = "hint") {
    status.textContent = message;
    status.dataset.state = state;
  }

  const normalize = (value) => String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("bs-BA")
    .replace(/\s+/g, " ")
    .trim();

  const getSort = () => document.querySelector("[data-leaderboard-sort].is-active")?.dataset.leaderboardSort === "activities"
    ? "activities"
    : "km";

  const formatNumber = (value, maximumFractionDigits = 2) =>
    new Intl.NumberFormat("bs-BA", { maximumFractionDigits }).format(Number(value) || 0);

  async function getAllPublicRows(sortBy) {
    const cached = cache.get(sortBy);
    if (cached && Date.now() - cached.at < CACHE_TTL) return cached.rows;

    const all = [];
    let total = Infinity;

    for (let offset = 0; offset < total && offset < MAX_ROWS; offset += PAGE_SIZE) {
      const { data, error } = await raceSupabase.rpc("get_public_rankings", {
        p_sort_by: sortBy,
        p_limit: PAGE_SIZE,
        p_offset: offset
      });

      if (error) throw error;
      if (!Array.isArray(data)) throw new Error("Invalid public ranking response");

      if (data.length && Number.isFinite(Number(data[0].total_count))) {
        total = Math.min(MAX_ROWS, Number(data[0].total_count));
      }

      all.push(...data);
      if (data.length < PAGE_SIZE || data.length === 0) break;
    }

    cache.set(sortBy, { rows: all, at: Date.now() });
    return all;
  }

  function render(matches, query) {
    results.replaceChildren();

    if (!matches.length) {
      const empty = document.createElement("p");
      empty.className = "leaderboard-search__empty";
      empty.textContent = "Nema javno prikazanog učesnika koji odgovara unosu „" + query + "“. Provjeri pravopis ili pokušaj s drugim dijelom imena.";
      results.append(empty);
      results.hidden = false;
      return;
    }

    const heading = document.createElement("div");
    heading.className = "leaderboard-search__summary";
    heading.textContent = "Pronađeno: " + matches.length + (matches.length === 1 ? " učesnik" : " učesnika");
    results.append(heading);

    matches.slice(0, MAX_VISIBLE_RESULTS).forEach((entry) => {
      const card = document.createElement("article");
      card.className = "leaderboard-search-result";

      const rank = document.createElement("span");
      rank.className = "leaderboard-search-result__rank";
      rank.textContent = "#" + String(entry.rank_no ?? "—");
      rank.setAttribute("aria-label", "Pozicija " + String(entry.rank_no ?? "nije dostupna"));

      const main = document.createElement("div");
      main.className = "leaderboard-search-result__main";

      const name = document.createElement("strong");
      name.textContent = String(entry.display_name || "Učesnik");

      const club = document.createElement("small");
      club.textContent = String(entry.club_name || "Klub nije naveden");
      main.append(name, club);

      const stats = document.createElement("div");
      stats.className = "leaderboard-search-result__stats";

      const km = document.createElement("strong");
      km.textContent = formatNumber(entry.total_km) + " km";

      const activities = document.createElement("small");
      const count = Number(entry.activity_count) || 0;
      activities.textContent = count + (count === 1 ? " aktivnost" : " aktivnosti");
      stats.append(km, activities);

      card.append(rank, main, stats);
      results.append(card);
    });

    if (matches.length > MAX_VISIBLE_RESULTS) {
      const note = document.createElement("p");
      note.className = "leaderboard-search__empty";
      note.textContent = "Prikazano je prvih " + MAX_VISIBLE_RESULTS + " podudaranja. Dodaj još slova da suziš pretragu.";
      results.append(note);
    }

    results.hidden = false;
  }

  async function search() {
    const query = input.value.trim();
    const normalized = normalize(query);
    const id = ++requestId;
    const sortBy = getSort();

    clear.hidden = !query;
    input.setAttribute("aria-busy", normalized.length >= 2 ? "true" : "false");

    if (normalized.length < 2) {
      results.hidden = true;
      results.replaceChildren();
      setStatus(query
        ? "Unesi najmanje dva slova za pretragu."
        : "Pretražuju se javno prikazana imena učesnika.", "hint");
      input.removeAttribute("aria-busy");
      return;
    }

    setStatus("Pretražujemo javni poredak…", "loading");
    results.hidden = true;

    try {
      const rows = await getAllPublicRows(sortBy);
      if (id !== requestId) return;

      const matches = rows.filter((entry) =>
        normalize(entry.display_name).includes(normalized) ||
        normalize(entry.club_name).includes(normalized)
      );

      render(matches, query);
      setStatus(matches.length
        ? "Rezultati su pronađeni u javnoj rang-listi (" + (sortBy === "km" ? "prema kilometrima" : "prema aktivnostima") + ")."
        : "Nema podudaranja u trenutno objavljenim javnim podacima.", matches.length ? "success" : "empty");
    } catch (error) {
      if (id !== requestId) return;
      console.warn("Leaderboard name search failed.", error);
      results.replaceChildren();

      const errorMessage = document.createElement("p");
      errorMessage.className = "leaderboard-search__empty";
      errorMessage.textContent = "Pretraga trenutno nije dostupna. Osvježi stranicu i pokušaj ponovo.";
      results.append(errorMessage);
      results.hidden = false;
      setStatus("Greška pri učitavanju javnog poretka.", "error");
    } finally {
      if (id === requestId) input.removeAttribute("aria-busy");
    }
  }

  function scheduleSearch() {
    window.clearTimeout(timer);
    timer = window.setTimeout(search, 260);
  }

  input.addEventListener("input", scheduleSearch);

  clear.addEventListener("click", () => {
    input.value = "";
    window.clearTimeout(timer);
    search();
    input.focus();
  });

  document.addEventListener("click", (event) => {
    if (!event.target.closest("[data-leaderboard-sort]")) return;
    cache.clear();
    window.clearTimeout(timer);
    window.setTimeout(() => {
      if (input.value.trim().length >= 2) search();
    }, 0);
  });
})();