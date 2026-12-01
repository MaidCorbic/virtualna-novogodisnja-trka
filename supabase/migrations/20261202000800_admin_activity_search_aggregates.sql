drop function if exists public.admin_activity_summary(text,text,date,date);
create function public.admin_activity_summary(p_status text default 'all',p_type text default 'all',p_from date default null,p_to date default null,p_search text default null)
returns jsonb language plpgsql stable security invoker set search_path=public,pg_temp as $$
declare result jsonb; term text:=nullif(btrim(coalesce(p_search,'')),'');
begin
 if not public.is_event_admin() then raise exception 'Administrator access required'; end if;
 select jsonb_build_object('total',count(*),'km',coalesce(sum(s.distance_km),0),
  'pending',count(*) filter(where s.review_status='pending'),
  'approved',count(*) filter(where s.review_status='approved'))
 into result
 from public.activity_submissions s
 where (p_status='all' or s.review_status=p_status)
 and (p_type='all' or s.activity_type=p_type)
 and (p_from is null or s.activity_date>=p_from)
 and (p_to is null or s.activity_date<=p_to)
 and (term is null or s.participant_note ilike '%'||term||'%' or s.activity_type ilike '%'||term||'%'
  or exists(select 1 from public.participants p where p.id=s.participant_id and (p.full_name ilike '%'||term||'%' or p.participant_code ilike '%'||term||'%')));
 return result;
end $$;
revoke all on function public.admin_activity_summary(text,text,date,date,text) from public,anon;
grant execute on function public.admin_activity_summary(text,text,date,date,text) to authenticated;

create or replace function public.admin_participant_activity_stats(p_participant_ids uuid[])
returns table(participant_id uuid,activity_count bigint,approved_km numeric)
language plpgsql stable security invoker set search_path=public,pg_temp as $$
begin
 if not public.is_event_admin() then raise exception 'Administrator access required'; end if;
 return query select p.id,count(a.id),
  coalesce(sum(a.distance_km) filter(where a.review_status='approved' and p.registration_status='approved'),0)
 from public.participants p left join public.activity_submissions a on a.participant_id=p.id
 where p.id=any(coalesce(p_participant_ids,'{}'::uuid[])) group by p.id;
end $$;
revoke all on function public.admin_participant_activity_stats(uuid[]) from public,anon;
grant execute on function public.admin_participant_activity_stats(uuid[]) to authenticated;