import { raceSupabase } from "./supabase-client.js";

const leaderboardSortButtons = [...document.querySelectorAll("[data-leaderboard-sort]")];
let leaderboardSortBy = "km";
const leaderboardBody = document.querySelector("[data-leaderboard-body]");
const leaderboardStatus = document.querySelector("[data-leaderboard-status]");
const leaderboardDescription = document.querySelector("[data-leaderboard-description]");
const leaderboardState = document.querySelector("[data-leaderboard-state]");
const leaderboardFootnote = document.querySelector("[data-leaderboard-footnote]");
const clubRankingHost = document.querySelector("[data-public-club-ranking-list]");
const clubRankingTitle = document.querySelector("[data-club-ranking-title]");
let leaderboardRows = [];
let leaderboardOffset = 0;
let leaderboardHasMore = true;
let leaderboardLoadingMore = false;
let leaderboardRequestId = 0;
const LEADERBOARD_PAGE_SIZE = 5;
let previousLeaderboardKeys = null;
const newlySeenParticipantKeys = new Set();
let leaderboardExpandButton = null;

const copy = {
  bs: {
    totals: "Podaci uživo iz odobrenih prijava i potvrđenih aktivnosti.",
    unavailable: "Zbirna statistika trenutno nije dostupna.",
    loading: "Učitavanje javnog poretka…",
    empty: "Još nema registrovanih učesnika.",
    error: "Javni poredak trenutno nije dostupan. Pokušaj ponovo kasnije.",
    description: "Svi odobreni učesnici prikazuju se odmah nakon registracije, i prije prve aktivnosti. Kilometri i aktivnosti računaju se nakon odobrenja.",
    provisional: "Privremeni poredak",
    final: "Konačni poredak",
    footnote: "Ime i naziv kluba prikazuju se prema postojećoj saglasnosti za javni prikaz imena; bez saglasnosti koristi se oznaka učesnika, bez naziva kluba. Svi odobreni učesnici ulaze u poredak s 0 km i 0 aktivnosti.",
    rank: "#", code: "Učesnik", country: "Odobrene aktivnosti", age: "Odobreni km", km: "Kilometri", sortBy: "Poredaj po", sortKm: "Kilometrima", sortActivities: "Broju aktivnosti", clubsTitle: "Najbrojniji klubovi · TOP 5", clubMembers: "učesnika", clubKm: "odobreni kilometri", clubsEmpty: "Klubovi će se prikazati nakon odobrenja prijava.", showMore: "Prikaži još", newParticipant: "NOVO"
  },
  en: {
    totals: "Live totals from approved registrations and verified activities.",
    unavailable: "Community statistics are currently unavailable.",
    loading: "Loading public leaderboard…",
    empty: "No participants have registered yet.",
    error: "The public leaderboard is temporarily unavailable. Please try again later.",
    description: "Every approved participant appears immediately after registration, even before their first activity. Kilometres and activities count after approval.",
    provisional: "Provisional ranking",
    final: "Final ranking",
    footnote: "Names and club names are shown according to the existing public-name consent; otherwise, a participant label is used without a club name. Every approved participant enters the ranking with 0 km and 0 activities.",
    rank: "#", code: "Participant", country: "Approved activities", age: "Approved km", km: "Kilometres", sortBy: "Rank by", sortKm: "Kilometres", sortActivities: "Activities", clubsTitle: "Largest clubs · TOP 5", clubMembers: "participants", clubKm: "approved kilometres", clubsEmpty: "Clubs will appear after registrations are approved.", showMore: "Show", newParticipant: "NEW"
  },
  de: {
    totals: "Live-Summen aus bestätigten Anmeldungen und Aktivitäten.",
    unavailable: "Die Gemeinschaftsstatistik ist derzeit nicht verfügbar.",
    loading: "Öffentliche Rangliste wird geladen…",
    empty: "Noch keine Teilnehmenden registriert.",
    error: "Die öffentliche Rangliste ist vorübergehend nicht verfügbar. Bitte später erneut versuchen.",
    description: "Alle bestätigten Teilnehmenden erscheinen direkt nach der Anmeldung, auch vor der ersten Aktivität. Kilometer und Aktivitäten zählen nach der Prüfung.",
    provisional: "Vorläufige Rangliste",
    final: "Endgültige Rangliste",
    footnote: "Namen und Vereinsnamen werden gemäß der bestehenden Zustimmung zur öffentlichen Namensanzeige dargestellt; andernfalls wird eine Teilnehmenden-Kennung ohne Vereinsnamen verwendet. Alle bestätigten Teilnehmenden erscheinen mit 0 km und 0 Aktivitäten.",
    rank: "#", code: "Teilnehmende", country: "Bestätigte Aktivitäten", age: "Bestätigte km", km: "Kilometer", sortBy: "Sortieren nach", sortKm: "Kilometern", sortActivities: "Aktivitäten", clubsTitle: "Größte Vereine · TOP 5", clubMembers: "Teilnehmende", clubKm: "bestätigte Kilometer", clubsEmpty: "Vereine erscheinen nach der Bestätigung der Anmeldungen.", showMore: "Mehr anzeigen", newParticipant: "NEU"
  }
};

