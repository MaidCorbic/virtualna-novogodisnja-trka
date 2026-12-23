-- Date-aware public leaderboard ranking and server-defined achievement rarity.
-- Public aggregates continue to expose only approved activity totals and consent-safe identity fields.

drop function if exists public.get_public_rankings(text, integer, integer);

create function public.get_public_rankings(
  p_sort_by text default 'km',
  p_limit integer default 6,
  p_offset integer default 0,
  p_period text default 'all'
)
returns table(
  rank_no bigint,
  display_name text,
  bib_number integer,
  total_km numeric,
  activity_count bigint,
  average_pace_seconds_per_km numeric,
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
    select
      ecs.event_start_date,
      ecs.event_end_date,
      case
        when lower(coalesce(p_period, 'all')) = '7d'
          then greatest(ecs.event_start_date, current_date - 6)
        when lower(coalesce(p_period, 'all')) = '30d'
          then greatest(ecs.event_start_date, current_date - 29)
        else ecs.event_start_date
      end as period_start_date,
      case
        when lower(coalesce(p_period, 'all')) in ('7d', '30d')
          then least(ecs.event_end_date, current_date)
        else ecs.event_end_date
      end as period_end_date
    from public.event_control_settings as ecs
    where ecs.id = true
  ),
  registered_participants as (
    select
      p.id,
      p.created_at,
      p.participant_code,
      p.bib_number,
      p.public_name_consent,
      p.full_name,
      case when p.public_name_consent then nullif(trim(p.club_name), '') else null end as public_club_name,
      md5(p.participant_code) as stable_colour_key,
      (row_number() over (order by p.created_at asc, p.participant_code asc) - 1)::bigint as colour_index
    from public.participants as p
    where p.registration_status = 'approved'
  ),
  totals as (
    select
      p.id,
      p.created_at,
      p.participant_code,
      p.bib_number,
      p.stable_colour_key,
      mod(p.colour_index * 137, 360)::integer as stable_colour_hue,
      case
        when p.public_name_consent then p.full_name
        else 'Učesnik ' || right(p.participant_code, 4)
      end as label,
      p.public_club_name,
      coalesce(sum(a.distance_km), 0)::numeric(12,2) as km,
      count(a.id)::bigint as activity_total,
      count(a.id) filter (
        where lower(trim(coalesce(a.activity_type, ''))) in ('running', 'walking')
      )::bigint as pace_activity_total,
      count(a.id) filter (
        where lower(trim(coalesce(a.activity_type, ''))) in ('running', 'walking')
          and a.duration_seconds is not null
          and a.duration_seconds > 0
          and a.distance_km > 0
          and a.duration_seconds::numeric / a.distance_km between 120 and 1800
      )::bigint as timed_pace_activity_total,
      round(
        sum(a.duration_seconds) filter (
          where lower(trim(coalesce(a.activity_type, ''))) in ('running', 'walking')
            and a.duration_seconds is not null
            and a.duration_seconds > 0
            and a.distance_km > 0
            and a.duration_seconds::numeric / a.distance_km between 120 and 1800
        )::numeric
        /
        nullif(
          sum(a.distance_km) filter (
            where lower(trim(coalesce(a.activity_type, ''))) in ('running', 'walking')
              and a.duration_seconds is not null
              and a.duration_seconds > 0
              and a.distance_km > 0
              and a.duration_seconds::numeric / a.distance_km between 120 and 1800
          )::numeric,
          0
        )
      )::numeric(12,0) as calculated_pace_seconds_per_km
    from registered_participants as p
    cross join event_window as ew
    left join public.activity_submissions as a
      on a.participant_id = p.id
     and a.review_status = 'approved'
     and a.activity_date between ew.period_start_date and ew.period_end_date
    group by
      p.id, p.created_at, p.participant_code, p.bib_number,
      p.stable_colour_key, p.colour_index, p.full_name,
      p.public_name_consent, p.public_club_name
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
      bib_number,
      km,
      activity_total,
      case
        when timed_pace_activity_total = pace_activity_total and pace_activity_total > 0
        then calculated_pace_seconds_per_km
        else null
      end as average_pace_seconds_per_km,
      stable_colour_key,
      stable_colour_hue,
      public_club_name,
      (created_at >= now() - interval '24 hours' and created_at <= now()) as is_new
    from totals
  )
  select
    rank_no,
    label,
    bib_number,
    km,
    activity_total,
    average_pace_seconds_per_km,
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

revoke all on function public.get_public_rankings(text, integer, integer, text) from public;
grant execute on function public.get_public_rankings(text, integer, integer, text) to anon, authenticated;

-- Replace the token-gated badge RPC to expose backend-owned rarity metadata.
-- Progress is calculated only from approved activities inside the configured event dates.
drop function if exists public.get_participant_badges(text, text);

create function public.get_participant_badges(
  p_participant_code text,
  p_access_token text
)
returns table (
  badge_key text,
  title text,
  description text,
  icon text,
  earned boolean,
  progress numeric,
  target numeric,
  rarity text
)
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  v_participant_id uuid;
  v_achievement_approved boolean;
  v_event_start_date date;
  v_event_end_date date;
  v_km numeric(12,2);
  v_activity_count integer;
  v_type_count integer;
  v_streak integer;
  v_new_year boolean;
