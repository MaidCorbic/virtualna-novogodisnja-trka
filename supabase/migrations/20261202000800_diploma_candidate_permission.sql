
create or replace function public.admin_diploma_candidates()
returns table(id uuid,participant_code text,full_name text,achievement_approved boolean,approved_km numeric,certificate_number text,certificate_revoked_at timestamptz)
language plpgsql stable security definer set search_path=public,pg_temp
as $$
begin
 if not public.has_event_admin_permission('diplomas.manage') then raise exception 'Nemaš ovlaštenje za pregled kandidata za diplome.' using errcode='42501'; end if;
 return query
 with approved_distance as (
   select a.participant_id,round(sum(a.distance_km),2) km
   from public.activity_submissions a
   where a.review_status='approved' and a.activity_date between date '2026-12-15' and date '2027-01-03'
   group by a.participant_id
 )
 select p.id,p.participant_code,p.full_name,p.achievement_approved,d.km,c.certificate_number,c.revoked_at
 from public.participants p join approved_distance d on d.participant_id=p.id
 left join public.participant_certificates c on c.participant_id=p.id
 where p.registration_status='approved' and d.km>=4
 order by p.full_name;
end;
$$;
revoke all on function public.admin_diploma_candidates() from public,anon;
grant execute on function public.admin_diploma_candidates() to authenticated;
notify pgrst,'reload schema';
