grant select, update on public.admin_notifications to authenticated;
grant select, update on public.email_outbox to authenticated;
grant select, insert on public.admin_security_events to authenticated;
grant usage, select on sequence public.admin_security_events_id_seq to authenticated;