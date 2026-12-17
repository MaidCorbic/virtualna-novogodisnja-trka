-- System-created checklist entries may exist before the first administrator account.
-- Existing updated_by values are preserved; administrator mutations remain subject to RLS checks.

alter table public.admin_event_checklist
  alter column updated_by drop not null;

comment on column public.admin_event_checklist.updated_by is
  'Administrator who last changed the checklist item; NULL denotes an untouched system-seeded item.';
