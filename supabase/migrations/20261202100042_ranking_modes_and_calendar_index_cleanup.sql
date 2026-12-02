-- Correct the public challenge-calendar index and support both public ranking modes.
drop index if exists public.event_daily_challenges_published_calendar_idx;
drop function if exists public.get_public_rankings();
create function public.get_public_rankings(p_sort_by text default 'km')
returns table(rank_no bigint, display_name text, total_km numeric, activity_count bigint)
language sql stable security definer set search_path = ''
as $function$
 with totals as (
  select p.id,
   case when p.public_name_consent then p.full_name else 'Učesnik ' || right(p.participant_code,4) end label,
   coalesce(sum(a.distance_km),0)::numeric(12,2) km,count(a.id)::bigint activity_total
  from public.participants p join public.activity_submissions a on a.participant_id=p.id
  where p.registration_status='approved' and a.review_status='approved'
  group by p.id,p.full_name,p.public_name_consent,p.participant_code
  having coalesce(sum(a.distance_km),0)>0
 )
 select dense_rank() over(
   order by case when lower(coalesce(p_sort_by,'km'))='activities' then activity_total else km end desc,
            case when lower(coalesce(p_sort_by,'km'))='activities' then km else activity_total end desc
  )::bigint,
  label,km,activity_total
 from totals
 order by case when lower(coalesce(p_sort_by,'km'))='activities' then activity_total else km end desc,
          case when lower(coalesce(p_sort_by,'km'))='activities' then km else activity_total end desc,label
 limit 100;
$function$;
revoke all on function public.get_public_rankings(text) from public;
grant execute on function public.get_public_rankings(text) to anon,authenticated;
