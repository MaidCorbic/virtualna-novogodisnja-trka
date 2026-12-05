const corsHeaders = {
  "Access-Control-Allow-Origin": "https://maidcorbic.github.io",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin"
};
Deno.serve((req) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") {
    if (origin !== "https://maidcorbic.github.io") return new Response("Forbidden", { status: 403 });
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