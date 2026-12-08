-- Provide a privacy-safe, stable participant key for deterministic leaderboard colours.
-- The key is a one-way MD5 digest of the participant code; the code itself is never exposed.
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
  with totals as (
    select
      p.id,
      md5(p.participant_code) as stable_colour_key,
      case
        when p.public_name_consent then p.full_name
        else 'Učesnik ' || right(p.participant_code, 4)
      end as label,
      coalesce(sum(a.distance_km), 0)::numeric(12,2) as km,
      count(a.id)::bigint as activity_total
    from public.participants as p
    join public.activity_submissions as a on a.participant_id = p.id
    where p.registration_status = 'approved'
      and a.review_status = 'approved'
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
    activity_total,
    stable_colour_key
  from totals
  order by
    case when lower(coalesce(p_sort_by, 'km')) = 'activities' then activity_total else km end desc,
    case when lower(coalesce(p_sort_by, 'km')) = 'activities' then km else activity_total end desc,
    label
  limit 100;
$function$;

revoke all on function public.get_public_rankings(text) from public;
grant execute on function public.get_public_rankings(text) to anon, authenticated;
