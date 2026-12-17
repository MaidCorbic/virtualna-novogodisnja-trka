-- Keep event analytics, the trend default period, and public challenge visibility aligned with event_control_settings.
-- The migration changes RPC definitions and RLS policies only; it does not grant public SELECT on event_control_settings.

create or replace function public.admin_club_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  result jsonb;
begin
  if not public.has_event_admin_permission('analytics.read') then
    raise exception 'Nemaš ovlaštenje za analitiku klubova.' using errcode='42501';
  end if;

  with settings as (
    select ecs.event_start_date, ecs.event_end_date
    from public.event_control_settings as ecs
    where ecs.id = true
  ),
  club_people as (
    select p.id, p.club_name, p.country, lower(trim(p.club_name)) as club_key
    from public.participants as p
    where p.registration_status = 'approved'
      and nullif(trim(p.club_name), '') is not null
  ),
  person_km as (
    select a.participant_id, sum(a.distance_km) as km
    from public.activity_submissions as a
    cross join settings as s
    where a.review_status = 'approved'
      and a.activity_date between s.event_start_date and s.event_end_date
    group by a.participant_id
  ),
  grouped as (
    select
      cp.club_key,
      min(trim(cp.club_name)) as name,
      count(*) as members,
      round(coalesce(sum(pk.km), 0), 2) as km,
      coalesce(
        array_agg(distinct cp.country) filter (
          where cp.country is not null and trim(cp.country) <> ''
        ),
        '{}'::text[]
      ) as countries
    from club_people as cp
    left join person_km as pk on pk.participant_id = cp.id
    group by cp.club_key
  )
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'name', g.name,
        'members', g.members,
        'km', g.km,
        'countries', array_to_string(g.countries, ', ')
      )
      order by g.members desc, g.name
    ),
    '[]'::jsonb
  )
  into result
  from grouped as g;

  return result;
end;
$function$;

create or replace function public.admin_advanced_analytics()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  result jsonb;
begin
  if not public.has_event_admin_permission('analytics.read') then
    raise exception 'Nemaš ovlaštenje za analitiku.' using errcode='42501';
  end if;

  with settings as (
    select ecs.event_start_date, ecs.event_end_date
    from public.event_control_settings as ecs
    where ecs.id = true
  )
  select jsonb_build_object(
    'countries',
    (
      select coalesce(jsonb_agg(x), '[]'::jsonb)
      from (
        select
          coalesce(nullif(trim(p.country), ''), 'Nije navedeno') as country,
          count(*) as participants,
          round(coalesce(sum(s.km), 0), 2) as approved_km
        from public.participants as p
        cross join settings as ecs
        left join lateral (
          select sum(a.distance_km) as km
          from public.activity_submissions as a
          where a.participant_id = p.id
            and a.review_status = 'approved'
            and a.activity_date between ecs.event_start_date and ecs.event_end_date
        ) as s on true
        where p.registration_status = 'approved'
        group by 1
        order by participants desc
        limit 20
      ) as x
    ),
    'top_finishers',
    (
      select coalesce(jsonb_agg(x), '[]'::jsonb)
      from (
        select
          p.participant_code,
          p.full_name,
          round(sum(a.distance_km), 2) as approved_km,
          count(a.id) as activity_count
        from public.participants as p
        join public.activity_submissions as a on a.participant_id = p.id
        cross join settings as ecs
        where p.registration_status = 'approved'
          and a.review_status = 'approved'
          and a.activity_date between ecs.event_start_date and ecs.event_end_date
        group by p.id, p.participant_code, p.full_name
        order by approved_km desc
        limit 10
      ) as x
    ),
    'activity_types',
    (
      select coalesce(jsonb_agg(x), '[]'::jsonb)
      from (
        select
          a.activity_type,
          count(*) as activity_count,
          round(sum(a.distance_km), 2) as approved_km
        from public.activity_submissions as a
        join public.participants as p on p.id = a.participant_id and p.registration_status = 'approved'
        cross join settings as ecs
        where a.review_status = 'approved'
          and a.activity_date between ecs.event_start_date and ecs.event_end_date
        group by a.activity_type
        order by approved_km desc
      ) as x
    )
  )
  into result;

  return result;
end;
$function$;

revoke all on function public.admin_club_stats() from public, anon;
grant execute on function public.admin_club_stats() to authenticated;
revoke all on function public.admin_advanced_analytics() from public, anon;
grant execute on function public.admin_advanced_analytics() to authenticated;

