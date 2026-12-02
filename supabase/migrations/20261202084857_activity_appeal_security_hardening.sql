drop policy if exists "Activity reviewers can resolve appeals" on public.activity_appeals;
create policy "Activity reviewers can resolve appeals" on public.activity_appeals for update to authenticated
 using (public.has_event_admin_permission('activities.review'))
 with check (public.has_event_admin_permission('activities.review') and reviewed_by=(select auth.uid()));

drop policy if exists "Activity reviewers can record appeals" on public.activity_appeals;
create policy "Activity reviewers can record appeals" on public.activity_appeals for insert to authenticated
 with check (public.has_event_admin_permission('activities.review') and created_by=(select auth.uid())
  and submission_source='admin' and status='pending'
  and exists(select 1 from public.activity_submissions a where a.id=activity_id and a.participant_id=participant_id));

revoke update on public.activity_appeals from authenticated;
grant update(status,resolution_note,reviewed_by,reviewed_at,updated_at) on public.activity_appeals to authenticated;

alter table public.activity_appeals drop constraint if exists activity_appeals_resolution_note_check;
alter table public.activity_appeals add constraint activity_appeals_resolution_note_check
 check (status not in ('accepted','rejected') or (resolution_note is not null and char_length(btrim(resolution_note))>=3 and reviewed_by is not null and reviewed_at is not null));

drop policy if exists "Event admins can upload appeal evidence" on storage.objects;
create policy "Event admins can upload appeal evidence" on storage.objects for insert to authenticated
 with check (bucket_id='activity-proofs' and name like 'appeals/%' and public.is_event_admin());
