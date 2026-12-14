-- The submit-activity Edge Function uses the service_role client to
-- reserve and recover idempotent activity submissions.
-- Grant only the server-side role the required table privileges.
GRANT SELECT, INSERT, UPDATE, DELETE
ON TABLE public.activity_submission_requests
TO service_role;
