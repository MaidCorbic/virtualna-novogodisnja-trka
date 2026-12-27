import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigins = new Set(["https://maidcorbic.github.io", "https://virtualna-novogodisnja-trka.vercel.app"]);
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin"
};

const json = (status: number, payload: Record<string, unknown>) =>
  new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
  });

function localSarajevoDate(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Sarajevo", year: "numeric", month: "2-digit", day: "2-digit"
  }).formatToParts(new Date());
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

function localSarajevoDateFromTimestamp(value: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Sarajevo", year: "numeric", month: "2-digit", day: "2-digit"
  }).formatToParts(new Date(value));
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

function addDaysToDateKey(dateKey: string, days: number): string {
  const date = new Date(dateKey + "T00:00:00.000Z");
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function formatDateKey(dateKey: string): string {
  return new Intl.DateTimeFormat("bs-BA", {
    day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC"
  }).format(new Date(dateKey + "T12:00:00.000Z"));
}

async function keyedHash(secret: string, value: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value));
  return Array.from(new Uint8Array(signature), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function getClientIp(req: Request): string | null {
  const value = req.headers.get("cf-connecting-ip") ||
    req.headers.get("x-real-ip") ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return value && value.length <= 64 ? value : null;
}

async function readBoundedBody(req: Request, maxBytes: number): Promise<Uint8Array> {
  if (!req.body) throw new Error("Missing request body");
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      throw new RangeError("Request body too large");
    }
    chunks.push(value);
  }
  const body = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) { body.set(chunk, offset); offset += chunk.byteLength; }
  return body;
}

function validFileSignature(bytes: Uint8Array, mime: string): boolean {
  if (mime === "image/jpeg") return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (mime === "image/png") return bytes.length >= 8 && [137,80,78,71,13,10,26,10].every((v,i) => bytes[i] === v);
  if (mime === "image/webp") return bytes.length >= 12 && String.fromCharCode(...bytes.slice(0,4)) === "RIFF" && String.fromCharCode(...bytes.slice(8,12)) === "WEBP";
  if (mime === "application/pdf") return bytes.length >= 5 && String.fromCharCode(...bytes.slice(0,5)) === "%PDF-";
  return false;
}

