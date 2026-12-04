import { raceSupabase } from "./supabase-client.js";

const participantsNode = document.querySelector("[data-final-participants]");
const kilometresNode = document.querySelector("[data-final-kilometres]");
const countriesNode = document.querySelector("[data-final-countries]");
const statusNode = document.querySelector("[data-final-status]");
const leaderboardBody = document.querySelector("[data-leaderboard-body]");
const leaderboardStatus = document.querySelector("[data-leaderboard-status]");
const leaderboardDescription = document.querySelector("[data-leaderboard-description]");
const leaderboardState = document.querySelector("[data-leaderboard-state]");
const leaderboardFootnote = document.querySelector("[data-leaderboard-footnote]");
const leaderboardSort = document.querySelector("#leaderboard-sort");
let leaderboardRows = [];
const clubStatsNode = document.querySelector("[data-final-clubs]");
const clubsCountNode = document.querySelector("[data-final-clubs-count]");
const clubMembersNode = document.querySelector("[data-final-club-members]");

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
    footnote: "Puno ime i prezime prikazuju se samo uz saglasnost za javni prikaz; bez saglasnosti koristi se oznaka učesnika. Svi odobreni učesnici ulaze u poredak s 0 km i 0 aktivnosti.",
    rank: "#", code: "Učesnik", country: "Odobrene aktivnosti", age: "Odobreni km", km: "Kilometri", noClubs: "Klubovi će se prikazati nakon odobrenja prijava."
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
    footnote: "Full names are shown only with consent for public display; otherwise, a participant label is used. Every approved participant enters the ranking with 0 km and 0 activities.",
    rank: "#", code: "Participant", country: "Approved activities", age: "Approved km", km: "Kilometres", noClubs: "Clubs will appear after registrations are approved."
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
    footnote: "Vor- und Nachnamen werden nur mit Zustimmung zur öffentlichen Anzeige gezeigt; andernfalls wird eine Teilnehmenden-Kennung verwendet. Alle bestätigten Teilnehmenden erscheinen mit 0 km und 0 Aktivitäten.",
    rank: "#", code: "Teilnehmende", country: "Bestätigte Aktivitäten", age: "Bestätigte km", km: "Kilometer", noClubs: "Vereine werden nach Freigabe der Anmeldungen angezeigt."
  }
};

function localeCopy() {
  return copy[document.documentElement.lang] || copy.bs;
}

function renderLeaderboard(rows) {
  if (!leaderboardBody) return;
  leaderboardRows = Array.isArray(rows) ? rows : [];
  const sortedRows = leaderboardRows;
  const labels = localeCopy();
  leaderboardBody.replaceChildren();
  if (!sortedRows.length) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 4;
    cell.textContent = labels.empty;
    row.append(cell);
    leaderboardBody.append(row);
    return;
  }
  sortedRows.forEach((entry, index) => {
    const row = document.createElement("tr");
    const values = [
      String(entry.rank_no ?? (index + 1)),
      entry.display_name || "Učesnik",
      new Intl.NumberFormat(document.documentElement.lang || "bs").format(Number(entry.activity_count || 0)),
      new Intl.NumberFormat(document.documentElement.lang || "bs", { maximumFractionDigits: 2 }).format(Number(entry.total_km || 0))
    ];
    values.forEach((value, cellIndex) => {
      const cell = document.createElement("td");
      const header = document.querySelectorAll(".leaderboard-table thead th")[cellIndex];
      cell.dataset.label = header ? header.textContent.trim() : "";
      cell.textContent = value;
      if (cellIndex === 0) cell.className = "leaderboard-rank";
      if (cellIndex === 3) cell.className = "leaderboard-distance";
      row.append(cell);
    });
    leaderboardBody.append(row);
  });
}

function renderLeaderboardLanguage() {
  if (!leaderboardBody) return;
  const labels = localeCopy();
  const headers = document.querySelectorAll(".leaderboard-table thead th");
  [labels.rank, labels.code, labels.country, labels.age].forEach((value, index) => {
    if (headers[index]) headers[index].textContent = value;
  });
  if (leaderboardDescription) leaderboardDescription.textContent = labels.description;
  if (leaderboardState) leaderboardState.textContent = labels.provisional;
  if (leaderboardFootnote) leaderboardFootnote.textContent = labels.footnote;
}

