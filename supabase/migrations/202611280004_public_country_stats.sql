-- Public, privacy-preserving country totals for the world community section.
-- Only approved participants are counted; no names, email addresses, cities or identifiers are exposed.
create or replace function public.get_public_country_stats()
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'country', grouped.country,
        'participants', grouped.participants
      )
      order by grouped.participants desc, grouped.country asc
    ),
    '[]'::jsonb
  )
  from (
    select
      min(trim(p.country)) as country,
      count(*)::integer as participants
    from public.participants p
    where p.registration_status = 'approved'
      and nullif(trim(p.country), '') is not null
    group by lower(trim(p.country))
  ) as grouped;
$$;

revoke all on function public.get_public_country_stats() from public;
grant execute on function public.get_public_country_stats() to anon, authenticated;