function localeCopy() {
  return copy[document.documentElement.lang] || copy.bs;
}

function ensureLeaderboardExpandButton() {
  if (!leaderboardBody || leaderboardExpandButton) return;
  const tableWrap = leaderboardBody.closest(".leaderboard-table-wrap");
  if (!tableWrap) return;
  leaderboardExpandButton = document.createElement("button");
  leaderboardExpandButton.type = "button";
  leaderboardExpandButton.className = "leaderboard-expand-more";
  leaderboardExpandButton.addEventListener("click", loadMoreLeaderboard);
  tableWrap.insertAdjacentElement("afterend", leaderboardExpandButton);
}

function updateLeaderboardVisibility() {
  if (!leaderboardBody) return;
  ensureLeaderboardExpandButton();
  const rows = [...leaderboardBody.querySelectorAll("tr.leaderboard-participant-row")];
  rows.forEach((row) => {
    row.hidden = false;
    row.style.removeProperty("display");
  });
  if (!leaderboardExpandButton) return;
  const labels = localeCopy();
  const remaining = leaderboardHasMore;
  leaderboardExpandButton.hidden = !remaining;
  leaderboardExpandButton.disabled = leaderboardLoadingMore;
  leaderboardExpandButton.textContent = leaderboardLoadingMore
    ? (document.documentElement.lang === "en" ? "Loading…" : document.documentElement.lang === "de" ? "Wird geladen…" : "Učitavanje…")
    : (document.documentElement.lang === "en" ? "Load 5 more" : document.documentElement.lang === "de" ? "Weitere 5 laden" : "Učitaj još 5");
  leaderboardExpandButton.setAttribute("aria-label", leaderboardExpandButton.textContent);
  leaderboardExpandButton.setAttribute("aria-busy", String(leaderboardLoadingMore));
}

async function loadMoreLeaderboard() {
  if (leaderboardLoadingMore || !leaderboardHasMore) return;
  loadFinalResults({ append: true });
}

