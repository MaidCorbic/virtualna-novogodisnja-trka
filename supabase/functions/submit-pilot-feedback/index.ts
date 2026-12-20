import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigin = "https://maidcorbic.github.io";
const maxBodyBytes = 8 * 1024;

const corsHeaders = {
  "Access-Control-Allow-Origin": allowedOrigin,
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin"
};

function json(status: number, payload: Record<string, unknown>) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}

async function keyedHash(secret: string, value: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value));
  return Array.from(new Uint8Array(signature), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function getClientIp(request: Request): string | null {
  const value = request.headers.get("cf-connecting-ip") ||
    request.headers.get("x-real-ip") ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return value && value.length <= 64 ? value : null;
}

function validRating(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= 5;
}

Deno.serve(async (request: Request) => {
  const origin = request.headers.get("origin");
  if (request.method === "OPTIONS") {
    if (origin !== allowedOrigin) return new Response("Forbidden", { status: 403 });
    return new Response("ok", { headers: corsHeaders });
  }
  if (origin !== allowedOrigin) return json(403, { error: "Nedozvoljen izvor zahtjeva." });
  if (request.method !== "POST") return json(405, { error: "Metoda nije dozvoljena." });

  const declaredLength = Number(request.headers.get("content-length") || 0);
  if (declaredLength > maxBodyBytes) return json(413, { error: "Obrazac je prevelik." });

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceKey) {
    return json(500, { error: "Serverska konfiguracija nije potpuna." });
  }

  try {
    const raw = await request.text();
    if (new TextEncoder().encode(raw).byteLength > maxBodyBytes) {
      return json(413, { error: "Obrazac je prevelik." });
    }

    let body: Record<string, unknown>;
    try {
      body = JSON.parse(raw);
    } catch {
      return json(400, { error: "Podaci obrasca nisu ispravni." });
    }

    // Honeypot: quietly accept bot submissions without saving anything.
    if (typeof body.website === "string" && body.website.trim()) {
      return json(201, { ok: true });
    }

    const registrationEase = body.registration_ease;
    const instructionsClarity = body.instructions_clarity;
    const activitySubmissionEase = body.activity_submission_ease;
    const overallExperience = body.overall_experience;
    if (![registrationEase, instructionsClarity, activitySubmissionEase, overallExperience].every(validRating)) {
      return json(400, { error: "Odgovori na sva četiri pitanja zvjezdicama." });
    }

    const note = typeof body.improvement_note === "string" ? body.improvement_note.trim() : "";
    if ([...note].length > 200) {
      return json(400, { error: "Komentar može imati najviše 200 znakova." });
    }

    const respondentToken = typeof body.respondent_token === "string" ? body.respondent_token : "";
    if (!/^[a-f0-9]{64}$/.test(respondentToken)) {
      return json(400, { error: "Sigurnosni identifikator ankete nije ispravan." });
    }

    const admin = createClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false }
    });
    const respondentHash = await keyedHash(serviceKey, "pilot-feedback-respondent:" + respondentToken);
    const { data: existingSubmission, error: existingError } = await admin
      .from("pilot_feedback")
      .select("id")
      .eq("respondent_hash", respondentHash)
      .maybeSingle();
    if (existingError) {
      console.error("Pilot feedback duplicate check failed:", existingError.message);
      return json(503, { error: "Provjera prethodne ocjene trenutno nije dostupna. Pokušaj kasnije." });
    }
    if (existingSubmission) {
      return json(409, { error: "Već si ocijenio/la pilot-projekat.", already_submitted: true });
    }

    const ip = getClientIp(request);
    if (!ip) {
      return json(503, { error: "Sigurnosna provjera trenutno nije dostupna. Pokušaj kasnije." });
    }
    const ipHash = await keyedHash(serviceKey, "pilot-feedback-ip:" + ip);
    const { data: networkSubmission, error: networkError } = await admin
      .from("pilot_feedback")
      .select("id")
      .eq("ip_hash", ipHash)
      .maybeSingle();
    if (networkError) {
      console.error("Pilot feedback network duplicate check failed:", networkError.message);
      return json(503, { error: "Provjera prethodne ocjene trenutno nije dostupna. Pokušaj kasnije." });
    }
    if (networkSubmission) {
      return json(409, { error: "S ove mreže je već poslana ocjena pilot-projekta.", already_submitted: true });
    }

    const { data: allowed, error: limitError } = await admin.rpc("consume_pilot_feedback_rate_limit", {
      p_ip_hash: ipHash
    });
    if (limitError) {
      console.error("Pilot feedback rate-limit check failed:", limitError.message);
      return json(503, { error: "Anketu trenutno nije moguće sigurno obraditi. Pokušaj kasnije." });
    }
    if (allowed !== true) {
      return json(429, { error: "S ove mreže je već poslano više anketa. Pokušaj ponovo kasnije." });
    }

    const { error: insertError } = await admin.from("pilot_feedback").insert({
      registration_ease: registrationEase,
      instructions_clarity: instructionsClarity,
      activity_submission_ease: activitySubmissionEase,
      overall_experience: overallExperience,
      improvement_note: note || null,
      respondent_hash: respondentHash,
      ip_hash: ipHash,
      language: typeof body.language === "string" && ["bs","en","de"].includes(body.language) ? body.language : "bs"
    });
    if (insertError?.code === "23505") {
      return json(409, { error: "Već si ocijenio/la pilot-projekat.", already_submitted: true });
    }
    if (insertError) {
      console.error("Pilot feedback insert failed:", insertError.message);
      return json(500, { error: "Odgovore trenutno nije moguće sačuvati. Pokušaj ponovo." });
    }

    return json(201, { ok: true, message: "Hvala! Tvoje ocjene su sačuvane." });
  } catch (error) {
    console.error("Pilot feedback submission failed:", error instanceof Error ? error.message : "unknown error");
    return json(400, { error: "Podaci ankete nisu mogli biti obrađeni. Pokušaj ponovo." });
  }
});
