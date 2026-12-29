import { raceSupabase } from "./supabase-client.js";

(() => {
  const input = document.getElementById("leaderboard-search-input");
  const results = document.getElementById("leaderboard-search-results");
  const status = document.getElementById("leaderboard-search-status");
  const clear = document.getElementById("leaderboard-search-clear");
  const detail = document.getElementById("leaderboard-participant-card");
  if (!input || !results || !status || !clear || !detail) return;

  const cache = new Map();
  const inFlight = new Map();
  const PAGE_SIZE = 50;
  const MAX_ROWS = 10000;
  const MAX_VISIBLE_RESULTS = 30;
  const CACHE_TTL = 120000;
  let timer = 0;
  let requestId = 0;
  let detailRequestId = 0;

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

    // Reuse an active request when multiple input events ask for the same sort.
    const pending = inFlight.get(sortBy);
    if (pending) return pending;

    const request = (async () => {
      const all = [];
    let total = Infinity;

    for (let offset = 0; offset < total && offset < MAX_ROWS; offset += PAGE_SIZE) {
      const { data, error } = await raceSupabase.rpc("get_public_rankings", {
        p_sort_by: sortBy,
        p_limit: PAGE_SIZE,
        p_offset: offset,
        p_period: "all"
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
    })();

    inFlight.set(sortBy, request);
    try {
      return await request;
    } finally {
      if (inFlight.get(sortBy) === request) inFlight.delete(sortBy);
    }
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
      const card = document.createElement("button");
      card.type = "button";
      card.className = "leaderboard-search-result";
      card.setAttribute("aria-controls", "leaderboard-participant-card");
      card.setAttribute("aria-expanded", "false");
      card.setAttribute("aria-label", "Otvori javnu karticu aktivnosti za " + String(entry.display_name || "učesnika"));
      card.addEventListener("click", () => loadParticipantCard(entry, card));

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


  const activityLabels = { running:"Trčanje", walking:"Hodanje", hiking:"Planinarenje", cycling:"Biciklizam", swimming:"Plivanje", other:"Ostalo" };

  function renderParticipantCard(record, rankingEntry) {
    detail.replaceChildren();
    detail.classList.add("public-participant-card--race-profile");
    const header = document.createElement("div");
    header.className = "public-participant-card__header public-participant-card__profile-header";
    const identity = document.createElement("div");
    identity.className = "public-participant-card__identity";
    const avatar = document.createElement("span");
    avatar.className = "public-participant-card__avatar";
    const initials = String(record.display_name || "U").trim().split(/\\s+/).slice(0, 2).map(part => part.charAt(0)).join("").toLocaleUpperCase("bs-BA");
    avatar.textContent = initials || "U";
    avatar.setAttribute("aria-hidden", "true");
    const titleWrap = document.createElement("div");
    titleWrap.className = "public-participant-card__identity-copy";
    const eyebrow = document.createElement("span");
    eyebrow.className = "public-participant-card__eyebrow";
    eyebrow.textContent = "VNT27 · TAKMIČARSKI PROFIL";
    const title = document.createElement("h4");
    title.textContent = String(record.display_name || "Učesnik");
    const bib = document.createElement("p");
    bib.className = "public-participant-card__bib";
    bib.textContent = "STARTNI BROJ " + String(record.bib_number || rankingEntry?.bib_number || "—");
    titleWrap.append(eyebrow, title, bib);
    identity.append(avatar, titleWrap);
    const close = document.createElement("button");
    close.type = "button";
    close.className = "public-participant-card__close";
    close.textContent = "Zatvori";
    close.addEventListener("click", () => { detail.hidden = true; detail.replaceChildren(); });
    header.append(identity, close);

    const stats = document.createElement("div");
    stats.className = "public-participant-card__stats";
    const addStat = (label, value, modifier = "") => {
      const item = document.createElement("div");
      item.className = "public-participant-card__stat" + (modifier ? " " + modifier : "");
      const small = document.createElement("span");
      small.textContent = label;
      const strong = document.createElement("strong");
      strong.textContent = value;
      item.append(small, strong);
      stats.append(item);
    };
    const sortLabel = getSort() === "activities" ? "PREMA AKTIVNOSTIMA" : "PREMA KILOMETRIMA";
    addStat("TRENUTNI PLASMAN · " + sortLabel, rankingEntry?.rank_no ? "#" + rankingEntry.rank_no : "—", "is-rank");
    addStat("ODOBRENI KILOMETRI", formatNumber(record.total_km) + " km");
    addStat("ODOBRENE AKTIVNOSTI", String(Number(record.activity_count) || 0));
    if (record.club_name) addStat("KLUB", String(record.club_name));

    const history = document.createElement("section");
    history.className = "public-participant-card__history";
    const historyHeading = document.createElement("div");
    historyHeading.className = "public-participant-card__history-heading";
    const historyTitle = document.createElement("h5");
    historyTitle.textContent = "Istorija odobrenih rezultata";
    const historyCount = document.createElement("span");
    const items = Array.isArray(record.activities) ? record.activities : [];
    historyCount.textContent = items.length + (items.length === 1 ? " evidentirana aktivnost" : " evidentiranih aktivnosti");
    historyHeading.append(historyTitle, historyCount);
    history.append(historyHeading);
    if (!items.length) {
      const empty = document.createElement("p");
      empty.className = "public-participant-card__empty";
      empty.textContent = "Ovaj učesnik još nema javno evidentiranih odobrenih aktivnosti.";
      history.append(empty);
    } else {
      const list = document.createElement("div");
      list.className = "public-participant-card__list";
      const chronological = [...items].sort((a, b) => String(a.activity_date || "").localeCompare(String(b.activity_date || "")));
      let cumulative = 0;
      const milestones = chronological.map(activity => {
        cumulative += Math.max(0, Number(activity.distance_km) || 0);
        return { activity, cumulative };
      }).reverse();
      milestones.forEach(({ activity, cumulative: totalAtDate }) => {
        const row = document.createElement("article");
        row.className = "public-participant-card__activity";
        const main = document.createElement("div");
        const type = document.createElement("strong");
        type.textContent = activityLabels[activity.activity_type] || "Aktivnost";
        const date = document.createElement("time");
        date.dateTime = String(activity.activity_date || "");
        date.textContent = activity.activity_date
          ? new Intl.DateTimeFormat("bs-BA", { day:"2-digit", month:"2-digit", year:"numeric", timeZone:"UTC" }).format(new Date(String(activity.activity_date) + "T12:00:00Z"))
          : "Datum nije naveden";
        const cumulativeLabel = document.createElement("small");
        cumulativeLabel.className = "public-participant-card__cumulative";
        cumulativeLabel.textContent = "Ukupno do tada: " + formatNumber(totalAtDate) + " km";
        main.append(type, date, cumulativeLabel);
        const distance = document.createElement("strong");
        distance.className = "public-participant-card__distance";
        distance.textContent = formatNumber(activity.distance_km) + " km";
        row.append(main, distance);
        list.append(row);
      });
      history.append(list);
    }

    const placement = document.createElement("section");
    placement.className = "public-participant-card__placement-history";
    const placementTitle = document.createElement("h5");
    placementTitle.textContent = "Istorija plasmana";
    const placementText = document.createElement("p");
    placementText.textContent = rankingEntry?.rank_no
      ? "Trenutna pozicija: #" + rankingEntry.rank_no + " (" + (getSort() === "activities" ? "prema broju odobrenih aktivnosti" : "prema odobrenim kilometrima") + ")."
      : "Trenutni plasman nije dostupan.";
    const placementNote = document.createElement("small");
    placementNote.textContent = "Arhiva dnevnih plasmana još nije dostupna; ovdje se prikazuje potvrđena trenutna pozicija, bez izmišljanja ranijih mjesta.";
    placement.append(placementTitle, placementText, placementNote);

    const note = document.createElement("p");
    note.className = "public-participant-card__privacy";
    note.textContent = "Prikazane su samo aktivnosti koje je organizator odobrio. Privatni podaci i aktivnosti na čekanju nisu javno dostupni.";
    detail.append(header, stats, history, placement, note);
    detail.hidden = false;
  }

  async function loadParticipantCard(entry, selectedButton) {
    const id = ++detailRequestId;
    const bibNumber = Number(entry.bib_number);
    if (!Number.isInteger(bibNumber) || bibNumber <= 0) {
      detail.replaceChildren();
      const error = document.createElement("p");
      error.className = "public-participant-card__empty is-error";
      error.textContent = "Javna kartica ovog učesnika trenutno nije dostupna.";
      detail.append(error);
      detail.hidden = false;
      return;
    }
    results.querySelectorAll(".leaderboard-search-result").forEach(button => {
      button.setAttribute("aria-expanded", String(button === selectedButton));
      button.classList.toggle("is-selected", button === selectedButton);
    });
    detail.replaceChildren();
    const loading = document.createElement("p");
    loading.className = "public-participant-card__loading";
    loading.textContent = "Učitavamo javnu karticu aktivnosti…";
    detail.append(loading);
    detail.hidden = false;
    try {
      const { data, error } = await raceSupabase.rpc("get_public_participant_activity_card", { p_bib_number: bibNumber });
      if (error) throw error;
      if (id !== detailRequestId) return;
      if (!data || !data.display_name) throw new Error("Public participant card not found");
      renderParticipantCard(data, entry);
      detail.scrollIntoView({ behavior:"smooth", block:"nearest" });
    } catch (error) {
      if (id !== detailRequestId) return;
      console.warn("Public participant activity card unavailable.", error);
      detail.replaceChildren();
      const message = document.createElement("p");
      message.className = "public-participant-card__empty is-error";
      message.textContent = "Karticu aktivnosti trenutno nije moguće učitati. Pokušaj ponovo.";
      detail.append(message);
      detail.hidden = false;
    }
  }

  async function search() {
    const query = input.value.trim();
    const normalized = normalize(query);
    const id = ++requestId;
    detailRequestId += 1;
    detail.hidden = true;
    detail.replaceChildren();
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

      const tokens = normalized.split(" ").filter(Boolean);
      const matches = rows.filter((entry) => {
        const name = normalize(entry.display_name);
        const club = normalize(entry.club_name);
        return tokens.every(token => name.includes(token)) || club.includes(normalized);
      });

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

  input.addEventListener("input", () => {
    detailRequestId += 1;
    detail.hidden = true;
    detail.replaceChildren();
    scheduleSearch();
  });

  clear.addEventListener("click", () => {
    input.value = "";
    detailRequestId += 1;
    detail.hidden = true;
    detail.replaceChildren();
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