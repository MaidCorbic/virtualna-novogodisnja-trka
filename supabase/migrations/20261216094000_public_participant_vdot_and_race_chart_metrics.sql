-- Consistent, permission-safe VDOT estimates for the public participant directory.
-- A VDOT is only returned when an approved running activity has both a plausible
-- distance and a recorded elapsed time. No estimate is inferred from kilometres alone.

CREATE OR REPLACE FUNCTION public.get_public_participant_activity_card(p_participant_code text)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $function$
  WITH target AS (
    SELECT p.id, p.full_name, p.bib_number,
           nullif(btrim(p.club_name), '') AS club_name,
           ecs.event_start_date, ecs.event_end_date
    FROM public.participants p
    CROSS JOIN public.event_control_settings ecs
    WHERE ecs.id = true
      AND p.participant_code = p_participant_code
      AND p.registration_status = 'approved'
      AND p.public_name_consent IS TRUE
    LIMIT 1
  ),
  activity_rows AS (
    SELECT a.activity_type, a.distance_km, a.activity_date, a.duration_seconds, a.created_at
    FROM public.activity_submissions a
    JOIN target t ON t.id = a.participant_id
    WHERE a.review_status = 'approved'
      AND a.activity_date BETWEEN t.event_start_date AND t.event_end_date
    ORDER BY a.activity_date DESC, a.created_at DESC
  ),
  running_stats AS (
    SELECT
      sum(duration_seconds)::numeric AS duration_total,
      sum(distance_km)::numeric AS distance_total
    FROM activity_rows
    WHERE activity_type = 'running' AND duration_seconds IS NOT NULL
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
      'display_name', (SELECT full_name FROM target),
      'bib_number', (SELECT bib_number FROM target),
      'club_name', (SELECT club_name FROM target),
      'event_start_date', (SELECT event_start_date FROM target),
      'event_end_date', (SELECT event_end_date FROM target),
      'total_km', coalesce((SELECT sum(distance_km) FROM activity_rows), 0),
      'activity_count', (SELECT count(*) FROM activity_rows),
      'running_km_with_time', coalesce((SELECT distance_total FROM running_stats), 0),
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
      'estimated_vo2max', CASE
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

CREATE OR REPLACE FUNCTION public.search_public_participant_directory_with_vdot(p_query text)
RETURNS TABLE(
  participant_code text,
  display_name text,
  bib_number integer,
  vdot_score numeric
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $function$
  SELECT
    p.participant_code,
    p.full_name AS display_name,
    p.bib_number,
    CASE
      WHEN best.best_vdot BETWEEN 10 AND 90 THEN round(best.best_vdot, 1)
      ELSE NULL
    END AS vdot_score
  FROM public.participants p
  CROSS JOIN public.event_control_settings ecs
  LEFT JOIN LATERAL (
    SELECT max(
      (
        -4.60
        + 0.182258 * ((a.distance_km * 1000.0) / (a.duration_seconds / 60.0))
        + 0.000104 * power((a.distance_km * 1000.0) / (a.duration_seconds / 60.0), 2)
      ) / (
        0.8
        + 0.1894393 * exp(-0.012778 * (a.duration_seconds / 60.0))
        + 0.2989558 * exp(-0.1932605 * (a.duration_seconds / 60.0))
      )
    ) AS best_vdot
    FROM public.activity_submissions a
    WHERE a.participant_id = p.id
      AND a.review_status = 'approved'
      AND a.activity_type = 'running'
      AND a.duration_seconds BETWEEN 120 AND 36000
      AND a.distance_km BETWEEN 1.5 AND 42.2
      AND a.activity_date BETWEEN ecs.event_start_date AND ecs.event_end_date
  ) best ON TRUE
  WHERE ecs.id = true
    AND p.registration_status = 'approved'
    AND p.public_name_consent IS TRUE
    AND length(trim(coalesce(p_query, ''))) >= 2
    AND length(trim(coalesce(p_query, ''))) <= 80
    AND NOT EXISTS (
      SELECT 1
      FROM regexp_split_to_table(trim(p_query), '[[:space:]]+') AS part(token)
      WHERE extensions.unaccent(lower(p.full_name))
        NOT LIKE '%' || extensions.unaccent(lower(part.token)) || '%'
    )
  ORDER BY p.full_name
  LIMIT 15;
$function$;

REVOKE ALL ON FUNCTION public.search_public_participant_directory_with_vdot(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.search_public_participant_directory_with_vdot(text) TO service_role;
