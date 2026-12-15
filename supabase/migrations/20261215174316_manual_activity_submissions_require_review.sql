-- The active website submits the manual activity form using an approved participant
-- selected by name. Manual entries must wait for organizer review; only evidence
-- mode is eligible for automatic acceptance after the server validates its proof.
CREATE OR REPLACE FUNCTION public.auto_accept_activity_submission()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
begin
  if new.submission_method in ('quick', 'manual') then
    new.review_status := 'pending';
    new.reviewed_by := null;
    new.reviewed_at := null;
    new.review_note := case
      when new.submission_method = 'quick'
        then 'Brzi unos bez dokaza — obavezna provjera organizatora.'
      else 'Ručna prijava aktivnosti — obavezna provjera organizatora.'
    end;
  else
    new.review_status := 'approved';
    new.reviewed_by := null;
    new.reviewed_at := now();
    new.review_note := 'Automatski prihvaćeno sistemom pri prijavi aktivnosti.';
  end if;
  return new;
end;
$function$;
