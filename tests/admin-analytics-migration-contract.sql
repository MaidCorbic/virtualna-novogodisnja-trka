-- Contract checks for the Admin v2 event-date migration.
-- Run only against the disposable local Supabase database in GitHub Actions.

do $$
declare
  v_definition text;
  v_policy text;
  v_public_stats jsonb;
  v_updated_by_nullable text;
  v_result text;
begin
  -- Activity email authentication rate limiting must persist in a server-only table.
  if to_regclass('public.activity_email_auth_rate_limits') is null then
    raise exception 'Missing public.activity_email_auth_rate_limits table.';
  end if;
  if to_regprocedure('public.consume_activity_email_auth_rate_limit(text,text)') is null then
    raise exception 'Missing public.consume_activity_email_auth_rate_limit(text,text).';
  end if;
  if has_table_privilege('anon', 'public.activity_email_auth_rate_limits', 'SELECT')
     or has_table_privilege('authenticated', 'public.activity_email_auth_rate_limits', 'SELECT')
     or not has_table_privilege('service_role', 'public.activity_email_auth_rate_limits', 'SELECT,INSERT,UPDATE,DELETE') then
    raise exception 'Activity email rate-limit table privileges must remain service-role-only.';
  end if;
  if has_function_privilege('anon', 'public.consume_activity_email_auth_rate_limit(text,text)', 'EXECUTE')
     or has_function_privilege('authenticated', 'public.consume_activity_email_auth_rate_limit(text,text)', 'EXECUTE')
     or not has_function_privilege('service_role', 'public.consume_activity_email_auth_rate_limit(text,text)', 'EXECUTE') then
    raise exception 'Activity email rate-limit RPC must be executable only by service_role.';
  end if;
  v_definition := pg_get_functiondef('public.consume_activity_email_auth_rate_limit(text,text)'::regprocedure);
  if position('v_ip <= 15' in v_definition) = 0 or position('v_email <= 8' in v_definition) = 0 then
    raise exception 'Activity email rate-limit thresholds have drifted from 15/IP and 8/email per hour.';
  end if;

  -- All six function definitions introduced or replaced by the migration exist.
  if to_regprocedure('public.admin_club_stats()') is null then
    raise exception 'Missing function public.admin_club_stats()';
  end if;
  if to_regprocedure('public.admin_advanced_analytics()') is null then
    raise exception 'Missing function public.admin_advanced_analytics()';
  end if;
  if to_regprocedure('public.admin_dashboard_summary()') is null then
    raise exception 'Missing function public.admin_dashboard_summary()';
  end if;
  if to_regprocedure('public.get_public_event_stats()') is null then
    raise exception 'Missing function public.get_public_event_stats()';
  end if;
  if to_regprocedure('public.admin_get_event_analytics_range()') is null then
    raise exception 'Missing function public.admin_get_event_analytics_range()';
  end if;
  if to_regprocedure('public.admin_activity_trends(date,date)') is null then
    raise exception 'Missing function public.admin_activity_trends(date,date)';
  end if;

  -- Aggregate definitions must use event settings, not the stale fixed cutoff.
  foreach v_definition in array array[
    pg_get_functiondef('public.admin_club_stats()'::regprocedure),
    pg_get_functiondef('public.admin_advanced_analytics()'::regprocedure),
    pg_get_functiondef('public.admin_dashboard_summary()'::regprocedure)
  ] loop
    if position('event_start_date' in v_definition) = 0
       or position('event_end_date' in v_definition) = 0
       or position('2027-01-03' in v_definition) > 0 then
      raise exception 'An admin aggregate still has a static or incomplete event date filter.';
    end if;
  end loop;

  v_definition := pg_get_functiondef('public.admin_dashboard_summary()'::regprocedure);
  if position('min_distance_km' in v_definition) = 0 then
    raise exception 'Dashboard finisher threshold must use event_control_settings.min_distance_km.';
  end if;

  -- Trend analytics must remain SECURITY INVOKER; only the date-only helper is SECURITY DEFINER.
  if (select prosecdef from pg_proc where oid = 'public.admin_activity_trends(date,date)'::regprocedure) then
    raise exception 'admin_activity_trends() must remain SECURITY INVOKER.';
  end if;

  -- Trend function defaults should be NULL so the configured dates are selected at runtime.
  v_definition := pg_get_function_arguments('public.admin_activity_trends(date,date)'::regprocedure);
  if position('DEFAULT NULL' in upper(v_definition)) = 0
     or position('2027-01-03' in v_definition) > 0 then
    raise exception 'admin_activity_trends() does not have dynamic date defaults.';
  end if;

  -- Public callers can use only the safe public aggregate, not the settings table
  -- or the administrator-only date-range RPC.
  if has_table_privilege('anon', 'public.event_control_settings', 'SELECT')
     or has_table_privilege('authenticated', 'public.event_control_settings', 'SELECT') then
    raise exception 'event_control_settings must remain inaccessible to anon/authenticated direct SELECT.';
  end if;

  if not has_function_privilege('authenticated', 'public.admin_get_event_analytics_range()', 'EXECUTE')
     or has_function_privilege('anon', 'public.admin_get_event_analytics_range()', 'EXECUTE') then
    raise exception 'admin_get_event_analytics_range() has an invalid EXECUTE grant.';
  end if;

  if not has_function_privilege('authenticated', 'public.admin_activity_trends(date,date)', 'EXECUTE')
     or has_function_privilege('anon', 'public.admin_activity_trends(date,date)', 'EXECUTE') then
    raise exception 'admin_activity_trends() has an invalid EXECUTE grant.';
  end if;

  if not has_function_privilege('anon', 'public.get_public_event_stats()', 'EXECUTE') then
    raise exception 'The anonymous public stats RPC must remain executable for the challenge RLS policy.';
  end if;

  -- The public stats projection must return the active configured event window.
  v_public_stats := public.get_public_event_stats();
  if v_public_stats ->> 'event_start_date' is null
     or v_public_stats ->> 'event_end_date' is null then
    raise exception 'Public event stats are missing the event date fields.';
  end if;

  -- The event checklist is seeded before an administrator exists on a clean database.
  -- Its actor must therefore be nullable until an authenticated administrator changes it.
  select is_nullable
    into v_updated_by_nullable
  from information_schema.columns
  where table_schema = 'public'
    and table_name = 'admin_event_checklist'
    and column_name = 'updated_by';

  if v_updated_by_nullable is distinct from 'YES' then
    raise exception 'admin_event_checklist.updated_by must allow NULL for untouched system-seeded checklist items.';
  end if;

  -- Public challenge read policies must use the safe projection, not direct table access.
  select pg_get_expr(polqual, polrelid)
    into v_policy
  from pg_policy
  where polrelid = 'public.event_daily_challenges'::regclass
    and polname = 'Anon can read published event challenges';

  if v_policy is null or position('get_public_event_stats' in v_policy) = 0 then
    raise exception 'Anonymous event challenge policy is not using public event date projection.';
  end if;

  select pg_get_expr(polqual, polrelid)
    into v_policy
  from pg_policy
  where polrelid = 'public.event_daily_challenges'::regclass
    and polname = 'Authenticated can read published challenges or administer';

  if v_policy is null or position('get_public_event_stats' in v_policy) = 0 then
    raise exception 'Authenticated event challenge policy is not using public event date projection.';
  end if;

  -- The public ranking must mask participant identity and club unless explicit consent exists.
  if to_regprocedure('public.get_public_rankings(text,integer,integer)') is null then
    raise exception 'Missing public.get_public_rankings(text,integer,integer).';
  end if;
  if not has_function_privilege('anon', 'public.get_public_rankings(text,integer,integer)', 'EXECUTE')
     or not has_function_privilege('authenticated', 'public.get_public_rankings(text,integer,integer)', 'EXECUTE') then
    raise exception 'Public rankings must remain callable by anon and authenticated users.';
  end if;

  v_definition := lower(pg_get_functiondef('public.get_public_rankings(text,integer,integer)'::regprocedure));
  if position('when p.public_name_consent then p.full_name' in v_definition) = 0
     or position('else ''učesnik '' || right(p.participant_code, 4)' in v_definition) = 0 then
    raise exception 'Public ranking names must be anonymized when public_name_consent is not true.';
  end if;
  if position('case when p.public_name_consent then nullif(trim(p.club_name), '''') else null end' in v_definition) = 0 then
    raise exception 'Public club names must be hidden when public_name_consent is not true.';
  end if;

  v_result := lower(pg_get_function_result('public.get_public_rankings(text,integer,integer)'::regprocedure));
  if position(' age ' in ' ' || v_result || ' ') > 0
     or position(' country ' in ' ' || v_result || ' ') > 0 then
    raise exception 'Public ranking output must not expose age or country fields.';
  end if;
end;
$$;