begin
  if length(coalesce(p_access_token, '')) not between 32 and 200 then
    raise exception 'Podaci za pristup nisu ispravni.';
  end if;

  select p.id, coalesce(p.achievement_approved, false)
    into v_participant_id, v_achievement_approved
  from public.participants as p
  where p.participant_code = upper(trim(p_participant_code))
    and public.participant_has_access(p.id, p_access_token)
    and p.registration_status = 'approved';

  if v_participant_id is null then
    raise exception 'Podaci za pristup nisu ispravni ili prijava nije odobrena.';
  end if;

  select ecs.event_start_date, ecs.event_end_date
    into v_event_start_date, v_event_end_date
  from public.event_control_settings as ecs
  where ecs.id = true;

  if v_event_start_date is null or v_event_end_date is null then
    raise exception 'Postavke događaja nisu dostupne.';
  end if;

  select
    coalesce(sum(a.distance_km), 0)::numeric(12,2),
    count(*)::integer,
    count(distinct nullif(lower(trim(coalesce(a.activity_type, ''))), ''))::integer,
    coalesce(bool_or(a.activity_date = date '2027-01-01'), false)
  into v_km, v_activity_count, v_type_count, v_new_year
  from public.activity_submissions as a
  where a.participant_id = v_participant_id
    and a.review_status = 'approved'
    and a.activity_date between v_event_start_date and v_event_end_date;

  with distinct_days as (
    select distinct a.activity_date
    from public.activity_submissions as a
    where a.participant_id = v_participant_id
      and a.review_status = 'approved'
      and a.activity_date between v_event_start_date and v_event_end_date
  ),
  grouped_days as (
    select
      activity_date,
      activity_date - (row_number() over (order by activity_date))::integer as grp
    from distinct_days
  ),
  streaks as (
    select count(*)::integer as days
    from grouped_days
    group by grp
  )
  select coalesce(max(days), 0)
    into v_streak
  from streaks;

  return query
  select
    b.key,
    b.name,
    b.detail,
    b.symbol,
    b.current_value >= b.required_value,
    least(b.current_value, b.required_value),
    b.required_value,
    b.rarity
  from (values
    ('first_step','Prvi korak','Prva odobrena aktivnost','1×',v_activity_count::numeric,1::numeric,'common'),
    ('four_km','Prva meta','Ostvarena osnovna distanca od 4 km','4 KM',v_km,4::numeric,'common'),
    ('ten_km','Desetka','Ukupno 10 odobrenih kilometara','10 KM',v_km,10::numeric,'common'),
    ('quarter_hundred','Četvrtina stotke','Ukupno 25 odobrenih kilometara','25 KM',v_km,25::numeric,'uncommon'),
    ('fifty_km','Zlatnih 50','Ukupno 50 odobrenih kilometara','50 KM',v_km,50::numeric,'rare'),
    ('hundred_km','Stotka','Ukupno 100 odobrenih kilometara','100 KM',v_km,100::numeric,'epic'),
    ('ultra_250','Ultra 250','Ukupno 250 odobrenih kilometara','250 KM',v_km,250::numeric,'legendary'),
    ('five_activities','Ustrajnost','Pet odobrenih aktivnosti','5×',v_activity_count::numeric,5::numeric,'common'),
    ('ten_activities','Sportski ritam','Deset odobrenih aktivnosti','10×',v_activity_count::numeric,10::numeric,'uncommon'),
    ('three_sports','Svestrani sportista','Tri različite vrste sporta','3 SPORTA',v_type_count::numeric,3::numeric,'rare'),
    ('five_sports','Sportski istraživač','Pet različitih vrsta sporta','5 SPORTOVA',v_type_count::numeric,5::numeric,'epic'),
    ('three_day_streak','Tri dana u pokretu','Aktivnost tokom tri uzastopna dana','3 DANA',v_streak::numeric,3::numeric,'rare'),
    ('week_streak','Sedmica kontinuiteta','Aktivnost tokom sedam uzastopnih dana','7 DANA',v_streak::numeric,7::numeric,'epic'),
    ('fourteen_day_streak','Četrnaest dana kontinuiteta','Aktivnost tokom 14 uzastopnih dana','14 DANA',v_streak::numeric,14::numeric,'legendary'),
    ('new_year','Novogodišnji korak','Odobrena aktivnost 1. januara 2027.','01·01',case when v_new_year then 1::numeric else 0::numeric end,1::numeric,'legendary'),
    ('official_finisher','Službeni finisher','Organizator potvrdio završetak izazova','FIN',case when v_achievement_approved and v_km >= 4 then 1::numeric else 0::numeric end,1::numeric,'rare')
  ) as b(key,name,detail,symbol,current_value,required_value,rarity)
  order by
    case when b.current_value >= b.required_value then 0 else 1 end,
    b.required_value,
    b.key;
end;
$function$;

revoke all on function public.get_participant_badges(text, text) from public;
grant execute on function public.get_participant_badges(text, text) to anon, authenticated;

notify pgrst, 'reload schema';
