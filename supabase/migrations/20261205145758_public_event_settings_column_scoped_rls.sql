-- Replace the public SECURITY DEFINER RPC with column-scoped, RLS-protected reads.
-- Only the event fields needed by public labels and forms are exposed.
drop function if exists public.get_public_event_settings();

revoke all on table public.event_control_settings from anon, authenticated;
drop policy if exists "Public can read safe event settings" on public.event_control_settings;
create policy "Public can read safe event settings"
  on public.event_control_settings
  for select
  to anon, authenticated
  using (id = true);

grant select (
  event_name,
  event_start_date,
  event_end_date,
  registration_start_date,
  registration_end_date,
  min_distance_km,
  maintenance_mode,
  maintenance_message
) on public.event_control_settings to anon, authenticated;
