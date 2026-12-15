-- The public finisher wall has been retired. Remove its read-only RPC.
-- Certificate issuance and participant achievement workflows remain intact.
drop function if exists public.get_public_finisher_wall();