function renderLeaderboard(rows) {
  if (!leaderboardBody) return;
  const pageRows = Array.isArray(rows) ? rows : [];
  const sortedRows = pageRows;
  const labels = localeCopy();
  const participantKeyFor = (entry) => String(entry.colour_key || entry.display_name || "");
  const currentKeys = new Set(sortedRows.map(participantKeyFor).filter(Boolean));
  if (!previousLeaderboardKeys) {
    previousLeaderboardKeys = currentKeys;
  } else {
    sortedRows.forEach((entry) => {
      const key = participantKeyFor(entry);
      if (key && !previousLeaderboardKeys.has(key)) newlySeenParticipantKeys.add(key);
    });
    previousLeaderboardKeys = new Set([...previousLeaderboardKeys, ...currentKeys]);
  }
  const existingRows = new Set([...leaderboardBody.querySelectorAll("tr.leaderboard-participant-row")].map((row) => row.dataset.participantKey));
  const rowsToRender = sortedRows.filter((entry) => !existingRows.has(participantKeyFor(entry)));
  if (!leaderboardBody.querySelector("tr.leaderboard-participant-row")) leaderboardBody.replaceChildren();
  if (!sortedRows.length) {
    if (!leaderboardBody.querySelector("tr.leaderboard-participant-row")) {
      const row = document.createElement("tr");
      const cell = document.createElement("td");
      cell.colSpan = 5;
      cell.textContent = labels.empty;
      row.append(cell);
      leaderboardBody.append(row);
    }
    updateLeaderboardVisibility();
    return;
  }
  const participantHueFor = (key) => {
    let colorHash = 2166136261;
    for (let charIndex = 0; charIndex < key.length; charIndex += 1) {
      colorHash ^= key.charCodeAt(charIndex);
      colorHash = Math.imul(colorHash, 16777619);
    }
    return (colorHash >>> 0) % 360;
  };

  rowsToRender.forEach((entry) => {
    const index = Number(entry.rank_no || 1) - 1;
    const row = document.createElement("tr");
    const participantKey = participantKeyFor(entry) || "Učesnik";
    const isNew = newlySeenParticipantKeys.has(participantKey);
    const serverHue = Number(entry.colour_hue);
    const participantHue = Number.isInteger(serverHue) && serverHue >= 0 && serverHue < 360
      ? serverHue
      : participantHueFor(participantKey);
    row.classList.add("leaderboard-participant-row");
    row.dataset.participantKey = participantKey;
    if (isNew) row.classList.add("leaderboard-participant-new");
    const values = [
      String(entry.rank_no ?? (index + 1)),
      entry.display_name || "Učesnik",
      new Intl.NumberFormat(document.documentElement.lang || "bs").format(Number(entry.activity_count || 0)),
      new Intl.NumberFormat(document.documentElement.lang || "bs", { maximumFractionDigits: 2 }).format(Number(entry.total_km || 0)),
      String(entry.club_name || "").trim()
    ];
    values.forEach((value, cellIndex) => {
      const cell = document.createElement("td");
      const header = document.querySelectorAll(".leaderboard-table thead th")[cellIndex];
      cell.dataset.label = header ? header.textContent.trim() : "";
      if (cellIndex === 4) {
        cell.className = "leaderboard-club-cell";
        cell.textContent = value || "—";
        if (value) cell.classList.add("leaderboard-club-name");
      } else {
        cell.textContent = value;
      }
      if (cellIndex === 1 && isNew) {
        const marker = document.createElement("span");
        marker.className = "leaderboard-new-badge";
        marker.textContent = labels.newParticipant;
        cell.append(" ", marker);
      }
      if (cellIndex === 0) {
        cell.className = "leaderboard-rank leaderboard-participant-colour";
        cell.style.setProperty("--participant-hue", String(participantHue));
        const rankBackground = "hsl(" + participantHue + " 68% 84%)";
        const rankForeground = "hsl(" + participantHue + " 62% 23%)";
        cell.style.setProperty("background-color", rankBackground, "important");
        cell.style.setProperty("background-image", "none", "important");
        cell.style.setProperty("color", rankForeground, "important");
        cell.style.setProperty("border-bottom-color", "hsl(" + participantHue + " 34% 73%)", "important");
      }
      if (cellIndex === 3) cell.className = "leaderboard-distance";
      row.append(cell);
    });
    leaderboardBody.append(row);
  });
  updateLeaderboardVisibility();
}
function renderLeaderboardLanguage() {
  if (!leaderboardBody) return;
  const labels = localeCopy();
  const headers = document.querySelectorAll(".leaderboard-table thead th");
  const sortLabel = document.querySelector("[data-leaderboard-sort-label]");
  if (sortLabel) sortLabel.textContent = labels.sortBy;
  leaderboardSortButtons.forEach(button => {
    const key = button.dataset.leaderboardSort;
    button.textContent = key === "activities" ? labels.sortActivities : labels.sortKm;
    const active = key === leaderboardSortBy;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
  });
  [labels.rank, labels.code, labels.country, labels.age, document.documentElement.lang === "en" ? "Club" : document.documentElement.lang === "de" ? "Verein" : "Klub"].forEach((value, index) => {
    if (headers[index]) headers[index].textContent = value;
  });
  if (leaderboardDescription) leaderboardDescription.textContent = labels.description;
  if (leaderboardState) leaderboardState.textContent = labels.provisional;
  if (leaderboardFootnote) leaderboardFootnote.textContent = labels.footnote;
  if (clubRankingTitle) clubRankingTitle.textContent = labels.clubsTitle;
}

