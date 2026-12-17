-- Persist hourly limits only for the service-role Edge Function.
create table if not exists public.activity_email_auth_rate_limits (
  scope text not null check (scope in ('ip_hour', 'email_hour')),
  identifier_hash text not null check (identifier_hash ~ '^[0-9a-f]{64}$'),
  window_start timestamptz not null,
  attempts integer not null default 0 check (attempts >= 0),
  primary key (scope, identifier_hash, window_start)
);

alter table public.activity_email_auth_rate_limits enable row level security;
revoke all on table public.activity_email_auth_rate_limits from public, anon, authenticated;
grant all on table public.activity_email_auth_rate_limits to service_role;

create index if not exists activity_email_auth_rate_limits_window_idx
  on public.activity_email_auth_rate_limits (window_start);

-- Relax email-code request limits to avoid locking out legitimate participants
-- after a small number of retries. Verification-code attempts remain capped at 5.
create or replace function public.consume_activity_email_auth_rate_limit(
  p_ip_hash text,
  p_email_hash text
) returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_ip integer;
  v_email integer;
  v_now timestamptz := now();
begin
  if p_ip_hash is null or p_ip_hash !~ '^[0-9a-f]{64}$'
     or p_email_hash is null or p_email_hash !~ '^[0-9a-f]{64}$' then
    return false;
  end if;

  insert into public.activity_email_auth_rate_limits(scope, identifier_hash, window_start, attempts)
  values ('ip_hour', p_ip_hash, date_trunc('hour', v_now), 1)
  on conflict (scope, identifier_hash, window_start)
  do update set attempts = public.activity_email_auth_rate_limits.attempts + 1
  returning attempts into v_ip;

  insert into public.activity_email_auth_rate_limits(scope, identifier_hash, window_start, attempts)
  values ('email_hour', p_email_hash, date_trunc('hour', v_now), 1)
  on conflict (scope, identifier_hash, window_start)
  do update set attempts = public.activity_email_auth_rate_limits.attempts + 1
  returning attempts into v_email;

  delete from public.activity_email_auth_rate_limits
  where window_start < v_now - interval '3 days';

  return v_ip <= 15 and v_email <= 8;
end;
$$;

-- Reset current-hour counters only when the rate-limit table exists. The follow-up
-- hardening migration recreates the table/function idempotently for clean replays.
do $migration$
begin
  if to_regclass('public.activity_email_auth_rate_limits') is not null then
    delete from public.activity_email_auth_rate_limits
    where window_start = date_trunc('hour', now());
  end if;
end;
$migration$;
