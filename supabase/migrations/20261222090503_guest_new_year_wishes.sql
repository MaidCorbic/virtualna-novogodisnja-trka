-- Allow unregistered visitors to submit moderated wishes without exposing participant records.
alter table public.new_year_wishes
  alter column participant_id drop not null,
  alter column participant_code drop not null,
  add column if not exists guest_name text,
  add column if not exists guest_key_hash text;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'new_year_wishes_owner_kind_check'
      and conrelid = 'public.new_year_wishes'::regclass
  ) then
    alter table public.new_year_wishes
      add constraint new_year_wishes_owner_kind_check
      check (
        (participant_id is not null and participant_code is not null and guest_key_hash is null)
        or
        (participant_id is null and participant_code is null and guest_key_hash is not null)
      ) not valid;
  end if;
end $$;

drop index if exists public.new_year_wishes_guest_key_uidx;
create unique index if not exists new_year_wishes_guest_key_day_uidx
  on public.new_year_wishes(guest_key_hash, ((created_at at time zone 'UTC')::date))
  where guest_key_hash is not null;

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
  if p_wish_text is null or char_length(btrim(p_wish_text)) not between 3 and 280 then
    raise exception 'Želja mora sadržavati od 3 do 280 znakova.'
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
    participant_id, participant_code, guest_name, guest_key_hash, wish_text, status, created_at, updated_at
  )
  values (null, null, btrim(p_guest_name), v_guest_hash, btrim(p_wish_text), 'pending', now(), now())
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

create or replace function public.get_public_new_year_wishes(p_limit integer default 60, p_offset integer default 0)
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $function$
  select jsonb_build_object(
    'total', (select count(*) from public.new_year_wishes where status = 'approved'),
    'wishes', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id', w.id,
          'wish_text', w.wish_text,
          'bib_number', w.bib_number,
          'author_name', w.author_name,
          'created_at', w.created_at,
          'heart_count', (select count(*) from public.new_year_wish_reactions r where r.wish_id = w.id and r.reaction = 'heart'),
          'clap_count', (select count(*) from public.new_year_wish_reactions r where r.wish_id = w.id and r.reaction = 'clap'),
          'star_count', (select count(*) from public.new_year_wish_reactions r where r.wish_id = w.id and r.reaction = 'star')
        ) order by w.created_at desc
      )
      from (
        select nw.id, nw.wish_text, p.bib_number,
          coalesce(nullif(nw.guest_name, ''), case when p.bib_number is not null then 'Učesnik #' || p.bib_number::text else 'Gost' end) as author_name,
          nw.created_at
        from public.new_year_wishes nw
        left join public.participants p on p.id = nw.participant_id
        where nw.status = 'approved'
        order by nw.created_at desc
        limit greatest(1, least(coalesce(p_limit, 60), 100))
        offset greatest(0, coalesce(p_offset, 0))
      ) w
    ), '[]'::jsonb)
  );
$function$;

revoke all on function public.get_public_new_year_wishes(integer, integer) from public;
grant execute on function public.get_public_new_year_wishes(integer, integer) to anon, authenticated;
notify pgrst, 'reload schema';
