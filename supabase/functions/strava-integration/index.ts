import { createClient } from "npm:@supabase/supabase-js@2";

const SITE = "https://maidcorbic.github.io/virtualna-novogodisnja-trka/";
const ORIGIN = "https://maidcorbic.github.io";
const PROJECT_URL = "https://cuuroeapokapqdxclxku.supabase.co";
const DEFAULT_REDIRECT_URI = PROJECT_URL + "/functions/v1/strava-integration?action=callback";
const corsHeaders = {
  "Access-Control-Allow-Origin": ORIGIN,
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin"
};
const json = (status: number, payload: Record<string, unknown>) => new Response(JSON.stringify(payload), {
  status, headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
});
const encoder = new TextEncoder();
const decoder = new TextDecoder();
const b64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));
const fromB64 = (value: string) => Uint8Array.from(atob(value), c => c.charCodeAt(0));

function localDate(): string {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Sarajevo", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
  const get = (key: string) => parts.find(p => p.type === key)?.value || "";
  return get("year") + "-" + get("month") + "-" + get("day");
}
async function sha256(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(value));
  return [...new Uint8Array(digest)].map(x => x.toString(16).padStart(2, "0")).join("");
}
async function keyedHash(secret: string, value: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(value));
  return [...new Uint8Array(signature)].map(x => x.toString(16).padStart(2, "0")).join("");
}
async function encryptionKey(): Promise<CryptoKey> {
  const secret = Deno.env.get("STRAVA_TOKEN_ENCRYPTION_KEY");
  if (!secret || secret.length < 32) throw new Error("STRAVA_TOKEN_ENCRYPTION_KEY is not configured");
  const raw = await crypto.subtle.digest("SHA-256", encoder.encode(secret));
  return crypto.subtle.importKey("raw", raw, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
}
async function encryptToken(token: string) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await encryptionKey(), encoder.encode(token));
  return { ciphertext: b64(new Uint8Array(encrypted)), iv: b64(iv) };
}
async function decryptToken(ciphertext: string, iv: string): Promise<string> {
  const clear = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromB64(iv) }, await encryptionKey(), fromB64(ciphertext));
  return decoder.decode(clear);
}
function getAdmin() {
  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) throw new Error("Supabase server configuration is missing");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
async function verifyParticipant(admin: ReturnType<typeof getAdmin>, code: string, token: string) {
  if (!/^VNT27-[0-9]{6}$/.test(code) || token.length < 32 || token.length > 200) return null;
  const { data, error } = await admin.rpc("verify_participant_for_activity_v2", {
    p_participant_code: code, p_access_token: token
  });
  if (error) throw new Error("Participant verification is temporarily unavailable");
  const participant = Array.isArray(data) ? data[0] : data;
  if (!participant?.participant_id || participant.registration_status !== "approved") return null;
  return participant;
}
function activityType(sport: string): string | null {
  const value = sport.toLowerCase();
  if (["run", "trailrun", "virtualrun", "treadmill"].includes(value)) return "running";
  if (["walk", "hike", "virtualhike", "snowshoe"].includes(value)) return value === "walk" ? "walking" : "hiking";
  if (["ride", "virtualride", "ebikeride", "gravelride", "mountainbikeride", "handcycle"].includes(value)) return "cycling";
  if (["swim", "openwaterswim"].includes(value)) return "swimming";
  return null;
}
function participantWindow(registrationDate: string) {
  const main = registrationDate <= "2027-01-03";
  return { start: main ? "2026-12-15" : "2027-01-04", end: main ? "2027-01-03" : "2027-01-15" };
}
async function exchangeToken(body: Record<string, string>) {
  const response = await fetch("https://www.strava.com/oauth/token", {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(body)
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error("Strava authorization could not be completed");
  return payload;
}
async function accessToken(admin: ReturnType<typeof getAdmin>, participantId: string) {
  const db = admin;
  const { data: connection, error } = await db.from("strava_connections").select("*").eq("participant_id", participantId).maybeSingle();
  if (error) throw new Error("Strava connection could not be loaded");
  if (!connection) return null;
  const refresh = await decryptToken(connection.refresh_token_ciphertext, connection.refresh_token_iv);
  const clientId = Deno.env.get("STRAVA_CLIENT_ID") || "";
  const clientSecret = Deno.env.get("STRAVA_CLIENT_SECRET") || "";
  const tokens = await exchangeToken({ client_id: clientId, client_secret: clientSecret, grant_type: "refresh_token", refresh_token: refresh });
  const encrypted = await encryptToken(tokens.refresh_token);
  const { error: saveError } = await db.from("strava_connections").update({
    refresh_token_ciphertext: encrypted.ciphertext, refresh_token_iv: encrypted.iv,
    scopes: String(tokens.scope || connection.scopes.join(" ")).split(/[ ,]+/).filter(Boolean),
    updated_at: new Date().toISOString()
  }).eq("participant_id", participantId);
  if (saveError) throw new Error("Updated Strava credentials could not be saved");
  return { token: String(tokens.access_token), athleteId: Number(connection.athlete_id) };
}
async function stravaFetch(url: string, token: string) {
  const response = await fetch(url, { headers: { Authorization: "Bearer " + token } });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 429) throw new Error("Strava trenutno ograničava broj zahtjeva. Pokušaj ponovo kasnije.");
    if (response.status === 401) throw new Error("Strava autorizacija je istekla. Poveži račun ponovo.");
    throw new Error("Strava trenutno ne može učitati tražene podatke.");
  }
  return data;
}
function callbackRedirect(key: string) {
  const url = new URL(SITE);
  url.searchParams.set(key, "1");
  url.hash = "dostava-aktivnosti";
  return Response.redirect(url.toString(), 302);
}

