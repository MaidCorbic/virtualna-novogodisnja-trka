import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// Best-effort per-isolate throttle: no database table, paid service, or persistent IP log.
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 20;
const RATE_MAX_KEYS = 1_000;
const requestWindows = new Map<string, { startedAt: number; count: number }>();

function allowRequest(req: Request): { allowed: boolean; retryAfter: number } {
  const forwarded = req.headers.get("cf-connecting-ip")
    || req.headers.get("x-real-ip")
    || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const key = forwarded || "unknown-client";
  const now = Date.now();
  const current = requestWindows.get(key);

  if (current && now - current.startedAt < RATE_WINDOW_MS) {
    if (current.count >= RATE_MAX_REQUESTS) {
      return { allowed: false, retryAfter: Math.max(1, Math.ceil((RATE_WINDOW_MS - (now - current.startedAt)) / 1000)) };
    }
    current.count += 1;
    return { allowed: true, retryAfter: 0 };
  }

  // Bound memory use and discard expired entries; addresses are never persisted or logged.
  for (const [storedKey, window] of requestWindows) {
    if (now - window.startedAt >= RATE_WINDOW_MS) requestWindows.delete(storedKey);
  }
  if (requestWindows.size >= RATE_MAX_KEYS) {
    return { allowed: false, retryAfter: 60 };
  }
  requestWindows.set(key, { startedAt: now, count: 1 });
  return { allowed: true, retryAfter: 0 };
}

const defaultOrigin = "https://maidcorbic.github.io";
const allowedOrigins = new Set([
  defaultOrigin,
  "https://virtualna-novogodisnja-trka.vercel.app",
  "http://127.0.0.1:4173",
  "http://localhost:4173"
]);
const headers = (origin: string | null) => ({
  "Access-Control-Allow-Origin": origin && allowedOrigins.has(origin) ? origin : defaultOrigin,
  "Access-Control-Allow-Headers": "apikey, x-client-info, content-type, authorization",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Vary": "Origin"
});
const json = (status: number, body: Record<string, unknown>, origin: string | null) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...headers(origin), "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
  });

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") return new Response("ok", { headers: headers(origin) });
  if (req.method !== "GET") return json(405, { error: "Dozvoljen je samo GET zahtjev." }, origin);

  const rate = allowRequest(req);
  if (!rate.allowed) {
    return new Response(JSON.stringify({ error: "Previše zahtjeva. Pokušaj ponovo za kratko vrijeme." }), {
      status: 429,
      headers: {
        ...headers(origin),
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        "Retry-After": String(rate.retryAfter)
      }
    });
  }

  const url = new URL(req.url);
  const rawPage = url.searchParams.get("page") || "0";
  if (!/^(0|[1-9][0-9]*)$/.test(rawPage)) return json(400, { error: "Broj stranice nije ispravan." }, origin);
  const page = Number(rawPage);
  if (!Number.isSafeInteger(page) || page > 20) return json(400, { error: "Dostignut je dozvoljeni raspon stranica." }, origin);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceKey) return json(503, { error: "Galerija trenutno nije dostupna." }, origin);

  try {
    const admin = createClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false }
    });
    const pageSize = 12;
    const from = page * pageSize;
    const { data: rows, error } = await admin.from("activity_submissions")
      .select("photo_thumbnail_object_path,photo_object_path,created_at,participants!inner(public_photo_consent,public_photo_consent_at,registration_status)")
      .eq("review_status", "approved")
      .eq("participants.registration_status", "approved")
      .eq("participants.public_photo_consent", true)
      .not("photo_thumbnail_object_path", "is", null)
      .not("photo_object_path", "is", null)
      .order("created_at", { ascending: false })
      .range(from, from + pageSize - 1);

    if (error) {
      console.error("Private photo gallery query failed:", error.message);
      return json(503, { error: "Galerija trenutno nije dostupna." }, origin);
    }

    const items: Array<{ image_url: string; date: string }> = [];
    for (const row of rows || []) {
      const participant = Array.isArray(row.participants) ? row.participants[0] : row.participants;
      const consentAt = participant?.public_photo_consent_at ? Date.parse(participant.public_photo_consent_at) : NaN;
      const submittedAt = row.created_at ? Date.parse(row.created_at) : NaN;
      // Never expose a portrait submitted before the participant's explicit consent.
      if (!Number.isFinite(consentAt) || !Number.isFinite(submittedAt) || submittedAt < consentAt) continue;
      const path = row.photo_thumbnail_object_path;
      if (typeof path !== "string" || !path || path.includes("..") || path.startsWith("/") || !/\/photos\/thumbs\/[^/]+\.jpg$/i.test(path)) continue;
      const { data: signed, error: signError } = await admin.storage.from("activity-proofs")
        .createSignedUrl(path, 60);
      if (signError || !signed?.signedUrl) {
        console.warn("Private gallery thumbnail signing skipped:", signError?.message || "missing signed URL");
        continue;
      }
      items.push({
        image_url: signed.signedUrl,
        date: String(row.created_at || "").slice(0, 10)
      });
    }

    return json(200, {
      items,
      page,
      page_size: pageSize,
      has_more: (rows || []).length === pageSize
    }, origin);
  } catch (error) {
    console.error("Private photo gallery request failed:", error instanceof Error ? error.message : "unknown error");
    return json(503, { error: "Galerija trenutno nije dostupna." }, origin);
  }
});
