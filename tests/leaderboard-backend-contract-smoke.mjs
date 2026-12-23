import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const migration = await readFile(new URL("../supabase/migrations/20261223100000_leaderboard_periods_and_rare_badges.sql", import.meta.url), "utf8");
const participantStatus = await readFile(new URL("../participant-status.js", import.meta.url), "utf8");
const achievementCss = await readFile(new URL("../achievement-medals-premium.css", import.meta.url), "utf8");
const leaderboardJs = await readFile(new URL("../event-extras.js", import.meta.url), "utf8");
const indexHtml = await readFile(new URL("../index.html", import.meta.url), "utf8");
const datesCss = await readFile(new URL("../support-dates.css", import.meta.url), "utf8");
const registrationContrastCss = await readFile(new URL("../registration-opening-contrast.css", import.meta.url), "utf8");

assert.match(migration, /get_public_rankings\([\s\S]*p_period text default 'all'/i,
  "public ranking RPC exposes an optional period without changing existing default behavior");
assert.match(migration, /current_date - 6/i, "seven-day period uses a rolling seven-calendar-day window");
assert.match(migration, /current_date - 29/i, "thirty-day period uses a rolling thirty-calendar-day window");
assert.match(migration, /a\.review_status = 'approved'/i, "period aggregates include approved activities only");
assert.match(migration, /p\.registration_status = 'approved'/i, "public ranking includes approved participants only");
assert.match(migration, /when p\.public_name_consent then p\.full_name/i, "public names still require explicit consent");
assert.match(migration, /public\.participant_has_access\(p\.id, p_access_token\)/i,
  "private badge RPC continues to validate the participant access token");
assert.match(migration, /a\.activity_date between v_event_start_date and least\(v_event_end_date, current_date\)/i,
  "private badge progress is scoped to the configured event dates");
assert.match(migration, /fourteen_day_streak[\s\S]*14::numeric,'legendary'/i,
  "legendary fourteen-day streak has an explicit server-side award criterion");
assert.match(migration, /'fifty_km'[\s\S]*50::numeric,'rare'/i,
  "rare 50-kilometre badge has an explicit server-side award criterion");
assert.match(migration, /returns table \([\s\S]*rarity text/i,
  "badge RPC returns the authoritative rarity field");
assert.match(migration, /security definer[\s\S]*set search_path = ''/i,
  "privileged functions pin an empty search path");
assert.match(migration, /revoke all on function public\.get_public_rankings\(text, integer, integer, text\) from public/i,
  "public ranking RPC privileges are explicitly restricted before grants");
assert.match(migration, /grant execute on function public\.get_public_rankings\(text, integer, integer, text\) to anon, authenticated/i,
  "public ranking RPC is callable by intended public roles");
assert.match(leaderboardJs, /p_period: leaderboardPeriod/,
  "frontend sends the selected period to the server");
assert.match(leaderboardJs, /\[\s*"30d", labels\.last30\s*\]/,
  "frontend exposes the thirty-day period option");
assert.match(participantStatus, /rarity: String\(item\.rarity \|\| ""\)\.toLowerCase\(\)/,
  "private badge UI consumes server-defined rarity");
assert.match(participantStatus, /" is-" \+ badge\.rarity/,
  "badge UI maps backend rarity to its visual tier");
assert.match(achievementCss, /\.participant-badge\.is-legendary:after\{content:"LEGENDARY"\}/,
  "legendary medals have a distinct label");
assert.ok(!indexHtml.includes("\\n  <link rel=\"stylesheet\""),
  "homepage head does not contain a visible literal backslash-n before stylesheet links");
assert.ok(indexHtml.includes("support-dates.css?v=20261223-03"),
  "homepage loads the refreshed date-section stylesheet");
assert.ok(indexHtml.includes("registration-opening-contrast.css?v=20261223-03"),
  "final registration contrast stylesheet is loaded after the other page styles");
assert.ok(registrationContrastCss.includes("#rokovi .date-row.date-registration {") &&
  registrationContrastCss.includes("background: linear-gradient(135deg, #173f5d 0%, #102f49 100%) !important;"),
  "registration opening card has a high-contrast navy background");
assert.ok(registrationContrastCss.includes("#rokovi .date-registration .date-type,") &&
  registrationContrastCss.includes("color: #ffffff !important;\n  font-weight: 900 !important;"),
  "registration opening label is bold white");
assert.ok(registrationContrastCss.includes("#rokovi .date-registration p {") &&
  registrationContrastCss.includes("color: #eaf3f9 !important;\n  font-weight: 700 !important;"),
  "registration opening description is readable and bold");
console.log("PASS leaderboard backend migration contract");
