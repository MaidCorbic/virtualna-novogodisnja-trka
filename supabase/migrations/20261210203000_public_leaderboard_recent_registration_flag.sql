-- Identify genuinely recent registrations at the data source.
-- A participant is NEW for 24 hours after registration; loading another
-- leaderboard page must never make an existing participant appear new.
drop function if exists public.get_public_rankings(text, integer, integer);

create function public.get_public_rankings(
  p_sort_by text default 'km',
  p_limit integer default 6,
  p_offset integer default 0
)
returns table(
  rank_no bigint,
  display_name text,
  total_km numeric,
  activity_count bigint,
  colour_key text,
  colour_hue integer,
  club_name text,
  total_count bigint,
  is_new boolean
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
  registered_participants as (
    select
      p.id,
      p.created_at,
      p.participant_code,
      p.public_name_consent,
      p.full_name,
      case when p.public_name_consent then nullif(trim(p.club_name), '') else null end as public_club_name,
      md5(p.participant_code) as stable_colour_key,
      (row_number() over (order by p.created_at asc, p.participant_code asc) - 1)::bigint as colour_index
    from public.participants p
    where p.registration_status = 'approved'
  ),
  totals as (
    select
      p.id,
      p.created_at,
      p.participant_code,
      p.stable_colour_key,
      mod(p.colour_index * 137, 360)::integer as stable_colour_hue,
      case when p.public_name_consent then p.full_name else 'Učesnik ' || right(p.participant_code, 4) end as label,
      p.public_club_name,
      coalesce(sum(a.distance_km), 0)::numeric(12,2) as km,
      count(a.id)::bigint as activity_total
    from registered_participants p
    cross join event_window ew
    left join public.activity_submissions a
      on a.participant_id = p.id
     and a.review_status = 'approved'
     and a.activity_date between ew.event_start_date and ew.event_end_date
    group by
      p.id, p.created_at, p.participant_code, p.stable_colour_key,
      p.colour_index, p.full_name, p.public_name_consent, p.public_club_name
  ),
  ranked as (
    select
      row_number() over (
        order by
          case when lower(coalesce(p_sort_by, 'km')) = 'activities' then activity_total else km end desc,
          case when lower(coalesce(p_sort_by, 'km')) = 'activities' then km else activity_total end desc,
          created_at asc,
          participant_code asc
      )::bigint as rank_no,
      count(*) over ()::bigint as total_count,
      label,
      km,
      activity_total,
      stable_colour_key,
      stable_colour_hue,
      public_club_name,
      (created_at >= now() - interval '24 hours' and created_at <= now()) as is_new
    from totals
  )
  select
    rank_no,
    label,
    km,
    activity_total,
    stable_colour_key,
    stable_colour_hue,
    public_club_name,
    total_count,
    is_new
  from ranked
  order by rank_no
  limit greatest(1, least(coalesce(p_limit, 6), 50))
  offset greatest(0, coalesce(p_offset, 0));
$function$;

revoke all on function public.get_public_rankings(text, integer, integer) from public;
grant execute on function public.get_public_rankings(text, integer, integer) to anon, authenticated;
notify pgrst, 'reload schema';
