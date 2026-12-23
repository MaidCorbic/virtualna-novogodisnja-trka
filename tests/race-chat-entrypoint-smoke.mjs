import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const [index, participantStatus, widget, community, edge] = await Promise.all([
  readFile(new URL("../index.html", import.meta.url), "utf8"),
  readFile(new URL("../participant-status.js", import.meta.url), "utf8"),
  readFile(new URL("../race-chat-widget.js", import.meta.url), "utf8"),
  readFile(new URL("../race-chat-community.js", import.meta.url), "utf8"),
  readFile(new URL("../supabase/functions/race-chat/index.ts", import.meta.url), "utf8")
]);

const widgetScript = index.indexOf('src="./race-chat-widget.js');
const communityScript = index.indexOf('src="./race-chat-community.js');
assert.ok(widgetScript >= 0 && communityScript > widgetScript,
  "The page must load the session-owning chat widget before the community Messenger extension");

assert.ok(participantStatus.includes('window.raceParticipantChatSession = { code: resolvedCode, token }'),
  "The verified participant session must be exposed in memory for the chat handoff");
assert.ok(participantStatus.includes('new CustomEvent("race-participant-authenticated"') &&
  participantStatus.includes("participantCode: resolvedCode, accessToken: token"),
  "Participant verification must publish the exact verified credentials to the chat widget");

assert.ok(widget.includes('window.addEventListener("race-participant-authenticated"') &&
  widget.includes('participantCredentials = { code:String(detail.participantCode), token:String(detail.accessToken) }'),
  "The main chat widget must consume the verified participant event");
assert.ok(widget.includes('new CustomEvent("race-chat-session-ready", { detail: { invoke, sessionToken'),
  "The main chat widget must create and publish the authenticated chat session");
assert.ok(widget.includes('window.dispatchEvent(new CustomEvent("race-chat-session-ended"'),
  "The main chat widget must publish session termination for extension cleanup");

assert.ok(community.includes('window.addEventListener("race-chat-session-ready"') &&
  community.includes("mount(event.detail)"),
  "The community Messenger must mount from the session-ready event");
assert.ok(community.includes('window.addEventListener("race-chat-session-ended"') &&
  community.includes("activeController?.abort()"),
  "The community Messenger must clean up when the chat session ends");

assert.ok(community.includes('action: "dm_list"') &&
  community.includes('action: "dm_messages"') &&
  community.includes('action: "dm_send"'),
  "The private-message UI must use the shared authenticated chat session");
assert.ok(!community.includes("push_subscribe") && !community.includes("Notification.requestPermission"),
  "The Messenger must not request or register push notifications");
assert.ok(!edge.includes("web-push") && !edge.includes("VAPID_") && !edge.includes("race_chat_push_subscriptions"),
  "The chat Edge Function must not contain push notification delivery code");
assert.ok(edge.includes(".filter((id: string) => /^[0-9a-f-]{36}$/i.test(id))"),
  "Synthetic system-event ids must be excluded before querying UUID-backed reaction and read tables");
assert.ok(edge.includes("!item.is_system && !item.is_mine && !item.read_by_me") && edge.includes("!item.is_system && !item.is_mine && !item.read_by_me).length"),
  "Synthetic system events must never be marked read or counted as unread UUID messages");

assert.ok(widget.includes('const pattern = /@(?:\\d{1,8}|everyone)\\b/gi;'),
  "Shared chat mention rendering must recognize bib numbers and organizer @everyone tokens");
assert.ok(widget.includes("is-new-message") && widget.includes('playUiSound("activity")'),
  "Incoming messages must show a visual marker and play the optional in-app sound");
assert.ok(widget.includes("Još nema reakcija") && widget.includes("race-messenger-reaction-names") &&
  widget.includes("names.join(", ")"),
  "Shared chat reactions must show an explicit zero state, totals and visible reactor names");
assert.ok(community.includes("Još nema reakcija") && community.includes("race-chat-dm-reaction-names"),
  "Private chat reactions must show an explicit zero state and visible reactor names");
assert.ok(widget.includes('token: "@everyone"') && widget.includes("canAnnounce && /^everyone$/i.test(query)"),
  "Only organizer sessions may select the @everyone mention suggestion");
assert.ok(widget.includes("getParticipantCredentials() || getRememberedChatSession()"),
  "A participant with an existing verified session must be able to enter chat from the launcher without a second registration step");
assert.ok(community.includes("race-chat-desktop-layout") && community.includes("race-chat-desktop-roster") &&
  community.includes("renderOnlineParticipants") && community.includes('action: "dm_start"'),
  "Desktop Messenger must expose a three-column workspace and allow opening a DM from the live participant roster");
assert.ok(edge.includes("online_participants: onlineParticipants") &&
  edge.includes("online_count: onlineParticipants.length") &&
  edge.includes('eq("registration_status", "approved")'),
  "The live roster count must match the visible approved participants and respect public profile consent");
assert.ok(community.includes("race-chat-roster-search") &&
  community.includes("renderFilteredOnlineParticipants") &&
  community.includes("participant.bib_number"),
  "The desktop participant roster must support filtering by public name and bib number");
assert.ok(edge.includes('senderRole === "organizer"') && edge.includes("@everyone") &&
  edge.includes('sender_label: "Organizator"') && edge.includes('eq("registration_status", "approved")'),
  "The server must expand organizer @everyone to approved participants and label the notification sender");
console.log("Race chat entrypoint, UUID-safe history, incoming indicators and no-push checks passed.");