async function loadPublicClubRanking() {
  if (!clubRankingHost) return;
  const labels = localeCopy();
  try {
    const { data, error } = await raceSupabase.rpc("get_public_club_leaderboard");
    if (error) throw error;
    clubRankingHost.replaceChildren();
    if (!Array.isArray(data) || !data.length) {
      const empty = document.createElement("li");
      empty.className = "public-club-ranking-empty";
      empty.textContent = labels.clubsEmpty;
      clubRankingHost.append(empty);
      return;
    }

    // Collapse case, Unicode and whitespace variants into one club entry.
    // The database ranking is based on approved registrations; if a normalized
    // name appears more than once, combine its counts before sorting the list.
    const uniqueClubs = new Map();
    data.forEach((entry) => {
      const clubName = String(entry?.club_name || "")
        .normalize("NFKC")
        .trim()
        .replace(/\s+/g, " ");
      if (!clubName) return;
      const key = clubName.toLocaleLowerCase("bs-BA");
      const participantCount = Math.max(0, Number(entry.participant_count) || 0);
      const approvedKm = Math.max(0, Number(entry.approved_km) || 0);
      const existing = uniqueClubs.get(key);
      if (existing) {
        existing.participant_count += participantCount;
        existing.approved_km += approvedKm;
        if (participantCount > existing.display_count) {
          existing.club_name = clubName;
          existing.display_count = participantCount;
        }
      } else {
        uniqueClubs.set(key, {
          club_name: clubName,
          participant_count: participantCount,
          approved_km: approvedKm,
          display_count: participantCount
        });
      }
    });

    const rankedClubs = [...uniqueClubs.values()]
      .sort((a, b) =>
        b.participant_count - a.participant_count ||
        b.approved_km - a.approved_km ||
        a.club_name.localeCompare(b.club_name, document.documentElement.lang || "bs")
      )
      .slice(0, 5);

    if (!rankedClubs.length) {
      const empty = document.createElement("li");
      empty.className = "public-club-ranking-empty";
      empty.textContent = labels.clubsEmpty;
      clubRankingHost.append(empty);
      return;
    }

    rankedClubs.forEach((club) => {
      const item = document.createElement("li");
      item.className = "public-club-ranking-row";
      const name = document.createElement("strong");
      name.className = "public-club-ranking-name";
      name.textContent = club.club_name;
      const members = document.createElement("span");
      members.className = "public-club-ranking-stats";
      members.textContent = new Intl.NumberFormat(document.documentElement.lang || "bs")
        .format(club.participant_count) + " " + labels.clubMembers;
      item.append(name, members);
      clubRankingHost.append(item);
    });
  } catch (error) {
    console.warn("Public club ranking is unavailable.", error);
    clubRankingHost.replaceChildren();
    const empty = document.createElement("li");
    empty.className = "public-club-ranking-empty";
    empty.textContent = labels.unavailable;
    clubRankingHost.append(empty);
  }
}

async function requestLeaderboardRows(offset, limit) {
  const { data, error } = await raceSupabase.rpc("get_public_rankings", {
    p_sort_by: leaderboardSortBy,
    p_limit: limit,
    p_offset: offset
  });
  if (error) throw error;
  if (!Array.isArray(data)) throw new Error("Invalid leaderboard response");
  return data;
}

function getLeaderboardTotal(rows, fallback) {
  const count = Number(rows?.[0]?.total_count);
  return Number.isFinite(count) && count >= 0 ? count : fallback;
}

