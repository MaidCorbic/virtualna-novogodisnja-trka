// Public browser client for the Tuzla Virtual New Year Race.
// The publishable key is designed for browser use. Database security is enforced by RLS and RPC permissions.
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL = "https://cuuroeapokapqdxclxku.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_5n8by1Vhfq3kPkHxKbTDng_A4uxHQ6O";

export const raceSupabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true
  }
});

// Expose the initialized client for the later registration and admin modules.
// Never place a service_role or secret key in this file.
window.raceSupabase = raceSupabase;

const statsRoot = document.querySelector(".community-stats");

async function loadLiveStats() {
  if (!statsRoot) return;

  const status = document.querySelector("[data-stats-updated]");
  try {
    const { data, error } = await raceSupabase.rpc("get_public_event_stats");
    if (error) throw error;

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

loadLiveStats();
window.addEventListener("race-language-change", loadLiveStats);
