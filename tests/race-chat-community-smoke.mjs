import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const [widget, adminChat, status, community, edge, migration, directReactionsMigration, serviceRoleMigration, guestMigration, guestFeaturesMigration, chatIdentityMigration, realtimeFailSafeMigration, retention, html, css, messengerCss] = await Promise.all([
  readFile(new URL("../race-chat-widget.js", import.meta.url), "utf8"),
  readFile(new URL("../race-chat-admin.js", import.meta.url), "utf8"),
  readFile(new URL("../participant-status.js", import.meta.url), "utf8"),
  readFile(new URL("../race-chat-community.js", import.meta.url), "utf8"),
  readFile(new URL("../supabase/functions/race-chat/index.ts", import.meta.url), "utf8"),
  readFile(new URL("../supabase/migrations/20261215220000_race_chat_community_features.sql", import.meta.url), "utf8"),
  readFile(new URL("../supabase/migrations/20261216115000_race_chat_direct_reactions.sql", import.meta.url), "utf8"),
  readFile(new URL("../supabase/migrations/20261216122105_restore_race_chat_service_role_grants.sql", import.meta.url), "utf8"),
  readFile(new URL("../supabase/migrations/20261216140000_race_chat_anonymous_guests.sql", import.meta.url), "utf8"),
  readFile(new URL("../supabase/migrations/20261216160000_race_chat_guest_features.sql", import.meta.url), "utf8"),
  readFile(new URL("../supabase/migrations/20261216200138_race_chat_identity_system_events_realtime.sql", import.meta.url), "utf8"),
  readFile(new URL("../supabase/migrations/20261216200622_race_chat_realtime_broadcast_fail_safe.sql", import.meta.url), "utf8"),
  readFile(new URL("../supabase/functions/cleanup-retention/index.ts", import.meta.url), "utf8"),
  readFile(new URL("../index.html", import.meta.url), "utf8"),
  readFile(new URL("../race-chat-community.css", import.meta.url), "utf8"),
  Promise.all([readFile(new URL("../race-chat-messenger.css", import.meta.url), "utf8"), readFile(new URL("../race-chat-polish.css", import.meta.url), "utf8")]).then(styles => styles.join("\n"))
]);
const enhancementMigration = await readFile(new URL("../supabase/migrations/20261217190000_race_chat_messenger_enhancements.sql", import.meta.url), "utf8");

for (const action of ["search", "message_context", "presence", "dm_start", "dm_list", "dm_messages", "dm_send", "dm_react", "voice_upload"]) {
  assert.ok(edge.includes(`action === "${action}"`), `Missing Edge Function action: ${action}`);
}
for (const table of ["race_chat_conversations", "race_chat_direct_messages", "race_chat_direct_reads", "race_chat_presence"]) {
  assert.ok(migration.includes(`public.${table}`), `Missing migration table: ${table}`);
}
assert.ok(edge.includes("createSignedUrls"), "Voice notes must use expiring signed URLs");
assert.ok(directReactionsMigration.includes("public.race_chat_direct_reactions"), "Private-message reactions table must be created");
assert.ok(directReactionsMigration.includes("enable row level security"), "Private-message reactions must have RLS enabled");
assert.ok(directReactionsMigration.includes("revoke all on table public.race_chat_direct_reactions from anon, authenticated"), "Direct reactions must not be accessible from browser roles");
assert.ok(directReactionsMigration.includes("grant all on table public.race_chat_direct_reactions to service_role"), "Direct reactions must be writable only through the service role");
assert.ok(directReactionsMigration.includes("unique (message_id, participant_id, reaction)"), "A participant can add each reaction at most once per message");
for (const table of ["race_chat_reactions", "race_chat_typing"]) {
  assert.ok(serviceRoleMigration.includes(`alter table public.${table} enable row level security`), `${table} must retain RLS`);
  assert.ok(serviceRoleMigration.includes(`revoke all on table public.${table} from anon, authenticated`), `${table} must remain inaccessible to browser roles`);
  assert.ok(serviceRoleMigration.includes(`grant all on table public.${table} to service_role`), `${table} must grant server-side Edge Function access`);
}
assert.ok(widget.includes("await response.json()"), "The chat client must read localized Edge Function error payloads");
assert.ok(edge.includes("action,") && edge.includes("errorRecord.code") && edge.includes("errorMessage"), "Edge Function errors must log action and safe database error details");
const dmReactionAction = edge.slice(edge.indexOf('if (action === "dm_react")'), edge.indexOf('if (action === "dm_send")'));
assert.ok(dmReactionAction.includes("conversation.participant_low") && dmReactionAction.includes("conversation.participant_high"), "Private reaction writes must require membership in the conversation");
assert.ok(dmReactionAction.includes('.eq("id", messageId).eq("conversation_id", conversationId)'), "Private reactions must target a message inside the selected conversation");
assert.ok(dmReactionAction.includes("allowedReactions.includes(reaction)"), "Private reactions must enforce the supported emoji allowlist");
assert.ok(edge.includes("aggregate.count++"), "Private-message reaction counts must be aggregated");
assert.ok(edge.includes("aggregate.mine ||= row.participant_id === session.participant.id"), "The current participant's reaction state must be returned");
assert.ok(edge.includes('db.from("race_chat_direct_reactions")'), "The Edge Function must persist private-message reactions");
assert.ok(community.includes('action: "dm_react"'), "The private-message reaction UI must call the authenticated reaction action");
assert.ok(community.includes("requestSequence !== dmMessageRequestSequence"), "Stale private-message refreshes must not overwrite newer thread state");
assert.ok(community.includes("race-chat-dm-reaction-picker"), "Private messages must expose a reaction picker");
assert.ok(messengerCss.includes(".race-chat-dm-reaction-picker"), "Private-message reactions must have dedicated responsive styles");
assert.ok(!edge.includes("sendPushToParticipants") && !edge.includes("race_chat_push_subscriptions") && !edge.includes("VAPID_"), "Push delivery code must be removed from the Edge Function");
assert.ok(widget.includes("race-chat-session-ready"), "Widget must expose session lifecycle event");
assert.ok(community.includes("MediaRecorder"), "Voice recording UI must use MediaRecorder");
assert.ok(widget.includes("race-messenger-voice-button"), "The shared room must expose a voice recording control");
assert.ok(widget.includes("guest_profile_update") && widget.includes("Ime gosta:"), "Guests must be able to rename their persistent chat profile");
assert.ok(!widget.includes("window.prompt("), "Guest profile editing must not use a blocking native prompt on mobile");
assert.ok(widget.includes("profileEditor") && widget.includes("saveGuestProfileName"), "Guest nickname changes must use an explicit inline editor and save action");
assert.ok(widget.includes("photoButton.disabled = true") && /finally\s*\{[\s\S]*?photoButton\.disabled = false;[\s\S]*?\}/.test(widget), "Avatar upload must disable and re-enable its own control without blocking nickname editing");
assert.ok(edge.includes("currentExpiry <= Date.now() + 7 * 24 * 60 * 60 * 1000"), "Guest sessions must renew on use before expiry rather than rejecting a remembered identity solely by its old expiry");

