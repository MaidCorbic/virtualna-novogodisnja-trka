-- Public-facing community views. All functions return aggregates or consent-safe labels only.
create or replace function public.get_public_rankings()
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
 select dense_rank() over(order by km desc,activity_total desc)::bigint,label,km,activity_total
 from totals order by km desc,activity_total desc,label limit 100;
$function$;
create or replace function public.get_public_country_map()
returns table(country text,participant_count bigint,approved_km numeric)
language sql stable security definer set search_path = ''
as $function$
 select nullif(btrim(p.country),''),count(distinct p.id)::bigint,
  coalesce(sum(a.distance_km),0)::numeric(12,2)
 from public.participants p
 left join public.activity_submissions a on a.participant_id=p.id and a.review_status='approved'
 where p.registration_status='approved' and nullif(btrim(p.country),'') is not null
 group by nullif(btrim(p.country),'')
 order by count(distinct p.id) desc,nullif(btrim(p.country),'');
$function$;
create or replace function public.get_public_finisher_wall()
returns table(display_name text,approved_km numeric,issued_at timestamptz)
language sql stable security definer set search_path = ''
as $function$
 select case when p.public_name_consent then p.full_name else 'Učesnik ' || right(p.participant_code,4) end,
  c.approved_km,c.issued_at
 from public.participant_certificates c join public.participants p on p.id=c.participant_id
 where c.revoked_at is null and p.registration_status='approved'
  and p.achievement_approved=true and c.approved_km>=4
 order by c.issued_at desc limit 60;
$function$;
create or replace function public.get_public_event_report()
returns jsonb language sql stable security definer set search_path = ''
as $function$
 with people as (select p.id,p.country from public.participants p where p.registration_status='approved'),
 acts as (select a.id,a.participant_id,a.activity_type,a.activity_date,a.distance_km from public.activity_submissions a
  join people p on p.id=a.participant_id where a.review_status='approved'
  and a.activity_date between date '2026-12-15' and date '2027-01-15'),
 totals as (
  select (select count(*) from people) participants,
   (select count(distinct country) from people where nullif(btrim(country),'') is not null) countries,
   (select count(*) from acts) activities,(select count(distinct participant_id) from acts) active_participants,
   (select coalesce(sum(distance_km),0)::numeric(12,2) from acts) approved_km,
   (select count(*) from public.participant_certificates c join people p on p.id=c.participant_id where c.revoked_at is null) finishers
 ),
 types as (select coalesce(jsonb_agg(jsonb_build_object('activity_type',activity_type,'activities',activities,'kilometres',kilometres) order by kilometres desc),'[]'::jsonb) items
  from (select activity_type,count(*) activities,sum(distance_km)::numeric(12,2) kilometres from acts group by activity_type)x),
 days as (select coalesce(jsonb_agg(jsonb_build_object('date',activity_date,'activities',activities,'kilometres',kilometres) order by activity_date),'[]'::jsonb) items
  from (select activity_date,count(*) activities,sum(distance_km)::numeric(12,2) kilometres from acts group by activity_date)x)
 select jsonb_build_object('event','Prva Virtualna novogodišnja trka u Tuzli','period_start','2026-12-15','period_end','2027-01-15',
  'participants',t.participants,'countries',t.countries,'activities',t.activities,'active_participants',t.active_participants,
  'approved_km',t.approved_km,'finishers',t.finishers,'by_activity',ty.items,'by_day',dy.items,'generated_at',now())
 from totals t cross join types ty cross join days dy;
$function$;
revoke all on function public.get_public_rankings() from public;
revoke all on function public.get_public_country_map() from public;
revoke all on function public.get_public_finisher_wall() from public;
revoke all on function public.get_public_event_report() from public;
grant execute on function public.get_public_rankings() to anon,authenticated;
grant execute on function public.get_public_country_map() to anon,authenticated;
grant execute on function public.get_public_finisher_wall() to anon,authenticated;
grant execute on function public.get_public_event_report() to anon,authenticated;
drop policy if exists "Public can read published daily challenges" on public.event_daily_challenges;
create policy "Public can read published event challenges" on public.event_daily_challenges
 for select to anon,authenticated using(is_published=true and challenge_date between date '2026-12-15' and date '2027-01-15');

create index if not exists event_daily_challenges_published_calendar_idx on public.event_daily_challenges(challenge_date) where is_published=true;
