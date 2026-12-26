import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const allowedOrigin = "https://maidcorbic.github.io";
const allowedOrigins = new Set([allowedOrigin, "https://virtualna-novogodisnja-trka.vercel.app"]);
const bucket = "activity-proofs";
const maxAttachmentBytes = 6 * 1024 * 1024;
const problemTypes = new Set([
  "Registracija i pristup",
  "Slanje aktivnosti ili dokaza",
  "Provjera statusa",
  "Rezultati i priznanja",
  "Tehnička greška na stranici",
  "Drugo"
]);
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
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

function isImageSignature(bytes: Uint8Array, mime: string) {
  if (mime === "image/jpeg") return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (mime === "image/png") return bytes.length >= 8 && [137,80,78,71,13,10,26,10].every((value, index) => bytes[index] === value);
  if (mime === "image/webp") {
    return bytes.length >= 12 &&
      String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
      String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";
  }
  return false;
}

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return json({ error: "Method not allowed." }, 405);
  if (request.headers.get("origin") !== allowedOrigin) return json({ error: "Origin not allowed." }, 403);

  const contentLength = Number(request.headers.get("content-length") || 0);
  if (Number.isFinite(contentLength) && contentLength > maxAttachmentBytes + 256 * 1024) return json({ error: "Prilog može imati najviše 6 MB." }, 413);

  let uploadedPath: string | null = null;
  let client: any = null;
  try {
    const contentType = request.headers.get("content-type") || "";
    const isMultipart = contentType.toLowerCase().includes("multipart/form-data");
    const body = isMultipart ? await request.formData() : await request.json();
    const getText = (key: string) => {
      const value = body instanceof FormData ? body.get(key) : body?.[key];
      return typeof value === "string" ? value.trim() : "";
    };
    if (getText("website")) return json({ ok: true });

    const name = getText("name");
    const email = getText("email").toLowerCase();
    let subject = getText("subject");
    const message = getText("message");
    const category = getText("category") === "problem" ? "problem" : "general";
    let problemType = getText("problem_type");
    // Accept older cached pages that included the problem type in the subject.
    if (category === "problem" && !problemType) {
      const legacySubject = subject.match(/^\[([^\]]+)\]\s*(.*)$/);
      if (legacySubject && problemTypes.has(legacySubject[1])) {
        problemType = legacySubject[1];
        subject = legacySubject[2].trim();
      }
    }
    const consentValue = body instanceof FormData ? getText("privacy_consent") === "Da" || getText("privacy_consent") === "true" : body?.privacy_consent === true;

    if (name.length < 2 || name.length > 90) return json({ error: "Unesi ispravno ime i prezime." }, 400);
    if (email.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "Unesi ispravnu e-mail adresu." }, 400);
    if (subject.length < 3 || subject.length > 120) return json({ error: "Tema poruke nije ispravna." }, 400);
    if (message.length < 10 || message.length > 4000) return json({ error: "Poruka mora imati između 10 i 4000 znakova." }, 400);
    if (!consentValue) return json({ error: "Potrebna je saglasnost za obradu prijave i odgovor." }, 400);
    if (category === "problem" && !problemTypes.has(problemType)) return json({ error: "Odaberi ispravnu vrstu problema." }, 400);

    const candidate = body instanceof FormData ? body.get("attachment") : null;
    const attachment = candidate instanceof File && candidate.size > 0 ? candidate : null;
    if (attachment) {
      if (category !== "problem") return json({ error: "Prilog je dozvoljen samo uz prijavu problema." }, 400);
      if (attachment.size > maxAttachmentBytes) return json({ error: "Slika može imati najviše 6 MB." }, 413);
      const bytes = new Uint8Array(await attachment.arrayBuffer());
      if (!isImageSignature(bytes, attachment.type)) return json({ error: "Dozvoljene su ispravne JPG, PNG ili WEBP slike." }, 415);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !serviceKey) throw new Error("Server configuration is incomplete.");
    client = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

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

    if (attachment) {
      const extension = attachment.type === "image/jpeg" ? "jpg" : attachment.type === "image/png" ? "png" : "webp";
      uploadedPath = "problem-reports/" + crypto.randomUUID() + "." + extension;
      const bytes = new Uint8Array(await attachment.arrayBuffer());
      const { error: uploadError } = await client.storage.from(bucket).upload(uploadedPath, bytes, {
        contentType: attachment.type,
        cacheControl: "3600",
        upsert: false
      });
      if (uploadError) throw uploadError;
    }

    const { error: insertError } = await client.from("contact_messages").insert({
      name, email, subject, message, category, problem_type: category === "problem" ? problemType : null,
      attachment_object_path: uploadedPath, privacy_consent: true, source_ip_hash: ipHash
    });
    if (insertError) throw insertError;
    return json({ ok: true, message: category === "problem" ? "Prijava problema je zaprimljena." : "Poruka je zaprimljena.", attachmentReceived: Boolean(uploadedPath) }, 201);
  } catch (error) {
    if (uploadedPath && client) {
      const { error: cleanupError } = await client.storage.from(bucket).remove([uploadedPath]);
      if (cleanupError) console.error("Failed to clean up orphaned problem attachment:", cleanupError);
    }
    console.error("Contact submission failed:", error);
    return json({ error: "Prijavu trenutno nije moguće zaprimiti. Provjeri podatke i pokušaj ponovo kasnije." }, 500);
  }
});