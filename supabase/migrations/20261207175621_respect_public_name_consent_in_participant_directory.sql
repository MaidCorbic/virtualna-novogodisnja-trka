CREATE OR REPLACE FUNCTION public.get_public_approved_participants()
RETURNS TABLE(
  display_name text,
  age smallint,
  club_name text,
  country text,
  registration_status text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $function$
  SELECT
    CASE
      WHEN p.public_name_consent IS TRUE THEN p.full_name
      ELSE (
        SELECT string_agg(left(w.word, 1) || '.', ' ' ORDER BY w.ordinality)
        FROM unnest(regexp_split_to_array(trim(p.full_name), '\s+'))
          WITH ORDINALITY AS w(word, ordinality)
      )
    END,
    CASE WHEN p.public_name_consent IS TRUE THEN p.age ELSE NULL::smallint END,
    CASE WHEN p.public_name_consent IS TRUE THEN p.club_name ELSE NULL::text END,
    CASE WHEN p.public_name_consent IS TRUE THEN p.country ELSE NULL::text END,
    p.registration_status
  FROM public.participants p
  WHERE p.registration_status = 'approved'
  ORDER BY p.created_at DESC;
$function$;
