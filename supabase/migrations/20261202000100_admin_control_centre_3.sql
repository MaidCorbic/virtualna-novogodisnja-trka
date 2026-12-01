
-- Admin Control Center 3.0: role permissions, certificate ledger, support workflow and reporting.
-- Additive migration; preserves existing event_admins as super administrators.

create table if not exists public.event_admin_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role_key text not null check (role_key in ('registration_admin','activity_moderator','support','auditor','read_only')),
  assigned_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.event_admin_roles enable row level security;
revoke all on public.event_admin_roles from anon, authenticated;

create or replace function public.is_event_super_admin()
returns boolean language sql stable security definer
set search_path = public, pg_temp
as $$
 select exists(select 1 from public.event_admins ea where ea.user_id=(select auth.uid()))
 and (not exists(select 1 from auth.mfa_factors f where f.user_id=(select auth.uid()) and f.status='verified')
      or coalesce((select auth.jwt())->>'aal','aal1')='aal2');
$$;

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
         (r.role_key='registration_admin' and p_permission in ('participants.read','registrations.manage','clubs.manage','analytics.read','audit.read'))
         or (r.role_key='activity_moderator' and p_permission in ('participants.read','activities.read','activities.review','analytics.read','audit.read'))
         or (r.role_key='support' and p_permission in ('support.read','support.manage','participants.read','analytics.read'))
         or (r.role_key='auditor' and p_permission in ('participants.read','activities.read','support.read','analytics.read','audit.read','system.read'))
         or (r.role_key='read_only' and p_permission in ('participants.read','activities.read','support.read','analytics.read','audit.read','system.read'))
       )
   )
 );
$$;

create or replace function public.is_event_admin()
returns boolean language sql stable security definer
set search_path = public, pg_temp
as $$
 select public.is_event_super_admin()
 or (
   exists(select 1 from public.event_admin_roles r where r.user_id=(select auth.uid()))
   and (not exists(select 1 from auth.mfa_factors f where f.user_id=(select auth.uid()) and f.status='verified')
        or coalesce((select auth.jwt())->>'aal','aal1')='aal2')
 );
$$;

grant execute on function public.is_event_admin() to authenticated;
grant execute on function public.has_event_admin_permission(text) to authenticated;

drop policy if exists "Event admins can manage admin roles" on public.event_admin_roles;
create policy "Super admins can read roles" on public.event_admin_roles for select to authenticated
using (public.is_event_super_admin());
create policy "Super admins can insert roles" on public.event_admin_roles for insert to authenticated
with check (public.is_event_super_admin() and assigned_by=(select auth.uid()));
create policy "Super admins can update roles" on public.event_admin_roles for update to authenticated
using (public.is_event_super_admin()) with check (public.is_event_super_admin());
create policy "Super admins can delete roles" on public.event_admin_roles for delete to authenticated
using (public.is_event_super_admin());

create or replace function public.admin_set_user_role(p_email text,p_role_key text)
returns void language plpgsql security definer
set search_path = public, pg_temp
as $$
declare v_user uuid;
begin
 if not public.is_event_super_admin() then raise exception 'Samo glavni administrator može dodjeljivati uloge.' using errcode='42501'; end if;
 if p_role_key not in ('registration_admin','activity_moderator','support','auditor','read_only') then raise exception 'Nepoznata uloga.'; end if;
 select id into v_user from auth.users where lower(email)=lower(trim(p_email)) limit 1;
 if v_user is null then raise exception 'Korisnik s navedenom e-mail adresom nije pronađen.'; end if;
 if exists(select 1 from public.event_admins where user_id=v_user) then raise exception 'Glavnom administratoru nije moguće promijeniti ulogu.'; end if;
 insert into public.event_admin_roles(user_id,role_key,assigned_by) values(v_user,p_role_key,auth.uid())
 on conflict(user_id) do update set role_key=excluded.role_key,assigned_by=excluded.assigned_by,updated_at=now();
end;
$$;

create or replace function public.admin_remove_user_role(p_email text)
returns void language plpgsql security definer
set search_path = public, pg_temp
as $$
declare v_user uuid;
begin
 if not public.is_event_super_admin() then raise exception 'Samo glavni administrator može ukloniti ulogu.' using errcode='42501'; end if;
 select id into v_user from auth.users where lower(email)=lower(trim(p_email)) limit 1;
 if v_user is null then raise exception 'Korisnik nije pronađen.'; end if;
 delete from public.event_admin_roles where user_id=v_user;
