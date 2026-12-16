-- Match every typed name part independently, regardless of first/last-name order.
create or replace function public.search_public_participant_directory(p_query text)
returns table(participant_code text, display_name text, bib_number integer)
language sql
stable
security definer
set search_path = ''
as $function$
  select p.participant_code,
         p.full_name,
         p.bib_number
  from public.participants p
  where p.registration_status = 'approved'
    and p.public_name_consent is true
    and length(trim(coalesce(p_query,''))) >= 2
    and not exists (
      select 1
      from regexp_split_to_table(trim(p_query), '\s+') as part(token)
      where extensions.unaccent(lower(p.full_name))
        not like '%' || extensions.unaccent(lower(part.token)) || '%'
    )
  order by p.full_name
  limit 15;
$function$;
revoke all on function public.search_public_participant_directory(text) from public, anon, authenticated;
grant execute on function public.search_public_participant_directory(text) to service_role;
