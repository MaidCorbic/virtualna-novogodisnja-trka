BEGIN;

CREATE SEQUENCE public.participant_bib_number_seq
  AS integer START WITH 1 INCREMENT BY 1 NO MINVALUE NO MAXVALUE CACHE 1;

ALTER TABLE public.participants ADD COLUMN bib_number integer;

WITH numbered AS (
  SELECT id,
    row_number() OVER (ORDER BY created_at ASC, participant_code ASC)::integer AS bib_number
  FROM public.participants
)
UPDATE public.participants AS p
SET bib_number = numbered.bib_number
FROM numbered
WHERE p.id = numbered.id;

SELECT setval(
  'public.participant_bib_number_seq',
  COALESCE((SELECT max(bib_number) FROM public.participants), 1),
  EXISTS (SELECT 1 FROM public.participants)
);

ALTER TABLE public.participants
  ALTER COLUMN bib_number SET DEFAULT nextval('public.participant_bib_number_seq');
ALTER SEQUENCE public.participant_bib_number_seq
  OWNED BY public.participants.bib_number;
ALTER TABLE public.participants ALTER COLUMN bib_number SET NOT NULL;
ALTER TABLE public.participants
  ADD CONSTRAINT participants_bib_number_unique UNIQUE (bib_number);

COMMENT ON COLUMN public.participants.bib_number IS
  'Jedinstveni startni broj učesnika; dodjeljuje se automatski redoslijedom registracije i nikada se ne reciklira.';

DROP FUNCTION IF EXISTS public.get_public_rankings(text, integer, integer);

CREATE FUNCTION public.get_public_rankings(
  p_sort_by text DEFAULT 'km',
  p_limit integer DEFAULT 6,
  p_offset integer DEFAULT 0
)
RETURNS TABLE(
  rank_no bigint,
  display_name text,
  bib_number integer,
  total_km numeric,
  activity_count bigint,
  colour_key text,
  colour_hue integer,
  club_name text,
  total_count bigint,
  is_new boolean
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO ''
AS $function$
  WITH event_window AS (
    SELECT ecs.event_start_date, ecs.event_end_date
    FROM public.event_control_settings AS ecs
    WHERE ecs.id = true
  ),
  registered_participants AS (
    SELECT
      p.id, p.created_at, p.participant_code, p.bib_number,
      p.public_name_consent, p.full_name,
      CASE WHEN p.public_name_consent THEN nullif(trim(p.club_name), '') ELSE NULL END AS public_club_name,
      md5(p.participant_code) AS stable_colour_key,
      (row_number() OVER (ORDER BY p.created_at ASC, p.participant_code ASC) - 1)::bigint AS colour_index
    FROM public.participants AS p
    WHERE p.registration_status = 'approved'
  ),
  totals AS (
    SELECT
      p.id, p.created_at, p.participant_code, p.bib_number,
      p.stable_colour_key,
      mod(p.colour_index * 137, 360)::integer AS stable_colour_hue,
      CASE WHEN p.public_name_consent THEN p.full_name
           ELSE 'Učesnik ' || right(p.participant_code, 4) END AS label,
      p.public_club_name,
      coalesce(sum(a.distance_km), 0)::numeric(12,2) AS km,
      count(a.id)::bigint AS activity_total
    FROM registered_participants AS p
    CROSS JOIN event_window AS ew
    LEFT JOIN public.activity_submissions AS a
      ON a.participant_id = p.id
     AND a.review_status = 'approved'
     AND a.activity_date BETWEEN ew.event_start_date AND ew.event_end_date
    GROUP BY
      p.id, p.created_at, p.participant_code, p.bib_number,
      p.stable_colour_key, p.colour_index, p.full_name,
      p.public_name_consent, p.public_club_name
  ),
  ranked AS (
    SELECT
      row_number() OVER (
        ORDER BY
          CASE WHEN lower(coalesce(p_sort_by, 'km')) = 'activities' THEN activity_total ELSE km END DESC,
          CASE WHEN lower(coalesce(p_sort_by, 'km')) = 'activities' THEN km ELSE activity_total END DESC,
          created_at ASC, participant_code ASC
      )::bigint AS rank_no,
      count(*) OVER ()::bigint AS total_count,
      label, bib_number, km, activity_total,
      stable_colour_key, stable_colour_hue, public_club_name,
      (created_at >= now() - interval '24 hours' AND created_at <= now()) AS is_new
    FROM totals AS p
  )
  SELECT
    rank_no, label, bib_number, km, activity_total,
    stable_colour_key, stable_colour_hue, public_club_name, total_count, is_new
  FROM ranked
  ORDER BY rank_no
  LIMIT greatest(1, least(coalesce(p_limit, 6), 50))
  OFFSET greatest(0, coalesce(p_offset, 0));
$function$;

REVOKE ALL ON FUNCTION public.get_public_rankings(text, integer, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_rankings(text, integer, integer) TO anon, authenticated;

COMMIT;