assert.ok(widget.includes("photoButton.addEventListener") && widget.includes("race-messenger-profile-photo"), "Guests must have a separate profile photo control");
assert.ok(edge.includes("race_chat_guest_typing") && edge.includes("typing_names"), "Guest typing indicators must be persisted and return sender names");
assert.ok(edge.includes("guest_profile_update") && edge.includes("expires_in: 2592000"), "Guest identity and sessions must persist for 30 days");

assert.ok(widget.includes("messageAvatar") && widget.includes("item.avatar_url"), "Every shared-room message must show a profile photo or initials fallback");
assert.ok(widget.includes('recordingTime.textContent = formatVoiceTime(elapsed) + " / 00:45"'), "Voice recording must show elapsed time against its 45-second limit");
assert.ok(widget.includes('"Trajanje " + formatVoiceTime'), "Voice preview must show its duration before sending");
assert.ok(widget.includes('action: "voice_upload"'), "The shared room must upload voice notes through the Edge Function");
assert.ok(widget.includes('attachment_type === "voice"'), "Shared voice messages must render with an audio player");
assert.ok(widget.includes("voiceBlob.size > 5 * 1024 * 1024"), "Shared voice notes must enforce the 5 MB client limit");
assert.ok(widget.includes("elapsed >= 45"), "Shared voice notes must stop after 45 seconds");
assert.ok(edge.includes('attachment_type === "voice"') && edge.includes('createSignedUrls'), "Shared voice recordings must be served through expiring signed URLs");
assert.ok(edge.includes('voicePathPrefix = "guest/" + guest.id + "/"'), "Guest voice uploads must be isolated to their guest session");
assert.ok(edge.includes('public_name_consent'), "Runner names must respect public-name consent");
assert.ok(retention.includes("sharedVoicePaths") && retention.includes('from("race-chat-voice").remove(sharedVoicePaths)'), "Shared voice files must be removed by chat retention");
assert.ok(!community.includes("PushManager") && !community.includes("Notification.requestPermission") && !community.includes("race-chat-sw.js"), "The Messenger must not register a push service worker or request notification permissions");
assert.ok(community.includes('" učesnik online"') && community.includes('" učesnika online"'), "The shared chat must clearly show the live online participant count");
assert.ok(widget.includes("unreadBadge.textContent"), "Unread message counts must remain visible on the chat launcher");
assert.ok(widget.includes("is-new-message") && widget.includes('playUiSound("activity")'), "New incoming messages must have an in-chat visual marker and sound cue");
assert.ok(community.includes("race-chat-session-ended"), "Community UI must clean up on logout");
assert.ok(html.includes("race-chat-community.js"), "Community module must load on web and mobile");
assert.ok(html.includes("race-chat-messenger.css"), "Messenger workspace CSS must be linked");
assert.ok(community.includes("race-chat-dm-layout"), "Private chat must use the Messenger conversation workspace");
assert.ok(community.includes("race-chat-tab"), "Shared chat and private messages must be separated into tabs");
assert.ok(community.includes('nav.setAttribute("role", "tablist")') && community.includes('groupTab.setAttribute("role", "tab")') && community.includes('dmTab.setAttribute("role", "tab")'), "Chat navigation must expose accessible tab semantics");
assert.ok(community.includes('groupTab.setAttribute("aria-controls", "race-chat-group-panel")') && community.includes('dmPanel.setAttribute("aria-labelledby", dmTab.id)'), "Chat tabs and panels must be programmatically associated");
assert.ok(community.includes('event.key === "ArrowRight"') && community.includes('event.key === "Home"') && community.includes('event.key === "End"'), "Chat tabs must support arrow and Home/End keyboard navigation");
assert.ok(community.includes('groupTab.tabIndex = inGroup ? 0 : -1') && community.includes('dmTab.tabIndex = inGroup ? -1 : 0'), "Only the selected chat tab must be in the tab sequence");
assert.ok(community.includes("setInterval(refreshPrivate, 8000)"), "Active private conversations must refresh automatically");
assert.ok(messengerCss.includes("@media(max-width:640px)"), "Messenger mobile layout must be present");
assert.ok(messengerCss.includes(".race-chat-dm-panel.has-open-conversation"), "Mobile private threads must switch between list and thread");
assert.ok(edge.includes("profile.public_name_consent === true") && edge.includes("safeName || bibLabel"), "Runner full names must only be exposed with public-name consent; otherwise use the privacy-safe participant label.");
assert.ok(edge.includes("eq(\"bib_number\", Number(targetCode))"), "Private chat creation must accept numeric BIB numbers too");
assert.ok(css.includes("@media(max-width:640px)"), "Legacy responsive chat styles must remain available");

