// One shared Supabase client for every page module.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.4?bundle&target=es2022";
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from "./supabase-config.js";

export { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY };

export const raceSupabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true
  }
});

// Retain the established global for integrations that still use it.
window.raceSupabase = raceSupabase;
