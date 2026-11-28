-- Secure activity submission token verification.
-- Only the trusted Edge Function service role may call this function.
create or replace function public.verify_participant_for_activity(
  p_participant_code text,
  p_access_token text
)
returns table (participant_id uuid, registration_status text)
language sql
stable
security definer
set search_path = public, extensions, pg_temp
as $$
  select p.id, p.registration_status
  from public.participants p
  where p.participant_code = upper(trim(coalesce(p_participant_code, '')))
    and p.access_token_hash = extensions.digest(
      convert_to(coalesce(p_access_token, ''), 'UTF8'),
      'sha256'
    )
  limit 1;
$$;

revoke all on function public.verify_participant_for_activity(text, text) from public, anon, authenticated;
grant execute on function public.verify_participant_for_activity(text, text) to service_role;
