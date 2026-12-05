-- Expose only the non-sensitive event controls needed by public forms and labels.
-- SECURITY DEFINER is intentional because event_control_settings has no public SELECT policy.
create or replace function public.get_public_event_settings()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'event_name', s.event_name,
    'event_start_date', s.event_start_date,
    'event_end_date', s.event_end_date,
    'registration_start_date', s.registration_start_date,
    'registration_end_date', s.registration_end_date,
    'min_distance_km', s.min_distance_km,
    'maintenance_mode', s.maintenance_mode,
    'maintenance_message', case when s.maintenance_mode then s.maintenance_message else null end
  )
  from public.event_control_settings as s
  where s.id = true;
$$;

revoke all on function public.get_public_event_settings() from public, anon, authenticated;
grant execute on function public.get_public_event_settings() to anon, authenticated;

-- These are trigger-only SECURITY DEFINER functions. Their attached triggers
-- continue to execute, but clients cannot call the functions through the Data API.
revoke execute on function public.enforce_event_submission_window() from public, anon, authenticated;
revoke execute on function public.reset_achievement_if_below_target() from public, anon, authenticated;
