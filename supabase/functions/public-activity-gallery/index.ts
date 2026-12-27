const allowedOrigin = "https://maidcorbic.github.io";
const allowedOrigins = new Set([allowedOrigin, "http://127.0.0.1:4173", "http://localhost:4173", "https://virtualna-novogodisnja-trka.vercel.app"]);
const corsHeaders = (origin: string | null) => ({
  "Access-Control-Allow-Origin": origin && allowedOrigins.has(origin) ? origin : allowedOrigin,
  "Access-Control-Allow-Headers": "apikey, x-client-info, content-type",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Vary": "Origin"
});
Deno.serve((req: Request) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders(origin) });
  return new Response(JSON.stringify({ error: "Galerija je privremeno isključena zbog problema s bazom. Podaci nisu obrisani." }), {
    status: 503,
    headers: { ...corsHeaders(origin), "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=300, stale-if-error=3600", "CDN-Cache-Control": "public, max-age=900", "Retry-After": "900" }
  });
});