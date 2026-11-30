create policy "Event admins can delete activity evidence"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'activity-proofs'
  and public.is_event_admin()
);