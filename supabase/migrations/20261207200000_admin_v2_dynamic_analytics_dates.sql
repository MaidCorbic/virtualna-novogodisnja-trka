-- Keep Admin v2 analytics aligned with the event dates configured by super-admins.
-- No table/schema changes; only replace existing guarded aggregate RPC definitions.

create or replace function public.admin_club_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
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
security definer
set search_path = public, pg_temp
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

-- Public daily challenge visibility follows the configured event dates, not a stale hard-coded window.
drop policy if exists "Anon can read published event challenges" on public.event_daily_challenges;
create policy "Anon can read published event challenges"
on public.event_daily_challenges
for select to anon
using (
  is_published = true
  and exists (
    select 1 from public.event_control_settings as ecs
    where ecs.id = true
      and challenge_date between ecs.event_start_date and ecs.event_end_date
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
      select 1 from public.event_control_settings as ecs
      where ecs.id = true
        and challenge_date between ecs.event_start_date and ecs.event_end_date
    )
  )
  or public.has_event_admin_permission('activities.review')
);

notify pgrst, 'reload schema';
