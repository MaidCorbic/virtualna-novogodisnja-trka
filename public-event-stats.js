import { raceSupabase } from "./supabase-client.js";

let cachedStats = null;
let pendingRequest = null;

// Share one privacy-safe aggregate request between the public statistics panel
// and the Wish Fountain. The response contains no names or individual activity rows.
export function getPublicEventStats() {
  if (cachedStats) return Promise.resolve(cachedStats);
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
    .catch((error) => {
      pendingRequest = null;
      throw error;
    });

  return pendingRequest;
}