assert.ok(widget.includes('action:"delete"') && widget.includes("race-messenger-delete-message"), "Users must be able to delete their own shared-room messages");
assert.ok(edge.includes('if (action === "delete")') && edge.includes("ownsMessage"), "The Edge Function must verify message ownership before deletion");
assert.ok(widget.includes("race-messenger-settings-panel") && widget.includes("darkMode") && widget.includes("bgColors"), "The shared chat must provide appearance settings with dark mode and custom gradients");
assert.ok(widget.includes("race-messenger-settings-intro") && widget.includes("aria-controls"), "Chat settings must have a clearly labeled, accessible single-toggle panel");
assert.ok(messengerCss.includes("max-height:34dvh") && messengerCss.includes("grid-template-columns:repeat(2,minmax(0,1fr))"), "Chat settings must use a compact, scrollable two-column mobile layout");
assert.ok(widget.includes("reduceMotion") && widget.includes("largeText"), "The chat settings must include accessibility controls");
assert.ok(widget.includes("file.name") && widget.includes("attachment_name"), "Original attachment filenames must persist across devices");
assert.ok(edge.includes("attachment_name: validAttachment ? attachmentName || null : null") && edge.includes("attachment_name: row.attachment_name"), "Validated original attachment filenames must be stored and returned by the Edge Function");
assert.ok(widget.includes("file.size > 30 * 1024 * 1024") && widget.includes('action:"avatar_upload"'), "Guest profile images up to 30 MB must be accepted and optimized before upload");
assert.ok(edge.includes('guest/" + guest.id') && edge.includes('update({ avatar_url: avatarUrl })'), "Guest avatars must be stored against the validated guest session");
assert.ok(widget.includes("setTimeout(() => { longPressed = true") || widget.includes("520"), "Long-press reaction picker must be available on touch devices");
assert.ok(widget.includes("race-messenger-attachment-pending"), "Uploaded attachments must show a pre-send preview");
assert.ok(widget.includes("clearPendingAttachment"), "Users must be able to remove a pending attachment");
assert.ok(widget.includes("openAttachmentPreview(item.attachment_url)"), "Sent chat images must open an in-chat lightbox preview");
assert.ok(widget.includes('event.key === "Escape"'), "The attachment lightbox must close with Escape");
assert.ok(messengerCss.includes(".race-messenger-lightbox"), "The attachment lightbox must have responsive visual styling");

