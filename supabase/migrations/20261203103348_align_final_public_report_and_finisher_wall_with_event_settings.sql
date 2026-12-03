-- Use the configured event window and minimum distance for the public finisher wall.
create or replace function public.get_public_finisher_wall()
returns table(display_name text, approved_km numeric, issued_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $function$
  select
    case when p.public_name_consent then p.full_name
         else 'Učesnik ' || right(p.participant_code, 4) end,
    c.approved_km,
    c.issued_at
  from public.participant_certificates c
  join public.participants p on p.id = c.participant_id
  join public.event_control_settings ecs on ecs.id = true
  where c.revoked_at is null
    and p.registration_status = 'approved'
    and p.achievement_approved = true
    and c.approved_km >= ecs.min_distance_km
  order by c.issued_at desc
  limit 60;
$function$;

-- The final report becomes available only after the configured activity period closes.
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
  select ecs.*
    into settings
    from public.event_control_settings ecs
   where ecs.id = true;

  if not found then
    return jsonb_build_object('available', false);
  end if;

  if (now() at time zone 'Europe/Sarajevo')::date <= settings.event_end_date then
    return jsonb_build_object(
      'available', false,
      'available_from', settings.event_end_date + 1
    );
  end if;

  return (
    with people as (
      select p.id, p.country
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

revoke all on function public.get_public_finisher_wall() from public;
revoke all on function public.get_public_event_report() from public;
grant execute on function public.get_public_finisher_wall() to anon, authenticated;
grant execute on function public.get_public_event_report() to anon, authenticated;

notify pgrst, 'reload schema';
