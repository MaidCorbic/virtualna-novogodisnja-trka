drop function if exists public.admin_activity_summary(text,text,date,date,text);
create function public.admin_activity_summary(
 p_status text default 'all',p_type text default 'all',p_from date default null,p_to date default null,p_search text default null,p_assigned text default 'all'
) returns jsonb language plpgsql stable set search_path=public,pg_temp as $function$
declare result jsonb;term text:=nullif(btrim(coalesce(p_search,'')),'');
begin
 if not public.is_event_admin() then raise exception 'Administrator access required'; end if;
 if coalesce(p_assigned,'all') not in ('all','mine','unassigned','assigned') then raise exception 'Neispravan filter zaduženja.'; end if;
 select jsonb_build_object('total',count(*),'km',coalesce(sum(s.distance_km),0),'pending',count(*) filter(where s.review_status='pending'),'approved',count(*) filter(where s.review_status='approved'))
 into result from public.activity_submissions s
 where (p_status='all' or s.review_status=p_status) and (p_type='all' or s.activity_type=p_type)
 and (p_from is null or s.activity_date>=p_from) and (p_to is null or s.activity_date<=p_to)
 and (coalesce(p_assigned,'all')='all' or (p_assigned='mine' and s.assigned_to=(select auth.uid()))
  or (p_assigned='unassigned' and s.assigned_to is null) or (p_assigned='assigned' and s.assigned_to is not null))
 and (term is null or s.participant_note ilike '%'||term||'%' or s.activity_type ilike '%'||term||'%'
  or (case s.activity_type when 'running' then 'Trčanje' when 'walking' then 'Hodanje' when 'hiking' then 'Planinarenje' when 'cycling' then 'Biciklizam' when 'swimming' then 'Plivanje' when 'ferata' then 'Ferata' when 'other' then 'Druga aktivnost' else s.activity_type end) ilike '%'||term||'%'
  or exists(select 1 from public.participants p where p.id=s.participant_id and (p.full_name ilike '%'||term||'%' or p.participant_code ilike '%'||term||'%')));
 return result;
end;$function$;
revoke all on function public.admin_activity_summary(text,text,date,date,text,text) from public,anon;
grant execute on function public.admin_activity_summary(text,text,date,date,text,text) to authenticated;
