create or replace function public.admin_reopen_activity_for_review(p_activity_id uuid, p_reason text)
returns jsonb
language plpgsql
security invoker
set search_path = pg_catalog, public
as $$
declare
  current_status text;
begin
  if not public.has_event_admin_permission('activities.review') then
    raise exception 'Nemaš dozvolu za vraćanje aktivnosti na ponovni pregled.' using errcode='42501';
  end if;
  if p_activity_id is null then
    raise exception 'Nije odabrana aktivnost.';
  end if;
  if char_length(btrim(coalesce(p_reason, ''))) < 5 then
    raise exception 'Obrazloženje mora imati najmanje 5 znakova.';
  end if;

  select review_status into current_status
  from public.activity_submissions
  where id = p_activity_id
  for update;

  if not found then
    raise exception 'Aktivnost nije pronađena.';
  end if;
  if current_status not in ('approved', 'rejected') then
    raise exception 'Samo odobrena ili odbijena aktivnost može biti vraćena na ponovni pregled.';
  end if;

  update public.activity_submissions
  set review_status = 'pending',
      review_note = left('Vraćeno na ponovni pregled: ' || btrim(p_reason), 500),
      reviewed_by = auth.uid(),
      reviewed_at = now(),
      updated_at = now()
  where id = p_activity_id;

  return jsonb_build_object('activity_id', p_activity_id, 'previous_status', current_status, 'new_status', 'pending');
end;
$$;

revoke all on function public.admin_reopen_activity_for_review(uuid, text) from public, anon;
grant execute on function public.admin_reopen_activity_for_review(uuid, text) to authenticated;
