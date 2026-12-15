import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const [widget, community, edge, migration, html, css, worker] = await Promise.all([
  readFile(new URL("../race-chat-widget.js", import.meta.url), "utf8"),
  readFile(new URL("../race-chat-community.js", import.meta.url), "utf8"),
  readFile(new URL("../supabase/functions/race-chat/index.ts", import.meta.url), "utf8"),
  readFile(new URL("../supabase/migrations/20261215220000_race_chat_community_features.sql", import.meta.url), "utf8"),
  readFile(new URL("../index.html", import.meta.url), "utf8"),
  readFile(new URL("../race-chat-community.css", import.meta.url), "utf8"),
  readFile(new URL("../race-chat-sw.js", import.meta.url), "utf8")
]);

for (const action of ["search", "presence", "dm_start", "dm_list", "dm_messages", "dm_send", "voice_upload", "push_subscribe", "push_unsubscribe"]) {
  assert.ok(edge.includes(`action === "${action}"`), `Missing Edge Function action: ${action}`);
}
for (const table of ["race_chat_conversations", "race_chat_direct_messages", "race_chat_direct_reads", "race_chat_presence", "race_chat_push_subscriptions"]) {
  assert.ok(migration.includes(`public.${table}`), `Missing migration table: ${table}`);
}
assert.ok(edge.includes("createSignedUrls"), "Voice notes must use expiring signed URLs");
assert.ok(edge.includes("sendPushToParticipants"), "Push delivery helper must be present");
assert.ok(widget.includes("race-chat-session-ready"), "Widget must expose session lifecycle event");
assert.ok(community.includes("MediaRecorder"), "Voice recording UI must use MediaRecorder");
assert.ok(community.includes("PushManager"), "Push subscription UI must be present");
assert.ok(community.includes("race-chat-session-ended"), "Community UI must clean up on logout");
assert.ok(html.includes("race-chat-community.js"), "Community module must load on web and mobile");
assert.ok(css.includes("@media(max-width:640px)"), "Mobile chat styles must be present");
assert.ok(worker.includes('addEventListener("push"'), "Service worker must handle push events");
console.log("Race chat community feature contract checks passed.");
