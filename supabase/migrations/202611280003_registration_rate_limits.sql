-- Protect public registration with server-side rate limits.
-- Apply this migration in Supabase SQL Editor before deploying register-participant.
create table if not exists public.registration_rate_limits (
  scope text not null check (scope in ('ip_hour', 'email_day')),
  identifier_hash text not null check (identifier_hash ~ '^[0-9a-f]{64}$'),
  window_start timestamptz not null,
  attempts integer not null default 0 check (attempts >= 0),
  primary key (scope, identifier_hash, window_start)
);

alter table public.registration_rate_limits enable row level security;
revoke all on public.registration_rate_limits from anon, authenticated, public;

create or replace function public.consume_registration_rate_limit(
  p_ip_hash text,
  p_email_hash text
)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_ip_attempts integer;
  v_email_attempts integer;
  v_now timestamptz := now();
  v_ip_window timestamptz := date_trunc('hour', now());
  v_email_window timestamptz := date_trunc('day', now());
begin
  if p_ip_hash is null or p_ip_hash !~ '^[0-9a-f]{64}$'
     or p_email_hash is null or p_email_hash !~ '^[0-9a-f]{64}$' then
    return false;
  end if;

  insert into public.registration_rate_limits(scope, identifier_hash, window_start, attempts)
  values ('ip_hour', p_ip_hash, v_ip_window, 1)
  on conflict (scope, identifier_hash, window_start)
  do update set attempts = public.registration_rate_limits.attempts + 1
  returning attempts into v_ip_attempts;

  insert into public.registration_rate_limits(scope, identifier_hash, window_start, attempts)
  values ('email_day', p_email_hash, v_email_window, 1)
  on conflict (scope, identifier_hash, window_start)
  do update set attempts = public.registration_rate_limits.attempts + 1
  returning attempts into v_email_attempts;

  delete from public.registration_rate_limits
  where window_start < v_now - interval '3 days';

  return v_ip_attempts <= 5 and v_email_attempts <= 3;
end;
$$;

revoke all on function public.consume_registration_rate_limit(text, text) from public, anon, authenticated;
grant execute on function public.consume_registration_rate_limit(text, text) to service_role;

-- The browser must not be able to bypass the rate-limited Edge Function.
revoke all on function public.register_participant(text,text,text,text,boolean,text,text,boolean,boolean,boolean)
from public, anon, authenticated;
grant execute on function public.register_participant(text,text,text,text,boolean,text,text,boolean,boolean,boolean)
to service_role;
