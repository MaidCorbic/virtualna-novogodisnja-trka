import { chromium } from "playwright";
import assert from "node:assert/strict";

const base = process.env.BASE_URL || "http://127.0.0.1:4173/";
const browser = await chromium.launch({ headless: true });
const failures = [];

const supabaseStub = [
  "let signedIn = false, aal = 'aal1', hasFactor = location.search.includes('mfa=1'), pendingFactor = false;",
  "const session = { access_token: 'smoke-token', user: { id: 'smoke-admin', email: 'admin@example.com' } };",
  "function queryResult(table, operation) {",
  "  if (table === 'event_community_goal') return { data: { id: 1, target_km: 5000, headline: 'Zajedno do 5.000 kilometara', updated_at: new Date().toISOString() }, error: null, count: 1 };",
  "  if (operation === 'single') return { data: { id: 'mock-id' }, error: null, count: 1 };",
  "  return { data: [], error: null, count: 0 };",
  "}",
  "function from(table) {",
  "  let operation = 'select';",
  "  const q = {",
  "    select() { return this; },",
  "    update() { operation = 'update'; return this; },",
  "    insert() { operation = 'insert'; return this; },",
  "    upsert() { operation = 'upsert'; return this; },",
  "    delete() { operation = 'delete'; return this; },",
  "    eq() { return this; }, or() { return this; }, order() { return this; }, range() { return this; }, limit() { return this; },",
  "    single() { return Promise.resolve(queryResult(table, 'single')); },",
  "    then(resolve, reject) { return Promise.resolve(queryResult(table, operation)).then(resolve, reject); }",
  "  };",
  "  return q;",
  "}",
  "const auth = {",
  "  getSession: async () => ({ data: { session: signedIn ? session : null }, error: null }),",
  "  signInWithPassword: async () => { signedIn = true; return { data: { user: session.user, session }, error: null }; },",
  "  signOut: async () => { signedIn = false; return { error: null }; },",
  "  onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),",
  "  mfa: {",
  "    getAuthenticatorAssuranceLevel: async () => ({ data: { currentLevel: aal, nextLevel: hasFactor && aal !== 'aal2' ? 'aal2' : aal }, error: null }),",
  "    listFactors: async () => ({ data: { totp: hasFactor ? [{ id: 'verified-factor', status: 'verified', friendly_name: 'Smoke TOTP', created_at: new Date().toISOString() }] : (pendingFactor ? [{ id: 'pending-factor', status: 'unverified', friendly_name: 'Pending TOTP' }] : []), phone: [] }, error: null }),",
  "    enroll: async () => { pendingFactor = true; return { data: { id: 'pending-factor', totp: { qr_code: 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%221%22 height=%221%22/%3E', secret: 'SMOKESECRET123' } }, error: null }; },",
  "    challenge: async () => ({ data: { id: 'smoke-challenge' }, error: null }),",
  "    verify: async () => { hasFactor = true; pendingFactor = false; aal = 'aal2'; return { data: { id: 'verified-factor' }, error: null }; }",
  "  }",
  "};",
  "const rpc = async (name) => {",
  "  const values = {",
  "    is_event_admin: true,",
  "    admin_get_my_permissions: { is_super_admin: true, 'participants.read': true, 'registrations.manage': true, 'activities.read': true, 'activities.review': true, 'support.read': true, 'support.manage': true, 'diplomas.manage': true, 'analytics.read': true, 'audit.read': true, 'system.read': true, 'clubs.manage': true },",
  "    admin_dashboard_summary: { participants_total: 2, participants_approved: 1, participants_pending: 1, activities_pending: 0, total_activities: 0, approved_km: 0, contact_new: 0 },",
  "    admin_advanced_analytics: { top_finishers: [], countries: [] },",
  "    admin_activity_sla_metrics: { pending_over_24h: 0, pending_over_48h: 0, average_review_hours: null, moderators: [] },",
  "    admin_activity_risk_overview: [], admin_activity_trends: [], admin_activity_duplicate_flags: [],",
  "    admin_club_stats: [], admin_diploma_candidates: [], admin_list_user_roles: [], admin_list_assignable_users: [],",
  "    admin_get_event_analytics_range: { event_start_date: '2026-12-15', event_end_date: '2027-01-15' },",
  "    admin_get_event_control_settings: { event_name: 'Smoke event', event_start_date: '2026-12-15', event_end_date: '2027-01-15', registration_start_date: '2026-12-01', registration_end_date: '2027-01-15', min_distance_km: 4, maintenance_mode: false, maintenance_message: 'Privremeno održavanje sistema.', updated_at: new Date().toISOString() },",
  "    get_public_community_goal: { target_km: 5000, approved_km: 0, progress_percent: 0 },",
  "    admin_write_audit_log: 1, admin_reopen_activity_for_review: {}, admin_bulk_update_activities: {},",
  "    admin_update_event_control_settings: {}, admin_issue_certificate: {}, admin_revoke_certificate: {}",
  "  };",
  "  return { data: Object.prototype.hasOwnProperty.call(values, name) ? values[name] : [], error: null };",
  "};",
  "export const raceSupabase = {",
  "  auth, rpc, from,",
  "  storage: { from: () => ({ list: async () => ({ data: [], error: null }), createSignedUrl: async () => ({ data: { signedUrl: 'https://example.com/signed' }, error: null }) }) }",
  "};"
].join("\n");

