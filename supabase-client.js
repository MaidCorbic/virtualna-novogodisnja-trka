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