assert.ok(!widget.includes("Piši pristojno i ne dijeli lične podatke."), "The composer footer privacy reminder must be removed");
assert.ok(!widget.includes("Povezano · poruke se osvježavaju automatski."), "The connected auto-refresh status must not be shown");
assert.ok(widget.includes('status.hidden = !message'), "Empty status messages must be hidden");
assert.ok(widget.includes('playUiSound("typing")'), "Typing should play a keyboard-style sound");
assert.ok(widget.includes('playUiSound("send")'), "Successful message sends should play a sound");
assert.ok(widget.includes('playUiSound("activity")'), "Incoming activity sounds must have their own setting");
assert.ok(widget.includes('preferences.muted') && widget.includes('preferences.sound') && widget.includes('preferences.activity'), "All sound controls must gate their corresponding audio");
assert.ok(messengerCss.includes(".race-messenger-logout{") && messengerCss.includes("min-height:48px"), "Logout must have larger desktop and mobile touch targets");
assert.ok(messengerCss.includes(".race-messenger-setting{min-height:42px"), "Settings controls must have larger mobile touch targets");
assert.ok(/pendingThumb\.src\s*=\s*pendingPreviewObjectUrl/.test(widget) && widget.includes("attachmentPreview.hidden=false"), "A local attachment thumbnail must appear before upload completes");
assert.ok(widget.includes("URL.createObjectURL(file)"), "Attachment previews must work immediately on web and mobile");
assert.ok(/pendingMetaLabel\.textContent\s*=\s*isVideo\s*\?\s*"Provjeravamo video…"\s*:\s*"Pripremamo fotografiju…"/.test(widget), "The pending preview must communicate its upload state");
assert.ok(widget.includes("if (!bitmap)"), "Image processing must fall back when createImageBitmap is unavailable");
assert.ok(widget.includes("v: .065"), "Typing key sounds must be clearly audible without being excessively loud");
assert.ok(widget.includes("playTypingKeySound"), "Typing sounds must support keyboard and beforeinput events");
assert.ok(!widget.includes('if (!active || guestMode || event.ctrlKey'), "Guest users must also get local typing-key sounds");
assert.ok(!widget.includes('if (item.reactions?.length && !guestMode)'), "Guest users must see shared-room reactions");
assert.ok(widget.includes('if (item.reactions?.length)'), "Shared-room reactions must render for both access modes");
assert.ok(widget.includes('attachButton.hidden = false'), "Guest users must have access to shared-room image attachments");
assert.ok(edge.includes('guestAttachmentPrefix'), "Guest photo attachments must be scoped to the active guest session");
assert.ok(edge.includes('guest_session_id: guestSessionId'), "Guest reactions must be stored against the guest session identity");
assert.ok(edge.includes('guestSessionId === reaction.guest_session_id'), "Guest reaction state must be returned to its originating guest");
assert.ok(guestFeaturesMigration.includes('race_chat_reactions_guest_unique'), "Guest reactions must have a unique per-message index");
assert.ok(guestFeaturesMigration.includes('guest_session_id'), "Guest reactions must remain isolated from participant identities");
assert.ok(retention.includes('admin.from("race_chat_guest_sessions").delete()'), "Expired guest sessions must follow the chat retention policy");
assert.ok(retention.includes('admin.storage.from("race-chat-attachments").remove(attachmentPaths)'), "Shared-chat image attachments must be deleted with expired chat messages");



assert.ok(!widget.includes("Tvoja e-mail adresa"), "The chat widget must not ask for an email address");
assert.ok(widget.includes("vnt27-participant-session"), "The chat widget must reuse an existing participant tab session");
assert.ok(!widget.includes("race-messenger-participant-login"), "Chat must not expose a separate participant-zone sign-in button");
assert.ok(widget.includes('localStorage.getItem(rememberedChatSessionKey)'), "Chat must automatically load its remembered chat-only identity");
assert.ok(widget.includes('resume_session_token:remembered.token'), "Chat must resume a remembered server-validated participant session");
assert.ok(widget.includes('localStorage.setItem(rememberedChatSessionKey'), "A verified participant chat session must be remembered on this device");
assert.ok(edge.includes("resume_session_token"), "The Edge Function must resolve a remembered chat session to its participant in the database");
assert.ok(edge.includes("30 * 24 * 60 * 60 * 1000"), "Participant chat sessions must remain valid for 30 days");
assert.ok(edge.includes("result.sessionToken ? 2592000 : 14400"), "Only code/token participant sessions receive the extended lifetime");

