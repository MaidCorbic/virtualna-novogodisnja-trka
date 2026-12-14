-- New activity submissions must remain pending until an authorized organizer reviews them.
-- The old BEFORE INSERT trigger overwrote every submitted review_status with 'approved'.
drop trigger if exists trg_auto_accept_activity_submission on public.activity_submissions;
drop function if exists public.auto_accept_activity_submission();
