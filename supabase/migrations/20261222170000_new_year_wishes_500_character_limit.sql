-- Increase wish length consistently across database constraints and every submission/edit RPC.
alter table public.new_year_wishes
  drop constraint if exists new_year_wishes_wish_text_check;

alter table public.new_year_wishes
  add constraint new_year_wishes_wish_text_length_check
  check (char_length(btrim(wish_text)) between 3 and 500);

create or replace function public.submit_new_year_wish(
  p_participant_code text,
  p_access_token text,
  p_wish_text text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $function$
declare
  v_participant public.participants%rowtype;
  v_wish_id uuid;
begin
  if p_wish_text is null or char_length(btrim(p_wish_text)) not between 3 and 500 then
    raise exception 'Želja mora sadržavati od 3 do 500 znakova.' using errcode = '22023';
  end if;

  select * into v_participant
  from public.participants
  where participant_code = upper(regexp_replace(coalesce(p_participant_code, ''), '[[:space:]]', '', 'g'))
    and access_token_hash = extensions.digest(convert_to(coalesce(p_access_token, ''), 'UTF8'), 'sha256')
    and registration_status = 'approved'
  limit 1;

  if not found then
    raise exception 'Za slanje želje potrebna je važeća odobrena prijava.' using errcode = '42501';
  end if;

  insert into public.new_year_wishes(participant_id, participant_code, wish_text, status, updated_at)
  values (v_participant.id, v_participant.participant_code, btrim(p_wish_text), 'approved', now())
  on conflict (participant_id) do nothing
  returning id into v_wish_id;

  if v_wish_id is null then
    raise exception 'Već si poslao/la svoju želju. Možeš je urediti u roku od 15 minuta.' using errcode = '23505';
  end if;

  return jsonb_build_object(
    'id', v_wish_id,
    'status', 'approved',
    'created_at', now(),
    'editable_until', now() + interval '15 minutes'
  );
end;
$function$;

revoke all on function public.submit_new_year_wish(text, text, text) from public;
grant execute on function public.submit_new_year_wish(text, text, text) to anon, authenticated;

create or replace function public.submit_guest_new_year_wish(
  p_guest_key text,
  p_guest_name text,
  p_wish_text text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $function$
declare
  v_guest_hash text;
  v_wish_id uuid;
begin
  if p_guest_key is null or char_length(p_guest_key) < 32 or char_length(p_guest_key) > 128 then
    raise exception 'Nije moguće potvrditi gostujuću sesiju. Osvježi stranicu i pokušaj ponovo.'
      using errcode = '22023';
  end if;

  if p_guest_name is null or char_length(btrim(p_guest_name)) not between 2 and 32 then
    raise exception 'Nadimak mora sadržavati od 2 do 32 znaka.'
      using errcode = '22023';
  end if;

  if p_wish_text is null or char_length(btrim(p_wish_text)) not between 3 and 500 then
    raise exception 'Želja mora sadržavati od 3 do 500 znakova.'
      using errcode = '22023';
  end if;

  v_guest_hash := encode(extensions.digest(convert_to(p_guest_key, 'UTF8'), 'sha256'), 'hex');

  if exists (
    select 1 from public.new_year_wishes
    where guest_key_hash = v_guest_hash
      and created_at > now() - interval '24 hours'
  ) then
    raise exception 'Sa ovog uređaja već je poslana želja danas.'
      using errcode = '23505';
  end if;

  insert into public.new_year_wishes(
    participant_id, participant_code, guest_name, guest_key_hash,
    wish_text, status, created_at, updated_at
  )
  values (
    null, null, btrim(p_guest_name), v_guest_hash,
    btrim(p_wish_text), 'pending', now(), now()
  )
  on conflict do nothing
  returning id into v_wish_id;

  if v_wish_id is null then
    raise exception 'Sa ovog uređaja već je poslana želja. Hvala na razumijevanju.'
      using errcode = '23505';
  end if;

  return jsonb_build_object('id', v_wish_id, 'status', 'pending');
end;
$function$;

revoke all on function public.submit_guest_new_year_wish(text, text, text) from public;
grant execute on function public.submit_guest_new_year_wish(text, text, text) to anon, authenticated;

create or replace function public.update_my_new_year_wish(
  p_participant_code text,
  p_access_token text,
  p_wish_text text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $function$
declare
  v_participant_id uuid;
  v_wish public.new_year_wishes%rowtype;
begin
  if p_wish_text is null or char_length(btrim(p_wish_text)) not between 3 and 500 then
    raise exception 'Želja mora sadržavati od 3 do 500 znakova.' using errcode = '22023';
  end if;

  select id into v_participant_id
  from public.participants
  where participant_code = upper(regexp_replace(coalesce(p_participant_code, ''), '[[:space:]]', '', 'g'))
    and access_token_hash = extensions.digest(convert_to(coalesce(p_access_token, ''), 'UTF8'), 'sha256')
    and registration_status = 'approved'
  limit 1;

  if v_participant_id is null then
    raise exception 'Za izmjenu želje potrebna je važeća odobrena prijava.' using errcode = '42501';
  end if;

  update public.new_year_wishes
  set wish_text = btrim(p_wish_text),
      updated_at = now(),
      status = 'approved',
      reviewed_at = null,
      reviewed_by = null
  where participant_id = v_participant_id
    and created_at >= now() - interval '15 minutes'
  returning * into v_wish;

  if not found then
    raise exception 'Vrijeme za izmjenu želje je isteklo. Izmjena je moguća samo prvih 15 minuta nakon slanja.'
      using errcode = '42501';
  end if;

  return jsonb_build_object(
    'success', true,
    'id', v_wish.id,
    'wish_text', v_wish.wish_text,
    'updated_at', v_wish.updated_at
  );
end;
$function$;

revoke all on function public.update_my_new_year_wish(text, text, text) from public;
grant execute on function public.update_my_new_year_wish(text, text, text) to anon, authenticated;

notify pgrst, 'reload schema';