assert.ok(widget.includes("race-participant-authenticated"), "The participant login flow must hand its verified session to chat");
assert.ok(widget.includes("let revokePromise = null"), "Chat session revocation must be serialized to avoid overlapping reopen cycles");
assert.ok(widget.includes("if (revokePromise) return revokePromise"), "Concurrent logout and session-end events must share one revoke operation");
assert.ok(widget.includes("if (revokePromise) await revokePromise"), "A new chat session must wait for the previous session to finish revoking");
const participantAuthHandler = widget.slice(widget.indexOf('window.addEventListener("race-participant-authenticated"'), widget.indexOf('document.addEventListener("race-participant-session-ended"'));
assert.ok(participantAuthHandler.includes("!panel.hidden"), "Participant verification must not silently open chat when the panel is closed");
const authStateHandler = widget.slice(widget.indexOf("raceSupabase.auth.onAuthStateChange"), widget.indexOf("authSubscription ="));
assert.ok(!authStateHandler.includes('event === "SIGNED_IN"'), "Supabase sign-in must not independently create a second chat session");
assert.ok(widget.includes('action:"session", participant_code:credentials.code, access_token:credentials.token'), "Chat session creation must use verified participant credentials");
assert.ok(status.includes('new CustomEvent("race-participant-authenticated"'), "Approved participant status must publish the verified session to chat");
assert.ok(edge.includes("hasParticipantCredentials ? await participantSession() : await authenticatedParticipant()"), "The Edge Function must validate participant credentials before creating a chat session");
assert.ok(guestMigration.includes("public.race_chat_guest_sessions"), "Anonymous chat must use isolated guest sessions");
assert.ok(guestMigration.includes("guest_session_id"), "Guest messages must be separated from participant identities");
assert.ok(edge.includes('if (body?.resume_guest_session_token)'), "The Edge Function must resume an existing anonymous guest session without creating another one");
const guestResumeHandler = edge.slice(edge.indexOf("if (body?.resume_guest_session_token)"), edge.indexOf("if (body?.guest === true)"));
assert.ok(guestResumeHandler.includes('keyedHash(serviceKey, "race-chat-guest-session:" + token)') && guestResumeHandler.includes('.eq("token_hash", tokenHash).maybeSingle()') && guestResumeHandler.includes("resumed.revoked_at"), "Guest session resumption must hash and validate the stored token server-side, rejecting revoked sessions");
assert.ok(widget.includes("vnt27-chat-guest-session"), "The browser must persist a guest chat session for reuse across page reloads");
assert.ok(widget.includes("resume_guest_session_token:rememberedGuest.token"), "The widget must reuse a valid guest session instead of opening a new one");
assert.ok(widget.includes("localStorage.setItem(rememberedGuestSessionKey"), "A successful guest session must be remembered until its server expiry");
assert.ok(edge.includes('if (body?.guest === true)'), "The Edge Function must create explicit anonymous guest sessions");
assert.ok(edge.includes("race-chat-guest-session:"), "Guest session tokens must be hashed server-side");
assert.ok(edge.includes("guest_mode: true"), "Guest sessions must be marked as anonymous in the response");
assert.ok(edge.includes('sender_role: "guest"'), "Guest messages must use a distinct guest sender role");
assert.ok(widget.includes('{ action:"session", guest:true }'), "Visitors without participant credentials must enter as guests");
assert.ok(widget.includes("guestMode = result.guest_mode === true"), "The widget must activate the guest-only interface");
assert.ok(!html.includes("race-chat-widget.js?v=20261216-07"), "The anonymous chat widget must bypass the previous cached asset");
assert.ok(html.includes("posjetioci prije ulaska biraju ime ili nadimak"), "Privacy copy must disclose the guest-selected display name");
assert.ok(chatIdentityMigration.includes("public.race_chat_system_events") && chatIdentityMigration.includes("event_key text not null unique"), "Join notices must be stored as idempotent system events");
assert.ok(chatIdentityMigration.includes("realtime.send") && chatIdentityMigration.includes("race-chat:main"), "Chat changes must broadcast through the shared Realtime topic");
assert.ok(realtimeFailSafeMigration.includes("exception when others then") && realtimeFailSafeMigration.includes("broadcast skipped"), "Realtime broadcast failures must not block durable chat writes");
assert.ok(chatIdentityMigration.includes("to anon, authenticated") && chatIdentityMigration.includes("extension = 'broadcast'"), "Public chat Realtime access must be read-only and topic-scoped");
assert.ok(chatIdentityMigration.includes("public.race_chat_guest_typing"), "Guest typing state must have its own protected table");
assert.ok(edge.includes("recordJoinEvent") && edge.includes("guest:"), "New guest sessions must create one idempotent join event");
assert.ok(edge.includes("Unesi ime od 2 do 32 znaka"), "The Edge Function must require a validated guest display name");
assert.ok(widget.includes("showGuestNameGate") && widget.includes("guestNameInput"), "New guests must choose a display name before entering chat");
assert.ok(widget.includes('nickname:String(result.sender_label || selectedGuestName)'), "Guest display names must persist with the remembered session");
assert.ok(widget.includes('raceSupabase.channel("race-chat:main"') && widget.includes('event: "chat_changed"'), "The shared chat must subscribe to realtime updates");
assert.ok(widget.includes("race-messenger-typing-dots") && widget.includes("typingCount - visibleTypingNames.length"), "Typing feedback must animate and support multiple simultaneous writers");
assert.ok(widget.includes('"🎉"') && edge.includes('"🎉"'), "Shared reactions must support the expanded emoji set");
assert.ok(messengerCss.includes(".race-messenger-system-event-pill") && messengerCss.includes("@keyframes race-chat-typing-dot"), "System join notices and animated typing need dedicated responsive styles");
assert.ok(adminChat.includes("if (item.is_system)") && adminChat.includes("SISTEMSKA OBAVIJEST"), "The admin timeline must render join notices without moderation controls");
assert.ok(retention.includes('from("race_chat_system_events")') && retention.includes("systemEventRetentionError"), "Join notices must follow the 90-day chat retention policy");



