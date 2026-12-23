import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigin = "https://maidcorbic.github.io";
const corsHeaders = {
  "Access-Control-Allow-Origin": allowedOrigin,
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-api-version",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin"
};
const json = (status: number, payload: Record<string, unknown>) =>
  new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
  });

function getClientIp(req: Request): string | null {
  const value = req.headers.get("cf-connecting-ip")
    || req.headers.get("x-real-ip")
    || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return value && value.length <= 64 ? value : null;
}
function randomHex(bytes: number): string {
  const data = crypto.getRandomValues(new Uint8Array(bytes));
  return Array.from(data, b => b.toString(16).padStart(2, "0")).join("");
}
async function keyedHash(secret: string, value: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value));
  return Array.from(new Uint8Array(signature), b => b.toString(16).padStart(2, "0")).join("");
}
function cleanText(value: unknown): string {
  return String(value ?? "").normalize("NFC")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();
}

function bibLabel(value: unknown, fallback: string): string {
  const bib = Number(value);
  return Number.isInteger(bib) && bib > 0 ? "Trkač #" + String(bib).padStart(4, "0") : "Trkač " + fallback;
}

async function recordJoinEvent(db: any, eventKey: string, senderLabel: string) {
  const label = cleanText(senderLabel).slice(0, 80);
  if (label.length < 2) return;
  const { error } = await db.from("race_chat_system_events").upsert({
    event_key: eventKey, event_type: "join", sender_label: label
  }, { onConflict: "event_key", ignoreDuplicates: true });
  if (error) throw error;
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") {
    return origin === allowedOrigin ? new Response("ok", { headers: corsHeaders }) : new Response("Forbidden", { status: 403 });
  }
  if (origin !== allowedOrigin) return json(403, { error: "Nedozvoljen izvor zahtjeva." });
  if (req.method !== "POST") return json(405, { error: "Metoda nije dozvoljena." });

  const supabaseUrl: string = Deno.env.get("SUPABASE_URL") || "";
  const serviceKey: string = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  if (!supabaseUrl || !serviceKey) {
    console.error("Race chat is not configured: required Supabase secrets are missing.");
    return json(503, { error: "Chat trenutno nije dostupan." });
  }
  const db = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

  let action = "unknown";
  try {
    const body = await req.json();
    action = String(body?.action || "");

    async function participantSession(): Promise<any> {
      const ip = getClientIp(req);
      if (!ip) return { error: json(503, { error: "Sigurnosna provjera trenutno nije dostupna." }) };
      const ipHash = await keyedHash(serviceKey, "race-chat-auth-ip:" + ip);
      const { data: allowed, error: limitError } = await db.rpc("consume_race_chat_auth_attempt", { p_ip_hash: ipHash });
      if (limitError || allowed !== true) return { error: json(429, { error: "Previše pokušaja prijave u chat. Pokušaj ponovo za jedan sat." }) };

      const code = cleanText(body?.participant_code).toUpperCase().replace(/\s+/g, "");
      const accessToken = String(body?.access_token || "").trim();
      if (!code || code.length > 32 || accessToken.length < 32 || accessToken.length > 200) {
        return { error: json(401, { error: "Kod ili pristupni token nisu ispravni." }) };
      }
      const { data: status, error: statusError } = await db.rpc("get_participant_status", {
        p_participant_code: code, p_access_token: accessToken
      });
      const record = Array.isArray(status) ? status[0] : status;
      if (statusError || !record?.participant_code || record.registration_status !== "approved") {
        return { error: json(403, { error: "Za chat je potreban odobren status prijave." }) };
      }
      const { data: participant, error: participantError } = await db.from("participants")
        .select("id,participant_code,bib_number,chat_avatar_url,full_name,public_name_consent,chat_profile_bio,chat_profile_club,chat_profile_public_consent,registration_status")
        .eq("participant_code", String(record.participant_code))
        .eq("registration_status", "approved")
        .maybeSingle();
      if (participantError || !participant?.id) {
        console.error("Race chat participant lookup failed:", participantError?.message || "not found");
        return { error: json(503, { error: "Pristup chatu trenutno nije moguće potvrditi." }) };
      }
      const sessionToken = randomHex(32);
      const tokenHash = await keyedHash(serviceKey, "race-chat-session:" + sessionToken);
      await db.from("race_chat_sessions").delete().lt("expires_at", new Date(Date.now() - 86400000).toISOString());
      const { error: sessionError } = await db.from("race_chat_sessions").insert({
        token_hash: tokenHash, participant_id: participant.id,
        expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
      });
      if (sessionError) {
        console.error("Race chat session creation failed:", sessionError.message);
        return { error: json(503, { error: "Chat sesiju trenutno nije moguće otvoriti." }) };
      }
      return { participant, sessionToken, senderLabel: bibLabel(participant.bib_number, participant.participant_code) };
    }

    async function getGuestSession(value: unknown): Promise<any> {
      const token = String(value || "").trim();
      if (!/^[0-9a-f]{64}$/i.test(token)) return { error: json(401, { error: "Chat sesija nije ispravna." }) };
      const tokenHash = await keyedHash(serviceKey, "race-chat-guest-session:" + token);
      const { data: guest, error } = await db.from("race_chat_guest_sessions")
        .select("id,nickname,avatar_url,expires_at,revoked_at").eq("token_hash", tokenHash).maybeSingle();
      if (error) throw error;
      if (!guest || guest.revoked_at) {
        return { error: json(401, { error: "Gostujuća chat sesija je odjavljena. Otvori novu sesiju." }) };
      }
      // Guest identity is tied to this high-entropy bearer token. Extend its
      // lifetime on use so an old client-side expiry timestamp cannot lock out
      // a returning guest or make profile/avatar updates fail unexpectedly.
      const currentExpiry = new Date(guest.expires_at).getTime();
      let expiresAt = guest.expires_at;
      if (!Number.isFinite(currentExpiry) || currentExpiry <= Date.now() + 7 * 24 * 60 * 60 * 1000) {
        expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
        const { error: renewError } = await db.from("race_chat_guest_sessions")
          .update({ expires_at: expiresAt }).eq("id", guest.id).is("revoked_at", null);
        if (renewError) throw renewError;
      }
      return { id: guest.id, nickname: guest.nickname, avatarUrl: guest.avatar_url || null, senderLabel: guest.nickname, expiresAt };
    }

    async function getParticipantSession(value: unknown): Promise<any> {
      const token = String(value || "").trim();
      if (!/^[0-9a-f]{64}$/i.test(token)) return { error: json(401, { error: "Chat sesija nije ispravna. Ponovo provjeri status prijave." }) };
      const tokenHash = await keyedHash(serviceKey, "race-chat-session:" + token);
      const { data: session, error: sessionError } = await db.from("race_chat_sessions")
        .select("participant_id,expires_at,revoked_at").eq("token_hash", tokenHash).maybeSingle();
      if (sessionError || !session || session.revoked_at || new Date(session.expires_at).getTime() <= Date.now()) {
        return { error: json(401, { error: "Chat sesija je istekla. Ponovo provjeri svoj status prijave." }) };
      }
      const { data: participant, error: participantError } = await db.from("participants")
        .select("id,participant_code,bib_number,chat_avatar_url,full_name,public_name_consent,registration_status")
        .eq("id", session.participant_id).eq("registration_status", "approved").maybeSingle();
      if (participantError || !participant?.id) return { error: json(403, { error: "Pristup chatu više nije dostupan." }) };
      return { participant, senderLabel: bibLabel(participant.bib_number, participant.participant_code) };
    }

    async function authenticatedParticipant(): Promise<any> {
      const ip = getClientIp(req);
      if (!ip) return { error: json(503, { error: "Sigurnosna provjera trenutno nije dostupna." }) };
      const ipHash = await keyedHash(serviceKey, "race-chat-auth-ip:" + ip);
      const { data: allowed, error: limitError } = await db.rpc("consume_race_chat_auth_attempt", { p_ip_hash: ipHash });
      if (limitError || allowed !== true) return { error: json(429, { error: "Previše pokušaja pristupa chatu. Pokušaj ponovo za jedan sat." }) };
      const jwt = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();
      if (!jwt || jwt.length < 40) return { error: json(401, { error: "Prijavi se e-mail adresom kojom si registrovan/a za trku." }) };
      const { data: authData, error: authError } = await db.auth.getUser(jwt);
      const email = String(authData?.user?.email || "").trim().toLowerCase();
      if (authError || !email) return { error: json(401, { error: "E-mail prijava nije potvrđena. Otvori link koji smo poslali na e-mail." }) };
      const { data: participant, error: participantError } = await db.from("participants")
        .select("id,participant_code,bib_number,chat_avatar_url,full_name,public_name_consent,registration_status")
        .eq("email", email).eq("registration_status", "approved").maybeSingle();
      if (participantError || !participant?.id) {
        return { error: json(403, { error: "Ova e-mail adresa nije povezana s odobrenom prijavom za trku." }) };
      }
      return { participant, senderLabel: bibLabel(participant.bib_number, participant.participant_code) };
    }

    async function getAdmin(): Promise<any> {
      const jwt = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();
      if (!jwt || jwt.length < 40) return { error: json(401, { error: "Potrebna je administratorska prijava." }) };
      const { data: userData, error: userError } = await db.auth.getUser(jwt);
      if (userError || !userData?.user?.id) return { error: json(401, { error: "Administratorska sesija nije važeća." }) };
      const scoped = createClient(supabaseUrl, serviceKey, {
        auth: { persistSession: false, autoRefreshToken: false },
        global: { headers: { Authorization: "Bearer " + jwt } }
      });
      const { data: permitted, error: permissionError } = await scoped.rpc("has_event_admin_permission", { p_permission: "support.manage" });
      if (permissionError || permitted !== true) return { error: json(403, { error: "Nemaš ovlasti za moderiranje chata." }) };
      return { user: userData.user };
    }

    async function recordModerationAudit(actorUserId: string, actionName: string, values: { messageId?: string | null; participantId?: string | null; reportId?: string | null; details?: Record<string, unknown> } = {}) {
      const { error } = await db.from("race_chat_moderation_audit").insert({
        actor_user_id: actorUserId, action: actionName,
        message_id: values.messageId || null,
        target_participant_id: values.participantId || null,
        report_id: values.reportId || null,
        details: values.details || {}
      });
      if (error) throw error;
    }

    async function listMessages(participantId: string | null, adminMode: boolean, guestSessionId: string | null = null, anchorId: string | null = null) {
      let query = db.from("race_chat_messages")
        .select("id,room_key,sender_role,participant_id,guest_session_id,sender_label,body,reply_to,attachment_url,attachment_type,attachment_name,is_announcement,pinned_at,hidden_at,created_at,seen_at,edited_at")
        .eq("room_key", "main");
      if (!adminMode) query = query.is("hidden_at", null);
      if (anchorId) {
        const { data: anchor, error: anchorError } = await db.from("race_chat_messages")
          .select("id,created_at").eq("id", anchorId).eq("room_key", "main").is("hidden_at", null).maybeSingle();
        if (anchorError) throw anchorError;
        if (!anchor) return [];
        const anchorTime = new Date(anchor.created_at).getTime();
        query = query.gte("created_at", new Date(anchorTime - 10 * 60 * 1000).toISOString())
          .lte("created_at", new Date(anchorTime + 10 * 60 * 1000).toISOString())
          .order("created_at", { ascending: true }).limit(100);
      } else query = query.order("created_at", { ascending: false }).limit(500);
      const { data, error } = await query;
      if (error) throw error;
      const rows = anchorId ? (data || []) : (data || []).reverse();
      const voiceRows = rows.filter((row: Record<string, any>) => row.attachment_type === "voice" && row.attachment_url);
      const voiceUrlByMessage: Record<string, string> = {};
      if (voiceRows.length) {
        const signed = await db.storage.from("race-chat-voice").createSignedUrls(voiceRows.map((row: Record<string, any>) => row.attachment_url), 900);
        if (signed.error) throw signed.error;
        for (const item of signed.data || []) { const matched = voiceRows.find((row: Record<string, any>) => row.attachment_url === item.path); if (matched && item.signedUrl) voiceUrlByMessage[matched.id] = item.signedUrl; }
      }
      const messageIds = rows
        .map((row: Record<string, any>) => String(row.id || ""))
        .filter((id: string) => /^[0-9a-f-]{36}$/i.test(id));
      const replyIds = [...new Set(rows.map((row: Record<string, any>) => row.reply_to).filter(Boolean))];
      const [reactionResult, replyResult, readResult] = await Promise.all([
        messageIds.length ? db.from("race_chat_reactions").select("message_id,participant_id,guest_session_id,reaction").in("message_id", messageIds) : Promise.resolve({ data: [], error: null }),
        replyIds.length ? db.from("race_chat_messages").select("id,body,sender_label,participant_id,sender_role").in("id", replyIds) : Promise.resolve({ data: [], error: null }),
        messageIds.length ? db.from("race_chat_message_reads").select("message_id,participant_id").in("message_id", messageIds) : Promise.resolve({ data: [], error: null })
      ]);
      if (reactionResult.error) throw reactionResult.error;
      if (replyResult.error) throw replyResult.error;
      if (readResult.error) throw readResult.error;
      const reactionsByMessage: Record<string, any[]> = {};
      const readsByMessage: Record<string, { count: number; mine: boolean }> = {};
      for (const read of readResult.data || []) {
        const state = (readsByMessage[read.message_id] ||= { count: 0, mine: false });
        state.count++;
        state.mine ||= participantId === read.participant_id;
      }
      for (const reaction of reactionResult.data || []) {
        (reactionsByMessage[reaction.message_id] ||= []).push({ emoji: reaction.reaction, count: 1, participant_id: reaction.participant_id || null, mine: participantId ? participantId === reaction.participant_id : guestSessionId ? guestSessionId === reaction.guest_session_id : false });
      }
      const replyById: Record<string, any> = {};
      for (const reply of replyResult.data || []) replyById[reply.id] = reply;
      const participantIds = [...new Set([
        ...rows.map((row: Record<string, any>) => row.participant_id),
        ...(replyResult.data || []).map((reply: Record<string, any>) => reply.participant_id),
        ...(reactionResult.data || []).map((reaction: Record<string, any>) => reaction.participant_id)
      ].filter(Boolean))];
      const avatarById: Record<string, string> = {};
      const guestAvatarById: Record<string, string> = {};
      const guestIds = [...new Set(rows.map((row: Record<string, any>) => row.guest_session_id).filter(Boolean))];
      if (guestIds.length) {
        const { data: guestProfiles, error: guestProfilesError } = await db.from("race_chat_guest_sessions").select("id,avatar_url").in("id", guestIds);
        if (guestProfilesError) throw guestProfilesError;
        for (const profile of guestProfiles || []) if (profile.avatar_url) guestAvatarById[profile.id] = profile.avatar_url;
      }
      const labelById: Record<string, string> = {};
      if (participantIds.length) {
        const { data: profiles, error: profileError } = await db.from("participants")
          .select("id,participant_code,bib_number,chat_avatar_url,full_name,public_name_consent,chat_profile_bio,chat_profile_club,chat_profile_public_consent").in("id", participantIds);
        if (profileError) throw profileError;
        for (const profile of profiles || []) {
          if (profile.chat_avatar_url) avatarById[profile.id] = profile.chat_avatar_url;
          const safeName = profile.public_name_consent === true ? String(profile.full_name || "").trim() : "";
          labelById[profile.id] = safeName || bibLabel(profile.bib_number, profile.participant_code);
        }
      }
      const formattedMessages = rows.map((row: Record<string, any>) => ({
        id: row.id,
        sender_role: row.sender_role,
        sender_label: labelById[row.participant_id] || row.sender_label,
        avatar_url: avatarById[row.participant_id] || guestAvatarById[row.guest_session_id] || null,
        body: row.body,
        reply_to: row.reply_to || null,
        reply_count: rows.filter((candidate: Record<string, any>) => candidate.reply_to === row.id).length,
        reply_preview: row.reply_to && replyById[row.reply_to] ? {
          body: replyById[row.reply_to].body,
          sender_label: labelById[replyById[row.reply_to].participant_id] || replyById[row.reply_to].sender_label
        } : null,
        attachment_url: row.attachment_type === "voice" ? (voiceUrlByMessage[row.id] || null) : (row.attachment_url || null),
        attachment_type: row.attachment_type || null,
        attachment_name: row.attachment_name || null,
        is_announcement: row.is_announcement === true,
        is_system: false,
        reactions: Object.values((reactionsByMessage[row.id] || []).reduce((acc: any, item: any) => { const key=item.emoji; if(!acc[key]) acc[key]={emoji:key,count:0,mine:false,reacted_by:[]}; acc[key].count++; acc[key].mine ||= item.mine; const label = item.participant_id ? (labelById[item.participant_id] || "Trkač") : "Gost"; if(!acc[key].reacted_by.includes(label)) acc[key].reacted_by.push(label); return acc; }, {})),
        pinned_at: row.pinned_at,
        created_at: row.created_at,
        edited_at: row.edited_at || null,
        seen_at: row.seen_at,
        read_count: readsByMessage[row.id]?.count || 0,
        read_by_me: readsByMessage[row.id]?.mine || false,
        ...(adminMode ? { hidden_at: row.hidden_at, participant_id: row.participant_id } : {}),
        is_mine: participantId ? row.participant_id === participantId : guestSessionId ? row.guest_session_id === guestSessionId : false
      }));
      const { data: systemEvents, error: systemEventsError } = await db.from("race_chat_system_events")
        .select("id,event_type,sender_label,created_at").order("created_at", { ascending: false }).limit(500);
      if (systemEventsError) throw systemEventsError;
      const systemMessages = (systemEvents || []).map((event: any) => ({
        id: "system-" + event.id, sender_role: "system", sender_label: "Zajednica",
        body: event.event_type === "join" ? event.sender_label + " se pridružio/la razgovoru." : event.event_type === "avatar_update" ? event.sender_label + " je promijenio/la profilnu fotografiju." : "Nova aktivnost u zajednici.",
        avatar_url: null, reply_to: null, reply_preview: null,
        attachment_url: null, attachment_type: null, attachment_name: null,
        is_announcement: false, pinned_at: null, seen_at: null, read_count: 0, read_by_me: false,
        created_at: event.created_at, reactions: [], is_system: true, is_mine: false
      }));
      return [...formattedMessages, ...systemMessages].sort((a: any, b: any) =>
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      );
    }


    if (action === "message_context") {
      const session = await getParticipantSession(body?.session_token);
      if (session.error) return session.error;
      const messageId = String(body?.message_id || "");
      if (!/^[0-9a-f-]{36}$/i.test(messageId)) return json(400, { error: "Poruka nije ispravna." });
      const messages = await listMessages(session.participant.id, false, null, messageId);
      if (!messages.some((item: any) => item.id === messageId)) return json(404, { error: "Poruka nije pronađena ili više nije dostupna." });
      return json(200, { success: true, anchor_id: messageId, messages });
    }

    if (action === "mention_candidates") {
      const session = await getParticipantSession(body?.session_token);
      if (session.error) return session.error;
      const term = cleanText(body?.query).trim().slice(0, 24);
      if (term.length < 1) return json(200, { success: true, candidates: [] });
      const queries: any[] = [
        db.from("participants").select("id,participant_code,bib_number,full_name,public_name_consent")
          .eq("registration_status", "approved").eq("public_name_consent", true)
          .ilike("full_name", "%" + term + "%").limit(8)
      ];
      if (/^\d{1,8}$/.test(term)) {
        queries.push(db.from("participants").select("id,participant_code,bib_number,full_name,public_name_consent")
          .eq("registration_status", "approved").eq("bib_number", Number(term)).limit(4));
      }
      const results = await Promise.all(queries);
      for (const result of results) if (result.error) throw result.error;
      const byId = new Map<string, any>();
      for (const result of results) for (const participant of result.data || []) {
        if (participant.id !== session.participant.id && participant.bib_number) byId.set(participant.id, participant);
      }
      const candidates = [...byId.values()].slice(0, 8).map(participant => {
        const publicName = participant.public_name_consent === true ? String(participant.full_name || "").trim() : "";
        return {
          bib_number: participant.bib_number,
          token: "@" + String(participant.bib_number).padStart(4, "0"),
          label: publicName || bibLabel(participant.bib_number, participant.participant_code || "učesnik")
        };
      });
      return json(200, { success: true, candidates });
    }

    if (action === "search") {
      const session = await getParticipantSession(body?.session_token);
      if (session.error) return session.error;
      const term = cleanText(body?.query);
      if (term.length < 2 || term.length > 80) return json(400, { error: "Pretraga mora imati od 2 do 80 znakova." });
      const { data, error } = await db.from("race_chat_messages")
        .select("id,sender_role,sender_label,body,created_at,participant_id")
        .eq("room_key", "main").is("hidden_at", null)
        .ilike("body", "%" + term + "%")
        .order("created_at", { ascending: false }).limit(30);
      if (error) throw error;
      const participantIds = [...new Set((data || []).map(row => row.participant_id).filter(Boolean))];
      const labelsByParticipant: Record<string, string> = {};
      if (participantIds.length) {
        const { data: participants, error: participantsError } = await db.from("participants")
          .select("id,participant_code,bib_number").in("id", participantIds);
        if (participantsError) throw participantsError;
        for (const participant of participants || []) {
          labelsByParticipant[participant.id] = bibLabel(participant.bib_number, participant.participant_code);
        }
      }
      return json(200, { success: true, results: (data || []).map(row => ({
        id: row.id, sender_role: row.sender_role,
        sender_label: row.participant_id ? (labelsByParticipant[row.participant_id] || bibLabel(null, "učesnik")) : "Organizator",
        body: row.body, created_at: row.created_at, is_mine: row.participant_id === session.participant.id
      })) });
    }

    if (action === "presence") {
      const session = await getParticipantSession(body?.session_token);
      if (session.error) return session.error;
      const { error: upsertError } = await db.from("race_chat_presence")
        .upsert({ participant_id: session.participant.id, last_seen_at: new Date().toISOString() }, { onConflict: "participant_id" });
      if (upsertError) throw upsertError;
      const cutoff = new Date(Date.now() - 90 * 1000).toISOString();
      const { data: presenceRows, count, error: presenceError } = await db.from("race_chat_presence")
        .select("participant_id,last_seen_at", { count: "exact" })
        .gt("last_seen_at", cutoff).order("last_seen_at", { ascending: false }).limit(40);
      if (presenceError) throw presenceError;
      const participantIds = [...new Set((presenceRows || []).map(row => row.participant_id))].filter(id => id !== session.participant.id);
      let onlineParticipants: Array<Record<string, unknown>> = [];
      if (participantIds.length) {
        const { data: profiles, error: profilesError } = await db.from("participants")
          .select("id,bib_number,participant_code,full_name,public_name_consent,chat_avatar_url,chat_profile_public_consent")
          .eq("registration_status", "approved").in("id", participantIds);
        if (profilesError) throw profilesError;
        const profileById = Object.fromEntries((profiles || []).map(profile => [profile.id, profile]));
        onlineParticipants = participantIds.map(id => profileById[id]).filter(Boolean).map(profile => {
          const publicName = profile.public_name_consent === true ? String(profile.full_name || "").trim() : "";
          return {
            bib_number: profile.bib_number || null,
            label: publicName || bibLabel(profile.bib_number, profile.participant_code || "učesnik"),
            avatar_url: profile.chat_profile_public_consent === true ? profile.chat_avatar_url || null : null
          };
        });
      }
      return json(200, { success: true, online_count: onlineParticipants.length, online_participants: onlineParticipants });
    }

    if (action === "dm_start") {
      const session = await getParticipantSession(body?.session_token);
      if (session.error) return session.error;
      const targetCode = cleanText(body?.participant_code).toUpperCase().replace(/\s+/g, "");
      if (!targetCode || targetCode.length > 32) return json(400, { error: "Unesi ispravan startni kod ili BIB broj učesnika." });
      let { data: target, error: targetError } = await db.from("participants")
        .select("id,participant_code,bib_number,registration_status")
        .eq("participant_code", targetCode).eq("registration_status", "approved").maybeSingle();
      if (targetError) throw targetError;
      if (!target && /^\d+$/.test(targetCode)) {
        const byBib = await db.from("participants")
          .select("id,participant_code,bib_number,registration_status")
          .eq("bib_number", Number(targetCode)).eq("registration_status", "approved").maybeSingle();
        if (byBib.error) throw byBib.error;
        target = byBib.data;
      }
      if (!target || target.id === session.participant.id) return json(404, { error: "Učesnik nije pronađen ili nije moguće otvoriti razgovor." });
      const [low, high] = [session.participant.id, target.id].sort();
      const { data: existing, error: findError } = await db.from("race_chat_conversations")
        .select("id,participant_low,participant_high").eq("participant_low", low).eq("participant_high", high).maybeSingle();
      if (findError) throw findError;
      let conversation = existing;
      if (!conversation) {
        const { data: created, error: createError } = await db.from("race_chat_conversations")
          .insert({ participant_low: low, participant_high: high }).select("id,participant_low,participant_high").single();
        if (createError && createError.code !== "23505") throw createError;
        if (createError?.code === "23505") {
          const { data: raced, error: racedError } = await db.from("race_chat_conversations")
            .select("id,participant_low,participant_high").eq("participant_low", low).eq("participant_high", high).single();
          if (racedError) throw racedError;
          conversation = raced;
        } else conversation = created;
      }
      if (!conversation) return json(503, { error: "Privatni razgovor trenutno nije moguće otvoriti." });
      return json(200, { success: true, conversation_id: conversation.id, participant: {
        participant_code: target.participant_code,
        label: bibLabel(target.bib_number, target.participant_code)
      } });
    }

    if (action === "dm_list") {
      const session = await getParticipantSession(body?.session_token);
      if (session.error) return session.error;
      const { data: conversations, error: conversationsError } = await db.from("race_chat_conversations")
        .select("id,participant_low,participant_high,last_message_at")
        .or("participant_low.eq." + session.participant.id + ",participant_high.eq." + session.participant.id)
        .order("last_message_at", { ascending: false }).limit(50);
      if (conversationsError) throw conversationsError;
      const ids = (conversations || []).map(row => row.id);
      if (!ids.length) {
        const ownPublicName = session.participant.public_name_consent === true ? String(session.participant.full_name || "").trim() : "";
        return json(200, { success: true, my_profile: {
          label: ownPublicName || bibLabel(session.participant.bib_number, session.participant.participant_code),
          public_name: ownPublicName || null,
          public_name_consent: session.participant.public_name_consent === true,
          bib_number: session.participant.bib_number || null,
          avatar_url: session.participant.chat_avatar_url || null,
          bio: session.participant.chat_profile_bio || "",
          club: session.participant.chat_profile_club || "",
          public_profile_consent: session.participant.chat_profile_public_consent === true
        }, conversations: [] });
      }
      const otherIds = [...new Set((conversations || []).map(row => row.participant_low === session.participant.id ? row.participant_high : row.participant_low))];
      const [{ data: profiles, error: profilesError }, { data: lastMessages, error: lastError }, { data: incomingMessages, error: unreadError }, { data: preferenceRows, error: preferencesError }] = await Promise.all([
        db.from("participants").select("id,participant_code,bib_number,chat_avatar_url,full_name,public_name_consent,chat_profile_bio,chat_profile_club,chat_profile_public_consent").in("id", otherIds),
        db.from("race_chat_direct_messages").select("id,conversation_id,body,attachment_type,created_at,sender_participant_id")
          .in("conversation_id", ids).is("deleted_at", null).order("created_at", { ascending: false }).limit(200),
        db.from("race_chat_direct_messages").select("id,conversation_id")
          .in("conversation_id", ids).neq("sender_participant_id", session.participant.id)
          .is("deleted_at", null).order("created_at", { ascending: false }).limit(1000),
        db.from("race_chat_conversation_preferences").select("conversation_id,is_favorite,is_archived,is_muted")
          .eq("participant_id", session.participant.id).in("conversation_id", ids)
      ]);
      if (profilesError) throw profilesError;
      if (lastError) throw lastError;
      if (unreadError) throw unreadError;
      if (preferencesError) throw preferencesError;
      const incomingIds = (incomingMessages || []).map(row => row.id);
      if (incomingIds.length) {
        const { error: deliveryError } = await db.from("race_chat_direct_messages")
          .update({ delivered_at: new Date().toISOString() }).in("id", incomingIds).is("delivered_at", null);
        if (deliveryError) throw deliveryError;
      }
      const preferenceMap = Object.fromEntries((preferenceRows || []).map(row => [row.conversation_id, row]));
      const { data: readRows, error: readsError } = incomingIds.length
        ? await db.from("race_chat_direct_reads").select("message_id").eq("participant_id", session.participant.id).in("message_id", incomingIds)
        : { data: [], error: null };
      if (readsError) throw readsError;
      const readIds = new Set((readRows || []).map(row => row.message_id));
      const unreadByConversation: Record<string, number> = {};
      for (const row of incomingMessages || []) if (!readIds.has(row.id)) unreadByConversation[row.conversation_id] = (unreadByConversation[row.conversation_id] || 0) + 1;
      const profileMap = Object.fromEntries((profiles || []).map(p => [p.id, p]));
      const lastMap: Record<string, any> = {};
      for (const message of lastMessages || []) if (!lastMap[message.conversation_id]) lastMap[message.conversation_id] = message;
      const ownPublicName = session.participant.public_name_consent === true ? String(session.participant.full_name || "").trim() : "";
      return json(200, { success: true, my_profile: {
        label: ownPublicName || bibLabel(session.participant.bib_number, session.participant.participant_code),
        public_name: ownPublicName || null,
        public_name_consent: session.participant.public_name_consent === true,
        bib_number: session.participant.bib_number || null,
        avatar_url: session.participant.chat_avatar_url || null,
        bio: session.participant.chat_profile_bio || "",
        club: session.participant.chat_profile_club || "",
        public_profile_consent: session.participant.chat_profile_public_consent === true
      }, conversations: (conversations || []).map(c => {
        const otherId = c.participant_low === session.participant.id ? c.participant_high : c.participant_low;
        const p = profileMap[otherId] || {};
        const last = lastMap[c.id];
        const publicName = p.public_name_consent === true ? String(p.full_name || "").trim() : "";
        return { id: c.id, participant_code: p.participant_code || "", label: publicName || bibLabel(p.bib_number, p.participant_code || "učesnik"),
          bib_number: p.bib_number || null, public_name: publicName || null, public_name_consent: p.public_name_consent === true,
          avatar_url: p.chat_avatar_url || null,
          bio: p.chat_profile_public_consent === true ? (p.chat_profile_bio || "") : "",
          club: p.chat_profile_public_consent === true ? (p.chat_profile_club || "") : "",
          public_profile_consent: p.chat_profile_public_consent === true,
          last_message: last ? (last.attachment_type === "voice" ? "Glasovna poruka" : last.body) : "",
          last_message_at: last?.created_at || c.last_message_at, unread_count: unreadByConversation[c.id] || 0,
          is_favorite: preferenceMap[c.id]?.is_favorite === true, is_archived: preferenceMap[c.id]?.is_archived === true,
          is_muted: preferenceMap[c.id]?.is_muted === true };
      }) });
    }

    if (action === "notifications_list") {
      const session = await getParticipantSession(body?.session_token);
      if (session.error) return session.error;
      const retentionCutoff = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString();
      const { error: cleanupError } = await db.from("race_chat_notifications").delete()
        .eq("recipient_participant_id", session.participant.id).lt("created_at", retentionCutoff);
      if (cleanupError) throw cleanupError;
      const { error: mentionCleanupError } = await db.from("race_chat_group_mentions").delete()
        .eq("recipient_participant_id", session.participant.id).lt("created_at", retentionCutoff);
      if (mentionCleanupError) throw mentionCleanupError;
      const [{ data: rows, error }, { data: mentionRows, error: mentionError }] = await Promise.all([
        db.from("race_chat_notifications").select("id,conversation_id,sender_participant_id,message_preview,created_at,read_at")
          .eq("recipient_participant_id", session.participant.id).order("created_at", { ascending: false }).limit(40),
        db.from("race_chat_group_mentions").select("id,message_id,sender_participant_id,sender_label,created_at,read_at")
          .eq("recipient_participant_id", session.participant.id).order("created_at", { ascending: false }).limit(40)
      ]);
      if (error) throw error;
      if (mentionError) throw mentionError;
      const mentionMessageIds = [...new Set((mentionRows || []).map(row => row.message_id))];
      const { data: mentionMessages, error: mentionMessagesError } = mentionMessageIds.length
        ? await db.from("race_chat_messages").select("id,body").in("id", mentionMessageIds)
        : { data: [], error: null };
      if (mentionMessagesError) throw mentionMessagesError;
      const senderIds = [...new Set([...(rows || []), ...(mentionRows || [])].map(row => row.sender_participant_id).filter(Boolean))];
      const { data: profiles, error: profilesError } = senderIds.length
        ? await db.from("participants").select("id,participant_code,bib_number,full_name,public_name_consent,chat_avatar_url").in("id", senderIds)
        : { data: [], error: null };
      if (profilesError) throw profilesError;
      const profileMap = Object.fromEntries((profiles || []).map(p => [p.id, p]));
      const messageMap = Object.fromEntries((mentionMessages || []).map(m => [m.id, m]));
      const directNotifications = (rows || []).map(row => {
        const profile = profileMap[row.sender_participant_id] || {};
        const publicName = profile.public_name_consent === true ? String(profile.full_name || "").trim() : "";
        return { type: "direct", id: row.id, conversation_id: row.conversation_id,
          sender_label: publicName || bibLabel(profile.bib_number, profile.participant_code || "učesnik"),
          avatar_url: profile.chat_avatar_url || null, message_preview: row.message_preview || "Poslana je nova poruka.",
          created_at: row.created_at, read_at: row.read_at || null };
      });
      const groupMentions = (mentionRows || []).map(row => {
        const profile = profileMap[row.sender_participant_id] || {};
        const publicName = profile.public_name_consent === true ? String(profile.full_name || "").trim() : "";
        const mentionedMessage = messageMap[row.message_id] || {};
        return { type: "mention", id: row.id, message_id: row.message_id,
          sender_label: row.sender_label || publicName || bibLabel(profile.bib_number, profile.participant_code || "učesnik"),
          avatar_url: profile.chat_avatar_url || null,
          message_preview: String(mentionedMessage.body || "Spomenut/a si u zajedničkom chatu.").slice(0, 160),
          created_at: row.created_at, read_at: row.read_at || null };
      });
      const notifications = [...directNotifications, ...groupMentions]
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()).slice(0, 50);
      return json(200, { success: true, notifications });
    }

    if (action === "notification_read") {
      const session = await getParticipantSession(body?.session_token);
      if (session.error) return session.error;
      const notificationId = String(body?.notification_id || "");
      if (!/^[0-9a-f-]{36}$/i.test(notificationId)) return json(400, { error: "Obavijest nije ispravna." });
      const readAt = new Date().toISOString();
      const { data, error } = await db.from("race_chat_notifications").update({ read_at: readAt })
        .eq("id", notificationId).eq("recipient_participant_id", session.participant.id).is("read_at", null)
        .select("id").maybeSingle();
      if (error) throw error;
      if (data) return json(200, { success: true, updated: true });
      const { data: mention, error: mentionError } = await db.from("race_chat_group_mentions").update({ read_at: readAt })
        .eq("id", notificationId).eq("recipient_participant_id", session.participant.id).is("read_at", null)
        .select("id").maybeSingle();
      if (mentionError) throw mentionError;
      return json(200, { success: true, updated: Boolean(mention) });
    }

    if (action === "dm_messages") {
      const session = await getParticipantSession(body?.session_token);
      if (session.error) return session.error;
      const conversationId = String(body?.conversation_id || "");
      if (!/^[0-9a-f-]{36}$/i.test(conversationId)) return json(400, { error: "Razgovor nije ispravan." });
      const { data: conversation, error: conversationError } = await db.from("race_chat_conversations")
        .select("id,participant_low,participant_high").eq("id", conversationId).maybeSingle();
      if (conversationError) throw conversationError;
      if (!conversation || ![conversation.participant_low, conversation.participant_high].includes(session.participant.id)) return json(404, { error: "Razgovor nije pronađen." });
      const { data: rows, error: rowsError } = await db.from("race_chat_direct_messages")
        .select("id,sender_participant_id,body,attachment_path,attachment_type,created_at,edited_at,deleted_at,delivered_at")
        .eq("conversation_id", conversationId).is("deleted_at", null)
        .order("created_at", { ascending: false }).limit(100);
      if (rowsError) throw rowsError;
      const messages = (rows || []).reverse();
      const paths = messages.filter(m => m.attachment_path).map(m => m.attachment_path);
      const messageIds = messages.map(m => m.id);
      const [signed, reactionResult] = await Promise.all([
        paths.length
          ? db.storage.from("race-chat-voice").createSignedUrls(paths, 900)
          : Promise.resolve({ data: [], error: null }),
        messageIds.length
          ? db.from("race_chat_direct_reactions").select("message_id,participant_id,reaction").in("message_id", messageIds)
          : Promise.resolve({ data: [], error: null })
      ]);
      if (signed.error) throw signed.error;
      if (reactionResult.error) throw reactionResult.error;
      const urlMap = Object.fromEntries((signed.data || []).map(item => [item.path, item.signedUrl]));
      const reactionsByMessage: Record<string, { emoji: string; count: number; mine: boolean; reacted_by?: string[] }[]> = {};
      for (const row of reactionResult.data || []) {
        const reactions = reactionsByMessage[row.message_id] ||= [];
        let aggregate = reactions.find(item => item.emoji === row.reaction);
        if (!aggregate) {
          aggregate = { emoji: row.reaction, count: 0, mine: false };
          reactions.push(aggregate);
        }
        aggregate.count++;
        aggregate.mine ||= row.participant_id === session.participant.id;
      }
      const incomingIds = messages.filter(m => m.sender_participant_id !== session.participant.id).map(m => m.id);
      if (incomingIds.length) {
        const { error: readError } = await db.from("race_chat_direct_reads").upsert(incomingIds.map(id => ({ message_id: id, participant_id: session.participant.id, read_at: new Date().toISOString() })), { onConflict: "message_id,participant_id" });
        if (readError) throw readError;
      }
      const recipientId = conversation.participant_low === session.participant.id ? conversation.participant_high : conversation.participant_low;
      const ownIds = messages.filter(m => m.sender_participant_id === session.participant.id).map(m => m.id);
      const { data: recipientReads, error: recipientReadsError } = ownIds.length
        ? await db.from("race_chat_direct_reads").select("message_id,read_at").eq("participant_id", recipientId).in("message_id", ownIds)
        : { data: [], error: null };
      if (recipientReadsError) throw recipientReadsError;
      const readAtByMessage = Object.fromEntries((recipientReads || []).map(row => [row.message_id, row.read_at]));
      const reactionParticipantIds = [...new Set((reactionResult.data || []).map(row => row.participant_id))];
      const { data: reactionProfiles, error: reactionProfilesError } = reactionParticipantIds.length
        ? await db.from("participants").select("id,bib_number,participant_code").in("id", reactionParticipantIds)
        : { data: [], error: null };
      if (reactionProfilesError) throw reactionProfilesError;
      const reactionLabels = Object.fromEntries((reactionProfiles || []).map(p => [p.id, bibLabel(p.bib_number, p.participant_code)]));
      for (const rows of Object.values(reactionsByMessage)) for (const reaction of rows) reaction.reacted_by = [];
      for (const row of reactionResult.data || []) {
        const aggregate = (reactionsByMessage[row.message_id] || []).find(item => item.emoji === row.reaction);
        if (aggregate) { aggregate.reacted_by ||= []; aggregate.reacted_by.push(reactionLabels[row.participant_id] || "Učesnik"); }
      }
      const reactionOrder = ["👍", "❤️", "😂", "🔥", "👏", "😍", "🎉", "💪", "😮", "🙏", "💯", "😢"];
      return json(200, { success: true, messages: messages.map(m => ({
        id: m.id, body: m.body, sender_participant_id: m.sender_participant_id,
        is_mine: m.sender_participant_id === session.participant.id, created_at: m.created_at,
        edited_at: m.edited_at, delivered_at: m.delivered_at || null, read_at: readAtByMessage[m.id] || null,
        attachment_type: m.attachment_type,
        attachment_url: m.attachment_path ? urlMap[m.attachment_path] || null : null,
        reactions: (reactionsByMessage[m.id] || []).sort((a, b) => reactionOrder.indexOf(a.emoji) - reactionOrder.indexOf(b.emoji))
      })) });
    }

    if (action === "dm_react") {
      const session = await getParticipantSession(body?.session_token);
      if (session.error) return session.error;
      const conversationId = String(body?.conversation_id || "");
      const messageId = String(body?.message_id || "");
      const reaction = String(body?.reaction || "");
      const allowedReactions = ["👍", "❤️", "😂", "🔥", "👏", "😍", "🎉", "💪", "😮", "🙏", "💯", "😢"];
      if (!/^[0-9a-f-]{36}$/i.test(conversationId) || !/^[0-9a-f-]{36}$/i.test(messageId)) {
        return json(400, { error: "Poruka ili razgovor nisu ispravni." });
      }
      if (!allowedReactions.includes(reaction)) return json(400, { error: "Ova reakcija nije podržana." });

      const { data: conversation, error: conversationError } = await db.from("race_chat_conversations")
        .select("id,participant_low,participant_high").eq("id", conversationId).maybeSingle();
      if (conversationError) throw conversationError;
      if (!conversation || ![conversation.participant_low, conversation.participant_high].includes(session.participant.id)) {
        return json(404, { error: "Privatni razgovor nije pronađen." });
      }

      const { data: message, error: messageError } = await db.from("race_chat_direct_messages")
        .select("id").eq("id", messageId).eq("conversation_id", conversationId).is("deleted_at", null).maybeSingle();
      if (messageError) throw messageError;
      if (!message) return json(404, { error: "Poruka više nije dostupna." });

      const { data: existing, error: findError } = await db.from("race_chat_direct_reactions")
        .select("id").eq("message_id", messageId).eq("participant_id", session.participant.id).eq("reaction", reaction).maybeSingle();
      if (findError) throw findError;

      if (existing) {
        const { error: deleteError } = await db.from("race_chat_direct_reactions").delete().eq("id", existing.id);
        if (deleteError) throw deleteError;
        return json(200, { success: true, active: false });
      }

      const { error: insertError } = await db.from("race_chat_direct_reactions").insert({
        message_id: messageId, participant_id: session.participant.id, reaction
      });
      if (insertError && insertError.code !== "23505") throw insertError;
      return json(200, { success: true, active: true });
    }

    if (action === "dm_preferences") {
      const session = await getParticipantSession(body?.session_token);
      if (session.error) return session.error;
      const conversationId = String(body?.conversation_id || "");
      const field = String(body?.field || "");
      const value = body?.value;
      if (!/^[0-9a-f-]{36}$/i.test(conversationId) || !["is_favorite", "is_archived", "is_muted"].includes(field) || typeof value !== "boolean") {
        return json(400, { error: "Postavka razgovora nije ispravna." });
      }
      const { data: conversation, error: conversationError } = await db.from("race_chat_conversations")
        .select("id,participant_low,participant_high").eq("id", conversationId).maybeSingle();
      if (conversationError) throw conversationError;
      if (!conversation || ![conversation.participant_low, conversation.participant_high].includes(session.participant.id)) {
        return json(404, { error: "Privatni razgovor nije pronađen." });
      }
      const { data: existingPreference, error: existingPreferenceError } = await db.from("race_chat_conversation_preferences")
        .select("participant_id").eq("participant_id", session.participant.id).eq("conversation_id", conversationId).maybeSingle();
      if (existingPreferenceError) throw existingPreferenceError;
      const preferenceValues = { [field]: value, updated_at: new Date().toISOString() };
      const { error: preferenceError } = existingPreference
        ? await db.from("race_chat_conversation_preferences").update(preferenceValues)
            .eq("participant_id", session.participant.id).eq("conversation_id", conversationId)
        : await db.from("race_chat_conversation_preferences").insert({
            participant_id: session.participant.id, conversation_id: conversationId,
            is_favorite: field === "is_favorite" ? value : false,
            is_archived: field === "is_archived" ? value : false,
            is_muted: field === "is_muted" ? value : false
          });
      if (preferenceError) throw preferenceError;
      return json(200, { success: true, field, value });
    }

    if (action === "dm_edit" || action === "dm_delete") {
      const session = await getParticipantSession(body?.session_token);
      if (session.error) return session.error;
      const conversationId = String(body?.conversation_id || "");
      const messageId = String(body?.message_id || "");
      if (!/^[0-9a-f-]{36}$/i.test(conversationId) || !/^[0-9a-f-]{36}$/i.test(messageId)) {
        return json(400, { error: "Poruka ili razgovor nisu ispravni." });
      }
      const { data: conversation, error: conversationError } = await db.from("race_chat_conversations")
        .select("id,participant_low,participant_high").eq("id", conversationId).maybeSingle();
      if (conversationError) throw conversationError;
      if (!conversation || ![conversation.participant_low, conversation.participant_high].includes(session.participant.id)) {
        return json(404, { error: "Privatni razgovor nije pronađen." });
      }
      const { data: target, error: targetError } = await db.from("race_chat_direct_messages")
        .select("id,sender_participant_id,created_at,attachment_path,attachment_type,deleted_at")
        .eq("id", messageId).eq("conversation_id", conversationId).maybeSingle();
      if (targetError) throw targetError;
      if (!target || target.deleted_at || target.sender_participant_id !== session.participant.id) {
        return json(404, { error: "Možeš mijenjati samo svoje dostupne poruke." });
      }
      if (Date.now() - new Date(target.created_at).getTime() > 15 * 60 * 1000) {
        return json(403, { error: "Poruke je moguće mijenjati ili obrisati samo 15 minuta nakon slanja." });
      }
      if (action === "dm_edit") {
        const messageText = cleanText(body?.message);
        if (!messageText || messageText.length > 600 || target.attachment_path) return json(400, { error: "Uređivanje je dostupno samo za tekstualne poruke do 600 znakova." });
        const { error: editError } = await db.from("race_chat_direct_messages")
          .update({ body: messageText, edited_at: new Date().toISOString() }).eq("id", messageId).eq("sender_participant_id", session.participant.id);
        if (editError) throw editError;
        return json(200, { success: true, edited: true });
      }
      const { error: deleteError } = await db.from("race_chat_direct_messages")
        .update({ deleted_at: new Date().toISOString() })
        .eq("id", messageId).eq("sender_participant_id", session.participant.id);
      if (deleteError) throw deleteError;
      const [{ error: reactionCleanupError }, { error: readCleanupError }] = await Promise.all([
        db.from("race_chat_direct_reactions").delete().eq("message_id", messageId),
        db.from("race_chat_direct_reads").delete().eq("message_id", messageId)
      ]);
      if (reactionCleanupError) throw reactionCleanupError;
      if (readCleanupError) throw readCleanupError;
      if (target.attachment_path && target.attachment_type === "voice") {
        const { error: storageError } = await db.storage.from("race-chat-voice").remove([target.attachment_path]);
        if (storageError) console.warn("Private voice attachment cleanup failed:", storageError.message);
      }
      return json(200, { success: true, deleted: true });
    }

    if (action === "dm_send") {
      const session = await getParticipantSession(body?.session_token);
      if (session.error) return session.error;
      const conversationId = String(body?.conversation_id || "");
      const messageText = cleanText(body?.message);
      const voicePath = String(body?.voice_path || "");
      if (!/^[0-9a-f-]{36}$/i.test(conversationId) || messageText.length > 600 || (!messageText && !voicePath)) return json(400, { error: "Poruka nije ispravna." });
      const { data: conversation, error: conversationError } = await db.from("race_chat_conversations")
        .select("id,participant_low,participant_high").eq("id", conversationId).maybeSingle();
      if (conversationError) throw conversationError;
      if (!conversation || ![conversation.participant_low, conversation.participant_high].includes(session.participant.id)) return json(404, { error: "Razgovor nije pronađen." });
      if (voicePath && !voicePath.startsWith(session.participant.id + "/")) return json(400, { error: "Glasovna poruka nije ispravna." });
      const since = new Date(Date.now() - 60 * 1000).toISOString();
      const { count, error: rateError } = await db.from("race_chat_direct_messages").select("id", { count: "exact", head: true })
        .eq("sender_participant_id", session.participant.id).gte("created_at", since);
      if (rateError) throw rateError;
      if ((count || 0) >= 8) return json(429, { error: "Previše poruka u kratkom vremenu. Sačekaj jednu minutu." });
      const { data: inserted, error: insertError } = await db.from("race_chat_direct_messages").insert({
        conversation_id: conversationId, sender_participant_id: session.participant.id,
        body: messageText, attachment_path: voicePath || null, attachment_type: voicePath ? "voice" : null
      }).select("id,body,created_at").single();
      if (insertError) throw insertError;
      const { error: updateError } = await db.from("race_chat_conversations").update({ last_message_at: inserted.created_at }).eq("id", conversationId);
      if (updateError) throw updateError;
      const recipientId = conversation.participant_low === session.participant.id ? conversation.participant_high : conversation.participant_low;
      const preview = voicePath ? "Glasovna poruka" : messageText.slice(0, 160);
      const { error: notificationError } = await db.from("race_chat_notifications").insert({
        recipient_participant_id: recipientId, sender_participant_id: session.participant.id,
        conversation_id: conversationId, message_id: inserted.id, message_preview: preview
      });
      if (notificationError) console.warn("Private message notification could not be stored:", notificationError.message);
      return json(200, { success: true, message: inserted });
    }

    if (action === "voice_upload") {
      const session = await getParticipantSession(body?.session_token);
      let voicePathPrefix = "";
      if (session.error) {
        const guest = await getGuestSession(body?.session_token);
        if (guest.error) return guest.error;
        voicePathPrefix = "guest/" + guest.id + "/";
      } else voicePathPrefix = session.participant.id + "/";
      const mime = String(body?.mime_type || "").toLowerCase().split(";")[0];
      const ext = mime === "audio/webm" ? "webm" : mime === "audio/ogg" ? "ogg" : mime === "audio/mp4" ? "m4a" : mime === "audio/mpeg" ? "mp3" : "";
      const encoded = String(body?.audio_base64 || "").replace(/^data:[^;]+;base64,/, "");
      if (!ext || !encoded || encoded.length > 7100000 || !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)) return json(400, { error: "Podržani su WebM, OGG, MP4 ili MP3 snimci do 5 MB." });
      const binary = Uint8Array.from(atob(encoded), c => c.charCodeAt(0));
      if (binary.byteLength > 5 * 1024 * 1024) return json(413, { error: "Glasovna poruka može imati najviše 5 MB." });
      const path = voicePathPrefix + crypto.randomUUID() + "." + ext;
      const { error } = await db.storage.from("race-chat-voice").upload(path, binary, { contentType: mime, upsert: false, cacheControl: "3600" });
      if (error) throw error;
      return json(200, { success: true, voice_path: path });
    }

    if (action === "session") {
      if (body?.resume_session_token) {
        const resumed = await getParticipantSession(body.resume_session_token);
        if (resumed.error) return resumed.error;
        return json(200, {
          success: true, guest_mode: false, session_token: String(body.resume_session_token),
          sender_label: resumed.senderLabel, avatar_url: resumed.participant.chat_avatar_url || null,
          can_clear: false, expires_in: 2592000
        });
      }
      if (body?.resume_guest_session_token) {
        const token = String(body.resume_guest_session_token || "").trim();
        if (!/^[0-9a-f]{64}$/i.test(token)) return json(401, { error: "Gostujuća chat sesija nije ispravna. Otvori novu sesiju." });
        const tokenHash = await keyedHash(serviceKey, "race-chat-guest-session:" + token);
        const { data: resumed, error: resumeError } = await db.from("race_chat_guest_sessions")
          .select("id,nickname,avatar_url,revoked_at").eq("token_hash", tokenHash).maybeSingle();
        if (resumeError) throw resumeError;
        if (!resumed || resumed.revoked_at) return json(401, { error: "Gostujuća chat sesija je odjavljena. Otvori novu sesiju." });
        const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
        const { error: renewError } = await db.from("race_chat_guest_sessions").update({ expires_at: expiresAt }).eq("id", resumed.id).is("revoked_at", null);
        if (renewError) throw renewError;
        return json(200, {
          success: true, guest_mode: true, session_token: token,
          sender_label: resumed.nickname, avatar_url: resumed.avatar_url || null, can_clear: false, expires_in: 2592000
        });
      }
      if (body?.guest === true) {
        const ip = getClientIp(req);
        if (!ip) return json(503, { error: "Sigurnosna provjera trenutno nije dostupna." });
        const ipHash = await keyedHash(serviceKey, "race-chat-auth-ip:" + ip);
        const { data: allowed, error: limitError } = await db.rpc("consume_race_chat_auth_attempt", { p_ip_hash: ipHash });
        if (limitError || allowed !== true) return json(429, { error: "Previše pokušaja otvaranja chata. Pokušaj ponovo kasnije." });
        const nickname = cleanText(body?.nickname).split(/\s+/).filter(Boolean).join(" ").slice(0, 32);
        if (nickname.length < 2 || nickname.length > 32) return json(400, { error: "Unesi ime od 2 do 32 znaka prije ulaska u chat." });
        const sessionToken = randomHex(32);
        const tokenHash = await keyedHash(serviceKey, "race-chat-guest-session:" + sessionToken);
        await db.from("race_chat_guest_sessions").delete().lt("expires_at", new Date(Date.now() - 86400000).toISOString());
        const { data: newGuest, error: guestError } = await db.from("race_chat_guest_sessions").insert({
          token_hash: tokenHash, nickname, expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
        }).select("id").single();
        if (guestError) {
          console.error("Race chat guest session creation failed:", guestError.message);
          return json(503, { error: "Gostujući chat trenutno nije moguće otvoriti." });
        }
        await recordJoinEvent(db, "guest:" + newGuest.id, nickname);
        return json(200, { success: true, guest_mode: true, session_token: sessionToken, sender_label: nickname, avatar_url: null, can_clear: false, expires_in: 2592000 });
      }
      const hasParticipantCredentials = Boolean(body?.participant_code || body?.access_token);
      const result = hasParticipantCredentials ? await participantSession() : await authenticatedParticipant();
      if (result.error) return result.error;
      const sessionToken = result.sessionToken || randomHex(32);
      if (!result.sessionToken) {
        const tokenHash = await keyedHash(serviceKey, "race-chat-session:" + sessionToken);
        await db.from("race_chat_sessions").delete().lt("expires_at", new Date(Date.now() - 86400000).toISOString());
        const { error: sessionError } = await db.from("race_chat_sessions").insert({
          token_hash: tokenHash, participant_id: result.participant.id,
          expires_at: new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString()
        });
        if (sessionError) {
          console.error("Race chat session creation failed:", sessionError.message);
          return json(503, { error: "Chat sesiju trenutno nije moguće otvoriti." });
        }
      }
      let canClear = false;
      const jwt = (req.headers.get("authorization") || "").replace(/^Bearer\\s+/i, "").trim();
      if (!hasParticipantCredentials && jwt) {
        const scoped = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false }, global: { headers: { Authorization: "Bearer " + jwt } } });
        const permission = await scoped.rpc("has_event_admin_permission", { p_permission: "support.manage" });
        canClear = permission.data === true;
      }
      const participantEventKey = "participant:" + result.participant.id + ":" + await keyedHash(serviceKey, "race-chat-session:" + sessionToken);
      await recordJoinEvent(db, participantEventKey, result.senderLabel);
      return json(200, { success: true, session_token: sessionToken, sender_label: result.senderLabel, avatar_url: result.participant.chat_avatar_url || null, can_clear: canClear, expires_in: result.sessionToken ? 2592000 : 14400 });
    }

    if (action === "story_list") {
      let ownerId = "";
      const participant = await getParticipantSession(body?.session_token);
      if (!participant.error) ownerId = participant.participant.id;
      else {
        const guest = await getGuestSession(body?.session_token);
        if (guest.error) return guest.error;
        ownerId = "guest:" + guest.id;
      }
      const now = new Date().toISOString();
      const cleanupBefore = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
      const { error: cleanupError } = await db.from("race_chat_stories").delete().lt("expires_at", cleanupBefore);
      if (cleanupError) throw cleanupError;
      const { data, error } = await db.from("race_chat_stories")
        .select("id,owner_key,owner_label,body,created_at,expires_at")
        .gt("expires_at", now).order("created_at", { ascending: false }).limit(80);
      if (error) throw error;
      return json(200, { success: true, stories: (data || []).map(row => ({
        id: row.id, owner_label: row.owner_label,
        body: row.body, created_at: row.created_at, expires_at: row.expires_at,
        is_mine: row.owner_key === ownerId
      })) });
    }

    if (action === "story_create") {
      const storyText = cleanText(body?.message).replace(/\\s+/g, " ").trim();
      if (storyText.length < 2 || storyText.length > 280) return json(400, { error: "Status mora imati od 2 do 280 znakova." });
      let ownerKey = "";
      let ownerLabel = "";
      const participant = await getParticipantSession(body?.session_token);
      if (!participant.error) {
        ownerKey = participant.participant.id;
        ownerLabel = participant.senderLabel;
      } else {
        const guest = await getGuestSession(body?.session_token);
        if (guest.error) return guest.error;
        ownerKey = "guest:" + guest.id;
        ownerLabel = guest.nickname;
      }
      const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      const { count, error: countError } = await db.from("race_chat_stories")
        .select("id", { count: "exact", head: true }).eq("owner_key", ownerKey).gte("created_at", since);
      if (countError) throw countError;
      if ((count || 0) >= 3) return json(429, { error: "Možeš objaviti najviše 3 statusa u 24 sata." });
      const createdAt = new Date();
      const { data, error } = await db.from("race_chat_stories").insert({
        owner_key: ownerKey, owner_label: ownerLabel, body: storyText,
        expires_at: new Date(createdAt.getTime() + 24 * 60 * 60 * 1000).toISOString()
      }).select("id,owner_key,owner_label,body,created_at,expires_at").single();
      if (error) throw error;
      return json(200, { success: true, story: { ...data, is_mine: true } });
    }

    if (action === "story_delete") {
      let ownerKey = "";
      const participant = await getParticipantSession(body?.session_token);
      if (!participant.error) ownerKey = participant.participant.id;
      else {
        const guest = await getGuestSession(body?.session_token);
        if (guest.error) return guest.error;
        ownerKey = "guest:" + guest.id;
      }
      const storyId = String(body?.story_id || "");
      if (!/^[0-9a-f-]{36}$/i.test(storyId)) return json(400, { error: "Status nije ispravan." });
      const { data, error } = await db.from("race_chat_stories").delete()
        .eq("id", storyId).eq("owner_key", ownerKey).select("id").maybeSingle();
      if (error) throw error;
      if (!data) return json(404, { error: "Status nije pronađen ili nije tvoj." });
      return json(200, { success: true });
    }

    if (action === "revoke") {
      const token = String(body?.session_token || "").trim();
      if (!/^[0-9a-f]{64}$/i.test(token)) return json(400, { error: "Chat sesija nije ispravna." });
      const tokenHash = await keyedHash(serviceKey, "race-chat-session:" + token);
      const revokedAt = new Date().toISOString();
      const [{ error: revokeError }, { error: guestRevokeError }] = await Promise.all([
        db.from("race_chat_sessions").update({ revoked_at: revokedAt }).eq("token_hash", tokenHash).is("revoked_at", null),
        db.from("race_chat_guest_sessions").update({ revoked_at: revokedAt }).eq("token_hash", await keyedHash(serviceKey, "race-chat-guest-session:" + token)).is("revoked_at", null)
      ]);
      if (revokeError) throw revokeError;
      if (guestRevokeError) throw guestRevokeError;
      return json(200, { success: true });
    }

    if (action === "list") {
      if (body?.session_token) {
        const session = await getParticipantSession(body.session_token);
        if (session.error) {
          const guest = await getGuestSession(body.session_token);
          if (guest.error) return guest.error;
          const messages = await listMessages(null, false, guest.id);
          const cutoff = new Date(Date.now()-12000).toISOString();
          const { data: typingRows, error: typingError } = await db.from("race_chat_guest_typing").select("guest_session_id").neq("guest_session_id", guest.id).gt("updated_at", cutoff);
          if (typingError) throw typingError;
          const typingIds = (typingRows || []).map((row: any) => row.guest_session_id);
          const { data: typingGuests, error: typingNamesError } = typingIds.length
            ? await db.from("race_chat_guest_sessions").select("id,nickname").in("id", typingIds)
            : { data: [], error: null };
          if (typingNamesError) throw typingNamesError;
          return json(200, { success: true, guest_mode: true, messages, typing_count: (typingGuests || []).length, typing_names: (typingGuests || []).map((row: any) => row.nickname), unread_count: 0 });
        }
        let messages = await listMessages(session.participant.id, false);
        if (body?.mark_seen !== false) {
          const unreadIds = messages
            .filter(item => !item.is_system && !item.is_mine && !item.read_by_me && /^[0-9a-f-]{36}$/i.test(String(item.id || "")))
            .map(item => item.id);
          if (unreadIds.length) {
            const { error: readError } = await db.from("race_chat_message_reads").upsert(
              unreadIds.map(message_id => ({ message_id, participant_id: session.participant.id, read_at: new Date().toISOString() })),
              { onConflict: "message_id,participant_id" }
            );
            if (readError) throw readError;
            messages = await listMessages(session.participant.id, false);
          }
        }
        const unreadCount = messages.filter(item => !item.is_system && !item.is_mine && !item.read_by_me).length;
        const cutoff = new Date(Date.now()-12000).toISOString();
        const [typingResult, guestTypingResult] = await Promise.all([
          db.from("race_chat_typing").select("participant_id").neq("participant_id",session.participant.id).gt("updated_at",cutoff),
          db.from("race_chat_guest_typing").select("guest_session_id").gt("updated_at",cutoff)
        ]);
        if (typingResult.error) throw typingResult.error;
        if (guestTypingResult.error) throw guestTypingResult.error;
        const participantIds = (typingResult.data || []).map((row: any) => row.participant_id);
        const guestIds = (guestTypingResult.data || []).map((row: any) => row.guest_session_id);
        const [typingParticipants, typingGuests] = await Promise.all([
          participantIds.length ? db.from("participants").select("id,bib_number,participant_code").in("id", participantIds) : Promise.resolve({ data: [], error: null }),
          guestIds.length ? db.from("race_chat_guest_sessions").select("id,nickname").in("id", guestIds) : Promise.resolve({ data: [], error: null })
        ]);
        if (typingParticipants.error) throw typingParticipants.error;
        if (typingGuests.error) throw typingGuests.error;
        const typingNames = [
          ...(typingParticipants.data || []).map((row: any) => bibLabel(row.bib_number, row.participant_code)),
          ...(typingGuests.data || []).map((row: any) => row.nickname)
        ];
        return json(200, { success: true, messages, typing_count: typingNames.length, typing_names: typingNames, unread_count:unreadCount });
      }
      const admin = await getAdmin();
      if (admin.error) return admin.error;
      return json(200, { success: true, messages: await listMessages(null, true) });
    }

    if (action === "send") {
      const messageText = cleanText(body?.message);
      const attachmentUrl = String(body?.attachment_url || "");
      const attachmentName = String(body?.attachment_name || "").replace(/[\\/\\u0000-\\u001f]/g, "").trim().slice(0, 180);
      const voicePath = String(body?.voice_path || "");
      const attachmentType = String(body?.attachment_type || (attachmentUrl ? "image" : ""));
      const attachmentPrefix = supabaseUrl + "/storage/v1/object/public/race-chat-attachments/";
      const validAttachment = (attachmentType === "image" || attachmentType === "video") && attachmentUrl.startsWith(attachmentPrefix);
      const validVoice = attachmentType === "voice" && /^(?:guest\/)?[0-9a-f-]{36}\/[0-9a-f-]{36}\.(?:webm|ogg|m4a|mp3)$/i.test(voicePath);
      if ((!messageText && !validAttachment && !validVoice) || messageText.length > 600 || (attachmentUrl && !validAttachment) || (voicePath && !validVoice)) return json(400, { error: "Poruka, fotografija, video ili glasovni snimak nije ispravan." });
      let senderRole: "runner" | "organizer";
      let participantId: string | null = null;
      let adminId: string | null = null;
      let senderLabel: string;

      if (body?.session_token) {
        const session = await getParticipantSession(body.session_token);
        if (session.error) {
          const guest = await getGuestSession(body.session_token);
          if (guest.error) return guest.error;
          const guestAttachmentPrefix = attachmentPrefix + "guest/" + guest.id + "/";
          if (attachmentUrl && !attachmentUrl.startsWith(guestAttachmentPrefix)) return json(400, { error: "Prilog nije vezan za ovu gostujuću sesiju." });
          if (validVoice && !voicePath.startsWith("guest/" + guest.id + "/")) return json(400, { error: "Glasovni snimak nije vezan za ovu gostujuću sesiju." });
          const since = new Date(Date.now() - 60 * 1000).toISOString();
          const { count, error: rateError } = await db.from("race_chat_messages")
            .select("id", { count: "exact", head: true }).eq("guest_session_id", guest.id).gte("created_at", since);
          if (rateError) throw rateError;
          if ((count || 0) >= 5) return json(429, { error: "Poslao/la si više poruka u kratkom vremenu. Sačekaj jednu minutu." });
          const { data: guestMessage, error: guestInsertError } = await db.from("race_chat_messages").insert({
            room_key: "main", sender_role: "guest", participant_id: null, admin_id: null, guest_session_id: guest.id,
            sender_label: guest.nickname, body: messageText || (validVoice ? "🎙 Glasovna poruka" : attachmentType === "video" ? "🎬 Video" : "📷 Fotografija"), reply_to: body?.reply_to || null,
            attachment_url: validVoice ? voicePath : attachmentUrl || null, attachment_type: validVoice ? "voice" : attachmentUrl ? attachmentType : null, attachment_name: validAttachment ? attachmentName || null : null, is_announcement: false
          }).select("id,sender_role,sender_label,body,pinned_at,created_at,participant_id,guest_session_id,reply_to,attachment_url,attachment_type,attachment_name,is_announcement").single();
          if (guestInsertError) {
            console.error("Race chat guest message insert failed:", guestInsertError.message);
            return json(503, { error: "Poruku trenutno nije moguće poslati." });
          }
          return json(200, { success: true, message: {
            id: guestMessage.id, sender_role: guestMessage.sender_role, sender_label: guestMessage.sender_label,
            body: guestMessage.body, reply_to: guestMessage.reply_to, attachment_url: guestMessage.attachment_url, attachment_type: guestMessage.attachment_type, attachment_name: guestMessage.attachment_name,
            is_announcement: false, reactions: [], pinned_at: guestMessage.pinned_at, created_at: guestMessage.created_at, is_mine: true
          } });
        }
        participantId = session.participant.id;
        if (attachmentUrl && !attachmentUrl.startsWith(attachmentPrefix + participantId + "/")) return json(400, { error: "Prilog nije vezan za tvoj nalog." });
        if (validVoice && !voicePath.startsWith(participantId + "/")) return json(400, { error: "Glasovni snimak nije vezan za tvoj nalog." });
        senderRole = "runner";
        senderLabel = session.senderLabel;
        if (body?.is_announcement === true) {
          const admin = await getAdmin();
          if (admin.error) return admin.error;
          adminId = admin.user.id;
          participantId = null;
          senderRole = "organizer";
          senderLabel = "Organizator";
        }
        const { data: mute } = await db.from("race_chat_mutes").select("muted_until,reason")
          .eq("participant_id", participantId).maybeSingle();
        if (senderRole === "runner" && mute && new Date(mute.muted_until).getTime() > Date.now()) {
          return json(423, { error: "Slanje poruka je privremeno ograničeno do " + new Date(mute.muted_until).toLocaleString("bs-BA") + "." });
        }
        const since = new Date(Date.now() - 60 * 1000).toISOString();
        if (senderRole === "runner") {
          const { count, error: countError } = await db.from("race_chat_messages")
            .select("id", { count: "exact", head: true }).eq("participant_id", participantId).gte("created_at", since);
          if (countError) throw countError;
          if ((count || 0) >= 8) return json(429, { error: "Poslao/la si više poruka u kratkom vremenu. Sačekaj jednu minutu." });
        }
      } else {
        const admin = await getAdmin();
        if (admin.error) return admin.error;
        adminId = admin.user.id;
        senderRole = "organizer";
        senderLabel = "Organizator";
        if (voicePath) return json(400, { error: "Organizator ne može koristiti tuđi glasovni snimak." });
        const since = new Date(Date.now() - 60 * 1000).toISOString();
        const { count, error: countError } = await db.from("race_chat_messages")
          .select("id", { count: "exact", head: true }).eq("admin_id", adminId).gte("created_at", since);
        if (countError) throw countError;
        if ((count || 0) >= 12) return json(429, { error: "Ograničenje slanja poruka. Pokušaj ponovo za jednu minutu." });
      }

      if (body?.reply_to) {
        const { data: parent, error: parentError } = await db.from("race_chat_messages").select("id").eq("id",body.reply_to).eq("room_key","main").is("hidden_at",null).maybeSingle();
        if (parentError) throw parentError;
        if (!parent) return json(400,{error:"Poruka na koju odgovaraš više nije dostupna."});
      }
      const { data: message, error: insertError } = await db.from("race_chat_messages").insert({
        room_key: "main", sender_role: senderRole, participant_id: participantId, admin_id: adminId,
        sender_label: senderLabel, body: messageText || (validVoice ? "🎙 Glasovna poruka" : attachmentType === "video" ? "🎬 Video" : "📷 Fotografija"),
        reply_to: body?.reply_to || null,
        attachment_url: validVoice ? voicePath : attachmentUrl || null,
        attachment_type: validVoice ? "voice" : attachmentUrl ? attachmentType : null,
        attachment_name: validAttachment ? attachmentName || null : null,
        is_announcement: senderRole === "organizer" && body?.is_announcement === true
      }).select("id,sender_role,sender_label,body,pinned_at,created_at,participant_id,reply_to,attachment_url,attachment_type,attachment_name,is_announcement").single();
      if (insertError) {
        console.error("Race chat message insert failed:", insertError.message);
        return json(503, { error: "Poruku trenutno nije moguće poslati." });
      }
      if (messageText) {
        let mentionRows: Array<Record<string, unknown>> = [];
        if (senderRole === "organizer" && /(?:^|\\s)@everyone\\b/i.test(messageText)) {
          const recipients: Array<{ id: string }> = [];
          for (let offset = 0; offset < 50000; offset += 1000) {
            const { data: page, error: recipientError } = await db.from("participants")
              .select("id").eq("registration_status", "approved").order("id").range(offset, offset + 999);
            if (recipientError) {
              console.warn("Organizer @everyone recipient lookup failed:", recipientError.message);
              recipients.length = 0;
              break;
            }
            recipients.push(...(page || []));
            if (!page || page.length < 1000) break;
          }
          mentionRows = recipients.map(p => ({
            message_id: message.id, recipient_participant_id: p.id,
            sender_participant_id: null, sender_label: "Organizator"
          }));
        } else if (participantId) {
          const mentionedBibNumbers = [...new Set([...messageText.matchAll(/(?:^|\\s)@(\\d{1,8})(?=\\b|$)/g)].map(match => Number(match[1])).filter(Number.isSafeInteger))].slice(0, 12);
          if (mentionedBibNumbers.length) {
            const { data: mentionedParticipants, error: mentionedError } = await db.from("participants")
              .select("id,bib_number").eq("registration_status", "approved").in("bib_number", mentionedBibNumbers);
            if (mentionedError) console.warn("Mention recipient lookup failed:", mentionedError.message);
            else mentionRows = (mentionedParticipants || []).filter(p => p.id !== participantId).map(p => ({
              message_id: message.id, recipient_participant_id: p.id,
              sender_participant_id: participantId, sender_label: senderLabel
            }));
          }
        }
        for (let offset = 0; offset < mentionRows.length; offset += 500) {
          const { error: mentionInsertError } = await db.from("race_chat_group_mentions")
            .upsert(mentionRows.slice(offset, offset + 500), { onConflict: "message_id,recipient_participant_id", ignoreDuplicates: true });
          if (mentionInsertError) {
            console.warn("Group mention notifications could not be stored:", mentionInsertError.message);
            break;
          }
        }
      }
      return json(200, { success: true, message: {
        id: message.id, sender_role: message.sender_role, sender_label: message.sender_label,
        body: message.body, reply_to: message.reply_to, attachment_url: message.attachment_url, attachment_type: message.attachment_type, attachment_name: message.attachment_name, is_announcement: message.is_announcement, reactions: [], pinned_at: message.pinned_at, created_at: message.created_at,
        is_mine: participantId ? message.participant_id === participantId : true
      } });
    }

    if (action === "typing") {
      const session = await getParticipantSession(body?.session_token);
      if (session.error) {
        const guest = await getGuestSession(body?.session_token);
        if (guest.error) return guest.error;
        if (body?.typing === true) {
          const { error } = await db.from("race_chat_guest_typing").upsert({ guest_session_id: guest.id, updated_at: new Date().toISOString() }, { onConflict: "guest_session_id" });
          if (error) throw error;
        } else {
          const { error } = await db.from("race_chat_guest_typing").delete().eq("guest_session_id", guest.id);
          if (error) throw error;
        }
        const cutoff = new Date(Date.now()-12000).toISOString();
        const { data, error } = await db.from("race_chat_guest_typing").select("guest_session_id").neq("guest_session_id", guest.id).gt("updated_at", cutoff);
        if (error) throw error;
        const ids = (data || []).map((row: any) => row.guest_session_id);
        const { data: guests, error: namesError } = ids.length
          ? await db.from("race_chat_guest_sessions").select("id,nickname").in("id", ids)
          : { data: [], error: null };
        if (namesError) throw namesError;
        return json(200, { success: true, typing_count: (guests || []).length, typing_names: (guests || []).map((row: any) => row.nickname) });
      }
      if (body?.typing === true) {
        const { error } = await db.from("race_chat_typing").upsert({ participant_id: session.participant.id, updated_at: new Date().toISOString() });
        if (error) throw error;
      } else {
        const { error } = await db.from("race_chat_typing").delete().eq("participant_id", session.participant.id);
        if (error) throw error;
      }
      const cutoff = new Date(Date.now()-12000).toISOString();
      const [participantTyping, guestTyping] = await Promise.all([
        db.from("race_chat_typing").select("participant_id").neq("participant_id", session.participant.id).gt("updated_at", cutoff),
        db.from("race_chat_guest_typing").select("guest_session_id").gt("updated_at", cutoff)
      ]);
      if (participantTyping.error) throw participantTyping.error;
      if (guestTyping.error) throw guestTyping.error;
      const participantIds = (participantTyping.data || []).map((row: any) => row.participant_id);
      const guestIds = (guestTyping.data || []).map((row: any) => row.guest_session_id);
      const [participants, guests] = await Promise.all([
        participantIds.length ? db.from("participants").select("id,bib_number,participant_code").in("id", participantIds) : Promise.resolve({ data: [], error: null }),
        guestIds.length ? db.from("race_chat_guest_sessions").select("id,nickname").in("id", guestIds) : Promise.resolve({ data: [], error: null })
      ]);
      if (participants.error) throw participants.error;
      if (guests.error) throw guests.error;
      const typingNames = [
        ...(participants.data || []).map((row: any) => bibLabel(row.bib_number, row.participant_code)),
        ...(guests.data || []).map((row: any) => row.nickname)
      ];
      return json(200, { success: true, typing_count: typingNames.length, typing_names: typingNames });
    }

    if (action === "delete") {
      const messageId = String(body?.message_id || "");
      if (!/^[0-9a-f-]{36}$/i.test(messageId)) return json(400, { error: "Poruka nije ispravna." });
      const participantSession = await getParticipantSession(body?.session_token);
      let participantId: string | null = null;
      let guestSessionId: string | null = null;
      if (participantSession.error) {
        const guest = await getGuestSession(body?.session_token);
        if (guest.error) return guest.error;
        guestSessionId = guest.id;
      } else participantId = participantSession.participant.id;
      const { data: target, error: targetError } = await db.from("race_chat_messages")
        .select("id,participant_id,guest_session_id,attachment_url,attachment_type")
        .eq("id", messageId).eq("room_key", "main").is("hidden_at", null).maybeSingle();
      if (targetError) throw targetError;
      if (!target) return json(404, { error: "Poruka više nije dostupna." });
      const ownsMessage = participantId ? target.participant_id === participantId : target.guest_session_id === guestSessionId;
      if (!ownsMessage) return json(403, { error: "Možeš obrisati samo vlastite poruke." });
      const { data: targetAge, error: ageError } = await db.from("race_chat_messages").select("created_at").eq("id", messageId).maybeSingle();
      if (ageError) throw ageError;
      if (!targetAge || Date.now() - new Date(targetAge.created_at).getTime() > 15 * 60 * 1000) {
        return json(403, { error: "Vlastitu poruku možeš obrisati samo 15 minuta nakon slanja." });
      }
      const { error: deleteError } = await db.from("race_chat_messages").update({
        hidden_at: new Date().toISOString(), hidden_by: null,
        body: "Poruka je obrisana.", attachment_url: null, attachment_type: null, attachment_name: null
      }).eq("id", messageId);
      if (deleteError) throw deleteError;
      const fileUrl = String(target.attachment_url || "");
      if (target.attachment_type === "voice" && fileUrl) {
        const { error } = await db.storage.from("race-chat-voice").remove([fileUrl]);
        if (error) console.warn("Deleted voice attachment cleanup failed:", error.message);
      } else if ((target.attachment_type === "image" || target.attachment_type === "video") && fileUrl) {
        const marker = "/storage/v1/object/public/race-chat-attachments/";
        const at = fileUrl.indexOf(marker);
        if (at >= 0) {
          const path = decodeURIComponent(fileUrl.slice(at + marker.length).split("?")[0]);
          const { error } = await db.storage.from("race-chat-attachments").remove([path]);
          if (error) console.warn("Deleted media attachment cleanup failed:", error.message);
        }
      }
      return json(200, { success: true, deleted: true });
    }

    if (action === "edit") {
      const participantSession = await getParticipantSession(body?.session_token);
      let participantId: string | null = null;
      let guestSessionId: string | null = null;
      if (participantSession.error) {
        const guest = await getGuestSession(body?.session_token);
        if (guest.error) return guest.error;
        guestSessionId = guest.id;
      } else participantId = participantSession.participant.id;
      const messageId = String(body?.message_id || "");
      const messageText = cleanText(body?.message);
      if (!/^[0-9a-f-]{36}$/i.test(messageId) || !messageText || messageText.length > 600) {
        return json(400, { error: "Tekst poruke nije ispravan." });
      }
      const { data: target, error: targetError } = await db.from("race_chat_messages")
        .select("id,participant_id,guest_session_id,attachment_type,created_at,hidden_at")
        .eq("id", messageId).eq("room_key", "main").maybeSingle();
      if (targetError) throw targetError;
      const ownsMessage = participantId ? target?.participant_id === participantId : target?.guest_session_id === guestSessionId;
      if (!target || target.hidden_at || !ownsMessage) {
        return json(404, { error: "Možeš uređivati samo svoje dostupne poruke." });
      }
      if (target.attachment_type || Date.now() - new Date(target.created_at).getTime() > 15 * 60 * 1000) {
        return json(403, { error: "Tekstualnu poruku možeš urediti samo 15 minuta nakon slanja." });
      }
      let updateQuery = db.from("race_chat_messages")
        .update({ body: messageText, edited_at: new Date().toISOString() })
        .eq("id", messageId).is("hidden_at", null);
      updateQuery = participantId ? updateQuery.eq("participant_id", participantId) : updateQuery.eq("guest_session_id", guestSessionId);
      const { error: editError } = await updateQuery;
      if (editError) throw editError;
      return json(200, { success: true, edited: true });
    }

    if (action === "react") {
      const messageId = String(body?.message_id || "");
      const reaction = String(body?.reaction || "");
      if (!/^[0-9a-f-]{36}$/i.test(messageId)) return json(400, { error: "Poruka nije ispravna." });
      if (!["👍","❤️","😂","🔥","👏","😍","🎉","💪","😮","🙏","💯","😢"].includes(reaction)) return json(400,{error:"Reakcija nije podržana."});
      const session = await getParticipantSession(body?.session_token);
      let participantId: string | null = null;
      let guestSessionId: string | null = null;
      if (session.error) {
        const guest = await getGuestSession(body?.session_token);
        if (guest.error) return guest.error;
        guestSessionId = guest.id;
      } else participantId = session.participant.id;
      const { data: message, error: messageError } = await db.from("race_chat_messages")
        .select("id").eq("id", messageId).eq("room_key", "main").is("hidden_at", null).maybeSingle();
      if (messageError) throw messageError;
      if (!message) return json(404, { error: "Poruka nije pronađena." });
      let findQuery = db.from("race_chat_reactions").select("id").eq("message_id", messageId).eq("reaction", reaction);
      findQuery = participantId ? findQuery.eq("participant_id", participantId) : findQuery.eq("guest_session_id", guestSessionId);
      const { data: existing, error: findError } = await findQuery.maybeSingle();
      if (findError) throw findError;
      if (existing) {
        const { error } = await db.from("race_chat_reactions").delete().eq("id", existing.id);
        if (error) throw error;
      } else {
        const { error } = await db.from("race_chat_reactions").insert({
          message_id: messageId, participant_id: participantId, guest_session_id: guestSessionId, reaction
        });
        if (error) throw error;
      }
      return json(200,{success:true});
    }

    if (action === "video_upload") {
      const session = await getParticipantSession(body?.session_token);
      let ownerPrefix = "";
      if (session.error) {
        const guest = await getGuestSession(body?.session_token);
        if (guest.error) return guest.error;
        ownerPrefix = "guest/" + guest.id + "/";
      } else ownerPrefix = session.participant.id + "/";
      const mime = String(body?.mime_type || "").toLowerCase();
      const ext = mime === "video/mp4" ? "mp4" : mime === "video/webm" ? "webm" : mime === "video/quicktime" ? "mov" : "";
      const fileSize = Number(body?.file_size || 0);
      if (!ext || !Number.isFinite(fileSize) || fileSize <= 0 || fileSize > 25 * 1024 * 1024) {
        return json(400, { error: "Podržani su MP4, WebM i MOV videozapisi do 25 MB i 45 sekundi." });
      }
      const path = ownerPrefix + crypto.randomUUID() + "." + ext;
      const { data, error } = await db.storage.from("race-chat-attachments").createSignedUploadUrl(path, { upsert: false });
      if (error) throw error;
      return json(200, { success: true, path, token: data.token });
    }

    if (action === "attachment_upload") {
      const session = await getParticipantSession(body?.session_token);
      let pathPrefix = "";
      if (session.error) {
        const guest = await getGuestSession(body?.session_token);
        if (guest.error) return guest.error;
        pathPrefix = "guest/" + guest.id + "/";
      } else pathPrefix = session.participant.id + "/";
      const mime = String(body?.mime_type || "").toLowerCase();
      const ext = mime === "image/jpeg" ? "jpg" : mime === "image/png" ? "png" : mime === "image/webp" ? "webp" : "";
      const encoded = String(body?.image_base64 || "").replace(/^data:[^;]+;base64,/, "");
      if (!ext || !encoded || encoded.length > 7100000 || !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)) return json(400,{error:"Odaberi JPG, PNG ili WebP sliku do 5 MB."});
      const binary = Uint8Array.from(atob(encoded), c => c.charCodeAt(0));
      if (binary.byteLength > 5*1024*1024) return json(413,{error:"Fotografija može imati najviše 5 MB."});
      const path = pathPrefix + crypto.randomUUID() + "." + ext;
      const { error } = await db.storage.from("race-chat-attachments").upload(path,binary,{contentType:mime,upsert:false,cacheControl:"3600"});
      if (error) throw error;
      const { data } = db.storage.from("race-chat-attachments").getPublicUrl(path);
      return json(200,{success:true,attachment_url:data.publicUrl,attachment_type:"image"});
    }

    if (action === "guest_profile_update") {
      const guest = await getGuestSession(body?.session_token);
      if (guest.error) return guest.error;
      const nickname = cleanText(body?.nickname).split(" ").filter(Boolean).join(" ").trim();
      if (nickname.length < 2 || nickname.length > 32) return json(400, { error: "Ime mora imati između 2 i 32 znaka." });
      const { error: updateError } = await db.from("race_chat_guest_sessions").update({ nickname }).eq("id", guest.id);
      if (updateError) throw updateError;
      return json(200, { success: true, nickname });
    }

    if (action === "profile_update") {
      const session = await getParticipantSession(body?.session_token);
      if (session.error) return session.error;
      const bio = cleanText(body?.bio).slice(0, 240);
      const club = cleanText(body?.club).slice(0, 80);
      const publicConsent = body?.public_profile_consent === true;
      const { data: updated, error } = await db.from("participants")
        .update({
          chat_profile_bio: bio || null,
          chat_profile_club: club || null,
          chat_profile_public_consent: publicConsent
        })
        .eq("id", session.participant.id)
        .select("chat_profile_bio,chat_profile_club,chat_profile_public_consent")
        .single();
      if (error) throw error;
      return json(200, { success: true, profile: {
        bio: updated.chat_profile_bio || "", club: updated.chat_profile_club || "",
        public_profile_consent: updated.chat_profile_public_consent === true
      } });
    }

    if (action === "avatar_upload") {
      const session = await getParticipantSession(body?.session_token);
      let ownerPrefix = "";
      let participantId = "";
      let guestId = "";
      let avatarSenderLabel = "";
      if (session.error) {
        const guest = await getGuestSession(body?.session_token);
        if (guest.error) return guest.error;
        guestId = guest.id; ownerPrefix = "guest/" + guest.id; avatarSenderLabel = guest.senderLabel || "Gost";
      } else { participantId = session.participant.id; ownerPrefix = participantId; avatarSenderLabel = session.senderLabel; }
      const mime = String(body?.mime_type || "").toLowerCase();
      const ext = mime === "image/jpeg" ? "jpg" : mime === "image/png" ? "png" : mime === "image/webp" ? "webp" : "";
      const encoded = String(body?.image_base64 || "").replace(/^data:[^;]+;base64,/, "");
      if (!ext || !encoded || encoded.length > 2800000 || !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)) return json(400, { error: "Odaberi JPG, PNG ili WebP sliku do 30 MB. Slika će biti optimizirana prije slanja." });
      const binary = Uint8Array.from(atob(encoded), c => c.charCodeAt(0));
      if (binary.byteLength > 2 * 1024 * 1024) return json(413, { error: "Slika može imati najviše 2 MB." });
      const path = ownerPrefix + "." + ext;
      const { error: uploadError } = await db.storage.from("race-chat-avatars").upload(path, binary, { contentType: mime, upsert: true, cacheControl: "3600" });
      if (uploadError) throw uploadError;
      const { data: publicData } = db.storage.from("race-chat-avatars").getPublicUrl(path);
      const avatarUrl = publicData.publicUrl + "?v=" + Date.now();
      if (participantId) {
        const { error: updateError } = await db.from("participants").update({ chat_avatar_url: avatarUrl }).eq("id", participantId);
        if (updateError) throw updateError;
      } else {
        const { error: updateError } = await db.from("race_chat_guest_sessions").update({ avatar_url: avatarUrl }).eq("id", guestId);
        if (updateError) throw updateError;
      }
      const eventKey = "avatar:" + (participantId || guestId) + ":" + randomHex(8);
      const { error: eventError } = await db.from("race_chat_system_events").insert({
        event_key: eventKey, event_type: "avatar_update", sender_label: avatarSenderLabel
      });
      if (eventError) throw eventError;
      return json(200, { success: true, avatar_url: avatarUrl });
    }

    if (action === "clear") {
      const admin = await getAdmin();
      if (admin.error) return admin.error;
      const { data: rows, error: rowsError } = await db.from("race_chat_messages").select("id").eq("room_key", "main");
      if (rowsError) throw rowsError;
      const ids = (rows || []).map((row: any) => row.id);
      if (ids.length) {
        const { error: reportsError } = await db.from("race_chat_reports").delete().in("message_id", ids);
        if (reportsError) throw reportsError;
      }
      const { error: clearError } = await db.from("race_chat_messages").delete().eq("room_key", "main");
      if (clearError) throw clearError;
      const { error: systemClearError } = await db.from("race_chat_system_events").delete().neq("id", "00000000-0000-0000-0000-000000000000");
      if (systemClearError) throw systemClearError;
      return json(200, { success: true, cleared: ids.length });
    }

    if (action === "report") {
      const session = await getParticipantSession(body?.session_token);
      if (session.error) return session.error;
      const messageId = String(body?.message_id || "");
      if (!/^[0-9a-f-]{36}$/i.test(messageId)) return json(400, { error: "Poruka nije pronađena." });
      const reason = cleanText(body?.reason || "Neprimjerena poruka");
      if (reason.length < 3 || reason.length > 300) return json(400, { error: "Razlog prijave mora imati od 3 do 300 znakova." });
      const { data: target, error: targetError } = await db.from("race_chat_messages")
        .select("id,participant_id,hidden_at").eq("id", messageId).maybeSingle();
      if (targetError || !target || target.hidden_at || target.participant_id === session.participant.id) {
        return json(404, { error: "Poruka nije dostupna za prijavu." });
      }
      const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      const { count, error: countError } = await db.from("race_chat_reports")
        .select("id", { count: "exact", head: true }).eq("reporter_participant_id", session.participant.id).gte("created_at", since);
      if (countError) throw countError;
      if ((count || 0) >= 8) return json(429, { error: "Dosegnut je dnevni limit prijava." });
      const { error: reportError } = await db.from("race_chat_reports").insert({
        message_id: messageId, reporter_participant_id: session.participant.id, reason
      });
      if (reportError) {
        if (reportError.code === "23505") return json(409, { error: "Ovu poruku si već prijavio/la." });
        throw reportError;
      }
      return json(200, { success: true, message: "Prijava je proslijeđena moderatoru." });
    }

    if (action === "admin_list") {
      const admin = await getAdmin();
      if (admin.error) return admin.error;
      const [messages, reportsResult, auditResult, mutesResult] = await Promise.all([
        listMessages(null, true),
        db.from("race_chat_reports").select("id,message_id,reporter_participant_id,reason,status,created_at")
          .eq("status", "open").order("created_at", { ascending: false }).limit(100),
        db.from("race_chat_moderation_audit").select("id,actor_user_id,action,message_id,target_participant_id,report_id,details,created_at")
          .order("created_at", { ascending: false }).limit(50),
        db.from("race_chat_mutes").select("participant_id,muted_until,reason").gt("muted_until", new Date().toISOString())
          .order("muted_until", { ascending: true }).limit(100)
      ]);
      if (reportsResult.error) throw reportsResult.error;
      if (auditResult.error) throw auditResult.error;
      if (mutesResult.error) throw mutesResult.error;
      const mutedIds = (mutesResult.data || []).map(row => row.participant_id);
      const { data: mutedProfiles, error: mutedProfilesError } = mutedIds.length
        ? await db.from("participants").select("id,bib_number,participant_code").in("id", mutedIds)
        : { data: [], error: null };
      if (mutedProfilesError) throw mutedProfilesError;
      const mutedLabels = Object.fromEntries((mutedProfiles || []).map(p => [p.id, bibLabel(p.bib_number, p.participant_code)]));
      const mutes = (mutesResult.data || []).map(row => ({ ...row, participant_label: mutedLabels[row.participant_id] || "Učesnik" }));
      return json(200, { success: true, messages, reports: reportsResult.data || [], audit: auditResult.data || [], mutes });
    }

    if (action === "moderate") {
      const admin = await getAdmin();
      if (admin.error) return admin.error;
      const messageId = String(body?.message_id || "");
      const operation = String(body?.operation || "");
      if (!/^[0-9a-f-]{36}$/i.test(messageId) || !["pin", "unpin", "hide", "unhide"].includes(operation)) {
        return json(400, { error: "Radnja moderiranja nije podržana." });
      }
      const patch: Record<string, unknown> = {};
      if (operation === "pin") {
        const { data: target, error: targetError } = await db.from("race_chat_messages")
          .select("id").eq("id", messageId).is("hidden_at", null).maybeSingle();
        if (targetError) throw targetError;
        if (!target) return json(404, { error: "Poruka nije pronađena ili je skrivena." });
        const { error: clearError } = await db.from("race_chat_messages").update({ pinned_at: null, pinned_by: null })
          .eq("room_key", "main").not("pinned_at", "is", null);
        if (clearError) throw clearError;
        patch.pinned_at = new Date().toISOString();
        patch.pinned_by = admin.user.id;
      }
      if (operation === "unpin") { patch.pinned_at = null; patch.pinned_by = null; }
      if (operation === "hide") {
        patch.hidden_at = new Date().toISOString();
        patch.hidden_by = admin.user.id;
        patch.pinned_at = null;
        patch.pinned_by = null;
      }
      if (operation === "unhide") { patch.hidden_at = null; patch.hidden_by = null; }
      let update = db.from("race_chat_messages").update(patch).eq("id", messageId);
      if (operation === "pin") update = update.is("hidden_at", null);
      const { data: changed, error: updateError } = await update.select("id").maybeSingle();
      if (updateError) throw updateError;
      if (!changed) return json(404, { error: "Poruka nije pronađena ili je skrivena." });
      await recordModerationAudit(admin.user.id, operation, { messageId });
      return json(200, { success: true });
    }

    if (action === "mute") {
      const admin = await getAdmin();
      if (admin.error) return admin.error;
      const messageId = String(body?.message_id || "");
      const minutes = Number(body?.minutes);
      if (!/^[0-9a-f-]{36}$/i.test(messageId) || ![15, 60, 1440, 10080].includes(minutes)) {
        return json(400, { error: "Podaci za ograničenje nisu ispravni." });
      }
      const { data: target, error: targetError } = await db.from("race_chat_messages")
        .select("participant_id,sender_role").eq("id", messageId).maybeSingle();
      if (targetError || !target || target.sender_role !== "runner" || !target.participant_id) {
        return json(400, { error: "Ovaj autor se ne može ograničiti." });
      }
      const mutedUntil = new Date(Date.now() + minutes * 60 * 1000).toISOString();
      const { error: muteError } = await db.from("race_chat_mutes").upsert({
        participant_id: target.participant_id, muted_until: mutedUntil,
        reason: "Privremeno ograničenje nakon moderatorske procjene.", created_by: admin.user.id
      }, { onConflict: "participant_id" });
      if (muteError) throw muteError;
      await recordModerationAudit(admin.user.id, "mute", { messageId, participantId: target.participant_id, details: { minutes, muted_until: mutedUntil } });
      return json(200, { success: true, muted_until: mutedUntil });
    }

    if (action === "unmute") {
      const admin = await getAdmin();
      if (admin.error) return admin.error;
      const participantId = String(body?.participant_id || "");
      if (!/^[0-9a-f-]{36}$/i.test(participantId)) return json(400, { error: "Učesnik nije pronađen." });
      const { error: deleteError } = await db.from("race_chat_mutes").delete().eq("participant_id", participantId);
      if (deleteError) throw deleteError;
      await recordModerationAudit(admin.user.id, "unmute", { participantId });
      return json(200, { success: true });
    }

    if (action === "resolve_report") {
      const admin = await getAdmin();
      if (admin.error) return admin.error;
      const reportId = String(body?.report_id || "");
      const status = String(body?.status || "resolved");
      if (!/^[0-9a-f-]{36}$/i.test(reportId) || !["resolved", "dismissed"].includes(status)) {
        return json(400, { error: "Prijava nije pronađena." });
      }
      const { data: resolvedReport, error: resolveError } = await db.from("race_chat_reports").update({
        status, resolved_at: new Date().toISOString(), resolved_by: admin.user.id
      }).eq("id", reportId).eq("status", "open").select("id,message_id").maybeSingle();
      if (resolveError) throw resolveError;
      if (resolvedReport) await recordModerationAudit(admin.user.id, status === "resolved" ? "report_resolved" : "report_dismissed", { reportId, messageId: resolvedReport.message_id });
      return json(200, { success: true });
    }

    return json(400, { error: "Nepoznata radnja." });
  } catch (error) {
    const errorRecord = (error && typeof error === "object" ? error : {}) as Record<string, unknown>;
    const errorMessage = typeof errorRecord.message === "string"
      ? errorRecord.message
      : error instanceof Error ? error.message : String(error);
    console.error("Race chat request failed:", JSON.stringify({
      action,
      code: typeof errorRecord.code === "string" ? errorRecord.code : undefined,
      message: errorMessage
    }));
    return json(500, { error: "Došlo je do privremene greške u chatu. Pokušaj ponovo." });
  }
});
