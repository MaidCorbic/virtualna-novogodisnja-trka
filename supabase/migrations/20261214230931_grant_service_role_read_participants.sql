-- The activity-email-auth Edge Function uses the service role to look up
-- approved participants before issuing a one-time email verification code.
-- Keep this permission server-side only; do not grant it to anon/authenticated.
GRANT SELECT ON TABLE public.participants TO service_role;
