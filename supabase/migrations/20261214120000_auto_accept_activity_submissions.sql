-- Automatically accept every valid activity submission without administrator approval.
-- The existing finisher trigger then counts these approved kilometres and issues the
-- certificate once the participant reaches the event threshold (minimum 4 km).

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

-- Convert any existing waiting submissions to the same automatic-acceptance flow.
update public.activity_submissions
   set review_status = 'approved',
       reviewed_by = null,
       reviewed_at = coalesce(reviewed_at, now()),
       review_note = coalesce(review_note, 'Automatski prihvaćeno sistemom pri prijavi aktivnosti.')
 where review_status = 'pending';

notify pgrst, 'reload schema';
