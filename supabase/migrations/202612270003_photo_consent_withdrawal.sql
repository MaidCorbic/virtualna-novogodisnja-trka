-- Record the time at which a participant withdraws public portrait-photo consent.
-- This does not delete originals, evidence, or thumbnails.
alter table public.participants
  add column if not exists public_photo_consent_withdrawn_at timestamptz;

-- Expose photo-consent state only through the existing token-protected profile RPC.
create or replace function public.get_participant_profile(
  p_participant_code text,
  p_access_token text
)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_participant public.participants%rowtype;
begin
  if length(coalesce(p_access_token,'')) < 32 or length(coalesce(p_access_token,'')) > 200 then
    raise exception 'Podaci za pristup nisu ispravni.';
  end if;
  select * into v_participant
  from public.participants
  where participant_code = upper(trim(p_participant_code))
    and public.participant_has_access(id, p_access_token);
  if not found then raise exception 'Podaci za pristup nisu ispravni.'; end if;
  return jsonb_build_object(
    'participant_code',v_participant.participant_code,
    'full_name',v_participant.full_name,
    'email',v_participant.email,
    'city',v_participant.city,
    'country',v_participant.country,
    'club_name',v_participant.club_name,
    'age',v_participant.age,
    'gender',v_participant.gender,
    'public_name_consent',v_participant.public_name_consent,
    'public_photo_consent',v_participant.public_photo_consent,
    'public_photo_consent_withdrawn_at',v_participant.public_photo_consent_withdrawn_at,
    'registration_status',v_participant.registration_status,
    'created_at',v_participant.created_at
  );
end;
$function$;
