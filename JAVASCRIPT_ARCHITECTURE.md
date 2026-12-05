# JavaScript architecture

## Browser configuration and data access

- `supabase-config.js` is the single source of truth for the public Supabase URL and publishable key. It contains no privileged credentials.
- `supabase-client.js` creates one shared `supabase-js` client and exports it for page modules. Keep every internal import exactly `./supabase-client.js`; do not append cache-busting query strings to module imports, because the query string changes the module identity and can create multiple Auth clients.
- `public-data.js` owns public event statistics, country statistics, and the consent-safe participant directory. It is loaded when the statistics area approaches the viewport, independently from client initialization.
- `event-config.js` reads only explicitly granted event configuration columns through an RLS-protected query and caches the validated result briefly. Public labels and participant forms use the same schedule.

## Page entry points and lazy modules

The homepage's static scripts are listed in `index.html`. Data-heavy features are loaded by the single IntersectionObserver job loader near the end of the document. Keep selectors and module paths in that loader synchronized with the feature markup.

Admin, diploma, verification, and password-recovery pages have their own module entry points in their respective HTML files. Admin modules must import the canonical Supabase client URL.

## Event schedule and enforcement

- `event_control_settings` is the source of truth for the registration window, event window, maintenance mode, and minimum distance.
- Browser forms fail closed until the public settings RPC returns a validated schedule. Their state is a usability layer, not a security boundary.
- Registration is enforced by the database registration function. Activity delivery is enforced by the `submit-activity` Edge Function and the database activity-date trigger.
- The Edge Function derives the existing 20-day main cohort from the configured event start date. The extended cohort starts on the following day and ends on the configured event end date.
- The trigger-only `SECURITY DEFINER` functions are not directly executable by `anon` or `authenticated`; attached triggers remain active.

## Credentials and deployment

Only the publishable key belongs in browser code. Service-role credentials are read from Edge Function environment variables. Never commit privileged keys to this repository.

Database changes belong in `supabase/migrations`. When a migration adds or changes an Edge Function contract, deploy the matching Edge Function and run the database verification query.

## Verification

The `site-smoke.yml` workflow type-checks every Supabase Edge Function and exercises the site in Chromium at desktop and mobile widths. When changing lazy-loaded modules, update or extend the smoke test so the affected section is actually entered and initialized before assertions are made.
