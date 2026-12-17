-- Add durable scheduling for organizer email campaigns.
alter table public.email_outbox
  add column if not exists scheduled_at timestamptz;

create index if not exists email_outbox_queued_scheduled_idx
  on public.email_outbox (scheduled_at, created_at)
  where status = 'queued';

drop function if exists public.admin_queue_email_campaign(text, text, text);

create or replace function public.admin_queue_email_campaign(
  p_audience text,
  p_subject text,
  p_message text,
  p_scheduled_at timestamptz default null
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
  if p_scheduled_at is not null and p_scheduled_at <= now() + interval '30 seconds' then
    raise exception 'Vrijeme slanja mora biti najmanje 30 sekundi u budućnosti.';
  end if;

  insert into public.email_outbox(event_key,template_key,recipient_email,recipient_name,payload,scheduled_at)
  select
    'organizer-campaign:' || v_campaign_id::text || ':' || p.id::text,
    'organizer_campaign',
    lower(btrim(p.email)),
    p.full_name,
    jsonb_build_object('subject',btrim(p_subject),'message',btrim(p_message),'campaign_id',v_campaign_id),
    p_scheduled_at
  from public.participants p
  where nullif(btrim(p.email),'') is not null
    and (p_audience='all' or p.registration_status=p_audience);

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

revoke all on function public.admin_queue_email_campaign(text,text,text,timestamptz) from public, anon;
grant execute on function public.admin_queue_email_campaign(text,text,text,timestamptz) to authenticated;
