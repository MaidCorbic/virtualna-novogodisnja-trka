import { createClient } from "npm:@supabase/supabase-js@2";

const json = (status: number, payload: Record<string, unknown>) =>
  new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
  });

function addUtcMonths(value: Date, months: number): Date {
  const result = new Date(value);
  const day = result.getUTCDate();
  result.setUTCDate(1);
  result.setUTCMonth(result.getUTCMonth() + months);
  const lastDay = new Date(Date.UTC(result.getUTCFullYear(), result.getUTCMonth() + 1, 0)).getUTCDate();
  result.setUTCDate(Math.min(day, lastDay));
  return result;
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json(405, { error: "Method not allowed." });
  const secret = Deno.env.get("CRON_SECRET");
  const authorization = req.headers.get("authorization") || "";
  if (!secret || authorization !== `Bearer ${secret}`) {
    return json(401, { error: "Unauthorized." });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const eventEndRaw = Deno.env.get("EVENT_END_AT");
  const resultsPublishedRaw = Deno.env.get("RESULTS_PUBLISHED_AT");
  if (!supabaseUrl || !serviceKey || !eventEndRaw) {
    return json(503, { error: "Retention configuration is incomplete: set SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and EVENT_END_AT." });
  }

  const eventEnd = new Date(eventEndRaw);
  if (!Number.isFinite(eventEnd.getTime())) {
    return json(500, { error: "EVENT_END_AT is invalid." });
  }

  const now = new Date();
  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false }
  });

  // Remove expired one-time chat sessions and old hashed-IP login throttles.
  const staleSessionCutoff = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();
  const staleAuthCutoff = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000).toISOString();
  const [chatSessionCleanup, guestSessionCleanup, chatAuthCleanup] = await Promise.all([
    admin.from("race_chat_sessions").delete().lt("expires_at", staleSessionCutoff),
    admin.from("race_chat_guest_sessions").delete().lt("expires_at", staleSessionCutoff),
    admin.from("race_chat_auth_attempts").delete().lt("window_started_at", staleAuthCutoff)
  ]);
  if (chatSessionCleanup.error || guestSessionCleanup.error || chatAuthCleanup.error) {
    console.error("Chat session retention cleanup failed:", chatSessionCleanup.error?.message || guestSessionCleanup.error?.message || chatAuthCleanup.error?.message);
    return json(500, { error: "Expired chat session metadata could not be cleaned up." });
  }
  const contactCutoff = addUtcMonths(now, -12);
  let contactMessagesDeleted = 0;
  while (true) {
    const { data: rows, error } = await admin.from("contact_messages")
      .select("id, attachment_object_path")
      .lt("updated_at", contactCutoff.toISOString())
      .order("updated_at", { ascending: true })
      .limit(500);
    if (error) {
      console.error("Contact retention query failed:", error.message);
      return json(500, { error: "Could not load expired contact messages." });
    }
    if (!rows?.length) break;

    const paths = rows.map((row) => row.attachment_object_path).filter((path): path is string => Boolean(path));
    if (paths.length) {
      const { error: storageError } = await admin.storage.from("activity-proofs").remove(paths);
      if (storageError) {
        console.error("Contact attachment retention deletion failed:", storageError.message);
        return json(500, { error: "Expired contact attachments could not be deleted; their database rows were retained." });
      }
    }

    const ids = rows.map((row) => row.id);
    const { error: deleteError } = await admin.from("contact_messages").delete().in("id", ids);
    if (deleteError) {
      console.error("Contact retention record deletion failed:", deleteError.message);
      return json(500, { error: "Contact attachments were deleted but expired contact records remain." });
    }
    contactMessagesDeleted += rows.length;
  }

  if (!resultsPublishedRaw) {
    if (now < eventEnd) {
      return json(200, {
        success: true,
        waiting_for_results_publication: true,
        contact_messages_deleted: contactMessagesDeleted,
        evidence_deleted: 0,
        participants_deleted: 0,
        event_end_at: eventEnd.toISOString(),
        message: "No event evidence will be deleted until the organiser records the actual final-results publication time."
      });
    }
    return json(503, {
      error: "Set RESULTS_PUBLISHED_AT to the actual final-results publication timestamp before event evidence cleanup can proceed.",
      contact_messages_deleted: contactMessagesDeleted
    });
  }

  const resultsPublished = new Date(resultsPublishedRaw);
  if (!Number.isFinite(resultsPublished.getTime()) || resultsPublished < eventEnd) {
    return json(500, { error: "RESULTS_PUBLISHED_AT is invalid or earlier than EVENT_END_AT." });
  }

  const evidenceCutoff = new Date(resultsPublished.getTime() + 90 * 24 * 60 * 60 * 1000);
  const participantCutoff = addUtcMonths(eventEnd, 12);
  let chatMessagesDeleted = 0;
  let directMessagesDeleted = 0;
  let voiceFilesDeleted = 0;
  if (now < evidenceCutoff) {
    return json(200, {
      success: true,
      contact_messages_deleted: contactMessagesDeleted,
      evidence_deleted: 0,
      chat_messages_deleted: chatMessagesDeleted,
      direct_messages_deleted: directMessagesDeleted,
      voice_files_deleted: voiceFilesDeleted,
      participants_deleted: 0,
      next_evidence_cleanup_at: evidenceCutoff.toISOString(),
      next_participant_cleanup_at: participantCutoff.toISOString()
    });
  }

  let evidenceDeleted = 0;
  while (true) {
    const { data: rows, error } = await admin.from("activity_submissions")
      .select("id, proof_object_path, photo_object_path")
      .lt("created_at", evidenceCutoff.toISOString())
      .order("created_at", { ascending: true })
      .limit(500);
    if (error) {
      console.error("Retention query failed:", error.message);
      return json(500, { error: "Could not load expired evidence." });
    }
    if (!rows?.length) break;

    const paths = rows.flatMap((row) =>
      [row.proof_object_path, row.photo_object_path].filter((path): path is string => Boolean(path))
    );
    if (paths.length) {
      const { error: storageError } = await admin.storage.from("activity-proofs").remove(paths);
      if (storageError) {
        console.error("Retention Storage deletion failed:", storageError.message);
        return json(500, { error: "Expired evidence could not be deleted; database rows were retained." });
      }
    }

    const ids = rows.map((row) => row.id);
    const { error: deleteError } = await admin.from("activity_submissions").delete().in("id", ids);
    if (deleteError) {
      console.error("Retention record deletion failed:", deleteError.message);
      return json(500, { error: "Evidence files were deleted but expired activity records remain." });
    }
    evidenceDeleted += rows.length;
  }

  // Chat text and its linked reports are removed 90 days after actual result publication.
  while (true) {
    const { data: chatRows, error: chatQueryError } = await admin.from("race_chat_messages")
      .select("id,attachment_url,attachment_type")
      .lt("created_at", evidenceCutoff.toISOString())
      .order("created_at", { ascending: true })
      .limit(500);
    if (chatQueryError) {
      console.error("Chat message retention query failed:", chatQueryError.message);
      return json(500, { error: "Could not load expired chat messages." });
    }
    if (!chatRows?.length) break;
    const chatIds = chatRows.map((row) => row.id);
    const attachmentPaths = chatRows.filter(row => row.attachment_type !== "voice").map((row) => {
      const url = String(row.attachment_url || "");
      const marker = "/storage/v1/object/public/race-chat-attachments/";
      const markerIndex = url.indexOf(marker);
      return markerIndex >= 0 ? decodeURIComponent(url.slice(markerIndex + marker.length).split("?")[0]) : "";
    }).filter(Boolean);
    const sharedVoicePaths = chatRows.filter(row => row.attachment_type === "voice").map(row => String(row.attachment_url || "")).filter(Boolean);
    if (attachmentPaths.length) {
      const { error: attachmentDeleteError } = await admin.storage.from("race-chat-attachments").remove(attachmentPaths);
      if (attachmentDeleteError) {
        console.error("Chat attachment retention deletion failed:", attachmentDeleteError.message);
        return json(500, { error: "Expired chat attachments could not be deleted; chat records were retained." });
      }
    }
    if (sharedVoicePaths.length) {
      const { error: voiceDeleteError } = await admin.storage.from("race-chat-voice").remove(sharedVoicePaths);
      if (voiceDeleteError) {
        console.error("Shared voice retention deletion failed:", voiceDeleteError.message);
        return json(500, { error: "Expired shared voice recordings could not be deleted; chat records were retained." });
      }
      voiceFilesDeleted += sharedVoicePaths.length;
    }
    const { error: chatDeleteError } = await admin.from("race_chat_messages").delete().in("id", chatIds);
    if (chatDeleteError) {
      console.error("Chat message retention deletion failed:", chatDeleteError.message);
      return json(500, { error: "Expired chat messages could not be deleted." });
    }
    chatMessagesDeleted += chatRows.length;
  }

  const { error: systemEventRetentionError } = await admin.from("race_chat_system_events")
    .delete().lt("created_at", evidenceCutoff.toISOString());
  if (systemEventRetentionError) {
    console.error("Chat system-event retention cleanup failed:", systemEventRetentionError.message);
    return json(500, { error: "Expired chat system events could not be deleted." });
  }

  // Private direct messages and voice recordings follow the same 90-day post-publication retention.
  while (true) {
    const { data: directRows, error: directQueryError } = await admin.from("race_chat_direct_messages")
      .select("id,attachment_path")
      .lt("created_at", evidenceCutoff.toISOString())
      .order("created_at", { ascending: true })
      .limit(500);
    if (directQueryError) {
      console.error("Direct-message retention query failed:", directQueryError.message);
      return json(500, { error: "Could not load expired private messages." });
    }
    if (!directRows?.length) break;
    const voicePaths = directRows.map(row => row.attachment_path).filter((path): path is string => Boolean(path));
    if (voicePaths.length) {
      const { error: voiceDeleteError } = await admin.storage.from("race-chat-voice").remove(voicePaths);
      if (voiceDeleteError) {
        console.error("Voice retention Storage deletion failed:", voiceDeleteError.message);
        return json(500, { error: "Expired voice recordings could not be deleted; private message rows were retained." });
      }
      voiceFilesDeleted += voicePaths.length;
    }
    const ids = directRows.map(row => row.id);
    const { error: directDeleteError } = await admin.from("race_chat_direct_messages").delete().in("id", ids);
    if (directDeleteError) {
      console.error("Direct-message retention deletion failed:", directDeleteError.message);
      return json(500, { error: "Voice files were deleted but expired private message records remain." });
    }
    directMessagesDeleted += directRows.length;
  }

  const [conversationCleanup, presenceCleanup, pushCleanup] = await Promise.all([
    admin.from("race_chat_conversations").delete().lt("last_message_at", evidenceCutoff.toISOString()),
    admin.from("race_chat_presence").delete().lt("last_seen_at", evidenceCutoff.toISOString()),
    admin.from("race_chat_push_subscriptions").delete().lt("created_at", evidenceCutoff.toISOString())
  ]);
  if (conversationCleanup.error || presenceCleanup.error || pushCleanup.error) {
    console.error("Chat community retention cleanup failed:", conversationCleanup.error?.message || presenceCleanup.error?.message || pushCleanup.error?.message);
    return json(500, { error: "Expired chat community metadata could not be cleaned up." });
  }

  let participantsDeleted = 0;
  if (now >= participantCutoff && now >= evidenceCutoff) {
    while (true) {
      const { data: rows, error } = await admin.from("participants")
        .select("id")
        .lt("created_at", participantCutoff.toISOString())
        .order("created_at", { ascending: true })
        .limit(500);
      if (error) {
        console.error("Participant retention query failed:", error.message);
        return json(500, { error: "Could not load expired participant records." });
      }
      if (!rows?.length) break;
      const ids = rows.map((row) => row.id);
      const { error: deleteError } = await admin.from("participants").delete().in("id", ids);
      if (deleteError) {
        console.error("Participant retention deletion failed:", deleteError.message);
        return json(500, { error: "Expired participant records could not be deleted." });
      }
      participantsDeleted += rows.length;
    }
  }

  return json(200, {
    success: true,
    contact_messages_deleted: contactMessagesDeleted,
    evidence_deleted: evidenceDeleted,
    chat_messages_deleted: chatMessagesDeleted,
    direct_messages_deleted: directMessagesDeleted,
    voice_files_deleted: voiceFilesDeleted,
    participants_deleted: participantsDeleted,
    evidence_cutoff: evidenceCutoff.toISOString(),
    participant_cutoff: participantCutoff.toISOString()
  });
});
