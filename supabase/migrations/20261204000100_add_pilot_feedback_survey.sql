-- Pilot-project evaluation survey. Visitors submit four anonymous ratings
-- and an optional improvement note. Only the trusted Edge Function can write.
create table if not exists public.pilot_feedback (
  id uuid primary key default gen_random_uuid(),
  survey_version text not null default 'pilot-v1'
    check (char_length(survey_version) between 1 and 30),
  registration_ease smallint not null check (registration_ease between 1 and 5),
  instructions_clarity smallint not null check (instructions_clarity between 1 and 5),
  activity_submission_ease smallint not null check (activity_submission_ease between 1 and 5),
  overall_experience smallint not null check (overall_experience between 1 and 5),
  improvement_note text
    check (improvement_note is null or char_length(btrim(improvement_note)) <= 200),
  created_at timestamptz not null default now()
);

create index if not exists pilot_feedback_created_at_idx
  on public.pilot_feedback (created_at desc);

alter table public.pilot_feedback enable row level security;
revoke all on public.pilot_feedback from public, anon, authenticated;
grant insert on public.pilot_feedback to service_role;

-- Rate-limit fingerprints are keyed HMACs, not raw IP addresses.
create table if not exists public.pilot_feedback_rate_limits (
  ip_hash text not null check (ip_hash ~ '^[0-9a-f]{64}$'),
  window_start timestamptz not null,
  attempts integer not null default 0 check (attempts >= 0),
  primary key (ip_hash, window_start)
);

alter table public.pilot_feedback_rate_limits enable row level security;
revoke all on public.pilot_feedback_rate_limits from public, anon, authenticated, service_role;

create or replace function public.consume_pilot_feedback_rate_limit(p_ip_hash text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_attempts integer;
  v_now timestamptz := now();
begin
  if p_ip_hash is null or p_ip_hash !~ '^[0-9a-f]{64}$' then
    return false;
  end if;

  delete from public.pilot_feedback_rate_limits
  where window_start < v_now - interval '2 hours';

  insert into public.pilot_feedback_rate_limits (ip_hash, window_start, attempts)
  values (p_ip_hash, date_trunc('hour', v_now), 1)
  on conflict (ip_hash, window_start)
  do update set attempts = public.pilot_feedback_rate_limits.attempts + 1
  returning attempts into v_attempts;

  return v_attempts <= 3;
end;
$function$;

revoke all on function public.consume_pilot_feedback_rate_limit(text) from public, anon, authenticated;
grant execute on function public.consume_pilot_feedback_rate_limit(text) to service_role;
