-- Private, token-gated activity data for the participant Race Performance Center.
-- Returns only approved activities inside the configured event window. No proof paths,
-- review notes, email addresses, or other participants' data are exposed.

CREATE OR REPLACE FUNCTION public.get_participant_performance_card(
  p_participant_code text,
  p_access_token text
)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $function$
  WITH target AS (
    SELECT
      p.id,
      p.participant_code,
      CASE
        WHEN p.public_name_consent IS TRUE THEN p.full_name
        ELSE 'Učesnik ' || p.participant_code
      END AS display_name,
      p.bib_number,
      nullif(btrim(p.club_name), '') AS club_name,
      ecs.event_start_date,
      ecs.event_end_date,
      ecs.min_distance_km
    FROM public.participants p
    CROSS JOIN public.event_control_settings ecs
    WHERE ecs.id IS TRUE
      AND p.participant_code = upper(trim(coalesce(p_participant_code, '')))
      AND p.registration_status = 'approved'
      AND p_access_token ~ '^[0-9a-f]{64}$'
      AND public.participant_has_access(p.id, p_access_token)
    LIMIT 1
  ),
  activity_rows AS (
    SELECT
      a.activity_type,
      a.distance_km,
      a.activity_date,
      a.duration_seconds,
      a.created_at
    FROM public.activity_submissions a
    JOIN target t ON t.id = a.participant_id
    WHERE a.review_status = 'approved'
      AND a.activity_date BETWEEN t.event_start_date AND t.event_end_date
  ),
  running_stats AS (
    SELECT
      coalesce(sum(distance_km), 0)::numeric AS distance_total,
      coalesce(sum(duration_seconds), 0)::numeric AS duration_total
    FROM activity_rows
    WHERE activity_type = 'running'
      AND duration_seconds BETWEEN 120 AND 36000
      AND distance_km BETWEEN 1.5 AND 42.2
  ),
  vdot_candidates AS (
    SELECT
      (
        -4.60
        + 0.182258 * ((distance_km * 1000.0) / (duration_seconds / 60.0))
        + 0.000104 * power((distance_km * 1000.0) / (duration_seconds / 60.0), 2)
      ) / (
        0.8
        + 0.1894393 * exp(-0.012778 * (duration_seconds / 60.0))
        + 0.2989558 * exp(-0.1932605 * (duration_seconds / 60.0))
      ) AS vdot
    FROM activity_rows
    WHERE activity_type = 'running'
      AND duration_seconds BETWEEN 120 AND 36000
      AND distance_km BETWEEN 1.5 AND 42.2
  ),
  vdot_stats AS (
    SELECT max(vdot) FILTER (WHERE vdot BETWEEN 10 AND 90) AS best_vdot
    FROM vdot_candidates
  )
  SELECT CASE WHEN EXISTS (SELECT 1 FROM target) THEN
    jsonb_build_object(
      'participant_code', (SELECT participant_code FROM target),
      'display_name', (SELECT display_name FROM target),
      'bib_number', (SELECT bib_number FROM target),
      'club_name', (SELECT club_name FROM target),
      'event_start_date', (SELECT event_start_date FROM target),
      'event_end_date', (SELECT event_end_date FROM target),
      'target_km', (SELECT min_distance_km FROM target),
      'total_km', coalesce((SELECT sum(distance_km) FROM activity_rows), 0),
      'activity_count', (SELECT count(*) FROM activity_rows),
      'active_days', (
        SELECT count(DISTINCT activity_date)
        FROM activity_rows
      ),
      'running_km_with_time', (SELECT distance_total FROM running_stats),
      'running_duration_seconds', (SELECT duration_total FROM running_stats),
      'average_pace_seconds_per_km', CASE
        WHEN (SELECT distance_total FROM running_stats) > 0
        THEN round((SELECT duration_total / distance_total FROM running_stats))
        ELSE NULL
      END,
      'average_speed_kmh', CASE
        WHEN (SELECT duration_total FROM running_stats) > 0
        THEN round((SELECT distance_total / duration_total * 3600 FROM running_stats), 2)
        ELSE NULL
      END,
      'vdot_score', CASE
        WHEN (SELECT best_vdot FROM vdot_stats) BETWEEN 10 AND 90
        THEN round((SELECT best_vdot FROM vdot_stats), 1)
        ELSE NULL
      END,
      'activities', coalesce((
        SELECT jsonb_agg(jsonb_build_object(
          'activity_type', activity_type,
          'distance_km', distance_km,
          'activity_date', activity_date,
          'duration_seconds', duration_seconds
        ) ORDER BY activity_date DESC, created_at DESC)
        FROM activity_rows
      ), '[]'::jsonb)
    )
  ELSE NULL END;
$function$;

-- This is intentionally callable by the public browser client because the existing
-- participant access token is the authorization factor. The body validates the token
-- against participant access-token hashes and unexpired, non-revoked dashboard sessions.
REVOKE ALL ON FUNCTION public.get_participant_performance_card(text, text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_participant_performance_card(text, text)
  TO anon, authenticated;