Deno.serve(async (req: Request) => {
  const url = new URL(req.url);
  if (req.method === "GET" && url.searchParams.get("action") === "callback") {
    if (url.searchParams.has("error")) return callbackRedirect("strava_denied");
    const code = url.searchParams.get("code") || "";
    const state = url.searchParams.get("state") || "";
    if (!code || !/^[a-f0-9]{64}$/.test(state)) return callbackRedirect("strava_error");
    try {
      const admin = getAdmin();
      const db = admin;
      const stateHash = await sha256(state);
      const { data: stateRow, error: stateError } = await db.from("strava_oauth_states")
        .update({ consumed_at: new Date().toISOString() }).eq("state_hash", stateHash)
        .is("consumed_at", null).gt("expires_at", new Date().toISOString())
        .select("participant_id").maybeSingle();
      if (stateError || !stateRow?.participant_id) return callbackRedirect("strava_error");
      const clientId = Deno.env.get("STRAVA_CLIENT_ID") || "";
      const clientSecret = Deno.env.get("STRAVA_CLIENT_SECRET") || "";
      const tokens = await exchangeToken({ client_id: clientId, client_secret: clientSecret, code, grant_type: "authorization_code" });
      const scopes = String(tokens.scope || "").split(/[ ,]+/).filter(Boolean);
      if (!scopes.includes("activity:read") || !tokens.refresh_token || !tokens.athlete?.id) return callbackRedirect("strava_error");
      const encrypted = await encryptToken(tokens.refresh_token);
      const { error: saveError } = await db.from("strava_connections").upsert({
        participant_id: stateRow.participant_id, athlete_id: Number(tokens.athlete.id),
        refresh_token_ciphertext: encrypted.ciphertext, refresh_token_iv: encrypted.iv,
        scopes, connected_at: new Date().toISOString(), updated_at: new Date().toISOString()
      }, { onConflict: "participant_id" });
      if (saveError) {
        console.error("Strava connection save failed:", saveError.message);
        return callbackRedirect("strava_error");
      }
      return callbackRedirect("strava_connected");
    } catch (error) {
      console.error("Strava OAuth callback failed:", error instanceof Error ? error.message : "unknown");
      return callbackRedirect("strava_error");
    }
  }

  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") return origin === ORIGIN ? new Response("ok", { headers: corsHeaders }) : new Response("Forbidden", { status: 403 });
  if (origin !== ORIGIN) return json(403, { error: "Nedozvoljen izvor zahtjeva." });
  if (req.method !== "POST") return json(405, { error: "Metoda nije dozvoljena." });

  try {
    const admin = getAdmin();
    const body = await req.json();
    const action = String(body.action || "");
    const code = String(body.participant_code || "").trim().toUpperCase();
    const participantToken = String(body.access_token || "").trim();
    const participant = await verifyParticipant(admin, code, participantToken);
    if (!participant) return json(401, { error: "Kod ili pristupni token nisu ispravni ili prijava još nije odobrena." });
    const clientId = Deno.env.get("STRAVA_CLIENT_ID") || "";
    const clientSecret = Deno.env.get("STRAVA_CLIENT_SECRET") || "";
    const redirectUri = Deno.env.get("STRAVA_REDIRECT_URI") || DEFAULT_REDIRECT_URI;
    if (!clientId || !clientSecret || !Deno.env.get("STRAVA_TOKEN_ENCRYPTION_KEY")) {
      return json(503, { error: "Strava integracija još nije konfigurirana. Organizator treba postaviti Strava API ključeve u Supabase." });
    }
    const db = admin;

    if (action === "connect") {
      const state = [...crypto.getRandomValues(new Uint8Array(32))].map(x => x.toString(16).padStart(2, "0")).join("");
      const { error } = await db.from("strava_oauth_states").insert({
        state_hash: await sha256(state), participant_id: participant.participant_id,
        expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString()
      });
      if (error) throw new Error("OAuth state could not be created");
      const auth = new URL("https://www.strava.com/oauth/authorize");
      auth.searchParams.set("client_id", clientId);
      auth.searchParams.set("redirect_uri", redirectUri);
      auth.searchParams.set("response_type", "code");
      auth.searchParams.set("approval_prompt", "auto");
      auth.searchParams.set("scope", "activity:read");
      auth.searchParams.set("state", state);
      return json(200, { success: true, authorization_url: auth.toString() });
    }

    if (action === "list") {
      const connection = await accessToken(admin, participant.participant_id);
      if (!connection) return json(404, { error: "Strava račun još nije povezan." });
      const registrationDate = String(participant.registration_date || "");
      if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(registrationDate)) return json(403, { error: "Datum registracije nije moguće potvrditi." });
      const window = participantWindow(registrationDate);
      const after = Math.floor(new Date(window.start + "T00:00:00+01:00").getTime() / 1000);
      const before = Math.floor((new Date(window.end + "T00:00:00+01:00").getTime() + 86400000) / 1000);
      const activities: any[] = [];
      for (let page = 1; page <= 3; page++) {
        const batch = await stravaFetch("https://www.strava.com/api/v3/athlete/activities?after=" + after + "&before=" + before + "&page=" + page + "&per_page=100", connection.token);
        if (!Array.isArray(batch)) break;
        activities.push(...batch);
        if (batch.length < 100) break;
      }
      const filtered = activities.map(a => {
        const type = activityType(String(a.sport_type || a.type || ""));
        const date = String(a.start_date_local || a.start_date || "").slice(0, 10);
        return {
          id: String(a.id), name: String(a.name || "Strava aktivnost"), type,
          date, distance_km: Math.round(Number(a.distance || 0) / 10) / 100,
          moving_time: Number(a.moving_time || 0)
        };
      }).filter(a => a.type && a.date >= window.start && a.date <= window.end && a.distance_km > 0);
      return json(200, { success: true, activities: filtered, athlete_id: connection.athleteId });
    }

    if (action === "submit") {
      const activityId = String(body.strava_activity_id || "");
      const participantNote = String(body.participant_note || "").trim();
      if (participantNote.length > 500) return json(400, { error: "Napomena može sadržavati najviše 500 znakova." });
      if (!/^\d{1,24}$/.test(activityId)) return json(400, { error: "Odabrana Strava aktivnost nije ispravna." });
      const connection = await accessToken(admin, participant.participant_id);
      if (!connection) return json(404, { error: "Prvo poveži svoj Strava račun." });
      const activity = await stravaFetch("https://www.strava.com/api/v3/activities/" + activityId, connection.token);
      if (Number(activity.athlete?.id) !== connection.athleteId) return json(403, { error: "Odabrana aktivnost ne pripada povezanom Strava računu." });
      const type = activityType(String(activity.sport_type || activity.type || ""));
      const date = String(activity.start_date_local || activity.start_date || "").slice(0, 10);
      const distance = Math.round(Number(activity.distance || 0) / 10) / 100;
      if (!type || !Number.isFinite(distance) || distance < 0.01 || distance > 1000) return json(400, { error: "Ova vrsta aktivnosti ili udaljenost nije podržana pravilima trke." });
      const registrationDate = String(participant.registration_date || "");
      if (!/^\d{4}-\d{2}-\d{2}$/.test(registrationDate) || registrationDate < "2026-11-30" || registrationDate > "2027-01-15") {
        return json(403, { error: "Datum registracije nije u dozvoljenom periodu događaja." });
      }
      const window = participantWindow(registrationDate);
      const today = localDate();
      if (date < window.start || date > window.end || date > today) return json(400, { error: "Datum odabrane Strava aktivnosti nije u periodu koji važi za tvoju prijavu." });
      if (today < window.start || today > window.end) return json(403, { error: "Rok za dostavu aktivnosti koji važi za tvoju prijavu nije otvoren ili je istekao." });
      const ip = req.headers.get("cf-connecting-ip") || req.headers.get("x-real-ip") || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
      if (!ip || ip.length > 64) return json(503, { error: "Sigurnosna provjera trenutno nije dostupna." });
      const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
      const ipHash = await keyedHash(serviceKey, "activity-ip:" + ip);
      const participantHash = await keyedHash(serviceKey, "activity-participant:" + participant.participant_id);
      const { data: allowed, error: rateError } = await admin.rpc("consume_activity_submission_rate_limit", {
        p_ip_hash: ipHash, p_participant_hash: participantHash
      });
      if (rateError || allowed !== true) return json(rateError ? 503 : 429, { error: rateError ? "Slanje trenutno nije moguće sigurno obraditi." : "Dosegnut je dozvoljeni broj slanja. Pokušaj kasnije." });
      const { error: insertError } = await admin.from("activity_submissions").insert({
        participant_id: participant.participant_id, activity_type: type, distance_km: distance,
        activity_date: date, proof_object_path: null, submission_method: "strava",
        source_provider: "strava", source_activity_id: activityId, source_athlete_id: connection.athleteId,
        participant_note: ("Strava: " + String(activity.name || "Aktivnost").slice(0, 120) + (participantNote ? " · " + participantNote : "")).slice(0, 500),
        review_status: "pending"
      });
      if (insertError?.code === "23505") return json(409, { error: "Ova Strava aktivnost je već prijavljena." });
      if (insertError) {
        console.error("Strava activity insert failed:", insertError.message);
        return json(500, { error: "Strava aktivnost nije sačuvana. Pokušaj ponovo." });
      }
      return json(201, { success: true, message: "Strava aktivnost je uspješno dostavljena i čeka pregled organizatora. Kilometri se priznaju tek nakon odobrenja." });
    }

    if (action === "disconnect") {
      let connection: { token: string; athleteId: number } | null = null;
      try { connection = await accessToken(admin, participant.participant_id); } catch {
        console.warn("Strava token refresh during disconnect failed; local credentials will still be deleted.");
      }
      if (connection) {
        const basic = btoa(clientId + ":" + clientSecret);
        await fetch("https://www.strava.com/oauth/revoke", {
          method: "POST",
          headers: { "Authorization": "Basic " + basic, "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({ token: connection.token, token_type_hint: "access_token" })
        }).catch(() => null);
      }
      const { error } = await db.from("strava_connections").delete().eq("participant_id", participant.participant_id);
      if (error) throw new Error("Strava connection could not be removed");
      return json(200, { success: true, message: "Strava račun je odspojen, a pohranjeni token je uklonjen." });
    }

    return json(400, { error: "Nepoznata Strava radnja." });
  } catch (error) {
    console.error("Strava integration error:", error instanceof Error ? error.message : "unknown");
    return json(400, { error: error instanceof Error ? error.message : "Strava zahtjev nije obrađen." });
  }
});
