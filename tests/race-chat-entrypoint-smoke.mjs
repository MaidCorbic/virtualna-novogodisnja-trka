import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const [index, participantStatus, widget, community, config] = await Promise.all([
  readFile(new URL("../index.html", import.meta.url), "utf8"),
  readFile(new URL("../participant-status.js", import.meta.url), "utf8"),
  readFile(new URL("../race-chat-widget.js", import.meta.url), "utf8"),
  readFile(new URL("../race-chat-community.js", import.meta.url), "utf8"),
  readFile(new URL("../supabase-config.js", import.meta.url), "utf8")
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
assert.ok(community.includes('pushApisSupported') &&
  community.includes("Push obavijesti još nisu aktivirane na projektu"),
  "The UI must disclose when push notification configuration is not available");
assert.ok(config.includes('export const RACE_CHAT_VAPID_PUBLIC_KEY = ""') ||
  config.includes("export const RACE_CHAT_VAPID_PUBLIC_KEY ="),
  "The browser VAPID key must remain configured through the public config module only");

console.log("Race chat entrypoint and participant-session handoff checks passed.");
