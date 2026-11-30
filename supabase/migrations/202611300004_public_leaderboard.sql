-- Public leaderboard exposes only participant code, country and approved kilometres.
-- It deliberately excludes names, email addresses, city, proof files and participant notes.
create index if not exists activity_submissions_approved_participant_idx
  on public.activity_submissions (participant_id)
  where review_status = 'approved';

create or replace function public.get_public_leaderboard()
returns table (
  participant_code text,
  country text,
  total_km numeric
)
language sql
stable
security definer
set search_path = ''
as $function$
  select
    p.participant_code,
    coalesce(nullif(trim(p.country), ''), '—') as country,
    sum(a.distance_km)::numeric(10,2) as total_km
  from public.participants as p
  join public.activity_submissions as a on a.participant_id = p.id
  where p.registration_status = 'approved'
    and a.review_status = 'approved'
  group by p.id, p.participant_code, p.country
  having sum(a.distance_km) > 0
  order by sum(a.distance_km) desc, p.participant_code asc;
$function$;

revoke all on function public.get_public_leaderboard() from public;
revoke all on function public.get_public_leaderboard() from anon;
revoke all on function public.get_public_leaderboard() from authenticated;
grant execute on function public.get_public_leaderboard() to anon, authenticated;