async function makePage(width, mfa = false) {
  const context = await browser.newContext({ viewport: { width, height: 900 }, isMobile: width <= 760, hasTouch: width <= 760 });
  const page = await context.newPage();
  page.on("pageerror", error => { failures.push(width + ": " + error.message); console.error("ADMIN_PAGE_ERROR " + error.stack); });
  page.on("console", message => { if (message.type() === "error") console.error("ADMIN_CONSOLE_ERROR " + message.text()); });
  await page.route("**/supabase-client.js*", route => route.fulfill({ status: 200, contentType: "text/javascript", body: supabaseStub }));
  const url = new URL("admin-v2/index.html" + (mfa ? "?mfa=1" : ""), base).toString();
  const response = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30000 });
  assert.ok(response && response.ok(), "Admin v2 page responds at " + width + "px");
  await page.locator("#login-form").waitFor({ state: "visible", timeout: 10000 });
  return { context, page };
}

async function login(page, expectMfa = false) {
  await page.locator("#login-email").fill("admin@example.com");
  await page.locator("#login-password").fill("non-secret-test-input");
  await page.locator("#login-submit").click();
  if (expectMfa) {
    await page.locator("#login-mfa-panel").waitFor({ state: "visible", timeout: 5000 });
    await page.locator("#login-mfa-code").fill("123456");
    await page.locator("#login-mfa-verify").click();
  }
  try {
    await page.locator("#login-screen").waitFor({ state: "hidden", timeout: 10000 });
  } catch (error) {
    const message = await page.locator("#login-message").textContent().catch(() => "");
    throw new Error("Admin login smoke failed. UI message: " + message + ". Browser errors: " + failures.join(" | ") + ". " + error.message);
  }
}

async function inspectAllViews(page) {
  const names = ["overview","participants","activities","messages","diplomas","appeals","clubs","notices","email","roles","security","community","checklist","analytics","operations","audit"];
  for (const name of names) {
    await page.locator('.nav-item[data-view="' + name + '"]').click();
    await page.locator("#view-" + name + ".active").waitFor({ state: "visible", timeout: 5000 });
  }
  assert.equal(await page.locator("#view-email").count(), 1, "Email center is present");
  assert.equal(await page.locator("#view-roles").count(), 1, "Role center is present");
  assert.equal(await page.locator("#view-security").count(), 1, "Security center is present");
  assert.equal(await page.locator("#view-community").count(), 1, "Community center is present");
  assert.equal(await page.locator("#view-checklist").count(), 1, "Event checklist is present");
  await page.locator('.nav-item[data-view="activities"]').click();
  await page.waitForFunction(() =>
    document.querySelector("#activity-trends-from")?.value === "2026-12-15" &&
    document.querySelector("#activity-trends-to")?.value === "2027-01-15"
  );
  assert.equal(await page.locator("#activity-trends-from").inputValue(), "2026-12-15", "Analytics start date comes from the restricted date-range RPC");
  assert.equal(await page.locator("#activity-trends-to").inputValue(), "2027-01-15", "Analytics end date comes from the restricted date-range RPC");
  await page.locator('.nav-item[data-view="operations"]').click();
  await page.locator("#operations-backup-panel").waitFor({ state: "visible", timeout: 5000 });
  await page.locator("#operations-campaign-panel").waitFor({ state: "visible", timeout: 5000 });
}

