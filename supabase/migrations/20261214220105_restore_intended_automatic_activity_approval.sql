-- Restore the explicitly selected event policy: valid activity submissions are auto-approved.
create or replace function public.auto_accept_activity_submission()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  new.review_status := 'approved';
  new.reviewed_by := null;
  new.reviewed_at := now();
  new.review_note := 'Automatski prihvaćeno sistemom pri prijavi aktivnosti.';
  return new;
end;
$function$;

revoke all on function public.auto_accept_activity_submission() from public, anon, authenticated;

drop trigger if exists trg_auto_accept_activity_submission on public.activity_submissions;
create trigger trg_auto_accept_activity_submission
before insert on public.activity_submissions
for each row
execute function public.auto_accept_activity_submission();

notify pgrst, 'reload schema';
