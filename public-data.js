// Public, read-only event data. Loaded independently from the Supabase client bootstrap.
import { raceSupabase } from "./supabase-client.js";
import { getPublicEventStats } from "./public-event-stats.js";

const statsRoot = document.querySelector(".community-stats");

async function loadLiveStats() {
  if (!statsRoot) return;

  const status = document.querySelector("[data-stats-updated]");
  try {
    const data = await getPublicEventStats();

    const participants = Number(data?.participants);
    const kilometres = Number(data?.kilometres);
    if (!Number.isFinite(participants) || participants < 0 ||
        !Number.isFinite(kilometres) || kilometres < 0) {
      throw new Error("Supabase returned an invalid statistics payload.");
    }

    const locale = document.documentElement.lang || "bs";
    const participantNode = statsRoot.querySelector('[data-stat="participants"]');
    const kilometreNode = statsRoot.querySelector('[data-stat="kilometres"]');

    if (participantNode) {
      participantNode.textContent = new Intl.NumberFormat(locale).format(participants);
    }
    if (kilometreNode) {
      kilometreNode.textContent = new Intl.NumberFormat(locale, {
        maximumFractionDigits: 1
      }).format(kilometres);
    }
    if (status) {
      const time = new Intl.DateTimeFormat(locale, {
        dateStyle: "medium",
        timeStyle: "short"
      }).format(new Date());
      status.textContent = "Statistika iz baze · osvježeno: " + time;
    }
  } catch (error) {
    // Keep the existing static fallback if the database is unavailable.
    console.warn("Live event statistics are currently unavailable.", error);
    if (status) {
      status.textContent = "Statistika trenutno nije dostupna. Prikazujemo posljednje dostupne podatke.";
    }
  }
}



const countryListRoot = document.querySelector("[data-country-list]");

async function loadCountryStats() {
  if (!countryListRoot) return;
  const countNode = document.querySelector("[data-country-count]");
  const participantsNode = document.querySelector("[data-country-participants]");
  const statusNode = document.querySelector("[data-country-status]");
  const locale = document.documentElement.lang || "bs";
  try {
    const { data, error } = await raceSupabase.rpc("get_public_country_stats");
    if (error) throw error;
    if (!Array.isArray(data)) throw new Error("Supabase returned an invalid country statistics payload.");

    const countries = data
      .filter((item) => item && typeof item.country === "string" && item.country.trim())
      .map((item) => ({ country: item.country.trim(), participants: Number(item.participants) }))
      .filter((item) => Number.isFinite(item.participants) && item.participants > 0)
      .sort((a, b) => b.participants - a.participants || a.country.localeCompare(b.country, locale));

    const total = countries.reduce((sum, item) => sum + item.participants, 0);
    if (countNode) countNode.textContent = new Intl.NumberFormat(locale).format(countries.length);
    if (participantsNode) participantsNode.textContent = new Intl.NumberFormat(locale).format(total);

    countryListRoot.replaceChildren();
    if (!countries.length) {
      const empty = document.createElement("li");
      empty.className = "world-country-empty";
      empty.textContent = locale === "en"
        ? "The first countries will appear after registrations are approved."
        : locale === "de"
          ? "Die ersten Länder erscheinen, sobald Anmeldungen bestätigt wurden."
          : "Lista država bit će prikazana nakon potvrde prvih prijava.";
      countryListRoot.append(empty);
    } else {
      countries.slice(0, 10).forEach((item, index) => {
        const li = document.createElement("li");
        li.className = "world-country-item";
        const rank = document.createElement("span");
        rank.className = "world-country-rank";
        rank.textContent = String(index + 1).padStart(2, "0");
        const name = document.createElement("span");
        name.className = "world-country-name";
        name.textContent = item.country;
        const count = document.createElement("strong");
        count.className = "world-country-count";
        count.textContent = new Intl.NumberFormat(locale).format(item.participants);
        li.append(rank, name, count);
        countryListRoot.append(li);
      });
    }
    if (statusNode) {
      statusNode.textContent = locale === "en"
        ? "Live data from approved participant records."
        : locale === "de"
          ? "Live-Daten aus bestätigten Teilnehmendendatensätzen."
          : "Ažurirani podaci iz evidencije potvrđenih učesnika.";
    }
  } catch (error) {
    console.warn("Live country statistics are currently unavailable.", error);
    if (statusNode) {
      statusNode.textContent = locale === "en"
        ? "Country statistics are temporarily unavailable."
        : locale === "de"
          ? "Die Länderstatistik ist vorübergehend nicht verfügbar."
          : "Statistika država trenutno nije dostupna.";
    }
  }
}





