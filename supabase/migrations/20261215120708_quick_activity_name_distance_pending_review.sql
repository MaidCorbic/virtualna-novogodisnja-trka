-- Adds the quick name-and-distance submission option.
-- The function is service-role-only and only resolves an exact, approved participant.
-- The quick path is always held for manual organizer review.
alter table public.activity_submissions
  drop constraint if exists activity_submissions_submission_method_check;
alter table public.activity_submissions
  add constraint activity_submissions_submission_method_check
  check (submission_method in ('evidence', 'manual', 'quick'));

create or replace function public.resolve_quick_activity_participant(p_full_name text)
returns table(participant_id uuid, registration_status text, registration_date date)
language sql
stable
security definer
set search_path = ''
as $function$
  select p.id,
         p.registration_status,
         (p.created_at at time zone 'Europe/Sarajevo')::date
  from public.participants p
  where p.registration_status = 'approved'
    and lower(btrim(p.full_name)) = lower(btrim(coalesce(p_full_name, '')))
    and char_length(btrim(coalesce(p_full_name, ''))) between 2 and 120
  order by p.created_at asc, p.participant_code asc
  limit 2;
$function$;

revoke all on function public.resolve_quick_activity_participant(text) from public, anon, authenticated;
grant execute on function public.resolve_quick_activity_participant(text) to service_role;

create or replace function public.auto_accept_activity_submission()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if new.submission_method = 'quick' then
    new.review_status := 'pending';
    new.reviewed_by := null;
    new.reviewed_at := null;
    new.review_note := 'Brzi unos bez dokaza — obavezna provjera organizatora.';
  else
    new.review_status := 'approved';
    new.reviewed_by := null;
    new.reviewed_at := now();
    new.review_note := 'Automatski prihvaćeno sistemom pri prijavi aktivnosti.';
  end if;
  return new;
end;
$function$;

revoke all on function public.auto_accept_activity_submission() from public, anon, authenticated;
notify pgrst, 'reload schema';
