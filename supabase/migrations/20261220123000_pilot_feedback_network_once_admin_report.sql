-- Enforce one anonymous pilot survey submission per public network address.
-- Store only an HMAC digest of the network address; never persist the raw IP.
alter table public.pilot_feedback
  add column if not exists ip_hash text,
  add column if not exists language text not null default 'bs';

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'pilot_feedback_ip_hash_format'
      and conrelid = 'public.pilot_feedback'::regclass
  ) then
    alter table public.pilot_feedback
      add constraint pilot_feedback_ip_hash_format
      check (ip_hash is null or ip_hash ~ '^[0-9a-f]{64}$');
  end if;
  if not exists (
    select 1 from pg_constraint
    where conname = 'pilot_feedback_language_check'
      and conrelid = 'public.pilot_feedback'::regclass
  ) then
    alter table public.pilot_feedback
      add constraint pilot_feedback_language_check
      check (language in ('bs','en','de'));
  end if;
end $$;

create unique index if not exists pilot_feedback_one_per_network
  on public.pilot_feedback (ip_hash)
  where ip_hash is not null;

create or replace function public.admin_pilot_feedback_report()
returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog, public
as $$
declare
  v_result jsonb;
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
      select jsonb_agg(to_jsonb(rows))
      from (
        select id, survey_version, registration_ease, instructions_clarity,
               activity_submission_ease, overall_experience,
               improvement_note, language, created_at
        from public.pilot_feedback
        order by created_at desc
        limit 500
      ) rows
    ), '[]'::jsonb)
  ) into v_result;

  return v_result;
end;
$$;

revoke all on function public.admin_pilot_feedback_report() from public, anon;
grant execute on function public.admin_pilot_feedback_report() to authenticated;
