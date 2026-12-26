import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigin = "https://maidcorbic.github.io";
const allowedOrigins = new Set([
  allowedOrigin,
  "http://127.0.0.1:4173",
  "http://localhost:4173"
]);
const corsHeaders = (origin: string | null) => ({
  "Access-Control-Allow-Origin": origin && allowedOrigins.has(origin) ? origin : allowedOrigin,
  "Access-Control-Allow-Headers": "apikey, x-client-info, content-type",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Vary": "Origin"
});
const json = (status: number, body: Record<string, unknown>, origin: string | null) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(origin), "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
  });

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders(origin) });
  if (req.method !== "GET") return json(405, { error: "Method not allowed" }, origin);
  if (origin && !allowedOrigins.has(origin)) return json(403, { error: "Origin not allowed" }, origin);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceRoleKey) return json(503, { error: "Gallery is not configured" }, origin);

  try {
    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false }
    });
    const requestUrl = new URL(req.url);
    const requestedLimit = Number.parseInt(requestUrl.searchParams.get("limit") || "24", 10);
    const requestedOffset = Number.parseInt(requestUrl.searchParams.get("offset") || "0", 10);
    const limit = Number.isFinite(requestedLimit) ? Math.max(1, Math.min(24, requestedLimit)) : 24;
    const offset = Number.isFinite(requestedOffset) ? Math.max(0, requestedOffset) : 0;
    const { data, error } = await admin.from("activity_submissions")
      .select("id,activity_type,activity_date,distance_km,photo_object_path,participants!inner(full_name,public_name_consent,privacy_consent,is_minor,registration_status)")
      .eq("review_status", "approved")
      .eq("participants.registration_status", "approved")
      .eq("participants.privacy_consent", true)
      .eq("participants.is_minor", false)
      .neq("participants.full_name", "Maid Corbic")
      .not("photo_object_path", "is", null)
      .order("reviewed_at", { ascending: false, nullsFirst: false })
      .range(offset, offset + limit);
    if (error) {
      console.error("Public gallery query failed:", error.message);
      return json(500, { error: "Gallery unavailable" }, origin);
    }

    const pageRows = (data || []).slice(0, limit);
    const rows = await Promise.all(pageRows.map(async (row: any) => {
      const participant = Array.isArray(row.participants) ? row.participants[0] : row.participants;
      if (!participant || !row.photo_object_path) return null;
      const storage = admin.storage.from("activity-proofs");
      const [{ data: signed, error: signError }, { data: thumbnail, error: thumbnailError }] = await Promise.all([
        storage.createSignedUrl(row.photo_object_path, 3600),
        storage.createSignedUrl(row.photo_object_path, 3600, {
          transform: { width: 640, height: 720, resize: "cover", quality: 72 }
        })
      ]);
      if (signError || !signed?.signedUrl) return null;
      return {
        id: row.id,
        activity_type: row.activity_type,
        activity_date: row.activity_date,
        display_name: participant.public_name_consent ? participant.full_name : "Učesnik",
        signed_url: signed.signedUrl,
        thumbnail_url: !thumbnailError && thumbnail?.signedUrl ? thumbnail.signedUrl : signed.signedUrl
      };
    }));
    const nextOffset = offset + pageRows.length;
    return json(200, { items: rows.filter(Boolean), total: null, next_offset: nextOffset, has_more: (data || []).length > limit }, origin);
  } catch (error) {
    console.error("Public gallery failed:", error instanceof Error ? error.message : "unknown");
    return json(500, { error: "Gallery unavailable" }, origin);
  }
});
