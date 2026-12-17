create or replace function public.admin_queue_single_email(
  p_recipient_email text,
  p_recipient_name text,
  p_subject text,
  p_message text
)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public
as $function$
declare
  v_email text := lower(btrim(coalesce(p_recipient_email, '')));
  v_admin_email text;
  v_name text := nullif(btrim(coalesce(p_recipient_name, '')), '');
  v_subject text := btrim(coalesce(p_subject, ''));
  v_message text := btrim(coalesce(p_message, ''));
  v_id uuid := gen_random_uuid();
  v_copy_id uuid := gen_random_uuid();
begin
  if auth.uid() is null or not public.is_event_super_admin() then
    raise exception 'Samo glavni administrator može slati individualne e-mail poruke.' using errcode = '42501';
  end if;

  -- Use the authenticated account's canonical email, not only the JWT claim.
  select lower(btrim(u.email))
    into v_admin_email
  from auth.users u
  where u.id = auth.uid();

  v_admin_email := coalesce(nullif(v_admin_email, ''), lower(btrim(coalesce(auth.jwt() ->> 'email', ''))));

  if length(v_email) > 254 or v_email !~* '^[A-Z0-9.!#$%&''*+/=?^_`{|}~-]+@[A-Z0-9-]+(\.[A-Z0-9-]+)+$' then
    raise exception 'Unesi ispravnu e-mail adresu primaoca.';
  end if;
  if v_name is not null and length(v_name) > 120 then
    raise exception 'Ime primaoca može imati najviše 120 znakova.';
  end if;
  if length(v_subject) not between 3 and 140 then
    raise exception 'Naslov mora imati 3–140 znakova.';
  end if;
  if length(v_message) not between 5 and 5000 then
    raise exception 'Poruka mora imati 5–5000 znakova.';
  end if;

  insert into public.email_outbox (
    id, event_key, template_key, recipient_email, recipient_name, payload, scheduled_at
  ) values (
    v_id, 'organizer-single:' || v_id::text, 'organizer_campaign',
    v_email, v_name,
    jsonb_build_object('subject', v_subject, 'message', v_message, 'individual', true),
    null
  );

  if v_admin_email is not null and v_admin_email <> '' and v_admin_email <> v_email then
    insert into public.email_outbox (
      id, event_key, template_key, recipient_email, recipient_name, payload, scheduled_at
    ) values (
      v_copy_id, 'organizer-single-copy:' || v_copy_id::text, 'organizer_campaign',
      v_admin_email, null,
      jsonb_build_object(
        'subject', '[KOPIJA] ' || v_subject,
        'message', 'Kopija individualne poruke poslane na: ' || v_email || E'\n\n' || v_message,
        'individual', true, 'copy_of', v_id, 'original_recipient', v_email
      ),
      null
    );
  end if;

  insert into public.admin_notifications (
    event_type, title, message, entity_type, entity_id
  ) values (
    'individual_email_queued',
    'Individualni e-mail pripremljen',
    'Poruka za ' || v_email || ' dodana je u red za slanje.' ||
      case when v_admin_email is not null and v_admin_email <> '' and v_admin_email <> v_email
        then ' Kopija je dodana u red za ' || v_admin_email || '.'
        else ' Kopija nije kreirana jer administratorska e-mail adresa nije dostupna ili je ista kao primalac.'
      end,
    'email', v_id::text
  );

  return v_id;
end;
$function$;

revoke execute on function public.admin_queue_single_email(text, text, text, text) from public, anon;
grant execute on function public.admin_queue_single_email(text, text, text, text) to authenticated;