async function loadFinalResults({ append = false, preserveLoaded = false } = {}) {
  if (!leaderboardBody) return;
  if (leaderboardLoadingMore && (append || preserveLoaded)) return;
  const labels = localeCopy();
  renderLeaderboardLanguage();
  const requestId = ++leaderboardRequestId;
  const loadedCount = leaderboardOffset;

  leaderboardLoadingMore = append || preserveLoaded;
  if (!append && !preserveLoaded) {
    leaderboardHasMore = false;
    leaderboardOffset = 0;
    leaderboardRows = [];
    previousLeaderboardKeys = null;
    leaderboardBody.replaceChildren();
    if (leaderboardStatus) leaderboardStatus.textContent = labels.loading;
  } else {
    updateLeaderboardVisibility();
  }

  try {
    if (append) {
      const page = await requestLeaderboardRows(leaderboardOffset, LEADERBOARD_PAGE_SIZE + 1);
      if (requestId !== leaderboardRequestId) return;
      const rows = page.slice(0, LEADERBOARD_PAGE_SIZE);
      const total = getLeaderboardTotal(page, leaderboardOffset + rows.length + (page.length > LEADERBOARD_PAGE_SIZE ? 1 : 0));

      if (rows.length) {
        leaderboardRows = [...leaderboardRows, ...rows];
        leaderboardOffset += rows.length;
        renderLeaderboard(rows);
      }
      leaderboardHasMore = leaderboardOffset < total;
      if (leaderboardStatus) leaderboardStatus.textContent = "";
    } else if (preserveLoaded && loadedCount > 0) {
      // Refresh every row already revealed without collapsing the list back to five.
      // Fetch in server-sized batches so this remains safe for larger events too.
      const refreshedRows = [];
      let total = loadedCount;
      while (refreshedRows.length < loadedCount) {
        const remaining = loadedCount - refreshedRows.length;
        const batchSize = Math.min(50, remaining);
        const page = await requestLeaderboardRows(refreshedRows.length, batchSize);
        if (requestId !== leaderboardRequestId) return;
        if (!page.length) break;
        total = getLeaderboardTotal(page, total);
        refreshedRows.push(...page.slice(0, remaining));
        if (page.length < batchSize) break;
      }

      if (requestId !== leaderboardRequestId) return;
      const previousKeys = previousLeaderboardKeys;
      leaderboardBody.replaceChildren();
      previousLeaderboardKeys = previousKeys;
      leaderboardRows = refreshedRows;
      leaderboardOffset = refreshedRows.length;
      leaderboardHasMore = leaderboardOffset < total;
      renderLeaderboard(refreshedRows);
      if (leaderboardStatus) leaderboardStatus.textContent = "";
    } else {
      const page = await requestLeaderboardRows(0, LEADERBOARD_PAGE_SIZE + 1);
      if (requestId !== leaderboardRequestId) return;
      const rows = page.slice(0, LEADERBOARD_PAGE_SIZE);
      const total = getLeaderboardTotal(page, rows.length + (page.length > LEADERBOARD_PAGE_SIZE ? 1 : 0));

      leaderboardRows = rows;
      leaderboardOffset = rows.length;
      leaderboardHasMore = leaderboardOffset < total;
      renderLeaderboard(rows);
      if (leaderboardStatus) leaderboardStatus.textContent = "";
    }
  } catch (error) {
    if (requestId !== leaderboardRequestId) return;
    console.warn("Public leaderboard is unavailable.", error);
    if (leaderboardStatus) leaderboardStatus.textContent = labels.error;
    if (!append && !preserveLoaded) leaderboardHasMore = false;
  } finally {
    if (requestId === leaderboardRequestId) {
      leaderboardLoadingMore = false;
      updateLeaderboardVisibility();
    }
  }
}
loadFinalResults();
loadPublicClubRanking();
leaderboardSortButtons.forEach(button => {
  button.addEventListener("click", () => {
    const next = button.dataset.leaderboardSort;
    if (!["km", "activities"].includes(next) || next === leaderboardSortBy) return;
    leaderboardSortBy = next;
    renderLeaderboardLanguage();
    loadFinalResults();
  });
});
window.addEventListener("race-language-change", () => { renderLeaderboardLanguage(); updateLeaderboardVisibility(); loadFinalResults({ preserveLoaded: true }); loadPublicClubRanking(); });
window.addEventListener("resize", updateLeaderboardVisibility);
// Refresh the public ranking periodically so newly approved activities appear without a reload.
window.setInterval(() => {
  if (document.visibilityState === "visible") { loadFinalResults({ preserveLoaded: true }); loadPublicClubRanking(); }
}, 60000);