Deno.serve(async (req) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") {
    if (!allowedOrigins.has(origin || "")) return new Response("Forbidden", { status: 403 });
    return new Response("ok", { headers: corsHeaders });
  }
  if (!allowedOrigins.has(origin || "")) return json(403, { error: "Nedozvoljen izvor zahtjeva." });
  if (req.method !== "POST") return json(405, { error: "Metoda nije dozvoljena." });
  const declaredLength = Number(req.headers.get("content-length") || 0);
  if (declaredLength > 16 * 1024 * 1024) return json(413, { error: "Zahtjev je prevelik." });

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceKey) return json(500, { error: "Serverska konfiguracija nije potpuna." });

  try {
    let rawBody: Uint8Array;
    try {
      rawBody = await readBoundedBody(req, 16 * 1024 * 1024);
    } catch (error) {
      if (error instanceof RangeError) return json(413, { error: "Zahtjev je prevelik." });
      throw error;
    }
    const contentType = req.headers.get("content-type") || "";
    if (!contentType.toLowerCase().startsWith("multipart/form-data;")) {
      return json(400, { error: "Očekivan je obrazac za slanje aktivnosti." });
    }
    const bodyBuffer = new ArrayBuffer(rawBody.byteLength);
    new Uint8Array(bodyBuffer).set(rawBody);
    const form = await new Response(bodyBuffer, { headers: { "Content-Type": contentType } }).formData();
    const code = String(form.get("participant_code") || "").trim().toUpperCase();
    const token = String(form.get("access_token") || "").trim();
    const emailSessionToken = String(form.get("email_session_token") || "").trim();
    const participantName = String(form.get("participant_name") || "").trim().replace(/\s+/g, " ");
    const requestId = String(form.get("submission_request_id") || "").trim();
    const traceId = crypto.randomUUID();
    console.info(JSON.stringify({ event: "activity_submission_started", trace_id: traceId, request_id: requestId }));
    const type = String(form.get("activity_type") || "");
    const distance = Number(form.get("distance_km"));
    const date = String(form.get("activity_date") || "");
    const durationRaw = String(form.get("duration") || "").trim();
    if (["running", "walking"].includes(type) && !durationRaw) {
      return json(400, { error: "Za trčanje i hodanje potrebno je unijeti ukupno trajanje aktivnosti kako bi se izračunao pravilan tempo po kilometru." });
    }
    let durationSeconds: number | null = null;
    if (durationRaw) {
      const durationMatch = durationRaw.match(/^(?:(\d{1,3}):)?([0-5]?\d):([0-5]\d)$/);
      if (!durationMatch) return json(400, { error: "Trajanje unesi u formatu MM:SS ili HH:MM:SS." });
      durationSeconds = (Number(durationMatch[1] || 0) * 3600) + (Number(durationMatch[2]) * 60) + Number(durationMatch[3]);
      if (durationSeconds < 1 || durationSeconds > 864000) return json(400, { error: "Trajanje mora biti između 1 sekunde i 240 sati." });
    }
    const note = String(form.get("participant_note") || "").trim();
    const submissionMethod = String(form.get("submission_method") || "evidence");
    const proof = form.get("proof");
    const participantPhoto = form.get("participant_photo");
    const participantPhotoThumbnail = form.get("participant_photo_thumbnail");

    const quickMode = submissionMethod === "quick";
    const nameBasedMode = quickMode || submissionMethod === "manual";
    if (nameBasedMode && (participantName.length < 2 || participantName.length > 120 || emailSessionToken || code || token)) {
      return json(400, { error: "Odaberi ime i prezime učesnika sa ponuđene liste." });
    }
    if (!nameBasedMode && !emailSessionToken && (!/^VNT27-[0-9]{6}$/.test(code) || token.length < 32 || token.length > 200)) {
      return json(400, { error: "Potvrdi e-mail adresu ili unesi ispravan učesnički kod i pristupni token." });
    }
    if (!nameBasedMode && emailSessionToken && !/^[0-9a-f]{64}$/.test(emailSessionToken)) {
      return json(400, { error: "E-mail potvrda nije ispravna. Potvrdi adresu ponovo." });
    }
    if (!/^[0-9a-f-]{36}$/i.test(requestId)) {
      return json(400, { error: "Zahtjev nije ispravan. Osvježi obrazac i pokušaj ponovo." });
    }
    if (!["evidence", "manual", "quick"].includes(submissionMethod)) return json(400, { error: "Odabran je neispravan način prijave." });
    if (!["running","walking","hiking","cycling","swimming","ferata","other"].includes(type)) {
      return json(400, { error: "Odabrana vrsta aktivnosti nije podržana." });
    }
    if (!Number.isFinite(distance) || distance < 0.01 || distance > 1000) {
      return json(400, { error: "Udaljenost pojedinačne aktivnosti mora biti veća od 0 km i najviše 1.000 km." });
    }
    if (["running", "walking"].includes(type) && durationSeconds !== null) {
      const paceSecondsPerKm = durationSeconds / distance;
      if (paceSecondsPerKm < 120 || paceSecondsPerKm > 1800) return json(400, { error: "Trajanje nije realno za unesenu udaljenost. Tempo mora biti između 2:00 i 30:00 min/km." });
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return json(400, { error: "Datum aktivnosti nije ispravan." });
    const parsedDate = new Date(`${date}T00:00:00.000Z`);
    if (!Number.isFinite(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== date) {
      return json(400, { error: "Datum aktivnosti nije ispravan." });
    }
    if (note.length > 500) return json(400, { error: "Napomena može sadržavati najviše 500 znakova." });
    if (submissionMethod === "evidence" && (!(proof instanceof File) || proof.size < 1 || proof.size > 10 * 1024 * 1024)) {
      return json(400, { error: "Dodaj dokaz u dozvoljenom formatu, veličine do 10 MB." });
    }
    const allowedFileTypes = ["image/jpeg","image/png","image/webp","application/pdf"];
    const mimeByExtension: Record<string, string> = {
      jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", pdf: "application/pdf"
    };
    const proofMimeType = proof instanceof File
      ? (allowedFileTypes.includes(proof.type)
        ? proof.type
        : mimeByExtension[proof.name.split(".").pop()?.toLowerCase() || ""] || "")
      : "";
    if (proof instanceof File && proof.size > 0 &&
        (proof.size > 10 * 1024 * 1024 || !allowedFileTypes.includes(proofMimeType))) {
      return json(400, { error: "Dokaz mora biti JPG, PNG, WEBP ili PDF i ne smije biti veći od 10 MB." });
    }
    if (participantPhoto instanceof File && participantPhoto.size > 0) {
      if (participantPhoto.size > 5 * 1024 * 1024) return json(400, { error: "Fotografija može biti velika najviše 5 MB." });
      if (!["image/jpeg", "image/png", "image/webp"].includes(participantPhoto.type)) return json(400, { error: "Fotografija mora biti JPG, PNG ili WEBP." });
    }

    const admin = createClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false }
    });
    const { data: eventSettings, error: settingsError } = await admin
      .from("event_control_settings")
      .select("event_start_date,event_end_date,registration_start_date,registration_end_date,maintenance_mode,maintenance_message")
      .eq("id", true)
      .maybeSingle();
    if (settingsError || !eventSettings) {
      console.error("Event settings lookup failed:", settingsError?.message || "Settings row missing");
      return json(503, { error: "Postavke događaja trenutno nisu dostupne. Pokušaj kasnije." });
    }

    const eventStartDate = String(eventSettings.event_start_date || "");
    const eventEndDate = String(eventSettings.event_end_date || "");
    const registrationStartDate = String(eventSettings.registration_start_date || "");
    const registrationEndDate = String(eventSettings.registration_end_date || "");
    const validDateKey = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value)
      && Number.isFinite(new Date(value + "T00:00:00.000Z").getTime())
      && new Date(value + "T00:00:00.000Z").toISOString().slice(0, 10) === value;
    if (![eventStartDate, eventEndDate, registrationStartDate, registrationEndDate].every(validDateKey)
        || eventStartDate > eventEndDate || registrationStartDate > registrationEndDate) {
      console.error("Event settings contain invalid date values.");
      return json(503, { error: "Postavke datuma događaja nisu ispravne." });
    }
    if (eventSettings.maintenance_mode === true) {
      return json(423, { error: String(eventSettings.maintenance_message || "Slanje aktivnosti je privremeno pauzirano zbog održavanja.") });
    }
    const today = localSarajevoDate();
    if (today < eventStartDate || today > eventEndDate) {
      return json(403, { error: "Period dostave aktivnosti nije otvoren." });
    }
    let participant: { participant_id?: string; registration_status?: string; registration_date?: string } | null = null;
    if (nameBasedMode) {
      const { data: matches, error: matchError } = await admin.rpc("resolve_quick_activity_participant", { p_full_name: participantName });
      if (matchError) { console.error("Name-based activity participant lookup failed:", matchError.message); return json(503, { error: "Provjera imena učesnika trenutno nije dostupna." }); }
      if (!Array.isArray(matches) || matches.length === 0) return json(404, { error: "Ime nije pronađeno među odobrenim učesnicima. Provjeri unos ili koristi potvrdu e-maila." });
      if (matches.length !== 1) return json(409, { error: "Postoji više učesnika s ovim imenom. Koristi potvrdu e-maila ili učesnički kod i token." });
      const match = matches[0];
      participant = { participant_id: match.participant_id, registration_status: match.registration_status, registration_date: String(match.registration_date || "") };
    } else if (emailSessionToken) {
      const sessionHash = await keyedHash(serviceKey, "activity-email-session:" + emailSessionToken);
      const { data: session, error: sessionError } = await admin.from("participant_activity_email_sessions")
        .select("participant_id")
        .eq("token_hash", sessionHash)
        .is("revoked_at", null)
        .gt("expires_at", new Date().toISOString())
        .maybeSingle();
      if (sessionError) {
        console.error("Activity email session lookup failed:", sessionError.message);
        return json(500, { error: "Provjera e-mail pristupa trenutno nije moguća." });
      }
      if (session?.participant_id) {
        const { data: profile, error: profileError } = await admin.from("participants")
          .select("id,registration_status,created_at")
          .eq("id", session.participant_id)
          .maybeSingle();
        if (profileError) {
          console.error("Participant profile lookup failed:", profileError.message);
          return json(500, { error: "Provjera učesnika trenutno nije moguća." });
        }
        if (profile) participant = {
          participant_id: profile.id,
          registration_status: profile.registration_status,
          registration_date: localSarajevoDateFromTimestamp(profile.created_at)
        };
      }
    } else {
      const { data: verified, error: verifyError } = await admin.rpc("verify_participant_for_activity_v2", {
        p_participant_code: code,
        p_access_token: token
      });
      if (verifyError) {
        console.error("Participant verification RPC failed:", verifyError.message);
        return json(500, { error: "Provjera učesnika trenutno nije moguća." });
      }
      participant = Array.isArray(verified) ? verified[0] : verified;
    }
    if (!participant?.participant_id) return json(401, { error: "Podaci za potvrdu učesnika nisu ispravni ili je pristup istekao." });
    if (participant.registration_status !== "approved") {
      return json(403, { error: "Prijava mora biti odobrena prije dostave aktivnosti." });
    }
    const registrationDate = String(participant.registration_date || "");
    // Manual entries are created by the organizer/admin against a selected, approved
    // participant. Their date eligibility is checked against the event activity window,
    // not the public registration window. Self-service submissions retain the original
    // registration cohort rules.
    const manualEntry = submissionMethod === "manual";
    if (!manualEntry && (!validDateKey(registrationDate) ||
        registrationDate < registrationStartDate || registrationDate > registrationEndDate)) {
      return json(403, { error: "Datum registracije nije u dozvoljenom periodu događaja." });
    }

    // Keep the existing 20-day main cohort, derived from the managed event dates.
    const derivedMainPeriodEnd = addDaysToDateKey(eventStartDate, 19);
    const mainPeriodEnd = derivedMainPeriodEnd < eventEndDate ? derivedMainPeriodEnd : eventEndDate;
    const extendedPeriodStart = addDaysToDateKey(mainPeriodEnd, 1);
    const mainPeriod = manualEntry || registrationDate <= mainPeriodEnd;
    const activityStart = mainPeriod ? eventStartDate : extendedPeriodStart;
    const activityDeadline = mainPeriod ? mainPeriodEnd : eventEndDate;
    if (date < activityStart || date > activityDeadline) {
      return json(400, { error: "Za tvoju prijavu priznaju se aktivnosti od " +
        formatDateKey(activityStart) + " do " + formatDateKey(activityDeadline) + "." });
    }
    if (today < activityStart || today > activityDeadline) {
      return json(403, { error: "Rok za dostavu aktivnosti koji važi za tvoju prijavu nije otvoren ili je istekao." });
    }
    if (date > today) {
      return json(400, { error: "Datum aktivnosti ne može biti u budućnosti." });
    }

    let bytes: Uint8Array | null = null;
    let proofSha256: string | null = null;
    if (proof instanceof File && proof.size > 0) {
      bytes = new Uint8Array(await proof.arrayBuffer());
      if (!validFileSignature(bytes, proofMimeType)) return json(400, { error: "Sadržaj fajla ne odgovara odabranom formatu." });
      const digestBuffer = new ArrayBuffer(bytes.byteLength);
      new Uint8Array(digestBuffer).set(bytes);
      const digest = await crypto.subtle.digest("SHA-256", digestBuffer);
      proofSha256 = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
    }

    let photoBytes: Uint8Array | null = null;
    let photoExtension = "";
    let photoThumbnailBytes: Uint8Array | null = null;
    if (participantPhoto instanceof File && participantPhoto.size > 0) {
      photoBytes = new Uint8Array(await participantPhoto.arrayBuffer());
      if (!validFileSignature(photoBytes, participantPhoto.type)) return json(400, { error: "Sadržaj fotografije ne odgovara odabranom formatu." });
      photoExtension = ({ "image/jpeg":"jpg", "image/png":"png", "image/webp":"webp" } as Record<string,string>)[participantPhoto.type];
      if (participantPhotoThumbnail instanceof File && participantPhotoThumbnail.size > 0) {
        if (participantPhotoThumbnail.size > 120 * 1024 || participantPhotoThumbnail.type !== "image/jpeg") {
          return json(400, { error: "Umanjena fotografija nije u dozvoljenom formatu." });
        }
        photoThumbnailBytes = new Uint8Array(await participantPhotoThumbnail.arrayBuffer());
        if (!validFileSignature(photoThumbnailBytes, "image/jpeg")) return json(400, { error: "Umanjena fotografija nije ispravna." });
      }
    }

    await admin.from("activity_submission_requests").delete()
      .lt("created_at", new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString());
    const { error: requestInsertError } = await admin.from("activity_submission_requests").insert({
      request_id: requestId, participant_id: participant.participant_id
    });
    if (requestInsertError) {
      if (requestInsertError.code === "23505") {
        const { data: previous, error: previousError } = await admin.from("activity_submission_requests")
          .select("participant_id,submission_id,created_at").eq("request_id", requestId).maybeSingle();
        const { data: requestSubmission, error: requestSubmissionError } = await admin.from("activity_submissions")
          .select("id,review_status")
          .eq("participant_id", participant.participant_id)
          .eq("submission_request_id", requestId)
          .maybeSingle();
        if (requestSubmissionError) {
          console.error(JSON.stringify({ event: "activity_idempotency_recovery_failed", trace_id: traceId, message: requestSubmissionError.message }));
          return json(503, { error: "Provjera prethodnog slanja trenutno nije dostupna. Pokušaj ponovo." });
        }
        if (requestSubmission?.id) {
          await admin.from("activity_submission_requests").update({ submission_id: requestSubmission.id }).eq("request_id", requestId);
          return json(200, { success: true, duplicate: true, submission_id: requestSubmission.id,
            review_status: requestSubmission.review_status || "pending", message: "Ova aktivnost je već zaprimljena. Ne moraš je slati ponovo." });
        }
        if (!previousError && previous?.participant_id === participant.participant_id && previous.submission_id) {
          const { data: previousSubmission } = await admin.from("activity_submissions")
            .select("review_status").eq("id", previous.submission_id).maybeSingle();
          return json(200, { success: true, duplicate: true, submission_id: previous.submission_id,
            review_status: previousSubmission?.review_status || "pending", message: "Ova aktivnost je već zaprimljena. Ne moraš je slati ponovo." });
        }
        const staleBefore = Date.now() - 10 * 60 * 1000;
        if (!previousError && previous?.participant_id === participant.participant_id &&
            !previous.submission_id && new Date(previous.created_at).getTime() < staleBefore) {
          await admin.from("activity_submission_requests").delete().eq("request_id", requestId)
            .is("submission_id", null).lt("created_at", new Date(staleBefore).toISOString());
          const { error: reclaimedError } = await admin.from("activity_submission_requests").insert({
            request_id: requestId, participant_id: participant.participant_id
          });
          if (!reclaimedError) {
            // Reclaimed a reservation left incomplete by an interrupted request.
          } else {
            return json(409, { error: "Ovaj zahtjev se već obrađuje. Sačekaj kratko i provjeri status aktivnosti." });
          }
        } else {
          return json(409, { error: "Ovaj zahtjev se već obrađuje. Sačekaj kratko i provjeri status aktivnosti." });
        }
      } else {
        console.error("Activity request reservation failed:", requestInsertError.message);
        return json(503, { error: "Zahtjev trenutno nije moguće sigurno evidentirati. Pokušaj ponovo." });
      }
    }

    const ip = getClientIp(req);
    if (!ip) {
      await admin.from("activity_submission_requests").delete().eq("request_id", requestId);
      console.error(JSON.stringify({ event: "activity_ip_check_unavailable", trace_id: traceId }));
      return json(503, { error: "Sigurnosna provjera trenutno nije dostupna. Pokušaj kasnije." });
    }
    const [ipHash, participantHash] = await Promise.all([
      keyedHash(serviceKey, "activity-ip:" + ip),
      keyedHash(serviceKey, "activity-participant:" + participant.participant_id)
    ]);
    const { data: allowed, error: limitError } = await admin.rpc("consume_activity_submission_rate_limit", {
      p_ip_hash: ipHash,
      p_participant_hash: participantHash
    });
    if (limitError) {
      console.error("Activity rate-limit check failed:", limitError.message);
      await admin.from("activity_submission_requests").delete().eq("request_id", requestId); return json(503, { error: "Slanje aktivnosti trenutno nije moguće sigurno obraditi. Pokušaj kasnije." });
    }
    if (allowed !== true) {
      console.warn(JSON.stringify({ event: "activity_submission_rate_limited", trace_id: traceId }));
      await admin.from("activity_submission_requests").delete().eq("request_id", requestId);
      return json(429, { error: "Dosegnut je dozvoljeni broj slanja. Pokušaj ponovo kasnije." });
    }

    const { data: recoveredSubmission, error: recoveredSubmissionError } = await admin.from("activity_submissions")
      .select("id,review_status")
      .eq("participant_id", participant.participant_id)
      .eq("submission_request_id", requestId)
      .maybeSingle();
    if (recoveredSubmissionError) {
      await admin.from("activity_submission_requests").delete().eq("request_id", requestId);
      console.error(JSON.stringify({ event: "activity_idempotency_lookup_failed", trace_id: traceId, message: recoveredSubmissionError.message }));
      return json(503, { error: "Provjera prethodnog slanja trenutno nije dostupna. Pokušaj ponovo." });
    }
    if (recoveredSubmission?.id) {
      await admin.from("activity_submission_requests").update({ submission_id: recoveredSubmission.id }).eq("request_id", requestId);
      return json(200, { success: true, duplicate: true, submission_id: recoveredSubmission.id,
        review_status: recoveredSubmission.review_status || "pending", message: "Ova aktivnost je već zaprimljena. Ne moraš je slati ponovo." });
    }

    if (proofSha256) {
      const { data: duplicateProof, error: duplicateProofError } = await admin.from("activity_submissions")
        .select("id")
        .eq("participant_id", participant.participant_id)
        .eq("proof_sha256", proofSha256)
        .limit(1)
        .maybeSingle();
      if (duplicateProofError) {
        await admin.from("activity_submission_requests").delete().eq("request_id", requestId);
        console.error(JSON.stringify({ event: "activity_duplicate_check_failed", trace_id: traceId, message: duplicateProofError.message }));
        return json(503, { error: "Provjera dupliranog dokaza trenutno nije dostupna. Pokušaj ponovo." });
      }
      if (duplicateProof?.id) {
        await admin.from("activity_submission_requests").delete().eq("request_id", requestId);
        console.warn(JSON.stringify({ event: "activity_duplicate_proof_blocked", trace_id: traceId }));
        return json(409, { error: "Ovaj dokaz je već korišten za ranije poslanu aktivnost. Provjeri prethodnu prijavu ili priloži ispravan dokaz." });
      }
    }





    let objectPath: string | null = null;
    if (proof instanceof File && proof.size > 0 && bytes) {
      const extension = ({ "image/jpeg":"jpg", "image/png":"png", "image/webp":"webp", "application/pdf":"pdf" } as Record<string,string>)[proofMimeType];
      objectPath = `${participant.participant_id}/${crypto.randomUUID()}.${extension}`;
      const { error: uploadError } = await admin.storage.from("activity-proofs").upload(objectPath, bytes, {
        contentType: proofMimeType, upsert: false
      });
      if (uploadError) {
        await admin.from("activity_submission_requests").delete().eq("request_id", requestId);
        console.error("Private evidence upload failed:", uploadError.message);
        return json(500, { error: "Dokaz nije moguće sačuvati. Pokušaj ponovo." });
      }
    }

    let photoObjectPath: string | null = null;
    let photoThumbnailObjectPath: string | null = null;
    if (photoBytes && participantPhoto instanceof File) {
      photoObjectPath = `${participant.participant_id}/photos/${crypto.randomUUID()}.${photoExtension}`;
      const { error: photoUploadError } = await admin.storage.from("activity-proofs").upload(photoObjectPath, photoBytes, {
        contentType: participantPhoto.type, upsert: false
      });
      if (photoUploadError) {
        if (objectPath) await admin.storage.from("activity-proofs").remove([objectPath]);
        await admin.from("activity_submission_requests").delete().eq("request_id", requestId);
        console.error("Optional participant photo upload failed:", photoUploadError.message);
        return json(500, { error: "Fotografiju nije moguće sačuvati. Pokušaj ponovo ili pošalji aktivnost bez nje." });
      }
    }

    if (photoThumbnailBytes && photoObjectPath) {
      photoThumbnailObjectPath = `${participant.participant_id}/photos/thumbs/${crypto.randomUUID()}.jpg`;
      const { error: thumbnailUploadError } = await admin.storage.from("activity-proofs").upload(photoThumbnailObjectPath, photoThumbnailBytes, {
        contentType: "image/jpeg", upsert: false
      });
      if (thumbnailUploadError) {
        await admin.storage.from("activity-proofs").remove([photoObjectPath]);
        if (objectPath) await admin.storage.from("activity-proofs").remove([objectPath]);
        await admin.from("activity_submission_requests").delete().eq("request_id", requestId);
        console.error("Participant photo thumbnail upload failed:", thumbnailUploadError.message);
        return json(500, { error: "Umanjenu fotografiju nije moguće sačuvati. Pokušaj ponovo." });
      }
    }

    const { data: submission, error: insertError } = await admin.from("activity_submissions").insert({
      submission_request_id: requestId,
      participant_id: participant.participant_id,
      activity_type: type,
      distance_km: distance,
      activity_date: date,
      duration_seconds: durationSeconds,
      proof_object_path: objectPath,
      submission_method: submissionMethod,
      photo_object_path: photoObjectPath,
      photo_thumbnail_object_path: photoThumbnailObjectPath,
      participant_note: note || null,
      proof_sha256: proofSha256,
      review_status: "pending"
    }).select("id,review_status").single();
    if (insertError || !submission?.id) {
      await admin.storage.from("activity-proofs").remove([...(objectPath ? [objectPath] : []), ...(photoObjectPath ? [photoObjectPath] : []), ...(photoThumbnailObjectPath ? [photoThumbnailObjectPath] : [])]);
      await admin.from("activity_submission_requests").delete().eq("request_id", requestId);
      if (insertError?.code === "23505") {
        const { data: existingByRequest, error: requestConflictLookupError } = await admin.from("activity_submissions")
          .select("id,review_status")
          .eq("participant_id", participant.participant_id)
          .eq("submission_request_id", requestId)
          .maybeSingle();
        if (requestConflictLookupError) {
          console.error(JSON.stringify({ event: "activity_idempotency_conflict_lookup_failed", trace_id: traceId, message: requestConflictLookupError.message }));
          return json(503, { error: "Provjera prethodnog slanja trenutno nije dostupna. Pokušaj ponovo." });
        }
        if (existingByRequest?.id) {
          const existingStatus = String(existingByRequest.review_status || "pending");
          return json(200, {
            success: true,
            duplicate: true,
            submission_id: existingByRequest.id,
            review_status: existingStatus,
            message: existingStatus === "approved"
              ? "Ova aktivnost je već prihvaćena. Kilometri su evidentirani u rezultatima."
              : "Ova aktivnost je već zaprimljena. Ne moraš je slati ponovo."
          });
        }
        if (proofSha256) {
          console.warn(JSON.stringify({ event: "activity_duplicate_proof_race_blocked", trace_id: traceId }));
          return json(409, { error: "Ovaj dokaz je već korišten za ranije poslanu aktivnost. Provjeri prethodnu prijavu ili priloži ispravan dokaz." });
        }
      }
      console.error(JSON.stringify({ event: "activity_record_insert_failed", trace_id: traceId, message: insertError?.message || "Submission id missing" }));
      return json(500, { error: "Prijava aktivnosti nije sačuvana. Pokušaj ponovo." });
    }

    let requestLinkError: { message: string } | null = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      const { error } = await admin.from("activity_submission_requests")
        .update({ submission_id: submission.id }).eq("request_id", requestId);
      requestLinkError = error;
      if (!error) break;
      await new Promise((resolve) => setTimeout(resolve, 150 * (attempt + 1)));
    }
    if (requestLinkError) {
      // The submission row carries its own unique request id, so a retry can still
      // recover the saved submission even if this secondary link update failed.
      console.error(JSON.stringify({ event: "activity_request_link_failed", trace_id: traceId, submission_id: submission.id, message: requestLinkError.message }));
    }

    const finalReviewStatus = String(submission.review_status || "pending");
    const successMessage = finalReviewStatus === "approved"
      ? (submissionMethod === "manual" || submissionMethod === "quick"
        ? "Ručni unos je automatski prihvaćen. Kilometri su priznati u rezultatima."
        : "Aktivnost je automatski prihvaćena. Kilometri su priznati u rezultatima.")
      : (submissionMethod === "manual" || submissionMethod === "quick"
        ? "Ručni unos je zaprimljen i čeka dodatnu provjeru. Kilometri se računaju tek nakon odobrenja."
        : "Aktivnost je zaprimljena i čeka pregled organizatora. Kilometri se računaju tek nakon odobrenja.");
    console.info(JSON.stringify({ event: "activity_submission_succeeded", trace_id: traceId, submission_id: submission.id, review_status: finalReviewStatus }));
    return json(201, {
      success: true,
      submission_id: submission.id,
      review_status: finalReviewStatus,
      message: successMessage
    });
  } catch (error) {
    console.error(JSON.stringify({ event: "activity_submission_failed", message: error instanceof Error ? error.message : "unknown error" }));
    return json(500, { error: "Došlo je do privremene serverske greške. Pokušaj ponovo." });
  }
});
