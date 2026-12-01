-- Restore public read access only to privacy-filtered participant directory
-- and aggregate event statistics used by the public website.
-- Underlying tables remain protected by RLS.
grant execute on function public.get_public_approved_participants() to anon, authenticated;
grant execute on function public.get_public_event_stats() to anon, authenticated;
grant execute on function public.get_public_country_stats() to anon, authenticated;
grant execute on function public.get_public_club_stats() to anon, authenticated;
grant execute on function public.get_public_leaderboard() to anon, authenticated;
