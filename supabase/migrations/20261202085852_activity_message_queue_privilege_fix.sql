
create or replace function public.admin_queue_activity_message(
 p_activity_id uuid, p_message_kind text, p_message text
) returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare a public.activity_submissions%rowtype; person public.participants%rowtype; outbox_id uuid; template text;
begin
 if auth.uid() is null or not public.has_event_admin_permission('activities.review') then
   raise exception 'Nemaš dozvolu za slanje obavijesti.' using errcode='42501';
 end if;
 if p_message_kind not in ('request_proof','organizer_note') then raise exception 'Nepoznata vrsta poruke.'; end if;
 if char_length(btrim(coalesce(p_message,'')))<5 or char_length(p_message)>1200 then raise exception 'Poruka mora imati 5–1.200 znakova.'; end if;
 select * into a from public.activity_submissions where id=p_activity_id;
 if not found then raise exception 'Aktivnost nije pronađena.'; end if;
 select * into person from public.participants where id=a.participant_id;
 if coalesce(person.email,'')='' then raise exception 'Učesnik nema evidentiranu e-mail adresu.'; end if;
 template := case when p_message_kind='request_proof' then 'activity_request_proof' else 'activity_organizer_note' end;
 insert into public.email_outbox(event_key,template_key,recipient_email,recipient_name,payload)
 values('activity-message:'||a.id::text||':'||gen_random_uuid()::text,template,person.email,person.full_name,
  jsonb_build_object('custom_message',btrim(p_message),'distance_km',a.distance_km,'activity_date',a.activity_date,'participant_code',person.participant_code))
 returning id into outbox_id;
 insert into public.activity_moderation_history(activity_id,actor_id,action_key,note,new_values)
 values(a.id,auth.uid(),'participant_message_queued',btrim(p_message),jsonb_build_object('message_kind',p_message_kind,'email_outbox_id',outbox_id,'recipient',person.email));
 return jsonb_build_object('queued',true,'outbox_id',outbox_id);
end $$;
revoke all on function public.admin_queue_activity_message(uuid,text,text) from public, anon;
grant execute on function public.admin_queue_activity_message(uuid,text,text) to authenticated;
