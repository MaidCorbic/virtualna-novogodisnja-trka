-- Store a separately optimized, private gallery rendition for approved participant portraits.
-- Existing original photos and evidence files are left untouched.
alter table public.activity_submissions
  add column if not exists photo_thumbnail_object_path text;

create index if not exists activity_submissions_gallery_idx
  on public.activity_submissions (review_status, created_at desc)
  where photo_thumbnail_object_path is not null;
