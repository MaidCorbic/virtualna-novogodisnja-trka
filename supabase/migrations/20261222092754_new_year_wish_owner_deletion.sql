-- Let each wish owner remove only their own wish; moderators keep the existing RLS-protected admin delete path.
create or replace function public.get_guest_new_year_wish_status(p_guest_key text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, extensions, pg_temp
as $function$
declare
  v_wish public.new_year_wishes%rowtype;
  v_guest_hash text;
begin
  if p_guest_key is null or char_length(p_guest_key) < 32 or char_length(p_guest_key) > 128 then
    return jsonb_build_object('submitted', false);
  end if;

  v_guest_hash := encode(extensions.digest(convert_to(p_guest_key, 'UTF8'), 'sha256'), 'hex');
  select * into v_wish
    from public.new_year_wishes
   where guest_key_hash = v_guest_hash
   order by created_at desc
   limit 1;

  if not found then
    return jsonb_build_object('submitted', false);
  end if;

  return jsonb_build_object(
    'submitted', true,
    'id', v_wish.id,
    'wish_text', v_wish.wish_text,
    'status', v_wish.status,
    'created_at', v_wish.created_at
  );
end;
$function$;

create or replace function public.delete_guest_new_year_wish(p_guest_key text)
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
    raise exception 'Nije moguće potvrditi vlasništvo nad željom.' using errcode = '42501';
  end if;

  v_guest_hash := encode(extensions.digest(convert_to(p_guest_key, 'UTF8'), 'sha256'), 'hex');
  delete from public.new_year_wishes
   where guest_key_hash = v_guest_hash
   returning id into v_wish_id;

  if v_wish_id is null then
    return jsonb_build_object('deleted', false);
  end if;

  return jsonb_build_object('deleted', true, 'id', v_wish_id);
end;
$function$;

create or replace function public.delete_my_new_year_wish(
  p_participant_code text,
  p_access_token text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $function$
declare
  v_participant_id uuid;
  v_wish_id uuid;
begin
  select id into v_participant_id
    from public.participants
   where participant_code = upper(regexp_replace(coalesce(p_participant_code, ''), '[[:space:]]', '', 'g'))
     and access_token_hash = extensions.digest(convert_to(coalesce(p_access_token, ''), 'UTF8'), 'sha256')
     and registration_status = 'approved'
   limit 1;

  if v_participant_id is null then
    raise exception 'Za brisanje želje potrebna je važeća odobrena prijava.' using errcode = '42501';
  end if;

  delete from public.new_year_wishes
   where participant_id = v_participant_id
   returning id into v_wish_id;

  if v_wish_id is null then
    return jsonb_build_object('deleted', false);
  end if;

  return jsonb_build_object('deleted', true, 'id', v_wish_id);
end;
$function$;

revoke all on function public.get_guest_new_year_wish_status(text) from public;
revoke all on function public.delete_guest_new_year_wish(text) from public;
revoke all on function public.delete_my_new_year_wish(text, text) from public;
grant execute on function public.get_guest_new_year_wish_status(text) to anon, authenticated;
grant execute on function public.delete_guest_new_year_wish(text) to anon, authenticated;
grant execute on function public.delete_my_new_year_wish(text, text) to anon, authenticated;

notify pgrst, 'reload schema';
