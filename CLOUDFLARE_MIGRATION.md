# Cloudflare migration — staged preview

## Current state

The production site remains on GitHub Pages. This branch adds an **opt-in static preview deployment** only. It does not change the production URL, Supabase configuration, database, authentication, uploads, or existing data.

## Stage 1 — static hosting preview

1. Create a Cloudflare account and open Workers & Pages.
2. Create a Pages project named `virtualna-novogodisnja-trka`.
3. Create an API token with the minimum permissions needed to deploy Cloudflare Pages.
4. In GitHub repository Settings → Secrets and variables → Actions, add:
   - `CLOUDFLARE_API_TOKEN`
   - `CLOUDFLARE_ACCOUNT_ID`
5. Merge this branch after review, then run **Deploy Cloudflare Pages preview** manually from GitHub Actions.
6. Verify the generated `pages.dev` preview on desktop and mobile.

This stage only publishes the current static files. Dynamic features still call the existing Supabase backend and therefore may continue to be unavailable while Supabase is unhealthy.

## Stage 2 — backend and data migration (not yet implemented)

The repository uses considerably more than a simple database:
- PostgreSQL schema and a large sequence of migrations, including stored procedures/RPCs, triggers, indexes and row-level security policies;
- Supabase Auth, including administrator access and MFA;
- private Storage buckets and uploaded evidence/media;
- numerous Edge Functions;
- realtime/community features and scheduled cleanup/email workflows.

Cloudflare D1 is SQLite-based and does not directly run PostgreSQL PL/pgSQL, Supabase RLS, Auth, or Realtime. A complete move therefore requires a deliberate backend rewrite and data conversion; it is not safe to point the current frontend at an empty D1 database.

Before moving any live records, obtain a verified database export, an Auth-user export/migration plan, and a complete Storage inventory/export. The existing Supabase project must remain intact until all counts, relationships, files, permissions, and user access have been validated on the replacement.

## Important constraints

- Do not put Supabase service-role keys, database passwords, Cloudflare secrets, or other private credentials in Git.
- Do not disable or delete the existing Supabase project.
- Do not switch the public domain until the preview and backend have passed the full functional and security test suite.
- Cloudflare free-tier quotas apply; confirm actual usage against current plan limits before relying on the free tier.
