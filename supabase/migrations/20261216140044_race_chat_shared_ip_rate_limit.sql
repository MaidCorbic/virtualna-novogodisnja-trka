-- Normal guest visits can share one public IP (mobile carrier, workplace, home NAT).
-- Keep a protective ceiling, but do not lock out an entire shared network after 20 normal visits.
create or replace function public.consume_race_chat_auth_attempt(p_ip_hash text)
returns boolean language plpgsql security definer
set search_path = public, pg_temp
as $function$
declare v_attempts integer; v_window timestamptz := now();
begin
  if p_ip_hash is null or p_ip_hash !~ '^[0-9a-f]{64}$' then raise exception 'Invalid rate-limit key.'; end if;
  insert into public.race_chat_auth_attempts(ip_hash, window_started_at, attempts)
  values (p_ip_hash, v_window, 1)
  on conflict (ip_hash) do update
    set attempts = case when public.race_chat_auth_attempts.window_started_at < v_window - interval '1 hour'
      then 1 else least(public.race_chat_auth_attempts.attempts + 1, 1000) end,
      window_started_at = case when public.race_chat_auth_attempts.window_started_at < v_window - interval '1 hour'
      then v_window else public.race_chat_auth_attempts.window_started_at end
  returning attempts into v_attempts;
  return v_attempts <= 100;
end;
$function$;

revoke all on function public.consume_race_chat_auth_attempt(text) from public, anon, authenticated;
grant execute on function public.consume_race_chat_auth_attempt(text) to service_role;