create or replace function public.admin_dashboard_summary()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  result jsonb;
begin
  if not public.is_event_admin() then
    raise exception 'Administrator access required' using errcode='42501';
  end if;

  with settings as (
    select ecs.event_start_date, ecs.event_end_date, ecs.min_distance_km
    from public.event_control_settings as ecs
    where ecs.id = true
  )
  select jsonb_build_object(
    'participants_total', (select count(*) from public.participants),
    'participants_pending', (select count(*) from public.participants where registration_status = 'pending'),
    'participants_approved', (select count(*) from public.participants where registration_status = 'approved'),
    'activities_total', (select count(*) from public.activity_submissions),
    'activities_pending', (select count(*) from public.activity_submissions where review_status = 'pending'),
    'activities_approved', (select count(*) from public.activity_submissions where review_status = 'approved'),
    'approved_km', (
      select coalesce(sum(a.distance_km), 0)
      from public.activity_submissions as a
      join public.participants as p on p.id = a.participant_id
      cross join settings as ecs
      where a.review_status = 'approved'
        and p.registration_status = 'approved'
        and a.activity_date between ecs.event_start_date and ecs.event_end_date
    ),
    'finishers', (
      select count(*)
      from (
        select a.participant_id
        from public.activity_submissions as a
        join public.participants as p on p.id = a.participant_id
        cross join settings as ecs
        where p.registration_status = 'approved'
          and a.review_status = 'approved'
          and a.activity_date between ecs.event_start_date and ecs.event_end_date
        group by a.participant_id, ecs.min_distance_km
        having sum(a.distance_km) >= ecs.min_distance_km
      ) as finishers
    ),
    'contact_total', (select count(*) from public.contact_messages),
    'contact_new', (select count(*) from public.contact_messages where coalesce(status, 'new') = 'new'),
    'problem_reports', (select count(*) from public.contact_messages where category = 'problem'),
    'clubs_total', (
      select count(distinct lower(trim(club_name)))
      from public.participants
      where registration_status = 'approved'
        and nullif(trim(club_name), '') is not null
    ),
    'club_members', (
      select count(*)
      from public.participants
      where registration_status = 'approved'
        and nullif(trim(club_name), '') is not null
    ),
    'registration_daily', (
      select coalesce(
        jsonb_agg(jsonb_build_object('day', d.day, 'count', d.count) order by d.day),
        '[]'::jsonb
      )
      from (
        select (created_at at time zone 'Europe/Sarajevo')::date as day, count(*) as count
        from public.participants
        where created_at >= now() - interval '14 days'
        group by 1
      ) as d
    ),
    'activity_by_type', (
      select coalesce(
        jsonb_agg(jsonb_build_object('type', a.activity_type, 'km', a.km) order by a.km desc),
        '[]'::jsonb
      )
      from (
        select s.activity_type, sum(s.distance_km) as km
        from public.activity_submissions as s
        join public.participants as p on p.id = s.participant_id
        cross join settings as ecs
        where s.review_status = 'approved'
          and p.registration_status = 'approved'
          and s.activity_date between ecs.event_start_date and ecs.event_end_date
        group by s.activity_type
      ) as a
    )
  )
  into result;

  return result;
end;
$function$;

revoke all on function public.admin_dashboard_summary() from public, anon;
grant execute on function public.admin_dashboard_summary() to authenticated;

-- Expose only the public event date window through the existing public aggregate.
-- Do not grant anon/authenticated direct SELECT on event_control_settings.
create or replace function public.get_public_event_stats()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $function$
  with settings as (
    select ecs.event_start_date, ecs.event_end_date
    from public.event_control_settings as ecs
    where ecs.id = true
  )
  select jsonb_build_object(
    'event_start_date', (select s.event_start_date from settings as s),
    'event_end_date', (select s.event_end_date from settings as s),
    'participants',
      (select count(*) from public.participants as p where p.registration_status = 'approved'),
    'kilometres',
      (select coalesce(sum(a.distance_km), 0)::numeric(12,2)
       from public.activity_submissions as a
       join public.participants as p on p.id = a.participant_id
       cross join settings as s
       where p.registration_status = 'approved'
         and a.review_status = 'approved'
         and a.activity_date between s.event_start_date and s.event_end_date),
    'clubs',
      (select count(distinct lower(trim(p.club_name)))
       from public.participants as p
       where p.registration_status = 'approved'
         and nullif(trim(p.club_name), '') is not null),
    'club_members',
      (select count(*)
       from public.participants as p
       where p.registration_status = 'approved'
         and nullif(trim(p.club_name), '') is not null)
  );
