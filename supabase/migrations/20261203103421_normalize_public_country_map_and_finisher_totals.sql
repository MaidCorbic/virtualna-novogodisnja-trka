-- Keep country labels normalized the same way as the public country totals.
create or replace function public.get_public_country_map()
returns table(country text, participant_count bigint, approved_km numeric)
language sql
stable
security definer
set search_path = ''
as $function$
  select
    min(btrim(p.country)) as country,
    count(distinct p.id)::bigint,
    coalesce(sum(a.distance_km), 0)::numeric(12,2)
  from public.participants p
  join public.event_control_settings ecs on ecs.id = true
  left join public.activity_submissions a
    on a.participant_id = p.id
   and a.review_status = 'approved'
   and a.activity_date between ecs.event_start_date and ecs.event_end_date
  where p.registration_status = 'approved'
    and nullif(btrim(p.country), '') is not null
  group by lower(btrim(p.country))
  order by count(distinct p.id) desc, min(btrim(p.country));
$function$;

-- A finisher count must match the public wall's confirmed-achievement criteria.
create or replace function public.get_public_event_report()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  settings public.event_control_settings%rowtype;
begin
  select ecs.* into settings
  from public.event_control_settings ecs
  where ecs.id = true;

  if not found then
    return jsonb_build_object('available', false);
  end if;

  if (now() at time zone 'Europe/Sarajevo')::date <= settings.event_end_date then
    return jsonb_build_object('available', false, 'available_from', settings.event_end_date + 1);
  end if;

  return (
    with people as (
      select p.id, p.country, p.achievement_approved
      from public.participants p
      where p.registration_status = 'approved'
    ),
    acts as (
      select a.id, a.participant_id, a.activity_type, a.activity_date, a.distance_km
      from public.activity_submissions a
      join people p on p.id = a.participant_id
      where a.review_status = 'approved'
        and a.activity_date between settings.event_start_date and settings.event_end_date
    ),
    totals as (
      select
        (select count(*) from people) as participants,
        (select count(distinct lower(btrim(country)))
         from people where nullif(btrim(country), '') is not null) as countries,
        (select count(*) from acts) as activities,
        (select count(distinct participant_id) from acts) as active_participants,
        (select coalesce(sum(distance_km), 0)::numeric(12,2) from acts) as approved_km,
        (select count(*)
         from public.participant_certificates c
         join people p on p.id = c.participant_id
         where c.revoked_at is null
           and p.achievement_approved = true
           and c.approved_km >= settings.min_distance_km) as finishers
    ),
    types as (
      select coalesce(jsonb_agg(jsonb_build_object(
        'activity_type', activity_type, 'activities', activities, 'kilometres', kilometres
      ) order by kilometres desc), '[]'::jsonb) as items
      from (
        select activity_type, count(*) as activities, sum(distance_km)::numeric(12,2) as kilometres
        from acts group by activity_type
      ) x
    ),
    days as (
      select coalesce(jsonb_agg(jsonb_build_object(
        'date', activity_date, 'activities', activities, 'kilometres', kilometres
      ) order by activity_date), '[]'::jsonb) as items
      from (
        select activity_date, count(*) as activities, sum(distance_km)::numeric(12,2) as kilometres
        from acts group by activity_date
      ) x
    )
    select jsonb_build_object(
      'available', true,
      'event', settings.event_name,
      'period_start', settings.event_start_date,
      'period_end', settings.event_end_date,
      'participants', t.participants,
      'countries', t.countries,
      'activities', t.activities,
      'active_participants', t.active_participants,
      'approved_km', t.approved_km,
      'finishers', t.finishers,
      'by_activity', ty.items,
      'by_day', dy.items,
      'generated_at', now()
    )
    from totals t cross join types ty cross join days dy
  );
end;
$function$;

revoke all on function public.get_public_country_map() from public;
revoke all on function public.get_public_event_report() from public;
grant execute on function public.get_public_country_map() to anon, authenticated;
grant execute on function public.get_public_event_report() to anon, authenticated;

notify pgrst, 'reload schema';
