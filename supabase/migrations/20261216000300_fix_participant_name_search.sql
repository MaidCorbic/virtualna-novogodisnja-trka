-- Accent-insensitive participant name search. This RPC is callable only by the
-- service role; the browser continues to access it through the rate-limited Edge Function.
create extension if not exists unaccent with schema extensions;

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
    and extensions.unaccent(lower(p.full_name))
        ilike '%' || extensions.unaccent(lower(trim(p_query))) || '%'
  order by p.full_name
  limit 15;
$function$;

revoke all on function public.search_public_participant_directory(text) from public, anon, authenticated;
grant execute on function public.search_public_participant_directory(text) to service_role;

create or replace function public.find_participant_for_dashboard_email(p_email text)
returns table(id uuid, full_name text, email text)
language sql
stable
security definer
set search_path = ''
as $function$
  select p.id, p.full_name, p.email
  from public.participants p
  where lower(trim(p.email)) = lower(trim(coalesce(p_email,'')))
  limit 1;
$function$;

revoke all on function public.find_participant_for_dashboard_email(text) from public, anon, authenticated;
grant execute on function public.find_participant_for_dashboard_email(text) to service_role;
