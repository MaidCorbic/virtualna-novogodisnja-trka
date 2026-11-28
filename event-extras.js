import { raceSupabase } from "./supabase-client.js";

const t = (value) => window.raceTranslate ? window.raceTranslate(value) : value;
const participantsNode = document.querySelector("[data-final-participants]");
const kilometresNode = document.querySelector("[data-final-kilometres]");
const countriesNode = document.querySelector("[data-final-countries]");
const statusNode = document.querySelector("[data-final-status]");

async function loadFinalResults() {
  if (!participantsNode) return;
  try {
    const [statsResult, countriesResult] = await Promise.all([
      raceSupabase.rpc("get_public_event_stats"),
      raceSupabase.rpc("get_public_country_stats")
    ]);
    if (statsResult.error) throw statsResult.error;
    if (countriesResult.error) throw countriesResult.error;
    const participants = Number(statsResult.data?.participants ?? 0);
    const kilometres = Number(statsResult.data?.kilometres ?? 0);
    const countries = Array.isArray(countriesResult.data) ? countriesResult.data.length : 0;
    const locale = document.documentElement.lang || "bs";
    participantsNode.textContent = new Intl.NumberFormat(locale).format(participants);
    kilometresNode.textContent = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(kilometres);
    countriesNode.textContent = new Intl.NumberFormat(locale).format(countries);
    if (statusNode) statusNode.textContent = locale === "en"
      ? "Live totals from approved participant registrations and approved activities."
      : locale === "de"
        ? "Live-Gesamtwerte aus bestätigten Anmeldungen und bestätigten Aktivitäten."
        : "Podaci uživo iz odobrenih prijava i potvrđenih aktivnosti.";
  } catch (error) {
    console.warn("Final event totals are currently unavailable.", error);
    if (statusNode) statusNode.textContent = t("Zbirna statistika trenutno nije dostupna.");
  }
}
loadFinalResults();
window.addEventListener("race-language-change", loadFinalResults);
