import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigin = "https://maidcorbic.github.io";
const allowedOrigins = new Set([allowedOrigin, "https://virtualna-novogodisnja-trka.vercel.app"]);
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin"
};

const json = (status: number, payload: Record<string, unknown>) =>
  new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
  });

async function keyedHash(secret: string, value: string): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(value));
  return Array.from(new Uint8Array(signature), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function getClientIp(req: Request): string | null {
  // Supabase's edge gateway supplies these proxy headers. Never accept a client
  // supplied IP from the request body.
  const value = req.headers.get("cf-connecting-ip") ||
    req.headers.get("x-real-ip") ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return value && value.length <= 64 ? value : null;
}

async function readBoundedBody(req: Request, maxBytes: number): Promise<Uint8Array> {
  if (!req.body) throw new Error("Missing request body");
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      throw new RangeError("Request body too large");
    }
    chunks.push(value);
  }
  const body = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return body;
}

Deno.serve(async (req) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") {
    if (!allowedOrigins.has(origin || "")) return new Response("Forbidden", { status: 403 });
    return new Response("ok", { headers: corsHeaders });
  }
  if (!allowedOrigins.has(origin || "")) return json(403, { error: "Nedozvoljen izvor zahtjeva." });
  if (req.method !== "POST") return json(405, { error: "Metoda nije dozvoljena." });

  const length = Number(req.headers.get("content-length") || 0);
  if (length > 16_384) return json(413, { error: "Zahtjev je prevelik." });
  const contentType = req.headers.get("content-type") || "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return json(415, { error: "Za prijavu je potreban JSON obrazac." });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceKey) return json(500, { error: "Serverska konfiguracija nije potpuna." });

  try {
    const rawBody = await readBoundedBody(req, 16_384);
    const body = JSON.parse(new TextDecoder().decode(rawBody));
    const fullName = String(body?.full_name || "").trim();
    const email = String(body?.email || "").trim().toLowerCase();
    const emailConfirmation = String(body?.email_confirmation || "").trim().toLowerCase();
    const city = String(body?.city || "").trim();
    const country = String(body?.country || "").trim();
    const clubName = String(body?.club_name || "").trim();
    const age = Number(body?.age);
    const gender = String(body?.gender || "").trim() || null;
    const publicNameConsent = body?.public_name_consent === true;
    const publicPhotoConsent = body?.public_photo_consent === true;
    const isMinor = body?.is_minor === true;
    const adultConfirmation = body?.adult_confirmation === true;
    const guardianName = isMinor ? String(body?.guardian_name || "").trim() : null;
    const guardianEmail = isMinor ? String(body?.guardian_email || "").trim().toLowerCase() : null;
    const guardianConsent = isMinor && body?.guardian_consent === true;
    const privacyConsent = body?.privacy_consent === true;
    const rulesConsent = body?.rules_consent === true;

    if (fullName.length < 2 || fullName.length > 120 ||
        email.length < 5 || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
        emailConfirmation !== email ||
        city.length > 120 || country.length > 120 || clubName.length > 120 || (gender !== null && !["female","male","other","prefer_not_to_say"].includes(gender)) || !Number.isInteger(age) || age < 18 || age > 120) {
      return json(400, { error: "Provjeri ime, e-mail adresu, godine, mjesto i državu. Godine moraju biti cijeli broj od 18 do 120." });
    }
    if (!privacyConsent || !rulesConsent) {
      return json(400, { error: "Potrebna je potvrda politike privatnosti i pravila događaja." });
    }
    if (!adultConfirmation) {
      return json(403, { error: "Za prijavu moraš potvrditi da imaš najmanje 18 godina. Učešće maloljetnika trenutno nije omogućeno." });
    }
    if (isMinor) {
      return json(403, { error: "Prijave osoba mlađih od 18 godina trenutno nisu dostupne. Organizator će ih omogućiti tek nakon uvođenja provjerljive saglasnosti roditelja/staratelja." });
    }

    const ip = getClientIp(req);
    if (!ip) return json(503, { error: "Sigurnosna provjera trenutno nije dostupna. Pokušaj kasnije." });

    const admin = createClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false }
    });
    const [ipHash, emailHash] = await Promise.all([
      keyedHash(serviceKey, "registration-ip:" + ip),
      keyedHash(serviceKey, "registration-email:" + email)
    ]);
    const { data: allowed, error: limitError } = await admin.rpc("consume_registration_rate_limit", {
      p_ip_hash: ipHash,
      p_email_hash: emailHash
    });
    if (limitError) {
      console.error("Registration rate-limit check failed:", limitError.message);
      return json(503, { error: "Registraciju trenutno nije moguće sigurno obraditi. Pokušaj kasnije." });
    }
    if (allowed !== true) {
      return json(429, { error: "Dosegnut je broj dozvoljenih pokušaja. Pokušaj ponovo kasnije." });
    }

    const { data, error } = await admin.rpc("register_participant", {
      p_full_name: fullName,
      p_email: email,
      p_city: city || null,
      p_country: country || null,
      p_age: age,
      p_is_minor: isMinor,
      p_guardian_name: guardianName,
      p_guardian_email: guardianEmail,
      p_guardian_consent: guardianConsent,
      p_privacy_consent: privacyConsent,
      p_rules_consent: rulesConsent,
      p_club_name: clubName || null,
      p_gender: gender,
      p_public_name_consent: publicNameConsent,
      p_public_photo_consent: publicPhotoConsent
    });
    if (error) {
      const message = error.message || "";
      if (message.includes("Prijava s ovom e-mail adresom već postoji")) {
        return json(409, { error: "Prijava s ovom e-mail adresom već postoji." });
      }
      if (message.includes("Rok za registraciju je završen")) {
        return json(403, { error: "Registracija trenutno nije otvorena." });
      }
      if (message.includes("Unesi ") || message.includes("Potrebna je") ||
          message.includes("Za maloljetnog")) {
        return json(400, { error: message });
      }
      console.error("Registration RPC failed:", message);
      return json(500, { error: "Prijavu trenutno nije moguće obraditi. Pokušaj ponovo." });
    }
    const registration = Array.isArray(data) ? data[0] : data;
    if (!registration?.participant_code || !registration?.access_token) {
      return json(500, { error: "Sistem nije vratio potvrdu prijave. Obrati se organizatoru." });
    }
    const { error: emailQueueError } = await admin.from("email_outbox").insert({
      event_key: "registration_received:" + registration.participant_code,
      template_key: "registration_received",
      recipient_email: email,
      recipient_name: fullName,
      payload: { participant_code: registration.participant_code }
    });
    if (emailQueueError) console.error("Registration confirmation email could not be queued:", emailQueueError.message);
    return json(201, registration);
  } catch (error) {
    if (error instanceof RangeError) return json(413, { error: "Zahtjev je prevelik." });
    console.error("Registration request failed:", error instanceof Error ? error.message : "unknown error");
    return json(400, { error: "Podaci nisu mogli biti obrađeni. Provjeri obrazac i pokušaj ponovo." });
  }
});