async function loadFinalResults() {
  if (!participantsNode) return;
  const labels = localeCopy();
  const locale = document.documentElement.lang || "bs";
  renderLeaderboardLanguage();
  if (leaderboardStatus) leaderboardStatus.textContent = labels.loading;

  // Each public data source is handled independently. A leaderboard or country
  // endpoint outage must not hide valid kilometre and club totals.
  const [statsResult, countriesResult, rankingResult, clubResult] = await Promise.allSettled([
    raceSupabase.rpc("get_public_event_stats"),
    raceSupabase.rpc("get_public_country_stats"),
    raceSupabase.rpc("get_public_rankings", { p_sort_by: leaderboardSort?.value || "km" }),
    raceSupabase.rpc("get_public_club_stats")
  ]);

  let statsOk = false;
  if (statsResult.status === "fulfilled" && !statsResult.value.error) {
    const stats = statsResult.value.data || {};
    const participants = Number(stats.participants ?? 0);
    const kilometres = Number(stats.kilometres ?? 0);
    const clubs = Number(stats.clubs ?? 0);
    const clubMembers = Number(stats.club_members ?? 0);
    if ([participants, kilometres, clubs, clubMembers].every(value => Number.isFinite(value) && value >= 0)) {
      participantsNode.textContent = new Intl.NumberFormat(locale).format(participants);
      if (kilometresNode) kilometresNode.textContent = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(kilometres);
      if (clubsCountNode) clubsCountNode.textContent = new Intl.NumberFormat(locale).format(clubs);
      if (clubMembersNode) clubMembersNode.textContent = new Intl.NumberFormat(locale).format(clubMembers);
      statsOk = true;
    } else {
      console.warn("Public event statistics returned invalid numeric values.", stats);
    }
  } else {
    console.warn("Public event totals are unavailable.", statsResult.status === "rejected" ? statsResult.reason : statsResult.value?.error);
  }

  if (countriesResult.status === "fulfilled" && !countriesResult.value.error && Array.isArray(countriesResult.value.data)) {
    countriesNode.textContent = new Intl.NumberFormat(locale).format(countriesResult.value.data.length);
  } else {
    console.warn("Public country statistics are unavailable.", countriesResult.status === "rejected" ? countriesResult.reason : countriesResult.value?.error);
  }

  if (clubResult.status === "fulfilled" && !clubResult.value.error && Array.isArray(clubResult.value.data) && clubStatsNode) {
    const clubRows = clubResult.value.data;
    clubStatsNode.replaceChildren();
    if (!clubRows.length) {
      const item = document.createElement("li");
      item.textContent = labels.noClubs;
      clubStatsNode.append(item);
    } else {
      clubRows.forEach(club => {
        const item = document.createElement("li");
        const name = document.createElement("strong");
        name.textContent = club.club || "—";
        const count = document.createElement("span");
        count.textContent = new Intl.NumberFormat(locale).format(Number(club.participants || 0)) +
          (locale === "en" ? " participants" : locale === "de" ? " Teilnehmende" : " učesnika");
        item.append(name, count);
        clubStatsNode.append(item);
      });
    }
  } else {
    console.warn("Public club directory is unavailable.", clubResult.status === "rejected" ? clubResult.reason : clubResult.value?.error);
  }

  if (rankingResult.status === "fulfilled" && !rankingResult.value.error && Array.isArray(rankingResult.value.data)) {
    renderLeaderboard(rankingResult.value.data);
    if (leaderboardStatus) leaderboardStatus.textContent = "";
  } else {
    console.warn("Public leaderboard is unavailable.", rankingResult.status === "rejected" ? rankingResult.reason : rankingResult.value?.error);
    if (leaderboardStatus) leaderboardStatus.textContent = labels.error;
  }

  if (statusNode) {
    statusNode.textContent = statsOk
      ? labels.totals
      : labels.unavailable;
  }
}
loadFinalResults();
leaderboardSort?.addEventListener("change", () => loadFinalResults());
window.addEventListener("race-language-change", loadFinalResults);
// Refresh public aggregates periodically so newly approved activities and clubs appear without a reload.
window.setInterval(() => {
  if (document.visibilityState === "visible") loadFinalResults();
}, 60000);
