// One shared Supabase client for every page module.
// Use independent CDN origins so a single blocked/unavailable provider does not
// disable the leaderboard, wishes wall, registration, or participant dashboard.
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from "./supabase-config.js";

export { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY };

const SUPABASE_SDK_SOURCES = [
  "https://esm.sh/@supabase/supabase-js@2.57.4?bundle&target=es2022",
  "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.57.4/+esm",
  "https://unpkg.com/@supabase/supabase-js@2.57.4/dist/umd/supabase.min.js"
];

async function loadCreateClient() {
  const failures = [];
  for (const source of SUPABASE_SDK_SOURCES) {
    try {
      if (source.includes("/dist/umd/")) {
        await new Promise((resolve, reject) => {
          const script = document.createElement("script");
          script.src = source;
          script.async = true;
          script.onload = resolve;
          script.onerror = () => reject(new Error("Supabase UMD CDN failed"));
          document.head.append(script);
        });
        const createClient = window.supabase?.createClient;
        if (typeof createClient === "function") return createClient;
        throw new Error("Supabase UMD bundle did not expose createClient");
      }

      const sdk = await import(/* @vite-ignore */ source);
      if (typeof sdk.createClient === "function") return sdk.createClient;
      throw new Error("Supabase SDK did not export createClient");
    } catch (error) {
      failures.push(source + ": " + (error?.message || String(error)));
      console.warn("Supabase SDK source unavailable; trying fallback.", source, error);
    }
  }

  throw new Error("Supabase biblioteka nije dostupna ni preko rezervnih izvora. " + failures.join(" | "));
}

const createClient = await loadCreateClient();

export const raceSupabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true
  }
});

// Retain the established global for integrations that still use it.
window.raceSupabase = raceSupabase;
