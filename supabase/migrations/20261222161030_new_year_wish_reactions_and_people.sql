-- Publicly show reaction names only when a participant has opted into public-name display.
-- A participant without that consent is identified only by their already-public bib number.
create or replace function public.get_public_new_year_wishes(p_limit integer default 60, p_offset integer default 0)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $function$
  select pg_catalog.jsonb_build_object(
    'total', (select count(*) from public.new_year_wishes where status = 'approved'),
    'wishes', coalesce((
      select pg_catalog.jsonb_agg(
        pg_catalog.jsonb_build_object(
          'id', w.id,
          'wish_text', w.wish_text,
          'bib_number', w.bib_number,
          'author_name', w.author_name,
          'created_at', w.created_at,
          'heart_count', (select count(*) from public.new_year_wish_reactions r where r.wish_id = w.id and r.reaction = 'heart'),
          'clap_count', (select count(*) from public.new_year_wish_reactions r where r.wish_id = w.id and r.reaction = 'clap'),
          'star_count', (select count(*) from public.new_year_wish_reactions r where r.wish_id = w.id and r.reaction = 'star'),
          'reaction_people', pg_catalog.jsonb_build_object(
            'heart', (
              select coalesce(pg_catalog.jsonb_agg(
                case when p.public_name_consent is true and nullif(pg_catalog.btrim(p.full_name), '') is not null
                  then pg_catalog.btrim(p.full_name)
                  else coalesce('Učesnik #' || p.bib_number::text, 'Učesnik')
                end order by r.created_at, r.id
              ), '[]'::jsonb)
              from public.new_year_wish_reactions r
              join public.participants p on p.id = r.participant_id
              where r.wish_id = w.id and r.reaction = 'heart'
            ),
            'clap', (
              select coalesce(pg_catalog.jsonb_agg(
                case when p.public_name_consent is true and nullif(pg_catalog.btrim(p.full_name), '') is not null
                  then pg_catalog.btrim(p.full_name)
                  else coalesce('Učesnik #' || p.bib_number::text, 'Učesnik')
                end order by r.created_at, r.id
              ), '[]'::jsonb)
              from public.new_year_wish_reactions r
              join public.participants p on p.id = r.participant_id
              where r.wish_id = w.id and r.reaction = 'clap'
            ),
            'star', (
              select coalesce(pg_catalog.jsonb_agg(
                case when p.public_name_consent is true and nullif(pg_catalog.btrim(p.full_name), '') is not null
                  then pg_catalog.btrim(p.full_name)
                  else coalesce('Učesnik #' || p.bib_number::text, 'Učesnik')
                end order by r.created_at, r.id
              ), '[]'::jsonb)
              from public.new_year_wish_reactions r
              join public.participants p on p.id = r.participant_id
              where r.wish_id = w.id and r.reaction = 'star'
            )
          )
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

create or replace function public.react_to_new_year_wish(
  p_participant_code text,
  p_access_token text,
  p_wish_id uuid,
  p_reaction text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_participant_id uuid;
  v_removed_id uuid;
begin
  if p_reaction not in ('heart', 'clap', 'star') then
    raise exception 'Reakcija nije podržana.' using errcode = '22023';
  end if;

  select id into v_participant_id
  from public.participants
  where participant_code = pg_catalog.upper(pg_catalog.regexp_replace(coalesce(p_participant_code, ''), '[[:space:]]', '', 'g'))
    and access_token_hash = extensions.digest(pg_catalog.convert_to(coalesce(p_access_token, ''), 'UTF8'), 'sha256')
    and registration_status = 'approved'
  limit 1;

  if v_participant_id is null then
    raise exception 'Za reakciju je potrebna važeća odobrena prijava.' using errcode = '42501';
  end if;

  if not exists(select 1 from public.new_year_wishes where id = p_wish_id and status = 'approved') then
    raise exception 'Ova želja trenutno nije dostupna.' using errcode = '22023';
  end if;

  delete from public.new_year_wish_reactions
  where wish_id = p_wish_id
    and participant_id = v_participant_id
    and reaction = p_reaction
  returning id into v_removed_id;

  if v_removed_id is not null then
    return pg_catalog.jsonb_build_object('success', true, 'active', false, 'reaction', p_reaction);
  end if;

  insert into public.new_year_wish_reactions(wish_id, participant_id, reaction)
  values (p_wish_id, v_participant_id, p_reaction)
  on conflict (wish_id, participant_id)
  do update set reaction = excluded.reaction, created_at = pg_catalog.now();

  return pg_catalog.jsonb_build_object('success', true, 'active', true, 'reaction', p_reaction);
end;
$function$;

create or replace function public.get_my_new_year_wish_reactions(
  p_participant_code text,
  p_access_token text
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  v_participant_id uuid;
begin
  select id into v_participant_id
  from public.participants
  where participant_code = pg_catalog.upper(pg_catalog.regexp_replace(coalesce(p_participant_code, ''), '[[:space:]]', '', 'g'))
    and access_token_hash = extensions.digest(pg_catalog.convert_to(coalesce(p_access_token, ''), 'UTF8'), 'sha256')
    and registration_status = 'approved'
  limit 1;

  if v_participant_id is null then
    raise exception 'Za pregled svojih reakcija potrebna je važeća odobrena prijava.' using errcode = '42501';
  end if;

  return coalesce((
    select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('wish_id', r.wish_id, 'reaction', r.reaction))
    from public.new_year_wish_reactions r
    join public.new_year_wishes w on w.id = r.wish_id
    where r.participant_id = v_participant_id and w.status = 'approved'
  ), '[]'::jsonb);
end;
$function$;

revoke all on function public.get_public_new_year_wishes(integer, integer) from public;
grant execute on function public.get_public_new_year_wishes(integer, integer) to anon, authenticated;
revoke all on function public.react_to_new_year_wish(text, text, uuid, text) from public;
grant execute on function public.react_to_new_year_wish(text, text, uuid, text) to anon, authenticated;
revoke all on function public.get_my_new_year_wish_reactions(text, text) from public, anon, authenticated;
grant execute on function public.get_my_new_year_wish_reactions(text, text) to anon, authenticated;

notify pgrst, 'reload schema';