assert.ok(widget.includes("window.raceParticipantChatSession"), "Verified participant credentials must be available in-memory if the event fires before chat initializes");
assert.ok(status.includes("window.raceParticipantChatSession = { code: resolvedCode, token }"), "Participant login must expose an ephemeral same-tab chat session");
assert.ok(!html.includes("sigurnosnim linkom poslanim na e-mail adresu korištenu pri registraciji"), "Privacy copy must describe participant-session chat access accurately");


const chatProfileMigration = await readFile(new URL("../supabase/migrations/20261216180000_race_chat_attachment_names_guest_avatars.sql", import.meta.url), "utf8");
assert.ok(chatProfileMigration.includes("add column if not exists attachment_name text"), "Chat messages must persist original attachment filenames");
assert.ok(chatProfileMigration.includes("add column if not exists avatar_url text"), "Guest chat sessions must persist profile avatar URLs");


assert.ok(messengerCss.includes("Race Messenger visual refresh") && messengerCss.includes("VIRTUALNA NOVOGODIŠNJA TRKA") , "The additive Race Messenger visual refresh must be present");
assert.ok(messengerCss.includes("@media(max-width:380px)") && messengerCss.includes("env(safe-area-inset-bottom)"), "The refreshed Messenger must retain compact-screen and safe-area mobile behavior");
assert.ok(messengerCss.includes('.race-messenger-panel[data-theme="dark"]'), "The refreshed Messenger must preserve a readable dark theme");

console.log("Race chat community feature contract checks passed.");


assert.ok(widget.includes("race-messenger-new-messages") && widget.includes("pendingBelowCount"), "Shared chat must offer a jump-to-latest control when new messages arrive below the current scroll position");
assert.ok(widget.includes("race-messenger-day-separator") && widget.includes("is-grouped"), "Shared chat must separate calendar days and visually group consecutive messages from the same sender");
assert.ok(widget.includes("race-messenger-loading") && widget.includes("race-messenger-load-error") && widget.includes("race-messenger-status-retry"), "Shared chat must expose loading, error, and retry states");
assert.ok(messengerCss.includes(".race-messenger-new-messages") && messengerCss.includes(".race-messenger-day-separator"), "New-message and date-separator controls must have responsive Messenger styling");


assert.ok(community.includes("race-chat-dm-loading") && community.includes("race-chat-dm-load-error") && community.includes("race-chat-dm-retry"), "Private conversations must show loading, recoverable error, and retry states");
assert.ok(community.includes('previousMessage.is_mine === message.is_mine') && community.includes('is-grouped'), "Private messages from the same side must be visually grouped when sent close together");
assert.ok(messengerCss.includes(".race-chat-dm-retry") && messengerCss.includes(".race-chat-dm-message.is-grouped"), "Private conversation enhancements must be styled for desktop and mobile");

assert.ok(widget.includes("race-messenger-unread-divider") && widget.includes("firstUnreadId"), "Shared chat must offer a jump to the first newly received message");
assert.ok(widget.includes("race-messenger-sender-card") && widget.includes("race-messenger-profile-trigger"), "Shared chat messages must expose a lightweight sender profile card");
assert.ok(widget.includes("pinned.dataset.messageId") && widget.includes("jumpToPinned"), "The existing organizer pinned-message banner must jump to its source message");
assert.ok(community.includes("race-chat-search-date") && community.includes("renderFilteredSearchResults") && community.includes("race-chat-search-sender"), "Existing message search must support local date and sender filters");
assert.ok(messengerCss.includes(".race-messenger-unread-divider") && messengerCss.includes(".race-chat-search-filters"), "New chat enhancements must have responsive styling");
assert.ok(edge.includes("unreadByConversation") && community.includes("race-chat-dm-unread"), "Private conversation list must show unread counts");
assert.ok(community.includes("dmDraftKey") && community.includes("saveDmDraft"), "Private conversation drafts must persist per conversation");
assert.ok(widget.includes("reply_count") && widget.includes("race-chat-open-context"), "Shared replies must support counts and navigation to older context");
assert.ok(community.includes("race-chat-gallery") && community.includes("Galerija priloga"), "Shared chat must provide an attachment gallery");
assert.ok(community.includes("galleryReturnFocus = document.activeElement") && community.includes("returnTarget?.isConnected"), "The photo gallery must restore focus to its opener with a safe fallback");
assert.ok(community.includes('gallery.setAttribute("aria-describedby", galleryCaption.id)') && community.includes('galleryCaption.setAttribute("aria-live", "polite")'), "The photo gallery must announce its current image to assistive technology");


