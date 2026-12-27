import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const allowedOrigins = new Set([
  "https://maidcorbic.github.io",
  "https://virtualna-novogodisnja-trka.vercel.app",
  "http://127.0.0.1:4173",
  "http://localhost:4173"
]);
const corsHeaders = (origin: string | null) => ({
  "Access-Control-Allow-Origin": origin && allowedOrigins.has(origin) ? origin : "https://maidcorbic.github.io",
  "Access-Control-Allow-Headers": "apikey, x-client-info, content-type, authorization",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin"
});
const json = (status: number, payload: Record<string, unknown>, origin: string | null) =>
  new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders(origin), "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
  });

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders(origin) });
  if (req.method !== "POST") return json(405, { error: "Dozvoljen je samo POST zahtjev." }, origin);

  try {
    const body = await req.json();
    const participantCode = String(body?.participant_code || "").trim().toUpperCase();
    const accessToken = String(body?.access_token || "").trim();
    if (!/^VNT27-[0-9]{6}$/.test(participantCode) || accessToken.length < 32 || accessToken.length > 200) {
      return json(400, { error: "Unesi ispravan učesnički kod i pristupni token." }, origin);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !serviceKey) return json(503, { error: "Usluga trenutno nije dostupna." }, origin);
    const admin = createClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false }
    });

    // Use the token-gated profile RPC, which returns participant_code after validating the access token.
    const { data: verified, error: verifyError } = await admin.rpc("get_participant_profile", {
      p_participant_code: participantCode,
      p_access_token: accessToken
    });
    const record = Array.isArray(verified) ? verified[0] : verified;
    if (verifyError || !record?.participant_code || String(record.participant_code).toUpperCase() !== participantCode) {
      return json(401, { error: "Podaci za potvrdu učesnika nisu ispravni." }, origin);
    }

    const { data: participant, error: lookupError } = await admin.from("participants")
      .select("id,registration_status")
      .eq("participant_code", participantCode)
      .maybeSingle();
    if (lookupError || !participant?.id || participant.registration_status !== "approved") {
      return json(403, { error: "Povlačenje saglasnosti trenutno nije moguće za ovu prijavu." }, origin);
    }

    const withdrawnAt = new Date().toISOString();
    const { error: updateError } = await admin.from("participants")
      .update({ public_photo_consent: false, public_photo_consent_withdrawn_at: withdrawnAt })
      .eq("id", participant.id);
    if (updateError) {
      console.error("Public photo consent withdrawal failed:", updateError.message);
      return json(503, { error: "Saglasnost trenutno nije moguće povući. Pokušaj ponovo." }, origin);
    }
    return json(200, {
      success: true,
      withdrawn_at: withdrawnAt,
      message: "Saglasnost za javni prikaz fotografije je povučena. Fotografije i ostali podaci nisu obrisani."
    }, origin);
  } catch (error) {
    console.error("Public photo consent withdrawal request failed:", error instanceof Error ? error.message : "unknown error");
    return json(400, { error: "Zahtjev nije moguće obraditi." }, origin);
  }
});
