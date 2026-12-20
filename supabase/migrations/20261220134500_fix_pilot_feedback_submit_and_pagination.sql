-- Restore service-role access required by the Edge Function.
grant select, insert on table public.pilot_feedback to service_role;

-- One response per browser token, not per public IP. Multiple participants
-- behind the same Wi-Fi/mobile carrier NAT can all submit independently.
drop index if exists public.pilot_feedback_one_per_network;
create unique index if not exists pilot_feedback_one_per_browser
  on public.pilot_feedback (respondent_hash)
  where respondent_hash is not null;

-- Keep admin access scoped to the existing analytics permission and return
-- every response through deterministic pagination.
drop function if exists public.admin_pilot_feedback_report();
create function public.admin_pilot_feedback_report(
  p_limit integer default 50,
  p_offset integer default 0
)
returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog, public
as $$
declare
  v_result jsonb;
  v_limit integer := greatest(1, least(coalesce(p_limit, 50), 100));
  v_offset integer := greatest(0, coalesce(p_offset, 0));
begin
  if auth.uid() is null or not public.has_event_admin_permission('analytics.read') then
    raise exception 'Nemaš ovlaštenje za pregled ocjena pilot-projekta.'
      using errcode = '42501';
  end if;

  select jsonb_build_object(
    'total', (select count(*) from public.pilot_feedback),
    'averages', jsonb_build_object(
      'registration_ease', (select round(avg(registration_ease)::numeric, 2) from public.pilot_feedback),
      'instructions_clarity', (select round(avg(instructions_clarity)::numeric, 2) from public.pilot_feedback),
      'activity_submission_ease', (select round(avg(activity_submission_ease)::numeric, 2) from public.pilot_feedback),
      'overall_experience', (select round(avg(overall_experience)::numeric, 2) from public.pilot_feedback)
    ),
    'submissions', coalesce((
      select jsonb_agg(to_jsonb(rows) order by rows.created_at desc, rows.id desc)
      from (
        select id, survey_version, registration_ease, instructions_clarity,
               activity_submission_ease, overall_experience,
               improvement_note, language, created_at
        from public.pilot_feedback
        order by created_at desc, id desc
        limit v_limit offset v_offset
      ) rows
    ), '[]'::jsonb)
  ) into v_result;

  return v_result;
end;
$$;

revoke all on function public.admin_pilot_feedback_report(integer, integer) from public, anon;
grant execute on function public.admin_pilot_feedback_report(integer, integer) to authenticated;
