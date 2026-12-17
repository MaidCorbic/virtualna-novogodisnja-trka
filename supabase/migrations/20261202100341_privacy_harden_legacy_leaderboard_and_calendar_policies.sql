-- Retire the legacy public leaderboard endpoint. The replacement returns
-- consent-safe display labels and omits participant code, age and country.
revoke all on function public.get_public_leaderboard() from public, anon, authenticated;

-- Daily-challenge policies are applied after the table is created in migration 20261202150000.
