-- Rate-limit activity evidence uploads before any Storage write.
-- Limits: 10 requests per IP/hour and 5 submissions per participant/day.
create table if not exists public.activity_submission_rate_limits (
  scope text not null check (scope in ('ip_hour', 'participant_day')),
  identifier_hash text not null check (identifier_hash ~ '^[0-9a-f]{64}$'),
  window_start timestamptz not null,
  attempts integer not null default 0 check (attempts >= 0),
  primary key (scope, identifier_hash, window_start)
);

alter table public.activity_submission_rate_limits enable row level security;
revoke all on public.activity_submission_rate_limits from anon, authenticated, public;

create or replace function public.consume_activity_submission_rate_limit(
  p_ip_hash text,
  p_participant_hash text
)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_ip_attempts integer;
  v_participant_attempts integer;
  v_now timestamptz := now();
begin
  if p_ip_hash is null or p_ip_hash !~ '^[0-9a-f]{64}$'
     or p_participant_hash is null or p_participant_hash !~ '^[0-9a-f]{64}$' then
    return false;
  end if;

  insert into public.activity_submission_rate_limits(scope, identifier_hash, window_start, attempts)
  values ('ip_hour', p_ip_hash, date_trunc('hour', v_now), 1)
  on conflict (scope, identifier_hash, window_start)
  do update set attempts = public.activity_submission_rate_limits.attempts + 1
  returning attempts into v_ip_attempts;

  insert into public.activity_submission_rate_limits(scope, identifier_hash, window_start, attempts)
  values ('participant_day', p_participant_hash, date_trunc('day', v_now), 1)
  on conflict (scope, identifier_hash, window_start)
  do update set attempts = public.activity_submission_rate_limits.attempts + 1
  returning attempts into v_participant_attempts;

  delete from public.activity_submission_rate_limits
  where window_start < v_now - interval '3 days';

  return v_ip_attempts <= 10 and v_participant_attempts <= 5;
end;
$$;

revoke all on function public.consume_activity_submission_rate_limit(text, text) from public, anon, authenticated;
grant execute on function public.consume_activity_submission_rate_limit(text, text) to service_role;