assert.ok(edge.includes('action === "dm_preferences"'), "Private conversations must persist favorite, archive, and mute preferences");
assert.ok(edge.includes('action === "dm_edit" || action === "dm_delete"'), "Private messages must support ownership-checked edit and delete");
assert.ok(edge.includes('action === "edit"'), "Shared-chat messages must support ownership-checked editing");
assert.ok(edge.includes("delivered_at") && edge.includes("read_at: readAtByMessage"), "Private messages must expose sent, delivered, and read states");
assert.ok(edge.includes("race_chat_moderation_audit") && edge.includes("recordModerationAudit"), "Moderation actions must be written to an audit trail");
assert.ok(enhancementMigration.includes("race_chat_conversation_preferences") && enhancementMigration.includes("race_chat_moderation_audit"), "New private-conversation preferences and moderation audit tables must be migrated");
assert.ok(enhancementMigration.includes("delivered_at") && enhancementMigration.includes("edited_at"), "Delivery and edit timestamps must be included in the migration");
assert.ok(community.includes("race-chat-dm-filter") && community.includes("race-chat-dm-preference"), "Private conversations must expose filter, favorite, archive, and mute controls");
assert.ok(community.includes("race-chat-direct-unread") && community.includes("directUnreadCount"), "Private unread totals must be published to the shared chat launcher");
assert.ok(widget.includes("race-chat-direct-unread") && widget.includes("groupUnreadCount + directUnreadCount"), "The launcher badge must combine group and private unread messages without replacing either count");
assert.ok(community.includes("dm_edit") && community.includes("dm_delete") && community.includes("race-chat-dm-receipt"), "Private messages must expose edit/delete controls and delivery receipts");
assert.ok(widget.includes('action:"edit"') && widget.includes("race-messenger-edit-message"), "Shared messages must expose edit controls");
assert.ok(adminChat.includes("renderAudit") && adminChat.includes("renderMutes") && adminChat.includes("minutes"), "Moderators must see an audit history and configurable temporary restrictions");
assert.ok(messengerCss.includes(".race-messenger-edit-message") && css.includes(".race-chat-dm-preference"), "New chat actions must have responsive styling");
assert.ok(community.includes("formatDay(message.read_at)") && community.includes("Poruka pročitana:"), "Private read receipts must expose the exact read date and time");

assert.ok(community.includes('event.key !== "Escape"') && community.includes("showConversationList();") && community.includes("dmStartButton.focus({ preventScroll: true })"), "Escape must return an open private conversation to the list and restore keyboard focus");
assert.ok(community.includes("let dmReturnFocus = null") && community.includes("dmReturnFocus = button") && community.includes("returnTarget.focus({ preventScroll: true })"), "Returning from a private conversation must restore focus to the conversation that opened it, with a safe fallback");

assert.ok(community.includes("gallery.querySelectorAll(\"button:not(:disabled):not([hidden])\")") && community.includes("event.shiftKey") && community.includes("last.focus()"), "The photo gallery must trap keyboard focus while its modal is open");


// Reliability and accessibility safeguards added in the premium chat pass.
assert.ok(community.includes('searchResults.setAttribute("aria-live", "polite")') && community.includes('searchResults.setAttribute("role", "region")'), "Message search results must be announced accessibly");
assert.ok(community.includes("if (from > to)") && community.includes("Datum početka mora biti prije datuma završetka."), "Message search must reject an inverted date range with a clear message");
assert.ok(community.includes("if (isAborted() || document.hidden || panel.hidden) return;") && community.includes("if (isAborted() || currentTab !== \"direct\" || document.hidden || panel.hidden || privateBusy) return;"), "Presence and private polling must pause while the page or chat is hidden");
assert.ok(community.includes("if (isAborted() || !currentConversation)") && community.includes("recordingStream.getTracks().forEach(track => track.stop())"), "A microphone permission granted after chat teardown must release its media tracks safely");

assert.ok(community.includes("let conversationRequestSequence = 0") && community.includes("requestSequence !== conversationRequestSequence"), "Older conversation-list responses must not overwrite newer state");
assert.ok(community.includes("targetConversation === currentConversation) dmInput.focus"), "A completed send must not steal focus after the participant switches conversations");

assert.ok(messengerCss.includes("@media(prefers-reduced-motion:reduce)") && messengerCss.includes("animation-duration:.01ms!important") && messengerCss.includes("transition-duration:.01ms!important"), "The complete Messenger UI must respect reduced-motion preferences");

