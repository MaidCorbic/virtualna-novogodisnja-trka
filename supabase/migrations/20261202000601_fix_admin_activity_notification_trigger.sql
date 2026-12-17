create or replace function private.enqueue_event_admin_notification()
returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$
declare person public.participants%rowtype; et text; em text; ek text; entity text; eid text; notification_title text;
begin
 if TG_TABLE_NAME='participants' then
  et:='registration'; ek:='registration_received'; entity:='participant'; eid:=NEW.id::text;
  notification_title:='Nova registracija';
  em:=coalesce(NEW.full_name,'Učesnik')||' · '||coalesce(NEW.participant_code,'bez koda')||' čeka pregled';
  if TG_OP='INSERT' and coalesce(NEW.email,'')<>'' then
   insert into public.email_outbox(event_key,template_key,recipient_email,recipient_name,payload)
   values('registration:'||NEW.id::text,ek,NEW.email,NEW.full_name,jsonb_build_object('participant_code',NEW.participant_code)) on conflict(event_key) do nothing;
  end if;
 elsif TG_TABLE_NAME='activity_submissions' then
  select * into person from public.participants where id=NEW.participant_id;
  entity:='activity'; eid:=NEW.id::text;
  if TG_OP='INSERT' then
   et:='activity'; ek:='activity_received'; notification_title:='Nova aktivnost';
   em:=coalesce(person.full_name,'Učesnik')||' · '||NEW.distance_km::text||' km čeka provjeru';
  elsif NEW.review_status is distinct from OLD.review_status and NEW.review_status in('approved','rejected') then
   et:='activity_review'; ek:=case when NEW.review_status='approved' then 'activity_approved' else 'activity_rejected' end;
   notification_title:='Promjena statusa aktivnosti';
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
  notification_title:=case when NEW.category='problem' then 'Nova prijava problema' else 'Nova kontakt poruka' end;
  em:=coalesce(NEW.name,'Posjetilac')||' · '||coalesce(NEW.subject,'bez naslova');
 else return NEW; end if;
 insert into public.admin_notifications(event_type,title,message,entity_type,entity_id)
 values(et,notification_title,em,entity,eid);
 return NEW;
end $$;
revoke all on function private.enqueue_event_admin_notification() from public,anon,authenticated;