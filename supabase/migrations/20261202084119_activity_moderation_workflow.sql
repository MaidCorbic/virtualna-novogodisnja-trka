-- Activity moderation workflow: assignments, appeals, evidence review and trend analytics.
alter table public.activity_submissions
  add column if not exists assigned_to uuid references auth.users(id) on delete set null,
  add column if not exists assigned_at timestamptz,
  add column if not exists assigned_by uuid references auth.users(id) on delete set null,
  add column if not exists evidence_review_status text not null default 'unreviewed',
  add column if not exists evidence_review_note text,
  add column if not exists evidence_reviewed_at timestamptz,
  add column if not exists evidence_reviewed_by uuid references auth.users(id) on delete set null,
  add column if not exists evidence_fingerprint text;

alter table public.activity_submissions drop constraint if exists activity_submissions_evidence_review_status_check;
alter table public.activity_submissions add constraint activity_submissions_evidence_review_status_check
  check (evidence_review_status in ('unreviewed','verified','needs_review','suspicious'));

create index if not exists activity_submissions_assigned_to_status_idx
  on public.activity_submissions (assigned_to, review_status, created_at desc);
create index if not exists activity_submissions_evidence_fingerprint_idx
  on public.activity_submissions (evidence_fingerprint) where evidence_fingerprint is not null;

create table if not exists public.activity_appeals (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references public.activity_submissions(id) on delete cascade,
  participant_id uuid not null references public.participants(id) on delete cascade,
  appeal_message text not null check (char_length(btrim(appeal_message)) between 10 and 1500),
  new_proof_object_path text,
  status text not null default 'pending' check (status in ('pending','in_review','accepted','rejected')),
  resolution_note text,
  created_by uuid not null references auth.users(id),
  reviewed_by uuid references auth.users(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists activity_appeals_status_created_idx on public.activity_appeals (status, created_at desc);
create index if not exists activity_appeals_activity_idx on public.activity_appeals (activity_id, created_at desc);

alter table public.activity_appeals enable row level security;
drop policy if exists "Activity admins can read appeals" on public.activity_appeals;
create policy "Activity admins can read appeals" on public.activity_appeals for select to authenticated
  using (public.has_event_admin_permission('activities.read'));
drop policy if exists "Activity reviewers can record appeals" on public.activity_appeals;
create policy "Activity reviewers can record appeals" on public.activity_appeals for insert to authenticated
  with check (public.has_event_admin_permission('activities.review') and created_by=(select auth.uid())
    and exists(select 1 from public.activity_submissions a where a.id=activity_id and a.participant_id=participant_id));
drop policy if exists "Activity reviewers can resolve appeals" on public.activity_appeals;
create policy "Activity reviewers can resolve appeals" on public.activity_appeals for update to authenticated
  using (public.has_event_admin_permission('activities.review'))
  with check (public.has_event_admin_permission('activities.review'));
grant select,insert,update on public.activity_appeals to authenticated;
revoke all on public.activity_appeals from anon;

create or replace function public.admin_activity_trends(p_from date default date '2026-12-15',p_to date default date '2027-01-03')
returns jsonb language plpgsql stable security definer set search_path=public,pg_temp as $function$
declare result jsonb;
begin
 if auth.uid() is null or not (public.has_event_admin_permission('activities.read') or public.has_event_admin_permission('analytics.read')) then
  raise exception 'Administrator access required' using errcode='42501';
 end if;
 if p_from is null or p_to is null or p_to<p_from or p_to-p_from>366 then raise exception 'Neispravan period analize.'; end if;
 select coalesce(jsonb_agg(jsonb_build_object('activity_date',d.day,'total',coalesce(a.total,0),'km',coalesce(a.km,0),
  'pending',coalesce(a.pending,0),'approved',coalesce(a.approved,0),'rejected',coalesce(a.rejected,0)) order by d.day),'[]'::jsonb)
 into result from generate_series(p_from,p_to,interval '1 day') d(day)
 left join (select activity_date,count(*) total,coalesce(sum(distance_km),0) km,
  count(*) filter(where review_status='pending') pending,count(*) filter(where review_status='approved') approved,
  count(*) filter(where review_status='rejected') rejected from public.activity_submissions
  where activity_date between p_from and p_to group by activity_date) a on a.activity_date=d.day::date;
 return result;
end;$function$;
revoke all on function public.admin_activity_trends(date,date) from public,anon;
grant execute on function public.admin_activity_trends(date,date) to authenticated;
comment on table public.activity_appeals is 'Administratorska evidencija žalbi učesnika na odluke o prijavljenim aktivnostima.';
comment on column public.activity_submissions.evidence_fingerprint is 'SHA-256 otisak dokaza radi prepoznavanja identičnih fajlova.';
