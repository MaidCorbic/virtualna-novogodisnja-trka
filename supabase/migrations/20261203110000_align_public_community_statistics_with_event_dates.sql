-- Keep every public activity total inside the event dates configured by administrators.
-- Registration and country totals continue to represent all approved registrations.
create or replace function public.get_public_event_stats()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $function$
  with settings as (
    select ecs.event_start_date, ecs.event_end_date
    from public.event_control_settings ecs
    where ecs.id = true
  )
  select jsonb_build_object(
    'participants',
      (select count(*) from public.participants p where p.registration_status = 'approved'),
    'kilometres',
      (select coalesce(sum(a.distance_km), 0)::numeric(12,2)
       from public.activity_submissions a
       join public.participants p on p.id = a.participant_id
       cross join settings s
       where p.registration_status = 'approved'
         and a.review_status = 'approved'
         and a.activity_date between s.event_start_date and s.event_end_date),
    'clubs',
      (select count(distinct lower(trim(p.club_name)))
       from public.participants p
       where p.registration_status = 'approved'
         and nullif(trim(p.club_name), '') is not null),
    'club_members',
      (select count(*)
       from public.participants p
       where p.registration_status = 'approved'
         and nullif(trim(p.club_name), '') is not null)
  );
$function$;

create or replace function public.get_public_community_goal()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $function$
  select jsonb_build_object(
    'target_km', g.target_km,
    'headline', g.headline,
    'approved_km', coalesce(t.approved_km, 0),
    'remaining_km', greatest(0, g.target_km - coalesce(t.approved_km, 0)),
    'progress_percent', least(100, round((coalesce(t.approved_km, 0) / g.target_km) * 100, 2)),
    'completed', coalesce(t.approved_km, 0) >= g.target_km
  )
  from public.event_community_goal g
  cross join lateral (
    select coalesce(sum(a.distance_km), 0)::numeric(12,2) as approved_km
    from public.activity_submissions a
    join public.participants p on p.id = a.participant_id
    join public.event_control_settings ecs on ecs.id = true
    where p.registration_status = 'approved'
      and a.review_status = 'approved'
      and a.activity_date between ecs.event_start_date and ecs.event_end_date
  ) t
  where g.id = 1;
$function$;

create or replace function public.get_public_country_map()
returns table(country text, participant_count bigint, approved_km numeric)
language sql
stable
security definer
set search_path = ''
as $function$
  select
    nullif(btrim(p.country), '') as country,
    count(distinct p.id)::bigint,
    coalesce(sum(a.distance_km), 0)::numeric(12,2)
  from public.participants p
  cross join public.event_control_settings ecs
  left join public.activity_submissions a
    on a.participant_id = p.id
   and a.review_status = 'approved'
   and a.activity_date between ecs.event_start_date and ecs.event_end_date
  where p.registration_status = 'approved'
    and ecs.id = true
    and nullif(btrim(p.country), '') is not null
  group by nullif(btrim(p.country), '')
  order by count(distinct p.id) desc, nullif(btrim(p.country), '');
$function$;

create or replace function public.get_public_rankings(p_sort_by text default 'km')
returns table(rank_no bigint, display_name text, total_km numeric, activity_count bigint)
language sql
stable
security definer
set search_path = ''
as $function$
  with totals as (
    select
      p.id,
      case when p.public_name_consent then p.full_name
           else 'Učesnik ' || right(p.participant_code, 4) end as label,
      coalesce(sum(a.distance_km), 0)::numeric(12,2) as km,
      count(a.id)::bigint as activity_total
    from public.participants p
    join public.activity_submissions a on a.participant_id = p.id
    join public.event_control_settings ecs on ecs.id = true
    where p.registration_status = 'approved'
      and a.review_status = 'approved'
      and a.activity_date between ecs.event_start_date and ecs.event_end_date
    group by p.id, p.full_name, p.public_name_consent, p.participant_code
    having coalesce(sum(a.distance_km), 0) > 0
  )
  select
    dense_rank() over (
      order by
        case when lower(coalesce(p_sort_by, 'km')) = 'activities' then activity_total else km end desc,
        case when lower(coalesce(p_sort_by, 'km')) = 'activities' then km else activity_total end desc
    )::bigint,
    label,
    km,
    activity_total
  from totals
  order by
    case when lower(coalesce(p_sort_by, 'km')) = 'activities' then activity_total else km end desc,
    case when lower(coalesce(p_sort_by, 'km')) = 'activities' then km else activity_total end desc,
    label
  limit 100;
$function$;

-- These RPCs intentionally expose aggregate, consent-safe public data only.
revoke all on function public.get_public_event_stats() from public;
revoke all on function public.get_public_community_goal() from public;
revoke all on function public.get_public_country_map() from public;
revoke all on function public.get_public_rankings(text) from public;
grant execute on function public.get_public_event_stats() to anon, authenticated;
grant execute on function public.get_public_community_goal() to anon, authenticated;
grant execute on function public.get_public_country_map() to anon, authenticated;
grant execute on function public.get_public_rankings(text) to anon, authenticated;

notify pgrst, 'reload schema';
