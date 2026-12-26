-- Aggregate approved activity rows once per participant and keep the mobile UI
-- independent from a wide, seven-column table.
begin;
create index if not exists activity_submissions_public_ranking_window_idx
  on public.activity_submissions (activity_date, participant_id)
  include (distance_km, activity_type, duration_seconds)
  where review_status = 'approved';

create or replace function public.get_public_rankings(
  p_sort_by text default 'km',
  p_limit integer default 6,
  p_offset integer default 0,
  p_period text default 'all'
)
returns table(
  rank_no bigint, display_name text, bib_number integer, total_km numeric, age integer,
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
      case when p.public_name_consent then p.age::integer else null::integer end as public_age,
      case when p.public_name_consent then coalesce(nullif(btrim(p.club_name), ''), 'Samostalno') else null end as public_club_name,
      md5(p.participant_code) as stable_colour_key,
      (row_number() over (order by p.created_at asc, p.participant_code asc) - 1)::bigint as colour_index
    from public.participants p where p.registration_status = 'approved'
  ),
  activity_totals as (
    select a.participant_id,
      coalesce(sum(a.distance_km), 0)::numeric(12,2) as km,
      count(*)::bigint as activity_total,
      count(*) filter (where lower(trim(coalesce(a.activity_type, ''))) in ('running','walking'))::bigint as pace_activity_total,
      count(*) filter (
        where lower(trim(coalesce(a.activity_type, ''))) in ('running','walking')
          and a.duration_seconds is not null and a.duration_seconds > 0 and a.distance_km > 0
          and a.duration_seconds::numeric / a.distance_km between 120 and 1800
      )::bigint as timed_pace_activity_total,
      sum(a.duration_seconds) filter (
        where lower(trim(coalesce(a.activity_type, ''))) in ('running','walking')
          and a.duration_seconds is not null and a.duration_seconds > 0 and a.distance_km > 0
          and a.duration_seconds::numeric / a.distance_km between 120 and 1800
      )::numeric as timed_duration_seconds,
      sum(a.distance_km) filter (
        where lower(trim(coalesce(a.activity_type, ''))) in ('running','walking')
          and a.duration_seconds is not null and a.duration_seconds > 0 and a.distance_km > 0
          and a.duration_seconds::numeric / a.distance_km between 120 and 1800
      )::numeric as timed_distance_km
    from public.activity_submissions a cross join event_window ew
    where a.review_status = 'approved'
      and a.activity_date between ew.period_start_date and ew.period_end_date
    group by a.participant_id
  ),
  totals as (
    select p.id, p.created_at, p.participant_code, p.bib_number, p.stable_colour_key,
      mod(p.colour_index * 137, 360)::integer as stable_colour_hue,
      case when p.public_name_consent then p.full_name else 'Učesnik ' || right(p.participant_code, 4) end as label,
      p.public_age, p.public_club_name,
      coalesce(a.km, 0)::numeric(12,2) as km,
      coalesce(a.activity_total, 0)::bigint as activity_total,
      coalesce(a.pace_activity_total, 0)::bigint as pace_activity_total,
      coalesce(a.timed_pace_activity_total, 0)::bigint as timed_pace_activity_total,
      case when a.timed_pace_activity_total = a.pace_activity_total and a.pace_activity_total > 0 and a.timed_distance_km > 0
        then round(a.timed_duration_seconds / a.timed_distance_km)::numeric(12,0)
        else null
      end as calculated_pace_seconds_per_km
    from registered_participants p
    left join activity_totals a on a.participant_id = p.id
  ),
  ranked as (
    select row_number() over (
        order by
          case when lower(coalesce(p_sort_by, 'km')) = 'activities' then activity_total else km end desc,
          case when lower(coalesce(p_sort_by, 'km')) = 'activities' then km else activity_total end desc,
          created_at asc, participant_code asc
      )::bigint as rank_no,
      count(*) over ()::bigint as total_count,
      label, bib_number, km, public_age, activity_total,
      case when timed_pace_activity_total = pace_activity_total and pace_activity_total > 0
        then calculated_pace_seconds_per_km else null end as average_pace_seconds_per_km,
      stable_colour_key, stable_colour_hue, public_club_name,
      (created_at >= now() - interval '24 hours' and created_at <= now()) as is_new
    from totals
  )
  select rank_no, label, bib_number, km, public_age, activity_total,
    average_pace_seconds_per_km, stable_colour_key, stable_colour_hue,
    public_club_name, total_count, is_new
  from ranked order by rank_no
  limit greatest(1, least(coalesce(p_limit, 6), 50))
  offset greatest(0, coalesce(p_offset, 0));
$function$;

revoke all on function public.get_public_rankings(text, integer, integer, text) from public;
grant execute on function public.get_public_rankings(text, integer, integer, text) to anon, authenticated;
notify pgrst, 'reload schema';
commit;
