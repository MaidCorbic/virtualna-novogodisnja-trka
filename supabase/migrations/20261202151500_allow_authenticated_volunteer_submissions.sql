drop policy if exists "Public can submit volunteer applications" on public.event_volunteer_applications;
create policy "Public can submit volunteer applications"
on public.event_volunteer_applications for insert to anon, authenticated
with check (status='pending' and reviewed_by is null and reviewed_at is null and admin_note is null and consent=true);
grant insert on public.event_volunteer_applications to anon, authenticated;