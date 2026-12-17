-- Apply the hardened daily-challenge policies after the table exists.
-- The table and baseline policies are created in 20261202150000_event_daily_challenges_and_volunteer_program.sql.

drop policy if exists "Public can read published daily challenges" on public.event_daily_challenges;
drop policy if exists "Public can read published event challenges" on public.event_daily_challenges;
drop policy if exists "Event admins manage daily challenges" on public.event_daily_challenges;

create policy "Anon can read published event challenges"
on public.event_daily_challenges for select to anon
using (is_published = true and challenge_date between date '2026-12-15' and date '2027-01-15');

create policy "Authenticated can read published challenges or administer"
on public.event_daily_challenges for select to authenticated
using (
  (is_published = true and challenge_date between date '2026-12-15' and date '2027-01-15')
  or public.has_event_admin_permission('activities.review')
);

create policy "Event admins insert daily challenges"
on public.event_daily_challenges for insert to authenticated
with check (public.has_event_admin_permission('activities.review'));

create policy "Event admins update daily challenges"
on public.event_daily_challenges for update to authenticated
using (public.has_event_admin_permission('activities.review'))
with check (public.has_event_admin_permission('activities.review'));

create policy "Event admins delete daily challenges"
on public.event_daily_challenges for delete to authenticated
using (public.has_event_admin_permission('activities.review'));
