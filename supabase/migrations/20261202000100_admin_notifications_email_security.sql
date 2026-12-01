create schema if not exists private;
create table if not exists public.admin_notifications (
 id uuid primary key default gen_random_uuid(),
 event_type text not null check(event_type in ('registration','activity','problem_report','activity_review','registration_review')),
 title text not null check(char_length(title) between 3 and 180),
 message text not null check(char_length(message) between 3 and 500),
 entity_type text not null, entity_id text, read_at timestamptz, created_at timestamptz not null default now()
);
create index if not exists admin_notifications_unread_created_idx on public.admin_notifications(created_at desc) where read_at is null;
alter table public.admin_notifications enable row level security;
drop policy if exists "Event admins read notifications" on public.admin_notifications;
create policy "Event admins read notifications" on public.admin_notifications for select to authenticated using(public.is_event_admin());
drop policy if exists "Event admins update notifications" on public.admin_notifications;
create policy "Event admins update notifications" on public.admin_notifications for update to authenticated using(public.is_event_admin()) with check(public.is_event_admin());

create table if not exists public.email_outbox (
 id uuid primary key default gen_random_uuid(), event_key text not null unique,
 template_key text not null check(template_key in ('registration_received','activity_received','registration_approved','registration_rejected','activity_approved','activity_rejected')),
 recipient_email text not null, recipient_name text, payload jsonb not null default '{}'::jsonb check(jsonb_typeof(payload)='object'),
 status text not null default 'queued' check(status in ('queued','sending','sent','failed')),
 attempts integer not null default 0 check(attempts>=0), last_error text, provider_message_id text,
 created_at timestamptz not null default now(), sent_at timestamptz, updated_at timestamptz not null default now()
);
create index if not exists email_outbox_status_created_idx on public.email_outbox(status,created_at);
alter table public.email_outbox enable row level security;
drop policy if exists "Event admins read email outbox" on public.email_outbox;
create policy "Event admins read email outbox" on public.email_outbox for select to authenticated using(public.is_event_admin());

create table if not exists public.admin_security_events (
 id bigint generated always as identity primary key, actor_id uuid not null, actor_email text,
 event_type text not null check(event_type in ('login','logout','session_timeout','mfa_status','reauthentication')),
 details jsonb not null default '{}'::jsonb check(jsonb_typeof(details)='object' and octet_length(details::text)<=2000),
 created_at timestamptz not null default now()
);
create index if not exists admin_security_events_created_idx on public.admin_security_events(created_at desc);
alter table public.admin_security_events enable row level security;
drop policy if exists "Event admins read security events" on public.admin_security_events;
create policy "Event admins read security events" on public.admin_security_events for select to authenticated using(public.is_event_admin());
drop policy if exists "Event admins insert own security events" on public.admin_security_events;
create policy "Event admins insert own security events" on public.admin_security_events for insert to authenticated with check(public.is_event_admin() and actor_id=(select auth.uid()));

create or replace function private.enqueue_event_admin_notification()
returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$
declare person public.participants%rowtype; et text; em text; ek text; entity text; eid text;
begin
 if TG_TABLE_NAME='participants' then
  et:='registration'; ek:='registration_received'; entity:='participant'; eid:=NEW.id::text;
  em:=coalesce(NEW.full_name,'Učesnik')||' · '||coalesce(NEW.participant_code,'bez koda')||' čeka pregled';
  if TG_OP='INSERT' and coalesce(NEW.email,'')<>'' then
   insert into public.email_outbox(event_key,template_key,recipient_email,recipient_name,payload)
   values('registration:'||NEW.id::text,ek,NEW.email,NEW.full_name,jsonb_build_object('participant_code',NEW.participant_code)) on conflict(event_key) do nothing;
  end if;
 elsif TG_TABLE_NAME='activity_submissions' then
  select * into person from public.participants where id=NEW.participant_id;
  entity:='activity'; eid:=NEW.id::text;
  if TG_OP='INSERT' then
   et:='activity'; ek:='activity_received'; em:=coalesce(person.full_name,'Učesnik')||' · '||NEW.distance_km::text||' km čeka provjeru';
  elsif NEW.review_status is distinct from OLD.review_status and NEW.review_status in('approved','rejected') then
   et:='activity_review'; ek:=case when NEW.review_status='approved' then 'activity_approved' else 'activity_rejected' end;
   em:=coalesce(person.full_name,'Učesnik')||' · '||NEW.distance_km::text||' km · '||NEW.review_status;
  else return NEW; end if;
  if coalesce(person.email,'')<>'' then
   insert into public.email_outbox(event_key,template_key,recipient_email,recipient_name,payload)
   values((case when TG_OP='INSERT' then 'activity:' else 'activity-review:' end)||NEW.id::text||case when TG_OP='INSERT' then '' else ':'||NEW.review_status end,
   ek,person.email,person.full_name,jsonb_build_object('distance_km',NEW.distance_km,'activity_date',NEW.activity_date,'review_note',NEW.review_note))
   on conflict(event_key) do nothing;
  end if;
 elsif TG_TABLE_NAME='contact_messages' then
  et:='problem_report'; entity:='message'; eid:=NEW.id::text;
  em:=coalesce(NEW.name,'Posjetilac')||' · '||coalesce(NEW.subject,'bez naslova');
 else return NEW; end if;
 insert into public.admin_notifications(event_type,title,message,entity_type,entity_id)
 values(et,case when et='registration' then 'Nova registracija' when et='activity' then 'Nova aktivnost' when et='activity_review' then 'Promjena statusa aktivnosti' else case when NEW.category='problem' then 'Nova prijava problema' else 'Nova kontakt poruka' end end,em,entity,eid);
 return NEW;
end $$;
revoke all on function private.enqueue_event_admin_notification() from public,anon,authenticated;
drop trigger if exists admin_notify_participant_insert on public.participants;
create trigger admin_notify_participant_insert after insert on public.participants for each row execute function private.enqueue_event_admin_notification();
drop trigger if exists admin_notify_activity_change on public.activity_submissions;
create trigger admin_notify_activity_change after insert or update of review_status on public.activity_submissions for each row execute function private.enqueue_event_admin_notification();
drop trigger if exists admin_notify_contact_insert on public.contact_messages;
create trigger admin_notify_contact_insert after insert on public.contact_messages for each row execute function private.enqueue_event_admin_notification();
comment on table public.admin_notifications is 'Admin-only notifications created by database triggers.';
comment on table public.email_outbox is 'Transactional email queue; delivery requires Resend and CRON secrets.';
comment on table public.admin_security_events is 'Admin authentication, session and MFA audit events.';
