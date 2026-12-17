create index if not exists participants_created_at_desc_idx on public.participants (created_at desc);
create index if not exists participants_registration_created_idx on public.participants (registration_status, created_at desc);
create index if not exists activity_submissions_created_at_desc_idx on public.activity_submissions (created_at desc);
create index if not exists activity_submissions_status_created_idx on public.activity_submissions (review_status, created_at desc);
create index if not exists activity_submissions_participant_review_idx on public.activity_submissions (participant_id, review_status);
create index if not exists activity_submissions_duplicate_check_idx on public.activity_submissions (participant_id, activity_date, activity_type, distance_km);
create index if not exists contact_messages_created_at_desc_idx on public.contact_messages (created_at desc);
create index if not exists contact_messages_status_created_idx on public.contact_messages (status, created_at desc);

create or replace function public.admin_dashboard_summary()
returns jsonb
language plpgsql
stable
security invoker
set search_path = public, pg_temp
as $$
declare result jsonb;
begin
 if not public.is_event_admin() then raise exception 'Administrator access required'; end if;
 select jsonb_build_object(
  'participants_total',(select count(*) from public.participants),
  'participants_pending',(select count(*) from public.participants where registration_status='pending'),
  'participants_approved',(select count(*) from public.participants where registration_status='approved'),
  'activities_total',(select count(*) from public.activity_submissions),
  'activities_pending',(select count(*) from public.activity_submissions where review_status='pending'),
  'activities_approved',(select count(*) from public.activity_submissions where review_status='approved'),
  'approved_km',(select coalesce(sum(a.distance_km),0) from public.activity_submissions a join public.participants p on p.id=a.participant_id where a.review_status='approved' and p.registration_status='approved'),
  'finishers',(select count(*) from (select a.participant_id from public.activity_submissions a join public.participants p on p.id=a.participant_id where p.registration_status='approved' and a.review_status='approved' group by a.participant_id having sum(a.distance_km)>=4) f),
  'contact_total',(select count(*) from public.contact_messages),
  'contact_new',(select count(*) from public.contact_messages where coalesce(status,'new')='new'),
  'problem_reports',(select count(*) from public.contact_messages where category='problem'),
  'clubs_total',(select count(distinct lower(trim(club_name))) from public.participants where registration_status='approved' and nullif(trim(club_name),'') is not null),
  'club_members',(select count(*) from public.participants where registration_status='approved' and nullif(trim(club_name),'') is not null),
  'registration_daily',(select coalesce(jsonb_agg(jsonb_build_object('day',d.day,'count',d.count) order by d.day),'[]'::jsonb) from (select (created_at at time zone 'Europe/Sarajevo')::date as day,count(*) as count from public.participants where created_at >= now()-interval '14 days' group by 1) d),
  'activity_by_type',(select coalesce(jsonb_agg(jsonb_build_object('type',a.activity_type,'km',a.km) order by a.km desc),'[]'::jsonb) from (select s.activity_type,sum(s.distance_km) as km from public.activity_submissions s join public.participants p on p.id=s.participant_id where s.review_status='approved' and p.registration_status='approved' group by s.activity_type) a)
 ) into result;
 return result;
end $$;

create or replace function public.admin_participant_activity_stats(p_participant_ids uuid[])
returns table(participant_id uuid, activity_count bigint, approved_km numeric)
language plpgsql
stable
security invoker
set search_path = public, pg_temp
as $$
begin
 if not public.is_event_admin() then raise exception 'Administrator access required'; end if;
 return query
 select p.id,count(a.id),coalesce(sum(a.distance_km) filter (where a.review_status='approved'),0)
 from public.participants p left join public.activity_submissions a on a.participant_id=p.id
 where p.id=any(coalesce(p_participant_ids,'{}'::uuid[]))
 group by p.id;
end $$;

create or replace function public.admin_activity_summary(p_status text default 'all',p_type text default 'all',p_from date default null,p_to date default null)
returns jsonb
language plpgsql
stable
security invoker
set search_path = public, pg_temp
as $$
declare result jsonb;
begin
 if not public.is_event_admin() then raise exception 'Administrator access required'; end if;
 select jsonb_build_object(
  'total',count(*),
  'km',coalesce(sum(distance_km),0),
  'pending',count(*) filter(where review_status='pending'),
  'approved',count(*) filter(where review_status='approved')
 ) into result
 from public.activity_submissions
 where (p_status='all' or review_status=p_status)
 and (p_type='all' or activity_type=p_type)
 and (p_from is null or activity_date>=p_from)
 and (p_to is null or activity_date<=p_to);
 return result;
end $$;

revoke all on function public.admin_dashboard_summary() from public,anon;
revoke all on function public.admin_participant_activity_stats(uuid[]) from public,anon;
revoke all on function public.admin_activity_summary(text,text,date,date) from public,anon;
grant execute on function public.admin_dashboard_summary() to authenticated;
grant execute on function public.admin_participant_activity_stats(uuid[]) to authenticated;
grant execute on function public.admin_activity_summary(text,text,date,date) to authenticated;