const publicParticipantsBody = document.querySelector("#public-participants-body");
async function loadPublicApprovedParticipants() {
  if (!publicParticipantsBody) return;
  const updated = document.querySelector("#public-participants-updated");
  try {
    const { data, error } = await raceSupabase.rpc("get_public_approved_participants");
    if (error) throw error;
    if (!Array.isArray(data)) throw new Error("Invalid public participant directory response.");
    publicParticipantsBody.replaceChildren();
    if (!data.length) {
      const row = document.createElement("tr");
      const cell = document.createElement("td");
      cell.colSpan = 5;
      cell.className = "public-participants-message";
      cell.textContent = "Aktivni učesnici bit će prikazani nakon prve registracije.";
      row.append(cell);
      publicParticipantsBody.append(row);
    } else {
      const flags = { "bosna i hercegovina": "🇧🇦", "croatia": "🇭🇷", "hrvatska": "🇭🇷", "serbia": "🇷🇸", "srbija": "🇷🇸", "montenegro": "🇲🇪", "crna gora": "🇲🇪", "slovenia": "🇸🇮", "slovenija": "🇸🇮", "germany": "🇩🇪", "njemačka": "🇩🇪", "austria": "🇦🇹", "austrija": "🇦🇹" };
      data.forEach((person) => {
        const row = document.createElement("tr");
        const values = [
          person.display_name || "Učesnik",
          person.age == null ? "—" : String(person.age),
          person.club_name || "—",
          (flags[String(person.country || "").trim().toLowerCase()] || "🌍") + " " + (person.country || "Nije navedeno")
        ];
        values.forEach((value, index) => {
          const cell = document.createElement("td");
          cell.textContent = value;
          if (index === 0) cell.className = "public-participant-name";
          row.append(cell);
        });
        const statusCell = document.createElement("td");
        const status = document.createElement("span");
        status.className = String(person.registration_status).toLowerCase() === "approved"
          ? "public-registration-status is-approved"
          : "public-registration-status is-not-approved";
        status.textContent = String(person.registration_status).toLowerCase() === "approved" ? "Aktivan" : "Nije aktivan";
        statusCell.append(status);
        row.append(statusCell);
        publicParticipantsBody.append(row);
      });
    }
    if (updated) {
      updated.textContent = "Aktivnih učesnika: " + new Intl.NumberFormat("bs-BA").format(data.length) +
        " · Osvježeno: " + new Intl.DateTimeFormat("bs-BA", { dateStyle: "medium", timeStyle: "short" }).format(new Date());
    }
  } catch (error) {
    console.warn("Public participant directory is unavailable.", error);
    publicParticipantsBody.replaceChildren();
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 5;
    cell.className = "public-participants-message";
    cell.textContent = "Tabela učesnika trenutno nije dostupna. Pokušaj ponovo kasnije.";
    row.append(cell);
    publicParticipantsBody.append(row);
  }
}
// Batch public refreshes and keep a short in-memory freshness window.
// This avoids several overlapping requests when focus, visibility and timers fire together.
const PUBLIC_DATA_REFRESH_MS = 5 * 60 * 1000;
let publicDataRefreshAt = 0;
let publicDataRefreshPromise = null;

async function refreshPublicData(force = false) {
  if (publicDataRefreshPromise) return publicDataRefreshPromise;
  if (!force && Date.now() - publicDataRefreshAt < PUBLIC_DATA_REFRESH_MS) return;

  publicDataRefreshPromise = Promise.all([
    loadLiveStats(),
    loadCountryStats(),
    loadPublicApprovedParticipants()
  ]).then(() => {
    publicDataRefreshAt = Date.now();
  }).finally(() => {
    publicDataRefreshPromise = null;
  });
  return publicDataRefreshPromise;
}

refreshPublicData(true);
window.addEventListener("race-language-change", () => refreshPublicData(true));
window.addEventListener("focus", () => refreshPublicData());
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") refreshPublicData();
});
window.setInterval(() => {
  if (document.visibilityState === "visible") refreshPublicData();
}, PUBLIC_DATA_REFRESH_MS);
