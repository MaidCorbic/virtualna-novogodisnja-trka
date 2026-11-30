-- Index the reviewed_by foreign key to keep admin review lookups efficient.
create index if not exists activity_submissions_reviewed_by_idx
  on public.activity_submissions (reviewed_by)
  where reviewed_by is not null;