$function$;

-- Date-only RPC for admins with activity/analytics read rights.
-- The existing full event-settings RPC remains restricted to super-admins.
create or replace function public.admin_get_event_analytics_range()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  v_start date;
  v_end date;
begin
  if auth.uid() is null or not (
    public.has_event_admin_permission('activities.read')
    or public.has_event_admin_permission('analytics.read')
  ) then
    raise exception 'Nemaš ovlaštenje za pregled datuma analitike.' using errcode = '42501';
  end if;

  select ecs.event_start_date, ecs.event_end_date
  into v_start, v_end
  from public.event_control_settings as ecs
  where ecs.id = true;

  if not found or v_start is null or v_end is null or v_end < v_start then
    raise exception 'Postavke perioda događaja nisu dostupne.';
  end if;

  return jsonb_build_object(
    'event_start_date', v_start,
    'event_end_date', v_end
  );
end;
$function$;

revoke all on function public.admin_get_event_analytics_range() from public, anon;
grant execute on function public.admin_get_event_analytics_range() to authenticated;

-- Use the configured event range when the admin trend RPC is called without explicit dates.
-- Existing explicit p_from/p_to filters remain supported and retain the 366-day guard.
create or replace function public.admin_activity_trends(
  p_from date default null,
  p_to date default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  v_event_start date;
  v_event_end date;
  v_from date;
  v_to date;
  result jsonb;
begin
  if auth.uid() is null or not (
    public.has_event_admin_permission('activities.read')
    or public.has_event_admin_permission('analytics.read')
  ) then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;

  select ecs.event_start_date, ecs.event_end_date
  into v_event_start, v_event_end
  from public.event_control_settings as ecs
  where ecs.id = true;

  if not found or v_event_start is null or v_event_end is null or v_event_end < v_event_start then
    raise exception 'Postavke perioda događaja nisu dostupne.';
  end if;

  v_from := coalesce(p_from, v_event_start);
  v_to := coalesce(p_to, v_event_end);

  if v_from is null or v_to is null or v_to < v_from or v_to - v_from > 366 then
    raise exception 'Neispravan period analize.';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'activity_date', d.day::date,
    'total', coalesce(a.total, 0),
    'km', coalesce(a.km, 0),
    'pending', coalesce(a.pending, 0),
    'approved', coalesce(a.approved, 0),
    'rejected', coalesce(a.rejected, 0)
  ) order by d.day), '[]'::jsonb)
  into result
  from pg_catalog.generate_series(v_from, v_to, interval '1 day') as d(day)
  left join (
    select
      activity_date,
      count(*) as total,
      coalesce(sum(distance_km), 0) as km,
      count(*) filter (where review_status = 'pending') as pending,
      count(*) filter (where review_status = 'approved') as approved,
      count(*) filter (where review_status = 'rejected') as rejected
    from public.activity_submissions
    where activity_date between v_from and v_to
    group by activity_date
  ) as a on a.activity_date = d.day::date;

  return result;
end;
$function$;

revoke all on function public.admin_activity_trends(date, date) from public, anon;
grant execute on function public.admin_activity_trends(date, date) to authenticated;

-- The policy reads dates from the already-public, safe aggregate projection.
-- This avoids granting anonymous SELECT on event_control_settings.
drop policy if exists "Anon can read published event challenges" on public.event_daily_challenges;
create policy "Anon can read published event challenges"
on public.event_daily_challenges
for select to anon
using (
  is_published = true
  and exists (
    select 1
    from (select public.get_public_event_stats() as stats) as event_window
    where challenge_date between
      (event_window.stats ->> 'event_start_date')::date
      and (event_window.stats ->> 'event_end_date')::date
  )
);

drop policy if exists "Authenticated can read published challenges or administer" on public.event_daily_challenges;
create policy "Authenticated can read published challenges or administer"
on public.event_daily_challenges
for select to authenticated
using (
  (
    is_published = true
    and exists (
      select 1
      from (select public.get_public_event_stats() as stats) as event_window
      where challenge_date between
        (event_window.stats ->> 'event_start_date')::date
        and (event_window.stats ->> 'event_end_date')::date
    )
  )
  or public.has_event_admin_permission('activities.review')
);

notify pgrst, 'reload schema';
