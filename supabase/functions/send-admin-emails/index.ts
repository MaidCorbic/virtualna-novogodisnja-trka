import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const escapeHtml = (value: unknown) => String(value ?? "").replace(/[&<>"']/g, ch => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[ch]!));

function sanitizeCampaignHtml(input: unknown) {
  let html = String(input ?? "").slice(0, 30000);
  html = html.replace(/<\s*(script|style|iframe|object|embed|svg|math)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, "");
  html = html.replace(/<!--([\s\S]*?)-->/g, "");
  html = html.replace(/\s+(on[a-z]+|style)\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "");
  html = html.replace(/(href|src)\s*=\s*"([^"]*)"/gi, (_m, attr, value) => /^https:\/\//i.test(value) ? " " + attr.toLowerCase() + "=\"" + escapeHtml(value) + "\"" : "");
  html = html.replace(/<(?!\/?(?:p|br|strong|b|em|i|u|ul|ol|li|a|img|h2|h3|blockquote|div)\b)[^>]*>/gi, "");
  html = html.replace(/<a\b([^>]*)>/gi, (_m, attrs) => "<a" + attrs + " target=\"_blank\" rel=\"noopener noreferrer\">");
  html = html.replace(/<img\b([^>]*)>/gi, (_m, attrs) => "<img" + attrs + " style=\"max-width:100%;height:auto;border-radius:10px\">");
  return html;
}

function buildEmail(row: any) {
  const name = escapeHtml(row.recipient_name || "učesniče");
  const p = row.payload || {};
  const details: Record<string,string> = {
    registration_received: "Tvoja prijava za Prvu virtualnu novogodišnju trku u Tuzli je zaprimljena. Nakon pregleda dobit ćeš obavijest o statusu.",
    activity_received: "Tvoja aktivnost je zaprimljena i čeka provjeru organizatora.",
    registration_approved: "Tvoja prijava za trku je odobrena. Sačuvaj svoj učesnički kod i prati upute na web-stranici.",
    registration_rejected: "Tvoja prijava nije odobrena. Razlog: " + escapeHtml(p.review_note || "Za dodatne informacije kontaktiraj organizatora."),
    activity_approved: "Prijavljena aktivnost (" + escapeHtml(p.distance_km) + " km) je odobrena.",
    activity_rejected: "Prijavljena aktivnost (" + escapeHtml(p.distance_km) + " km) nije odobrena. " + escapeHtml(p.review_note || "Kontaktiraj organizatora za pojašnjenje."),
    activity_request_proof: "Organizator traži dodatni dokaz ili pojašnjenje za tvoju prijavljenu aktivnost. " + escapeHtml(p.custom_message || ""),
    activity_organizer_note: escapeHtml(p.custom_message || "Organizator ti je poslao novu informaciju o prijavljenoj aktivnosti."),
    organizer_campaign: p.html_message ? sanitizeCampaignHtml(p.html_message) : escapeHtml(p.message || "Organizator ti je poslao novu obavijest.").replace(/\r?\n/g, "<br>")
  };
  const subjects: Record<string,string> = {
    registration_received:"Prijava je zaprimljena", activity_received:"Aktivnost je zaprimljena",
    registration_approved:"Prijava je odobrena", registration_rejected:"Status prijave",
    activity_approved:"Aktivnost je odobrena", activity_rejected:"Status aktivnosti",
    activity_request_proof:"Potrebna je dopuna dokaza aktivnosti", activity_organizer_note:"Poruka organizatora",
    organizer_campaign: String(p.subject || "Obavijest organizatora")
  };
  const message = details[row.template_key] || "Postoji nova informacija o tvom učešću.";
  return { subject: subjects[row.template_key] || "Virtualna novogodišnja trka", html: `<!doctype html><html lang="bs"><body style="margin:0;background:#f4f7fb;font-family:Arial,sans-serif;color:#17243a"><main style="max-width:600px;margin:30px auto;padding:32px;background:#fff;border-radius:16px"><p style="color:#a77c32;font-size:12px;font-weight:bold;letter-spacing:2px">VIRTUALNA NOVOGODIŠNJA TRKA · TUZLA</p><h1 style="font-size:24px">Zdravo, ${name}.</h1><p style="font-size:15px;line-height:1.7">${message}</p><p style="font-size:12px;color:#6c7a8e">Prva virtualna novogodišnja trka u Tuzli · 2026/2027</p></main></body></html>` };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const cronSecret = Deno.env.get("CRON_SECRET");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const resendKey = Deno.env.get("RESEND_API_KEY");
  const from = Deno.env.get("RESEND_FROM_EMAIL");
  if (!cronSecret || !serviceKey || !supabaseUrl || !resendKey || !from) return json({ error: "Email delivery secrets are not fully configured." }, 503);
  if (req.headers.get("Authorization") !== `Bearer ${cronSecret}`) return json({ error: "Unauthorized" }, 401);
  const headers = { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, "Content-Type": "application/json" };
  const base = supabaseUrl.replace(/\/$/, "") + "/rest/v1/email_outbox";
  const readyAt = new Date().toISOString();
  const queueRes = await fetch(base + "?status=eq.queued&or=(scheduled_at.is.null,scheduled_at.lte."+encodeURIComponent(readyAt)+")&select=id,event_key,template_key,recipient_email,recipient_name,payload,attempts&order=created_at.asc&limit=100", { headers });
  if (!queueRes.ok) return json({ error: "Unable to read email queue.", detail: await queueRes.text() }, 502);
  const queue = await queueRes.json();
  const results = [];
  for (const row of queue) {
    const claim = await fetch(base + "?id=eq." + encodeURIComponent(row.id) + "&status=eq.queued&select=id", { method: "PATCH", headers: { ...headers, Prefer: "return=representation" }, body: JSON.stringify({ status: "sending", updated_at: new Date().toISOString() }) });
    if (!claim.ok || !(await claim.json()).length) continue;
    try {
      const mail = buildEmail(row);
      const sent = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json" }, body: JSON.stringify({ from, to: [row.recipient_email], subject: mail.subject, html: mail.html }) });
      const response = await sent.json();
      if (!sent.ok) throw new Error(response.message || response.error || "Resend delivery failed");
      await fetch(base + "?id=eq." + encodeURIComponent(row.id), { method: "PATCH", headers, body: JSON.stringify({ status: "sent", attempts: Number(row.attempts || 0) + 1, sent_at: new Date().toISOString(), updated_at: new Date().toISOString(), provider_message_id: response.id || null, last_error: null }) });
      results.push({ id: row.id, status: "sent" });
    } catch (error) {
      await fetch(base + "?id=eq." + encodeURIComponent(row.id), { method: "PATCH", headers, body: JSON.stringify({ status: "failed", attempts: Number(row.attempts || 0) + 1, updated_at: new Date().toISOString(), last_error: String(error).slice(0, 500) }) });
      results.push({ id: row.id, status: "failed" });
    }
  }
  return json({ processed: results.length, results });
});
