import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigin = "https://maidcorbic.github.io";
const corsHeaders = {
  "Access-Control-Allow-Origin": allowedOrigin,
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin"
};
const json = (status: number, payload: Record<string, unknown>) =>
  new Response(JSON.stringify(payload), { status, headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });

async function keyedHash(secret: string, value: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value));
  return Array.from(new Uint8Array(signature), b => b.toString(16).padStart(2, "0")).join("");
}
function getClientIp(req: Request): string | null {
  const value = req.headers.get("cf-connecting-ip") || req.headers.get("x-real-ip") || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return value && value.length <= 64 ? value : null;
}
function randomHex(bytes: number): string {
  const data = crypto.getRandomValues(new Uint8Array(bytes));
  return Array.from(data, b => b.toString(16).padStart(2, "0")).join("");
}
function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
const genericMessage = "Ako postoji odobrena prijava s ovom e-mail adresom, poslat ćemo jednokratni kod. Provjeri i neželjenu poštu.";

Deno.serve(async (req) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") return origin === allowedOrigin ? new Response("ok", { headers: corsHeaders }) : new Response("Forbidden", { status: 403 });
  if (origin !== allowedOrigin) return json(403, { error: "Nedozvoljen izvor zahtjeva." });
  if (req.method !== "POST") return json(405, { error: "Metoda nije dozvoljena." });
  const traceId = crypto.randomUUID();

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceKey) {
    console.error("Activity email verification is not configured: Supabase secrets are missing.");
    return json(503, { error: "E-mail potvrda trenutno nije dostupna. Pokušaj kasnije ili koristi postojeći kod i token." });
  }

  try {
    const body = await req.json();
    const action = String(body?.action || "");
    console.info(JSON.stringify({ event: "activity_email_auth_started", trace_id: traceId, action }));
    const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

    if (action === "revoke") {
      const sessionToken = String(body?.session_token || "").trim();
      if (!/^[0-9a-f]{64}$/.test(sessionToken)) {
        return json(400, { error: "Sesija nije ispravna ili je već završena." });
      }
      const tokenHash = await keyedHash(serviceKey, "activity-email-session:" + sessionToken);
      const { error: revokeError } = await admin.from("participant_activity_email_sessions")
        .update({ revoked_at: new Date().toISOString() })
        .eq("token_hash", tokenHash)
        .is("revoked_at", null);
      const dashboardHash = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(sessionToken))), b => b.toString(16).padStart(2, "0")).join("");
      await admin.from("participant_dashboard_sessions").update({ revoked_at: new Date().toISOString() })
        .eq("token_hash", dashboardHash).is("revoked_at", null);
      if (revokeError) {
        console.error("Activity email session revocation failed:", revokeError.message);
        return json(503, { error: "Sesiju trenutno nije moguće završiti. Pokušaj ponovo." });
      }
      console.info(JSON.stringify({ event: "activity_email_session_revoked", trace_id: traceId }));
      return json(200, { success: true, message: "E-mail sesija je završena." });
    }

    if (action === "directory") {
      const query = String(body?.query || "").trim().replace(/\s+/g, " ");
      if (query.length < 2 || query.length > 80) return json(400, { error: "Unesi najmanje dva znaka za pretragu." });
      const ip = getClientIp(req);
      if (!ip) return json(503, { error: "Sigurnosna provjera trenutno nije dostupna." });
      const [ipHash, queryHash] = await Promise.all([
        keyedHash(serviceKey, "activity-email-ip:" + ip),
        keyedHash(serviceKey, "activity-email-address:directory:" + query.toLocaleLowerCase("bs"))
      ]);
      const { data: allowed, error: limitError } = await admin.rpc("consume_activity_email_auth_rate_limit", { p_ip_hash: ipHash, p_email_hash: queryHash });
      if (limitError || allowed !== true) return json(429, { error: "Previše pretraga. Sačekaj i pokušaj ponovo." });
      const { data: participants, error: directoryError } = await admin.rpc("search_public_participant_directory_with_vdot", { p_query: query });
      if (directoryError) {
        console.error("Public participant directory failed:", directoryError.message);
        return json(503, { error: "Pretraga trenutno nije dostupna." });
      }
      return json(200, { success: true, participants: Array.isArray(participants) ? participants : [] });
    }

    if (action === "dashboard_identity") {
      const sessionToken = String(body?.session_token || "").trim();
      if (!/^[0-9a-f]{64}$/.test(sessionToken)) return json(401, { error: "Sesija nije ispravna ili je istekla." });
      const tokenHash = await keyedHash(serviceKey, "activity-email-session:" + sessionToken);
      const { data: session, error: sessionError } = await admin.from("participant_activity_email_sessions")
        .select("participant_id,expires_at,revoked_at")
        .eq("token_hash", tokenHash).maybeSingle();
      if (sessionError || !session || session.revoked_at || new Date(session.expires_at).getTime() <= Date.now()) {
        return json(401, { error: "Sesija nije ispravna ili je istekla." });
      }
      const { data: participant, error: participantError } = await admin.from("participants")
        .select("participant_code").eq("id", session.participant_id).maybeSingle();
      if (participantError || !participant?.participant_code) return json(401, { error: "Prijavu nije moguće učitati." });
      return json(200, { success: true, participant_code: participant.participant_code });
    }

    if (action === "request_dashboard") {
      const resendKey = Deno.env.get("RESEND_API_KEY");
      const from = Deno.env.get("RESEND_FROM_EMAIL");
      if (!resendKey || !from) return json(503, { error: "E-mail potvrda trenutno nije dostupna. Pokušaj kasnije ili koristi postojeći kod i token." });
      const participantCode = String(body?.participant_code || "").trim().toUpperCase();
      const suppliedEmail = String(body?.email || "").trim().toLowerCase();
      if ((!participantCode && (suppliedEmail.length < 5 || suppliedEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(suppliedEmail))) ||
          (participantCode && !/^VNT27-[0-9]{6}$/.test(participantCode))) {
        return json(400, { error: "Odaberi učesnika ili unesi registrovanu e-mail adresu." });
      }
      const ip = getClientIp(req);
      if (!ip) return json(503, { error: "Sigurnosna provjera trenutno nije dostupna." });
      let participant = null;
      let lookupError = null;
      if (participantCode) {
        const lookup = await admin.from("participants").select("id,full_name,email")
          .eq("participant_code", participantCode).maybeSingle();
        participant = lookup.data;
        lookupError = lookup.error;
      } else {
        const lookup = await admin.rpc("find_participant_for_dashboard_email", { p_email: suppliedEmail });
        participant = Array.isArray(lookup.data) ? (lookup.data[0] || null) : lookup.data;
        lookupError = lookup.error;
      }
      if (lookupError) {
        console.error("Dashboard participant lookup failed:", lookupError.message);
        return json(503, { error: "Provjera prijave trenutno nije dostupna." });
      }
      const email = participant?.email || suppliedEmail || "unknown@invalid.local";
      const [ipHash, emailHash] = await Promise.all([
        keyedHash(serviceKey, "activity-email-ip:" + ip),
        keyedHash(serviceKey, "activity-email-address:" + email)
      ]);
      const { data: allowed, error: limitError } = await admin.rpc("consume_activity_email_auth_rate_limit", { p_ip_hash: ipHash, p_email_hash: emailHash });
      if (limitError) {
        console.error("Dashboard email rate limit failed:", limitError.message);
        return json(503, { error: "Potvrdu trenutno nije moguće sigurno obraditi." });
      }
      if (allowed !== true) return json(429, { error: "Previše pokušaja. Sačekaj i pokušaj ponovo." });
      const genericDashboardMessage = "Ako podaci odgovaraju prijavi, poslat ćemo jednokratni kod na registrovanu e-mail adresu. Provjeri i neželjenu poštu.";
      if (!participant) return json(200, { success: true, challenge_id: crypto.randomUUID(), message: genericDashboardMessage });
      const otp = String(crypto.getRandomValues(new Uint32Array(1))[0] % 900000 + 100000);
      const challengeId = crypto.randomUUID();
      const codeHash = await keyedHash(serviceKey, "activity-email-otp:" + challengeId + ":" + otp);
      await admin.from("participant_activity_email_challenges").update({ consumed_at: new Date().toISOString() })
        .eq("participant_id", participant.id).is("consumed_at", null);
      const { error: insertError } = await admin.from("participant_activity_email_challenges").insert({
        id: challengeId, participant_id: participant.id, email_hash: emailHash, code_hash: codeHash,
        ip_hash: ipHash, expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString()
      });
      if (insertError) {
        console.error("Dashboard OTP challenge insert failed:", insertError.message);
        return json(503, { error: "Nije moguće pokrenuti potvrdu. Pokušaj kasnije." });
      }
      const escapedName = String(participant.full_name || "učesniče").replace(/[&<>"']/g, ch => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[ch]!));
      const html = `<!doctype html><html lang="bs"><body style="margin:0;background:#f4f7fb;font-family:Arial,sans-serif;color:#17243a"><main style="max-width:560px;margin:28px auto;padding:32px;background:#fff;border-radius:16px"><p style="color:#a77c32;font-size:12px;font-weight:bold;letter-spacing:2px">VIRTUALNA NOVOGODIŠNJA TRKA · TUZLA</p><h1 style="font-size:22px">Pristup tvom trkačkom profilu</h1><p>Zdravo, ${escapedName}.</p><p>Unesi ovaj jednokratni kod za pristup svom trkačkom napretku:</p><p style="font-size:32px;font-weight:800;letter-spacing:8px;padding:16px;background:#f3f6fa;border-radius:10px;text-align:center">${otp}</p><p>Kod važi 10 minuta i može se iskoristiti samo jednom. Ako nisi tražio/la kod, zanemari ovu poruku.</p><p style="font-size:12px;color:#6c7a8e">Ne prosljeđuj kod drugim osobama.</p></main></body></html>`;
      const sent = await fetch("https://api.resend.com/emails", {
        method: "POST", headers: { Authorization: "Bearer " + resendKey, "Content-Type": "application/json" },
        body: JSON.stringify({ from, to: [email], subject: "Kod za pristup trkačkom profilu · VNT27", html })
      });
      const sentBody = await sent.json().catch(() => ({}));
      if (!sent.ok) {
        await admin.from("participant_activity_email_challenges").update({ consumed_at: new Date().toISOString() }).eq("id", challengeId);
        console.error(JSON.stringify({ event: "dashboard_otp_delivery_failed", trace_id: traceId, status: sent.status, message: sentBody?.message || "Resend delivery failed" }));
        return json(503, { error: "E-mail trenutno nije moguće poslati. Pokušaj kasnije ili koristi postojeći kod i token." });
      }
      return json(200, { success: true, challenge_id: challengeId, message: genericDashboardMessage });
    }

    if (action === "request") {
      const resendKey = Deno.env.get("RESEND_API_KEY");
      const from = Deno.env.get("RESEND_FROM_EMAIL");
      if (!resendKey || !from) {
        console.error("Activity email delivery is not configured: Resend secrets are missing.");
        return json(503, { error: "E-mail potvrda trenutno nije dostupna. Pokušaj kasnije ili koristi postojeći kod i token." });
      }
      const email = String(body?.email || "").trim().toLowerCase();
      if (email.length < 5 || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return json(400, { error: "Unesi ispravnu e-mail adresu." });
      }
      const ip = getClientIp(req);
      if (!ip) return json(503, { error: "Sigurnosna provjera trenutno nije dostupna." });
      const [ipHash, emailHash] = await Promise.all([
        keyedHash(serviceKey, "activity-email-ip:" + ip),
        keyedHash(serviceKey, "activity-email-address:" + email)
      ]);
      const { data: allowed, error: limitError } = await admin.rpc("consume_activity_email_auth_rate_limit", { p_ip_hash: ipHash, p_email_hash: emailHash });
      if (limitError) {
        console.error("Email auth rate limit failed:", limitError.message);
        return json(503, { error: "Potvrdu trenutno nije moguće sigurno obraditi." });
      }
      if (allowed !== true) {
        console.warn(JSON.stringify({ event: "activity_email_auth_rate_limited", trace_id: traceId, action }));
        return json(429, { error: "Previše pokušaja. Sačekaj i pokušaj ponovo." });
      }

      await admin.from("participant_activity_email_challenges").delete().lt("expires_at", new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString());
      await admin.from("participant_activity_email_sessions").delete().lt("expires_at", new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString());

      const { data: participant, error: lookupError } = await admin.from("participants")
        .select("id,full_name,email")
        .eq("email", email)
        .eq("registration_status", "approved")
        .maybeSingle();
      if (lookupError) {
        console.error("Participant email lookup failed:", lookupError.message);
        return json(503, { error: "Provjera prijave trenutno nije dostupna." });
      }
      // Always return the same response shape for known and unknown addresses.
      // Unknown addresses receive an unpersisted challenge ID; verification then
      // follows the same generic failure path without revealing account existence.
      if (!participant) return json(200, { success: true, challenge_id: crypto.randomUUID(), message: genericMessage });

      const otp = String(crypto.getRandomValues(new Uint32Array(1))[0] % 900000 + 100000);
      const challengeId = crypto.randomUUID();
      const codeHash = await keyedHash(serviceKey, "activity-email-otp:" + challengeId + ":" + otp);
      await admin.from("participant_activity_email_challenges")
        .update({ consumed_at: new Date().toISOString() })
        .eq("participant_id", participant.id)
        .is("consumed_at", null);

      const { error: insertError } = await admin.from("participant_activity_email_challenges").insert({
        id: challengeId, participant_id: participant.id, email_hash: emailHash,
        code_hash: codeHash, ip_hash: ipHash,
        expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString()
      });
      if (insertError) {
        console.error("Email OTP challenge insert failed:", insertError.message);
        return json(503, { error: "Nije moguće pokrenuti potvrdu. Pokušaj kasnije." });
      }

      const escapedName = String(participant.full_name || "učesniče").replace(/[&<>"']/g, ch => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[ch]!));
      const html = `<!doctype html><html lang="bs"><body style="margin:0;background:#f4f7fb;font-family:Arial,sans-serif;color:#17243a"><main style="max-width:560px;margin:28px auto;padding:32px;background:#fff;border-radius:16px"><p style="color:#a77c32;font-size:12px;font-weight:bold;letter-spacing:2px">VIRTUALNA NOVOGODIŠNJA TRKA · TUZLA</p><h1 style="font-size:22px">Potvrda e-mail adrese</h1><p>Zdravo, ${escapedName}.</p><p>Unesi ovaj jednokratni kod na stranici za prijavu aktivnosti:</p><p style="font-size:32px;font-weight:800;letter-spacing:8px;padding:16px;background:#f3f6fa;border-radius:10px;text-align:center">${otp}</p><p>Kod važi 10 minuta i može se iskoristiti samo jednom. Ako nisi tražio/la kod, zanemari ovu poruku.</p><p style="font-size:12px;color:#6c7a8e">Ne prosljeđuj kod drugim osobama.</p></main></body></html>`;
      const sent = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: "Bearer " + resendKey, "Content-Type": "application/json" },
        body: JSON.stringify({ from, to: [email], subject: "Tvoj kod za prijavu aktivnosti · VNT27", html })
      });
      const sentBody = await sent.json().catch(() => ({}));
      if (!sent.ok) {
        await admin.from("participant_activity_email_challenges").update({ consumed_at: new Date().toISOString() }).eq("id", challengeId);
        console.error(JSON.stringify({ event: "activity_otp_delivery_failed", trace_id: traceId, status: sent.status, message: sentBody?.message || "Resend delivery failed" }));
        return json(503, { error: "E-mail trenutno nije moguće poslati. Pokušaj kasnije ili koristi postojeći kod i token." });
      }
      console.info(JSON.stringify({ event: "activity_otp_delivery_succeeded", trace_id: traceId }));
      return json(200, { success: true, challenge_id: challengeId, message: genericMessage });
    }

    if (action === "verify") {
      const challengeId = String(body?.challenge_id || "");
      const otp = String(body?.code || "").trim();
      if (!/^[0-9a-f-]{36}$/i.test(challengeId) || !/^\d{6}$/.test(otp)) return json(400, { error: "Unesi šestocifreni kod iz e-maila." });
      const { data: challenge, error: challengeError } = await admin.from("participant_activity_email_challenges")
        .select("id,participant_id,code_hash,expires_at,attempts,consumed_at")
        .eq("id", challengeId).maybeSingle();
      if (challengeError || !challenge || challenge.consumed_at || new Date(challenge.expires_at).getTime() <= Date.now() || challenge.attempts >= 5) {
        console.warn(JSON.stringify({ event: "activity_otp_verification_rejected", trace_id: traceId, reason: challengeError ? "lookup_error" : "missing_expired_or_consumed" }));
        return json(401, { error: "Kod nije ispravan ili je istekao. Zatraži novi kod." });
      }
      const expected = await keyedHash(serviceKey, "activity-email-otp:" + challengeId + ":" + otp);
      if (!safeEqual(expected, challenge.code_hash)) {
        const { data: bumped } = await admin.from("participant_activity_email_challenges")
          .update({ attempts: challenge.attempts + 1 })
          .eq("id", challengeId).eq("attempts", challenge.attempts).is("consumed_at", null)
          .select("id").maybeSingle();
        if (!bumped) return json(401, { error: "Kod nije ispravan ili je istekao. Zatraži novi kod." });
        return json(401, { error: challenge.attempts + 1 >= 5 ? "Dosegnut je broj pokušaja. Zatraži novi kod." : "Kod nije ispravan. Provjeri e-mail i pokušaj ponovo." });
      }

      const now = new Date().toISOString();
      const { data: consumed, error: consumeError } = await admin.from("participant_activity_email_challenges")
        .update({ consumed_at: now })
        .eq("id", challengeId).eq("attempts", challenge.attempts).is("consumed_at", null).gt("expires_at", now).select("participant_id").maybeSingle();
      if (consumeError || !consumed?.participant_id) return json(401, { error: "Kod je već iskorišten ili je istekao. Zatraži novi kod." });

      const sessionToken = randomHex(32);
      const tokenHash = await keyedHash(serviceKey, "activity-email-session:" + sessionToken);
      const { error: sessionError } = await admin.from("participant_activity_email_sessions").insert({
        token_hash: tokenHash, participant_id: consumed.participant_id,
        expires_at: new Date(Date.now() + 30 * 60 * 1000).toISOString()
      });
      if (sessionError) {
        console.error("Activity email session insert failed:", sessionError.message);
        return json(503, { error: "Potvrda je prošla, ali pristup nije moguće otvoriti. Zatraži novi kod." });
      }
      const dashboardTokenHash = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(sessionToken))), b => b.toString(16).padStart(2, "0")).join("");
      const { error: dashboardSessionError } = await admin.from("participant_dashboard_sessions").insert({
        token_hash: dashboardTokenHash,
        participant_id: consumed.participant_id,
        expires_at: new Date(Date.now() + 30 * 60 * 1000).toISOString()
      });
      if (dashboardSessionError) {
        await admin.from("participant_activity_email_sessions").update({ revoked_at: new Date().toISOString() }).eq("token_hash", tokenHash);
        console.error("Participant dashboard session insert failed:", dashboardSessionError.message);
        return json(503, { error: "Potvrda je prošla, ali profil trenutno nije moguće otvoriti. Zatraži novi kod." });
      }
      console.info(JSON.stringify({ event: "activity_otp_verification_succeeded", trace_id: traceId }));
      return json(200, { success: true, session_token: sessionToken, expires_in: 1800, message: "E-mail je potvrđen. Sada možeš poslati aktivnost." });
    }

    return json(400, { error: "Nepoznata radnja." });
  } catch (error) {
    console.error("Activity email auth failed:", error instanceof Error ? error.message : "unknown error");
    return json(500, { error: "Došlo je do privremene greške pri potvrdi e-maila. Pokušaj ponovo." });
  }
});
