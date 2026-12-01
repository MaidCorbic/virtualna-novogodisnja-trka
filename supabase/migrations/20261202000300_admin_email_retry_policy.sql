drop policy if exists "Event admins retry email outbox" on public.email_outbox;
create policy "Event admins retry email outbox" on public.email_outbox for update to authenticated
using(public.is_event_admin()) with check(public.is_event_admin());