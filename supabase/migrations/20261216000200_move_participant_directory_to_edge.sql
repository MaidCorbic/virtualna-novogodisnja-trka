-- The public participant directory is served through the rate-limited Edge Function.
-- Remove the initial RPC so no SECURITY DEFINER directory endpoint remains exposed.
drop function if exists public.search_public_participant_directory(text);
