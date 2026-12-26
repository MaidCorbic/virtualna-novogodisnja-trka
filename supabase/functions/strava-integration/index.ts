const allowedOrigins = new Set(["https://maidcorbic.github.io", "https://virtualna-novogodisnja-trka.vercel.app"]);
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin"
};
Deno.serve((req) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") {
    if (!allowedOrigins.has(origin || "")) return new Response("Forbidden", { status: 403 });
    return new Response("ok", { headers: corsHeaders });
  }
  return new Response(JSON.stringify({
    success: false,
    error: "Strava povezivanje trenutno nije dostupno. Pošalji screenshot aktivnosti ili odaberi ručni unos."
  }), {
    status: 410,
    headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
  });
});