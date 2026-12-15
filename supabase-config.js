// Single source of truth for browser-side Supabase connection details.
// The publishable key is intentionally public; privileged keys stay server-side.
export const SUPABASE_URL = "https://cuuroeapokapqdxclxku.supabase.co";
export const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_5n8by1Vhfq3kPkHxKbTDng_A4uxHQ6O";

// Set to the public half of a VAPID key pair after configuring the matching private key in Supabase Edge Function secrets.
export const RACE_CHAT_VAPID_PUBLIC_KEY = "";
