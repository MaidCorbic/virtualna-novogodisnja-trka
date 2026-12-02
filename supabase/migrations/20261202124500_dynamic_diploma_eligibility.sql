-- Keep diploma eligibility aligned with the central event controls.
create or replace function public.admin_diploma_candidates()
returns table(id uuid,participant_code text,full_name text,achievement_approved boolean,approved_km numeric,certificate_number text,certificate_revoked_at timestamptz)
language plpgsql stable security definer set search_path=public,pg_temp
as $$
declare s public.event_control_settings%rowtype;
begin
 if not public.has_event_admin_permission('diplomas.manage') then raise exception 'Nemaš ovlaštenje za pregled kandidata za diplome.' using errcode='42501'; end if;
 select * into s from public.event_control_settings where id=true;
 if not found then raise exception 'Postavke događaja nisu dostupne.'; end if;
 return query
 with approved_distance as (
  select a.participant_id,round(sum(a.distance_km),2) km
  from public.activity_submissions a
  where a.review_status='approved' and a.activity_date between s.event_start_date and s.event_end_date
  group by a.participant_id
 )
 select p.id,p.participant_code,p.full_name,p.achievement_approved,d.km,c.certificate_number,c.revoked_at
 from public.participants p join approved_distance d on d.participant_id=p.id
 left join public.participant_certificates c on c.participant_id=p.id
 where p.registration_status='approved' and d.km>=s.min_distance_km
 order by p.full_name;
end;
$$;

create or replace function public.admin_issue_certificate(p_participant_id uuid)
returns jsonb language plpgsql security definer set search_path=public,pg_temp
as $$
declare v_person public.participants%rowtype; v_km numeric(10,2); v_cert public.participant_certificates%rowtype; s public.event_control_settings%rowtype;
begin
 if not public.has_event_admin_permission('diplomas.manage') then raise exception 'Nemaš ovlaštenje za izdavanje diploma.' using errcode='42501'; end if;
 select * into s from public.event_control_settings where id=true;
 if not found then raise exception 'Postavke događaja nisu dostupne.'; end if;
 select * into v_person from public.participants where id=p_participant_id for update;
 if not found or v_person.registration_status<>'approved' then raise exception 'Prijava učesnika nije odobrena.'; end if;
 select coalesce(round(sum(distance_km),2),0) into v_km from public.activity_submissions
 where participant_id=p_participant_id and review_status='approved'
 and activity_date between s.event_start_date and s.event_end_date;
 if v_km<s.min_distance_km then raise exception 'Diploma se može izdati nakon najmanje % odobrenih kilometara u periodu događaja. Trenutno: % km.',s.min_distance_km,v_km; end if;
 insert into public.participant_certificates(participant_id,issued_by,approved_km)
 values(p_participant_id,auth.uid(),v_km)
 on conflict(participant_id) do nothing returning * into v_cert;
 if not found then
  select * into v_cert from public.participant_certificates where participant_id=p_participant_id for update;
  if v_cert.revoked_at is not null then raise exception 'Postojeća diploma je povučena. Provjeri evidenciju prije ponovnog izdavanja.'; end if;
 end if;
 if v_cert.certificate_number is null then
  update public.participant_certificates set certificate_number='VNT27-'||lpad(v_cert.id::text,6,'0')
  where id=v_cert.id returning * into v_cert;
 end if;
 update public.participants set achievement_approved=true,achievement_approved_at=v_cert.issued_at,achievement_approved_by=v_cert.issued_by where id=p_participant_id;
 return jsonb_build_object('certificate_number',v_cert.certificate_number,'issued_at',v_cert.issued_at,'approved_km',v_cert.approved_km,'participant_name',v_person.full_name,'participant_code',v_person.participant_code,'revoked_at',v_cert.revoked_at);
end;
$$;

create or replace function public.reset_achievement_if_below_target()
returns trigger language plpgsql set search_path=public,pg_temp
as $$
declare v_participant_id uuid:=coalesce(new.participant_id,old.participant_id); v_total numeric(10,2); s public.event_control_settings%rowtype;
begin
 select * into s from public.event_control_settings where id=true;
 if not found then return coalesce(new,old); end if;
 select coalesce(sum(distance_km),0) into v_total from public.activity_submissions
 where participant_id=v_participant_id and review_status='approved'
 and activity_date between s.event_start_date and s.event_end_date;
 if v_total<s.min_distance_km then
  update public.participants set achievement_approved=false,achievement_approved_at=null,achievement_approved_by=null
  where id=v_participant_id and achievement_approved=true;
 end if;
 return coalesce(new,old);
end;
$$;
