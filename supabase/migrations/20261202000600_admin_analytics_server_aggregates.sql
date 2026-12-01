
-- Server-side club rollups and diploma candidate aggregation; removes per-participant RPC loops.
create or replace function public.admin_club_stats()
returns jsonb language plpgsql stable security definer set search_path=public,pg_temp
as $$
declare result jsonb;
begin
 if not public.has_event_admin_permission('analytics.read') then raise exception 'Nemaš ovlaštenje za analitiku klubova.' using errcode='42501'; end if;
 with club_people as (
   select p.id,p.club_name,p.country,lower(trim(p.club_name)) club_key
   from public.participants p
   where p.registration_status='approved' and nullif(trim(p.club_name),'') is not null
 ), person_km as (
   select a.participant_id,sum(a.distance_km) km
   from public.activity_submissions a
   where a.review_status='approved' and a.activity_date between date '2026-12-15' and date '2027-01-03'
   group by a.participant_id
 ), grouped as (
   select cp.club_key,min(trim(cp.club_name)) name,count(*) members,
      round(coalesce(sum(pk.km),0),2) km,
      coalesce(array_agg(distinct cp.country) filter(where cp.country is not null and trim(cp.country)<>''),'{}'::text[]) countries
   from club_people cp left join person_km pk on pk.participant_id=cp.id
   group by cp.club_key
 )
 select coalesce(jsonb_agg(jsonb_build_object('name',g.name,'members',g.members,'km',g.km,'countries',array_to_string(g.countries,', '))
   order by g.members desc,g.name),'[]'::jsonb) into result from grouped g;
 return result;
end;
$$;

create or replace function public.admin_diploma_candidates()
returns table(id uuid,participant_code text,full_name text,achievement_approved boolean,approved_km numeric,certificate_number text,certificate_revoked_at timestamptz)
language plpgsql stable security definer set search_path=public,pg_temp
as $$
begin
 if not public.has_event_admin_permission('participants.read') then raise exception 'Nemaš ovlaštenje za pregled učesnika.' using errcode='42501'; end if;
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
revoke all on function public.admin_club_stats(),public.admin_diploma_candidates() from public,anon;
grant execute on function public.admin_club_stats(),public.admin_diploma_candidates() to authenticated;
notify pgrst,'reload schema';
