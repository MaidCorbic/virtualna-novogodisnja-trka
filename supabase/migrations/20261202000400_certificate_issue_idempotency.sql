
-- Make certificate issuance race-safe and keep admin RPCs behind authenticated grants.
create or replace function public.admin_issue_certificate(p_participant_id uuid)
returns jsonb language plpgsql security definer set search_path=public,pg_temp
as $$
declare v_person public.participants%rowtype; v_km numeric(10,2); v_cert public.participant_certificates%rowtype;
begin
 if not public.has_event_admin_permission('diplomas.manage') then raise exception 'Nemaš ovlaštenje za izdavanje diploma.' using errcode='42501'; end if;
 select * into v_person from public.participants where id=p_participant_id for update;
 if not found or v_person.registration_status<>'approved' then raise exception 'Prijava učesnika nije odobrena.'; end if;
 select coalesce(round(sum(distance_km),2),0) into v_km from public.activity_submissions
 where participant_id=p_participant_id and review_status='approved'
 and activity_date between date '2026-12-15' and date '2027-01-03';
 if v_km<4 then raise exception 'Diploma se može izdati tek nakon najmanje 4 odobrena kilometra u periodu događaja. Trenutno: % km.',v_km; end if;
 insert into public.participant_certificates(participant_id,issued_by,approved_km)
 values(p_participant_id,auth.uid(),v_km)
 on conflict(participant_id) do nothing
 returning * into v_cert;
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
revoke all on function public.admin_issue_certificate(uuid) from public,anon;
grant execute on function public.admin_issue_certificate(uuid) to authenticated;
notify pgrst,'reload schema';
