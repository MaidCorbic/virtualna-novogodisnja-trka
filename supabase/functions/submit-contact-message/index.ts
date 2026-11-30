import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const allowedOrigin = "https://maidcorbic.github.io";
const corsHeaders = {
  "Access-Control-Allow-Origin": allowedOrigin,
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin"
};

function json(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
  });
}

async function hashValue(value: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return json({ error: "Method not allowed." }, 405);
  if (request.headers.get("origin") !== allowedOrigin) return json({ error: "Origin not allowed." }, 403);

  try {
    const body = await request.json();
    if (typeof body?.website === "string" && body.website.trim()) return json({ ok: true });
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const subject = typeof body?.subject === "string" ? body.subject.trim() : "";
    const message = typeof body?.message === "string" ? body.message.trim() : "";
    const category = body?.category === "problem" ? "problem" : "general";
    if (name.length < 2 || name.length > 90) return json({ error: "Unesi ispravno ime i prezime." }, 400);
    if (email.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "Unesi ispravnu e-mail adresu." }, 400);
    if (subject.length < 3 || subject.length > 120) return json({ error: "Tema poruke nije ispravna." }, 400);
    if (message.length < 10 || message.length > 4000) return json({ error: "Poruka mora imati između 10 i 4000 znakova." }, 400);
    if (body?.privacy_consent !== true) return json({ error: "Potrebna je saglasnost za obradu podataka radi odgovora." }, 400);

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !serviceKey) throw new Error("Server configuration is incomplete.");
    const client = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

    const ip = request.headers.get("cf-connecting-ip") ||
      request.headers.get("x-real-ip") ||
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "";
    const limiterIdentity = ip ? "ip:" + ip : "email:" + email;
    const ipHash = await hashValue(limiterIdentity);
    const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const { count, error: countError } = await client.from("contact_messages")
      .select("id", { count: "exact", head: true })
      .eq("source_ip_hash", ipHash)
      .gte("created_at", since);
    if (countError) throw countError;
    if ((count || 0) >= 5) return json({ error: "Previše poruka je poslano s ove mreže. Pokušaj ponovo za sat vremena." }, 429);

    const { error } = await client.from("contact_messages").insert({
      name, email, subject, message, category, privacy_consent: true, source_ip_hash: ipHash
    });
    if (error) throw error;
    return json({ ok: true, message: "Poruka je zaprimljena." }, 201);
  } catch (error) {
    console.error("Contact submission failed:", error);
    return json({ error: "Poruku trenutno nije moguće zaprimiti. Pokušaj ponovo kasnije." }, 500);
  }
});