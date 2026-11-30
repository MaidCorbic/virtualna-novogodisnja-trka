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
const clubStatsNode = document.querySelector("[data-final-clubs]");
const clubsCountNode = document.querySelector("[data-final-clubs-count]");
const clubMembersNode = document.querySelector("[data-final-club-members]");

const copy = {
  bs: {
    totals: "Podaci uživo iz odobrenih prijava i potvrđenih aktivnosti.",
    unavailable: "Zbirna statistika trenutno nije dostupna.",
    loading: "Učitavanje javnog poretka…",
    empty: "Još nema učesnika s odobrenim kilometrima.",
    error: "Javni poredak trenutno nije dostupan. Pokušaj ponovo kasnije.",
    description: "Učesnici su rangirani prema ukupnim odobrenim kilometrima. Prikazuju se učesnički kod, država i godine.",
    provisional: "Privremeni poredak",
    final: "Konačni poredak",
    footnote: "Prikazuju se samo odobreni učesnici i aktivnosti. Konačni poredak biće objavljen nakon završetka takmičenja i završne provjere.",
    rank: "#", code: "Učesnički kod", country: "Država", age: "Godine", km: "Odobreni km", noClubs: "Klubovi će se prikazati nakon odobrenja prijava."
  },
  en: {
    totals: "Live totals from approved registrations and verified activities.",
    unavailable: "Community statistics are currently unavailable.",
    loading: "Loading public leaderboard…",
    empty: "No participants have approved kilometres yet.",
    error: "The public leaderboard is temporarily unavailable. Please try again later.",
    description: "Participants are ranked by total approved kilometres. Participant code, country and age are displayed.",
    provisional: "Provisional ranking",
    final: "Final ranking",
    footnote: "Only approved participants and activities are shown. The final ranking will be published after the event ends and the final review is complete.",
    rank: "#", code: "Participant code", country: "Country", age: "Age", km: "Approved km", noClubs: "Clubs will appear after registrations are approved."
  },
  de: {
    totals: "Live-Summen aus bestätigten Anmeldungen und Aktivitäten.",
    unavailable: "Die Gemeinschaftsstatistik ist derzeit nicht verfügbar.",
    loading: "Öffentliche Rangliste wird geladen…",
    empty: "Noch keine Teilnehmenden mit bestätigten Kilometern.",
    error: "Die öffentliche Rangliste ist vorübergehend nicht verfügbar. Bitte später erneut versuchen.",
    description: "Die Rangfolge richtet sich nach den bestätigten Kilometern. Teilnehmercode, Land und Alter werden angezeigt.",
    provisional: "Vorläufige Rangliste",
    final: "Endgültige Rangliste",
    footnote: "Angezeigt werden nur bestätigte Teilnehmende und Aktivitäten. Die endgültige Rangliste wird nach Ende der Veranstaltung und Abschluss der Prüfung veröffentlicht.",
    rank: "#", code: "Teilnehmercode", country: "Land", age: "Alter", km: "Bestätigte km", noClubs: "Vereine werden nach Freigabe der Anmeldungen angezeigt."
  }
};

function localeCopy() {
  return copy[document.documentElement.lang] || copy.bs;
}

function renderLeaderboard(rows) {
  if (!leaderboardBody) return;
  const labels = localeCopy();
  leaderboardBody.replaceChildren();
  if (!rows.length) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 5;
    cell.textContent = labels.empty;
    row.append(cell);
    leaderboardBody.append(row);
    return;
  }
  rows.forEach((entry, index) => {
    const row = document.createElement("tr");
    const values = [
      String(index + 1),
      entry.participant_code || "—",
      entry.country || "—",
      entry.age == null ? "—" : String(entry.age),
      new Intl.NumberFormat(document.documentElement.lang || "bs", { maximumFractionDigits: 2 }).format(Number(entry.total_km || 0))
    ];
    values.forEach((value, cellIndex) => {
      const cell = document.createElement("td");
      cell.textContent = value;
      if (cellIndex === 0) cell.className = "leaderboard-rank";
      if (cellIndex === 4) cell.className = "leaderboard-distance";
      row.append(cell);
    });
    leaderboardBody.append(row);
  });
}

function renderLeaderboardLanguage() {
  if (!leaderboardBody) return;
  const labels = localeCopy();
  const headers = document.querySelectorAll(".leaderboard-table thead th");
  [labels.rank, labels.code, labels.country, labels.age, labels.km].forEach((value, index) => {
    if (headers[index]) headers[index].textContent = value;
  });
  if (leaderboardDescription) leaderboardDescription.textContent = labels.description;
  if (leaderboardState) leaderboardState.textContent = labels.provisional;
  if (leaderboardFootnote) leaderboardFootnote.textContent = labels.footnote;
}

async function loadFinalResults() {
  if (!participantsNode) return;
  const labels = localeCopy();
  renderLeaderboardLanguage();
  if (leaderboardStatus) leaderboardStatus.textContent = labels.loading;
  try {
    const [statsResult, countriesResult, rankingResult, clubResult] = await Promise.all([
      raceSupabase.rpc("get_public_event_stats"),
      raceSupabase.rpc("get_public_country_stats"),
      raceSupabase.rpc("get_public_leaderboard"),
      raceSupabase.rpc("get_public_club_stats")
    ]);
    if (statsResult.error) throw statsResult.error;
    if (countriesResult.error) throw countriesResult.error;
    if (rankingResult.error) throw rankingResult.error;
    if (clubResult.error) throw clubResult.error;
    const participants = Number(statsResult.data?.participants ?? 0);
    const kilometres = Number(statsResult.data?.kilometres ?? 0);
    const countries = Array.isArray(countriesResult.data) ? countriesResult.data.length : 0;
    const clubRows = Array.isArray(clubResult.data) ? clubResult.data : [];
    const clubs = Number(statsResult.data?.clubs ?? clubRows.length);
    const clubMembers = Number(statsResult.data?.club_members ?? 0);
    const locale = document.documentElement.lang || "bs";
    participantsNode.textContent = new Intl.NumberFormat(locale).format(participants);
    kilometresNode.textContent = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(kilometres);
    countriesNode.textContent = new Intl.NumberFormat(locale).format(countries);
    if (clubsCountNode) clubsCountNode.textContent = new Intl.NumberFormat(locale).format(clubs);
    if (clubMembersNode) clubMembersNode.textContent = new Intl.NumberFormat(locale).format(clubMembers);
    if (clubStatsNode) {
      clubStatsNode.replaceChildren();
      if (!clubRows.length) {
        const item = document.createElement("li"); item.textContent = labels.noClubs; clubStatsNode.append(item);
      } else {
        clubRows.forEach((club) => {
          const item = document.createElement("li");
          const name = document.createElement("strong"); name.textContent = club.club || "—";
          const count = document.createElement("span");
          count.textContent = new Intl.NumberFormat(locale).format(Number(club.participants || 0)) + (locale === "en" ? " participants" : locale === "de" ? " Teilnehmende" : " učesnika");
          item.append(name, count); clubStatsNode.append(item);
        });
      }
    }
    if (statusNode) statusNode.textContent = labels.totals;
    renderLeaderboard(Array.isArray(rankingResult.data) ? rankingResult.data : []);
    if (leaderboardStatus) leaderboardStatus.textContent = "";
  } catch (error) {
    console.warn("Public event results are currently unavailable.", error);
    if (statusNode) statusNode.textContent = labels.unavailable;
    if (leaderboardStatus) leaderboardStatus.textContent = labels.error;
  }
}
loadFinalResults();
window.addEventListener("race-language-change", loadFinalResults);