end;
$$;

create or replace function public.admin_list_user_roles()
returns table(user_id uuid,email text,role_key text,assigned_at timestamptz)
language sql stable security definer set search_path=public,pg_temp
as $$
 select r.user_id,u.email,r.role_key,r.created_at
 from public.event_admin_roles r join auth.users u on u.id=r.user_id
 where public.is_event_super_admin()
 order by r.created_at desc;
$$;
revoke all on function public.admin_set_user_role(text,text) from public,anon;
revoke all on function public.admin_remove_user_role(text) from public,anon;
revoke all on function public.admin_list_user_roles() from public,anon;
grant execute on function public.admin_set_user_role(text,text),public.admin_remove_user_role(text),public.admin_list_user_roles() to authenticated;

-- Enforce column-specific permissions even though participant data shares one table.
create or replace function public.guard_participant_admin_updates()
returns trigger language plpgsql security definer set search_path=public,pg_temp
as $$
begin
 if new.registration_status is distinct from old.registration_status
    and not public.has_event_admin_permission('registrations.manage') then
   raise exception 'Nemaš ovlaštenje za upravljanje registracijama.' using errcode='42501';
 end if;
 if new.achievement_approved is distinct from old.achievement_approved
    or new.achievement_approved_at is distinct from old.achievement_approved_at
    or new.achievement_approved_by is distinct from old.achievement_approved_by then
   if not public.has_event_admin_permission('diplomas.manage') then
     raise exception 'Nemaš ovlaštenje za upravljanje diplomama.' using errcode='42501';
   end if;
 end if;
 if new.club_name is distinct from old.club_name
    and not public.has_event_admin_permission('clubs.manage') then
   raise exception 'Nemaš ovlaštenje za uređivanje klubova.' using errcode='42501';
 end if;
 return new;
end;
$$;
drop trigger if exists guard_participant_admin_updates on public.participants;
create trigger guard_participant_admin_updates before update on public.participants
for each row execute function public.guard_participant_admin_updates();

drop policy if exists "Admins can update participants" on public.participants;
create policy "Event admins can update participants" on public.participants for update to authenticated
using (public.is_event_admin()) with check (public.is_event_admin());

drop policy if exists "Admins can update activity submissions" on public.activity_submissions;
create policy "Authorized admins can update activity submissions" on public.activity_submissions for update to authenticated
using (public.has_event_admin_permission('activities.review'))
with check (public.has_event_admin_permission('activities.review'));

alter table public.contact_messages
 add column if not exists priority text not null default 'normal' check (priority in ('low','normal','high','urgent')),
 add column if not exists assigned_to uuid references auth.users(id) on delete set null,
 add column if not exists internal_note text;

drop policy if exists "Event admins can update contact messages" on public.contact_messages;
create policy "Support admins can update contact messages" on public.contact_messages for update to authenticated
using (public.has_event_admin_permission('support.manage'))
with check (public.has_event_admin_permission('support.manage'));

create table if not exists public.participant_certificates (
 id bigint generated by default as identity primary key,
 participant_id uuid not null unique references public.participants(id) on delete restrict,
 certificate_number text unique,
 issued_at timestamptz not null default now(),
 issued_by uuid not null references auth.users(id),
 approved_km numeric(10,2) not null check (approved_km >= 4),
 revoked_at timestamptz,
 revoked_by uuid references auth.users(id),
 created_at timestamptz not null default now()
);
alter table public.participant_certificates enable row level security;
revoke all on public.participant_certificates from anon,authenticated;
grant select on public.participant_certificates to authenticated;
create policy "Diploma admins read certificate ledger" on public.participant_certificates
for select to authenticated using (public.has_event_admin_permission('diplomas.manage'));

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
 select * into v_cert from public.participant_certificates where participant_id=p_participant_id;
 if found then
   if v_cert.revoked_at is not null then raise exception 'Postojeća diploma je povučena. Prvo provjeri evidenciju prije ponovnog izdavanja.'; end if;
 else
   insert into public.participant_certificates(participant_id,issued_by,approved_km)
   values(p_participant_id,auth.uid(),v_km) returning * into v_cert;
   update public.participant_certificates set certificate_number='VNT27-'||lpad(v_cert.id::text,6,'0') where id=v_cert.id returning * into v_cert;
 end if;
 update public.participants set achievement_approved=true,achievement_approved_at=v_cert.issued_at,achievement_approved_by=v_cert.issued_by where id=p_participant_id;
 return jsonb_build_object('certificate_number',v_cert.certificate_number,'issued_at',v_cert.issued_at,'approved_km',v_cert.approved_km,'participant_name',v_person.full_name,'participant_code',v_person.participant_code,'revoked_at',v_cert.revoked_at);