try {
  const desktop = await makePage(1440, false);
  await login(desktop.page);
  await inspectAllViews(desktop.page);
  await desktop.page.locator("#theme-toggle").click();
  assert.equal(await desktop.page.locator("html").getAttribute("data-theme"), "dark", "Dark theme can be enabled");
  assert.equal(await desktop.page.locator("#theme-toggle").getAttribute("aria-pressed"), "true", "Theme toggle exposes its state");
  await desktop.page.locator("#theme-toggle").click();
  assert.equal(await desktop.page.locator("html").getAttribute("data-theme"), "light", "Light theme can be restored");
  desktop.page.on("dialog", dialog => dialog.accept());
  await desktop.page.locator('.nav-item[data-view="notices"]').click();
  await desktop.page.locator("#notice-create").click();
  await desktop.page.locator("#notice-title").fill("Smoke test obavijest");
  await desktop.page.locator("#notice-message").fill("Testna javna obavijest za provjeru forme.");
  await desktop.page.locator("#notice-save").click();
  await desktop.page.locator("#notice-dialog").waitFor({ state: "hidden", timeout: 5000 });
  await desktop.page.locator('.nav-item[data-view="community"]').click();
  await desktop.page.locator("#challenge-title").fill("Smoke dnevni izazov");
  await desktop.page.locator("#challenge-date").fill("2026-12-20");
  await desktop.page.locator("#challenge-description").fill("Testni opis dnevnog izazova.");
  await desktop.page.locator("#challenge-form").evaluate(form => form.requestSubmit());
  await desktop.page.waitForFunction(() => document.querySelector("#challenge-title").value === "");
  await desktop.page.locator('.nav-item[data-view="security"]').click();
  await desktop.page.locator("#mfa-enroll-button").click();
  await desktop.page.locator("#mfa-enroll-panel").waitFor({ state: "visible", timeout: 5000 });
  await desktop.page.locator("#mfa-verify-code").fill("123456");
  await desktop.page.locator("#mfa-verify-button").click();
  await desktop.page.locator("#mfa-enroll-panel").waitFor({ state: "hidden", timeout: 5000 });
  assert.ok((await desktop.page.locator("#mfa-enrollment-status").textContent()).includes("TOTP"), "MFA factor list updates after enrollment");
  await desktop.page.screenshot({ path: "artifacts/admin-v2-desktop.png", fullPage: true });
  await desktop.context.close();

  const mfaLogin = await makePage(390, true);
  await login(mfaLogin.page, true);
  assert.equal(await mfaLogin.page.locator("#login-screen").isVisible(), false, "MFA challenge unlocks the dashboard");
  await mfaLogin.page.screenshot({ path: "artifacts/admin-v2-mfa-mobile.png", fullPage: true });
  await mfaLogin.context.close();

  for (const width of [320, 390, 768, 1024, 1440]) {
    const { context, page } = await makePage(width, false);
    await login(page);
    const layout = await page.evaluate(() => ({ width: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth }));
    assert.ok(layout.scroll <= layout.width + 1, "No horizontal overflow at " + width + "px: " + JSON.stringify(layout));
    if (width <= 760) {
      await page.locator("#mobile-menu").click();
      assert.equal(await page.locator("#sidebar").evaluate(el => el.classList.contains("open")), true, "Mobile navigation opens at " + width + "px");
      assert.equal(await page.locator("#mobile-menu").getAttribute("aria-expanded"), "true", "Mobile navigation announces its expanded state");
      await page.keyboard.press("Escape");
      assert.equal(await page.locator("#sidebar").evaluate(el => el.classList.contains("open")), false, "Escape closes mobile navigation");
      await page.locator("#mobile-menu").click();
      await page.locator('.nav-item[data-view="participants"]').click();
      assert.equal(await page.locator("#sidebar").evaluate(el => el.classList.contains("open")), false, "Mobile navigation closes after selection");
    }
    await context.close();
  }
  if (failures.length) throw new Error(failures.join("\n"));
  console.log("PASS: Admin v2 auth, MFA challenge/enrollment, all modules and responsive widths 320–1440px.");
} finally {
  await browser.close();
}
