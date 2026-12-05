-- Keep OAuth tables inaccessible to public API roles while using the already exposed public Data API schema.
alter table private.strava_oauth_states set schema public;
alter table private.strava_connections set schema public;
revoke all on public.strava_oauth_states from public, anon, authenticated;
revoke all on public.strava_connections from public, anon, authenticated;
grant select, insert, update, delete on public.strava_oauth_states to service_role;
grant select, insert, update, delete on public.strava_connections to service_role;
alter table public.strava_oauth_states enable row level security;
alter table public.strava_connections enable row level security;
comment on table public.strava_connections is
  'Service-role-only Strava OAuth connections. Refresh tokens are AES-GCM encrypted by the Edge Function.';
comment on table public.strava_oauth_states is
  'Service-role-only, short-lived, single-use OAuth state records.';
notify pgrst, 'reload schema';