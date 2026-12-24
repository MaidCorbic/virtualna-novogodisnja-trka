-- Label approved participants without a club as independent in the public ranking.
-- Preserve the existing public-name consent rule: participants who opted out
-- remain anonymous and their club label is not exposed in the public table.
begin;

alter table public.participants disable trigger guard_participant_admin_updates;
update public.participants
set club_name = 'Samostalno', updated_at = now()
where registration_status = 'approved'
  and nullif(btrim(club_name), '') is null;
alter table public.participants enable trigger guard_participant_admin_updates;

create or replace function public.get_public_rankings(
  p_sort_by text default 'km',
  p_limit integer default 6,
  p_offset integer default 0,
  p_period text default 'all'
)
returns table(
  rank_no bigint, display_name text, bib_number integer, total_km numeric,
  activity_count bigint, average_pace_seconds_per_km numeric,
  colour_key text, colour_hue integer, club_name text, total_count bigint, is_new boolean
)
language sql stable security definer set search_path = ''
as $function$
  with event_window as (
    select ecs.event_start_date, ecs.event_end_date,
      case
        when lower(coalesce(p_period, 'all')) = '7d' then greatest(ecs.event_start_date, current_date - 6)
        when lower(coalesce(p_period, 'all')) = '30d' then greatest(ecs.event_start_date, current_date - 29)
        else ecs.event_start_date
      end as period_start_date,
      least(ecs.event_end_date, current_date) as period_end_date
    from public.event_control_settings ecs where ecs.id = true
  ),
  registered_participants as (
    select p.id, p.created_at, p.participant_code, p.bib_number, p.public_name_consent, p.full_name,
      case when p.public_name_consent then coalesce(nullif(btrim(p.club_name), ''), 'Samostalno') else null end as public_club_name,
      md5(p.participant_code) as stable_colour_key,
      (row_number() over (order by p.created_at asc, p.participant_code asc) - 1)::bigint as colour_index
    from public.participants p where p.registration_status = 'approved'
  ),
  totals as (
    select p.id, p.created_at, p.participant_code, p.bib_number, p.stable_colour_key,
      mod(p.colour_index * 137, 360)::integer as stable_colour_hue,
      case when p.public_name_consent then p.full_name else 'Učesnik ' || right(p.participant_code, 4) end as label,
      p.public_club_name, coalesce(sum(a.distance_km), 0)::numeric(12,2) as km,
      count(a.id)::bigint as activity_total,
      count(a.id) filter (where lower(trim(coalesce(a.activity_type, ''))) in ('running', 'walking'))::bigint as pace_activity_total,
      count(a.id) filter (
        where lower(trim(coalesce(a.activity_type, ''))) in ('running', 'walking')
          and a.duration_seconds is not null and a.duration_seconds > 0 and a.distance_km > 0
          and a.duration_seconds::numeric / a.distance_km between 120 and 1800
      )::bigint as timed_pace_activity_total,
      round(
        sum(a.duration_seconds) filter (
          where lower(trim(coalesce(a.activity_type, ''))) in ('running', 'walking')
            and a.duration_seconds is not null and a.duration_seconds > 0 and a.distance_km > 0
            and a.duration_seconds::numeric / a.distance_km between 120 and 1800
        )::numeric
        / nullif(sum(a.distance_km) filter (
          where lower(trim(coalesce(a.activity_type, ''))) in ('running', 'walking')
            and a.duration_seconds is not null and a.duration_seconds > 0 and a.distance_km > 0
            and a.duration_seconds::numeric / a.distance_km between 120 and 1800
        )::numeric, 0)
      )::numeric(12,0) as calculated_pace_seconds_per_km
    from registered_participants p cross join event_window ew
    left join public.activity_submissions a
      on a.participant_id = p.id and a.review_status = 'approved'
      and a.activity_date between ew.period_start_date and ew.period_end_date
    group by p.id, p.created_at, p.participant_code, p.bib_number, p.stable_colour_key,
      p.colour_index, p.full_name, p.public_name_consent, p.public_club_name
  ),
  ranked as (
    select row_number() over (
      order by
        case when lower(coalesce(p_sort_by, 'km')) = 'activities' then activity_total else km end desc,
        case when lower(coalesce(p_sort_by, 'km')) = 'activities' then km else activity_total end desc,
        created_at asc, participant_code asc
    )::bigint as rank_no,
    count(*) over ()::bigint as total_count,
    label, bib_number, km, activity_total,
    case when timed_pace_activity_total = pace_activity_total and pace_activity_total > 0
      then calculated_pace_seconds_per_km else null end as average_pace_seconds_per_km,
    stable_colour_key, stable_colour_hue, public_club_name,
    (created_at >= now() - interval '24 hours' and created_at <= now()) as is_new
    from totals
  )
  select rank_no, label, bib_number, km, activity_total, average_pace_seconds_per_km,
    stable_colour_key, stable_colour_hue, public_club_name, total_count, is_new
  from ranked order by rank_no
  limit greatest(1, least(coalesce(p_limit, 6), 50))
  offset greatest(0, coalesce(p_offset, 0));
$function$;

create or replace function public.get_public_club_leaderboard()
returns table(rank_no bigint, club_name text, participant_count bigint, approved_km numeric)
language sql stable security definer set search_path = ''
as $function$
  with event_window as (
    select ecs.event_start_date, ecs.event_end_date
    from public.event_control_settings ecs where ecs.id = true
  ), club_totals as (
    select min(nullif(btrim(p.club_name), '')) as club,
      count(distinct p.id)::bigint as members,
      coalesce(sum(a.distance_km), 0)::numeric(12,2) as kilometres
    from public.participants p cross join event_window ew
    left join public.activity_submissions a
      on a.participant_id = p.id and a.review_status = 'approved'
      and a.activity_date between ew.event_start_date and ew.event_end_date
    where p.registration_status = 'approved'
      and nullif(btrim(p.club_name), '') is not null
      and lower(btrim(p.club_name)) <> 'samostalno'
    group by lower(btrim(p.club_name))
  )
  select row_number() over (order by members desc, kilometres desc, club asc)::bigint,
    club, members, kilometres
  from club_totals order by members desc, kilometres desc, club asc limit 5;
$function$;

notify pgrst, 'reload schema';
commit;
