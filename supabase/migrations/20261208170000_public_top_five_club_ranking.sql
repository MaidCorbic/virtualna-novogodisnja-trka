-- Public top-five club ranking based on approved registrations and approved activity kilometres.
create or replace function public.get_public_club_leaderboard()
returns table(rank_no bigint, club_name text, participant_count bigint, approved_km numeric)
language sql stable security definer set search_path = ''
as $function$
  with event_window as (
    select ecs.event_start_date, ecs.event_end_date from public.event_control_settings ecs where ecs.id = true
  ), club_totals as (
    select min(nullif(btrim(p.club_name), '')) as club,
      count(distinct p.id)::bigint as members,
      coalesce(sum(a.distance_km), 0)::numeric(12,2) as kilometres
    from public.participants p cross join event_window ew
    left join public.activity_submissions a on a.participant_id = p.id and a.review_status = 'approved'
      and a.activity_date between ew.event_start_date and ew.event_end_date
    where p.registration_status = 'approved' and nullif(btrim(p.club_name), '') is not null
    group by lower(btrim(p.club_name))
  )
  select row_number() over (order by members desc, kilometres desc, club asc)::bigint,
    club, members, kilometres from club_totals
  order by members desc, kilometres desc, club asc limit 5;
$function$;
revoke all on function public.get_public_club_leaderboard() from public;
grant execute on function public.get_public_club_leaderboard() to anon, authenticated;
notify pgrst, 'reload schema';
