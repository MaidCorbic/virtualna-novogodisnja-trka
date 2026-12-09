import { raceSupabase } from "./supabase-client.js";

let cachedStats = null;
let pendingRequest = null;

// Share one privacy-safe aggregate request between public stats and the automatic Tuzla panorama.
export function getPublicEventStats({ refresh = false } = {}) {
  if (!refresh && cachedStats) return Promise.resolve(cachedStats);
  if (pendingRequest) return pendingRequest;

  pendingRequest = raceSupabase.rpc("get_public_event_stats")
    .then(({ data, error }) => {
      if (error) throw error;
      const participants = Number(data && data.participants);
      const kilometres = Number(data && data.kilometres);
      if (!Number.isFinite(participants) || participants < 0 ||
          !Number.isFinite(kilometres) || kilometres < 0) {
        throw new Error("Supabase returned an invalid public event statistics payload.");
      }
      cachedStats = Object.freeze({ participants, kilometres });
      return cachedStats;
    })
    .finally(() => {
      pendingRequest = null;
    });

  return pendingRequest;
}

export function refreshPublicEventStats() {
  return getPublicEventStats({ refresh: true });
}
