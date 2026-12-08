-- Add a stable, privacy-safe colour key without changing the live leaderboard rules.
-- Preserve the event date window, zero-activity approved participants, ranking order,
-- consent-safe display labels, and existing public RPC access.
drop function if exists public.get_public_rankings(text);

create function public.get_public_rankings(p_sort_by text default 'km')
returns table(
  rank_no bigint,
  display_name text,
  total_km numeric,
  activity_count bigint,
  colour_key text
)
language sql
stable
security definer
set search_path = ''
as $function$
  with event_window as (
    select ecs.event_start_date, ecs.event_end_date
    from public.event_control_settings ecs
    where ecs.id = true
  ),
  totals as (
    select
      p.id,
      p.created_at,
      p.participant_code,
      md5(p.participant_code) as stable_colour_key,
      case when p.public_name_consent then p.full_name
           else 'Učesnik ' || right(p.participant_code, 4) end as label,
      coalesce(sum(a.distance_km), 0)::numeric(12,2) as km,
      count(a.id)::bigint as activity_total
    from public.participants p
    cross join event_window ew
    left join public.activity_submissions a
      on a.participant_id = p.id
     and a.review_status = 'approved'
     and a.activity_date between ew.event_start_date and ew.event_end_date
    where p.registration_status = 'approved'
    group by p.id, p.created_at, p.participant_code, p.full_name, p.public_name_consent
  )
  select
    row_number() over (
      order by
        case when lower(coalesce(p_sort_by, 'km')) = 'activities' then activity_total else km end desc,
        case when lower(coalesce(p_sort_by, 'km')) = 'activities' then km else activity_total end desc,
        created_at asc,
        participant_code asc
    )::bigint,
    label,
    km,
    activity_total,
    stable_colour_key
  from totals
  order by
    case when lower(coalesce(p_sort_by, 'km')) = 'activities' then activity_total else km end desc,
    case when lower(coalesce(p_sort_by, 'km')) = 'activities' then km else activity_total end desc,
    created_at asc,
    participant_code asc
  limit 100;
$function$;

revoke all on function public.get_public_rankings(text) from public;
grant execute on function public.get_public_rankings(text) to anon, authenticated;
