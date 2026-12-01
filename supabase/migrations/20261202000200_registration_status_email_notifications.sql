create or replace function private.enqueue_registration_status_email()
returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$
begin
 if NEW.registration_status is distinct from OLD.registration_status and NEW.registration_status in ('approved','rejected') then
  insert into public.email_outbox(event_key,template_key,recipient_email,recipient_name,payload)
  values('registration-review:'||NEW.id::text||':'||NEW.registration_status,
   case when NEW.registration_status='approved' then 'registration_approved' else 'registration_rejected' end,
   NEW.email,NEW.full_name,jsonb_build_object('participant_code',NEW.participant_code))
  on conflict(event_key) do nothing;
  insert into public.admin_notifications(event_type,title,message,entity_type,entity_id)
  values('registration_review',case when NEW.registration_status='approved' then 'Registracija odobrena' else 'Registracija odbijena' end,
   coalesce(NEW.full_name,'Učesnik')||' · '||NEW.registration_status,'participant',NEW.id::text);
 end if;
 return NEW;
end $$;
revoke all on function private.enqueue_registration_status_email() from public,anon,authenticated;
drop trigger if exists admin_registration_status_change on public.participants;
create trigger admin_registration_status_change after update of registration_status on public.participants
for each row execute function private.enqueue_registration_status_email();