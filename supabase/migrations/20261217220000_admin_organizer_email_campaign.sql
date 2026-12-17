-- Organizer-initiated bulk email campaigns. Only super-admins may enqueue.
alter table public.email_outbox
  drop constraint if exists email_outbox_template_key_check;
alter table public.email_outbox
  add constraint email_outbox_template_key_check
  check (template_key in (
    'registration_received','activity_received','registration_approved',
    'registration_rejected','activity_approved','activity_rejected',
    'activity_request_proof','activity_organizer_note','organizer_campaign'
  ));

create or replace function public.admin_queue_email_campaign(
  p_audience text,
  p_subject text,
  p_message text
) returns integer
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_count integer;
  v_campaign_id uuid := gen_random_uuid();
begin
  if auth.uid() is null or not public.is_event_super_admin() then
    raise exception 'Samo glavni administrator može slati e-mail kampanje.'
      using errcode = '42501';
  end if;
  if p_audience not in ('all','approved','pending') then
    raise exception 'Nepoznata grupa primalaca.';
  end if;
  if length(btrim(coalesce(p_subject,''))) not between 3 and 140 then
    raise exception 'Naslov mora imati 3–140 znakova.';
  end if;
  if length(btrim(coalesce(p_message,''))) not between 5 and 5000 then
    raise exception 'Poruka mora imati 5–5000 znakova.';
  end if;

  insert into public.email_outbox(event_key,template_key,recipient_email,recipient_name,payload)
  select
    'organizer-campaign:' || v_campaign_id::text || ':' || p.id::text,
    'organizer_campaign',
    lower(btrim(p.email)),
    p.full_name,
    jsonb_build_object('subject',btrim(p_subject),'message',btrim(p_message),'campaign_id',v_campaign_id)
  from public.participants p
  where nullif(btrim(p.email),'') is not null
    and (p_audience='all' or p.registration_status=p_audience);

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

revoke all on function public.admin_queue_email_campaign(text,text,text) from public, anon;
grant execute on function public.admin_queue_email_campaign(text,text,text) to authenticated;
