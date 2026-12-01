create or replace function public.get_participant_status(
  p_participant_code text,
  p_access_token text
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, extensions, pg_temp
as $function$
declare
  v_participant public.participants%rowtype;
  v_pending integer;
  v_approved integer;
  v_total numeric(10,2);
  v_history jsonb;
begin
  select * into v_participant
  from public.participants
  where participant_code = upper(trim(p_participant_code))
    and access_token_hash = extensions.digest(convert_to(coalesce(p_access_token, ''), 'UTF8'), 'sha256');
  if not found then raise exception 'Podaci za provjeru nisu ispravni.'; end if;

  select count(*) filter (where review_status = 'pending'),
         count(*) filter (where review_status = 'approved'),
         coalesce(sum(distance_km) filter (where review_status = 'approved'), 0)
  into v_pending, v_approved, v_total
  from public.activity_submissions where participant_id = v_participant.id;

  select coalesce(jsonb_agg(jsonb_build_object(
    'activity_type', s.activity_type, 'distance_km', s.distance_km,
    'activity_date', s.activity_date, 'review_status', s.review_status,
    'submitted_at', s.created_at
  ) order by s.activity_date desc, s.created_at desc), '[]'::jsonb)
  into v_history from public.activity_submissions s where s.participant_id = v_participant.id;

  return jsonb_build_object(
    'participant_code', v_participant.participant_code,
    'display_name', case when v_participant.public_name_consent is true then v_participant.full_name else 'Učesnik ' || v_participant.participant_code end,
    'registration_status', v_participant.registration_status,
    'club_name', v_participant.club_name,
    'pending_activities', v_pending,
    'approved_activities', v_approved,
    'approved_kilometres', v_total,
    'remaining_kilometres', greatest(0, 4 - v_total),
    'achievement_approved', (v_participant.achievement_approved and v_total >= 4),
    'verification_id', case when v_participant.achievement_approved and v_total >= 4 then v_participant.verification_id else null end,
    'activity_history', v_history
  );
end;
$function$;