assert.ok(community.includes('searchForm.setAttribute("aria-busy", "true")') && community.includes('searchForm.setAttribute("aria-busy", "false")'), "Message search must expose and clear its busy state");
assert.ok(community.includes('dmCompose.setAttribute("aria-busy", "true")') && community.includes('dmCompose.setAttribute("aria-busy", "false")'), "Private message sending must expose and clear its busy state");
assert.ok(community.includes("searchTo.min = searchFrom.value") && community.includes("searchFrom.max = searchTo.value"), "Date filter controls must constrain the selectable range");

assert.ok(community.includes("const fromDate = searchFrom.value") && community.includes("if (fromDate > toDate)"), "Invalid date ranges must be rejected before making a search request");

assert.ok(community.includes('currentTab !== "direct" || document.hidden || panel.hidden || privateBusy'), "Private conversation polling must pause when the Messenger panel is closed");

assert.ok(community.includes('voiceButton.setAttribute("aria-pressed", "true")') && community.includes('voiceButton.setAttribute("aria-pressed", "false")'), "Voice recording must expose its active toggle state accessibly");

assert.ok(community.includes('searchResults.setAttribute("aria-busy", "true")') && community.includes('searchResults.setAttribute("aria-busy", "false")'), "Search results must expose loading state to assistive technology");

assert.ok(community.includes('galleryImage.decoding = "async"') && community.includes('galleryImage.alt = item.name ? "Fotografija: " + item.name'), "Gallery images must load asynchronously and use descriptive alternative text");

assert.ok(community.includes('dmFeed.setAttribute("aria-atomic", "false")') && community.includes('dmFeed.setAttribute("aria-label", "Poruke u privatnom razgovoru")'), "Private message history must expose a clearly named, incremental live region");

const cleanupStart = community.indexOf("const cleanup = () => {");
const cleanupDraft = community.indexOf("saveDmDraft();", cleanupStart);
const cleanupAttachments = community.indexOf("dmAttachmentCache.clear();", cleanupStart);
assert.ok(cleanupStart >= 0 && cleanupDraft > cleanupStart && cleanupAttachments > cleanupDraft, "Private drafts must be saved before temporary attachment URLs are released during session teardown");

assert.ok(community.includes('dmStartForm.setAttribute("aria-busy", "true")') && community.includes('dmStartForm.setAttribute("aria-busy", "false")'), "Starting a private conversation must expose and clear its busy state");


assert.ok(widget.includes('make("div", "race-messenger-message-content")'), "Message text and attachments must share one content wrapper inside the same bubble");
assert.ok(widget.includes('messageContent.append(messageBody)') && widget.includes('messageContent.append(image)'), "Image messages must keep their text and image together in one bubble content group");
assert.ok(messengerCss.includes(".race-messenger-message-content") && messengerCss.includes("align-self:flex-start!important"), "Message content and media must use consistent grouped, left-aligned layout");


assert.ok(messengerCss.includes("width:fit-content!important") && messengerCss.includes("max-height:220px!important"), "Image-only message bubbles must fit their media and show a larger thumbnail");
assert.ok(messengerCss.includes("object-fit:contain!important"), "Chat image thumbnails must preserve the full image without awkward cropping");


assert.ok(widget.includes('event.key !== "Enter"') && widget.includes("compose.requestSubmit()"), "Enter must submit a chat message on mobile while Shift+Enter can add a line");
assert.ok(widget.includes('playUiSound("incoming")') && widget.includes('kind === "incoming"'), "Incoming messages must use a distinct notification sound from sent messages");
assert.ok(widget.includes("v: .105") && widget.includes("v: .095") && widget.includes("v: .085"), "Send and incoming notification sounds must be louder and clearly audible");


assert.ok(widget.includes('compose.setAttribute("aria-busy", "true")') && widget.includes("void load();"), "Sending must not wait for the conversation refresh before completing the send interaction");
assert.ok(!widget.includes('busy = true; send.disabled = true; input.disabled = true; setStatus("Šaljemo poruku…");'), "The composer input must remain available while a message is being sent");
assert.ok(messengerCss.includes("border-radius:50%!important") && messengerCss.includes("aspect-ratio:1/1!important"), "The send button must render as a circular control");


assert.ok(widget.includes("const hasPhotoAttachment = Boolean(item.attachment_url") && widget.indexOf("messageContent.append(image)") < widget.indexOf("messageContent.append(messageBody)"), "Photo attachments must render above their caption text in the same message bubble");
assert.ok(messengerCss.includes("width:fit-content!important") && messengerCss.includes(":has(.race-messenger-attachment-preview)"), "Photo message bubbles must follow the natural width of their image and caption");
assert.ok(messengerCss.includes("max-width:min(100%,210px)!important") && messengerCss.includes("max-height:230px!important"), "Photo previews must be comfortably sized without stretching the bubble");
