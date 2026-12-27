-- Record the time at which a participant withdraws public portrait-photo consent.
-- This does not delete originals, evidence, or thumbnails.
alter table public.participants
  add column if not exists public_photo_consent_withdrawn_at timestamptz;
