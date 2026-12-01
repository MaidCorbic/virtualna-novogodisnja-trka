
create or replace function public.admin_participant_activity_stats(p_participant_ids uuid[])
returns table(participant_id uuid,activity_count bigint,approved_km numeric)
language plpgsql stable security definer set search_path=public,pg_temp
as $$
begin
 if not public.has_event_admin_permission('participants.read') then raise exception 'Nemaš ovlaštenje za pregled učesnika.' using errcode='42501'; end if;
 return query
 select p.id,count(a.id) filter(where a.id is not null),
   coalesce(sum(a.distance_km) filter(where a.review_status='approved'
     and a.activity_date between date '2026-12-15' and date '2027-01-03'),0)
 from public.participants p left join public.activity_submissions a on a.participant_id=p.id
 where p.id=any(coalesce(p_participant_ids,'{}'::uuid[])) group by p.id;
end;
$$;
revoke all on function public.admin_participant_activity_stats(uuid[]) from public,anon;
grant execute on function public.admin_participant_activity_stats(uuid[]) to authenticated;

create or replace function public.admin_list_assignable_users()
returns table(user_id uuid,email text)
language sql stable security definer set search_path=public,pg_temp
as $$
 select u.id,u.email from auth.users u
 where public.is_event_admin() and (
  exists(select 1 from public.event_admins ea where ea.user_id=u.id)
  or exists(select 1 from public.event_admin_roles r where r.user_id=u.id)
 )
 order by u.email;
$$;
revoke all on function public.admin_list_assignable_users() from public,anon;
grant execute on function public.admin_list_assignable_users() to authenticated;

-- Registration administrators also own diploma issuance and club corrections.
create or replace function public.has_event_admin_permission(p_permission text)
returns boolean language sql stable security definer
set search_path = public, pg_temp
as $$
 select public.is_event_super_admin()
 or (
   exists (
     select 1 from public.event_admin_roles r
     where r.user_id=(select auth.uid())
       and (not exists(select 1 from auth.mfa_factors f where f.user_id=(select auth.uid()) and f.status='verified')
            or coalesce((select auth.jwt())->>'aal','aal1')='aal2')
       and (
         (r.role_key='registration_admin' and p_permission in ('participants.read','registrations.manage','diplomas.manage','clubs.manage','analytics.read','audit.read'))
         or (r.role_key='activity_moderator' and p_permission in ('participants.read','activities.read','activities.review','analytics.read','audit.read'))
         or (r.role_key='support' and p_permission in ('support.read','support.manage','participants.read','analytics.read'))
         or (r.role_key='auditor' and p_permission in ('participants.read','activities.read','support.read','analytics.read','audit.read','system.read'))
         or (r.role_key='read_only' and p_permission in ('participants.read','activities.read','support.read','analytics.read','audit.read','system.read'))
       )
   )
 );
$$;
grant execute on function public.has_event_admin_permission(text) to authenticated;
notify pgrst,'reload schema';
