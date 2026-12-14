-- Increase activity submission limits to avoid blocking legitimate users after
-- transient retries and users sharing a mobile/carrier NAT IP.
CREATE OR REPLACE FUNCTION public.consume_activity_submission_rate_limit(p_ip_hash text, p_participant_hash text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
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

  return v_ip_attempts <= 30 and v_participant_attempts <= 20;
end;
$function$;