end;
$$;

create or replace function public.admin_revoke_certificate(p_participant_id uuid)
returns void language plpgsql security definer set search_path=public,pg_temp
as $$
begin
 if not public.has_event_admin_permission('diplomas.manage') then raise exception 'Nemaš ovlaštenje za povlačenje diploma.' using errcode='42501'; end if;
 update public.participant_certificates set revoked_at=now(),revoked_by=auth.uid()
 where participant_id=p_participant_id and revoked_at is null;
 update public.participants set achievement_approved=false,achievement_approved_at=null,achievement_approved_by=null
 where id=p_participant_id;
end;
$$;
revoke all on function public.admin_issue_certificate(uuid),public.admin_revoke_certificate(uuid) from public,anon;
grant execute on function public.admin_issue_certificate(uuid),public.admin_revoke_certificate(uuid) to authenticated;

create or replace function public.admin_control_centre_metrics()
returns jsonb language plpgsql security definer set search_path=public,pg_temp
as $$
declare v_result jsonb;
begin
 if not public.has_event_admin_permission('system.read') then raise exception 'Nemaš ovlaštenje za tehnički nadzor.' using errcode='42501'; end if;
 select jsonb_build_object(
  'participants', (select count(*) from public.participants),
  'activities', (select count(*) from public.activity_submissions),
  'contacts', (select count(*) from public.contact_messages),
  'pending_activities',(select count(*) from public.activity_submissions where review_status='pending'),
  'failed_emails',(select count(*) from public.email_outbox where status='failed'),
  'unissued_certificates',(select count(*) from public.participants p where p.registration_status='approved' and not p.achievement_approved and
     (select coalesce(sum(a.distance_km),0) from public.activity_submissions a where a.participant_id=p.id and a.review_status='approved' and a.activity_date between date '2026-12-15' and date '2027-01-03')>=4),
  'latest_activity_at',(select max(created_at) from public.activity_submissions),
  'latest_contact_at',(select max(created_at) from public.contact_messages),
  'latest_email_at',(select max(updated_at) from public.email_outbox)
 ) into v_result;
 return v_result;
end;
$$;
revoke all on function public.admin_control_centre_metrics() from public,anon;
grant execute on function public.admin_control_centre_metrics() to authenticated;

create or replace function public.admin_advanced_analytics()
returns jsonb language plpgsql security definer set search_path=public,pg_temp
as $$
declare v_result jsonb;
begin
 if not public.has_event_admin_permission('analytics.read') then raise exception 'Nemaš ovlaštenje za analitiku.' using errcode='42501'; end if;
 select jsonb_build_object(
  'countries',(select coalesce(jsonb_agg(x),'[]'::jsonb) from (
    select coalesce(nullif(trim(p.country),''),'Nije navedeno') country,count(*) participants,
      round(coalesce(sum(s.km),0),2) approved_km
    from public.participants p left join lateral (
      select sum(a.distance_km) km from public.activity_submissions a
      where a.participant_id=p.id and a.review_status='approved'
      and a.activity_date between date '2026-12-15' and date '2027-01-03'
    ) s on true where p.registration_status='approved'
    group by 1 order by participants desc limit 20
  ) x),
  'top_finishers',(select coalesce(jsonb_agg(x),'[]'::jsonb) from (
    select p.participant_code,p.full_name,round(sum(a.distance_km),2) approved_km,count(a.id) activity_count
    from public.participants p join public.activity_submissions a on a.participant_id=p.id
    where p.registration_status='approved' and a.review_status='approved'
      and a.activity_date between date '2026-12-15' and date '2027-01-03'
    group by p.id,p.participant_code,p.full_name order by approved_km desc limit 10
  ) x),
  'activity_types',(select coalesce(jsonb_agg(x),'[]'::jsonb) from (
    select activity_type,count(*) activity_count,round(sum(distance_km),2) approved_km
    from public.activity_submissions where review_status='approved'
      and activity_date between date '2026-12-15' and date '2027-01-03'
    group by activity_type order by approved_km desc
  ) x)
 ) into v_result;
 return v_result;
end;
$$;
revoke all on function public.admin_advanced_analytics() from public,anon;
grant execute on function public.admin_advanced_analytics() to authenticated;

notify pgrst,'reload schema';
