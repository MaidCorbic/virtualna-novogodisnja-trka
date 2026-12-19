import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const [widget, css, edge, html] = await Promise.all([
  readFile(new URL("../pingu-widget.js", import.meta.url), "utf8"),
  readFile(new URL("../pingu-widget.css", import.meta.url), "utf8"),
  readFile(new URL("../supabase/functions/pingu-chat/index.ts", import.meta.url), "utf8"),
  readFile(new URL("../index.html", import.meta.url), "utf8")
]);

const browserSource = widget.replace(/^import\s+\{\s*SUPABASE_URL,\s*SUPABASE_PUBLISHABLE_KEY\s*\}\s+from\s+["'][^"']+["'];\s*/m, "");
assert.doesNotThrow(() => new Function(browserSource), "Pingu browser module must remain syntactically valid");
for (const feature of ["renderAssistantBody", "appendInline", "addNextStepCard(question)", "addFourKmPlanner", "addEvidenceChecklist", "addDailyChallenge", "addCommunityCards", "showCoach", "showBadges", "showStyle", "showGuide", "setStyle(style)", "create2DPingu", "pingu-illustration", "pingu-stage-2d"]) {
  assert.ok(widget.includes(feature), `Missing Pingu experience feature: ${feature}`);
}
assert.ok(widget.includes("pingu-answer-heading") && widget.includes("pingu-answer-list"), "Assistant answers must render semantic headings and lists");
assert.ok(css.includes(".pingu-bubble.pingu>p") && css.includes(".pingu-cards{max-height:36%") && css.includes("@media(max-width:480px)") && css.includes(".pingu-panel{width:min(448px"), "Rich answer and card layouts must remain responsive");
assert.ok(css.includes(".pingu-quick-actions") && css.includes("html[data-theme=\"dark\"] .pingu-messages"), "Quick actions and dark theme styles must be present");
assert.ok(edge.includes("max_completion_tokens: 360") && edge.includes("3-6 short lines"), "The assistant prompt must encourage structured, readable answers");
for (const feature of ["showCalendar","showInsights","showWinterWorld","showDiary","showChallenge","showQuiz","showReminder","showHelp","showPhotoGuide","showMotivation",'data-tool="diary"','data-tool="reminder"']) assert.ok(widget.includes(feature), `Missing Pingu 2.1 feature: ${feature}`);
assert.ok(css.includes(".pingu-diary-log") && css.includes("@media(prefers-reduced-motion:reduce)"), "Pingu 2.1 styling and accessibility must be present");
for (const feature of ["pingu-goal","pingu-missions","pingu-week-chart","Izvezi CSV","Uredi","Obriši","saveProgress","pingu-calendar-grid","pingu-insight-grid","pingu-winter-world","Download backup","Restore backup","pingu-diary-backup"]) assert.ok(widget.includes(feature), `Missing Pingu 3.0 feature: ${feature}`);
assert.ok(css.includes(".pingu-goal") && css.includes(".pingu-missions") && css.includes("data-daypart") && css.includes(".pingu-calendar-grid") && css.includes(".pingu-winter-world"), "Pingu 3.0 styles must cover goals, missions, voice and seasonal scene");
assert.ok(widget.includes("180000") && widget.includes("startAmbient") && widget.includes("stopAmbient"), "Pingu ambient prompts and scene rotation must use a three-minute lifecycle");
assert.ok(widget.includes('ambientScenes = ["aurora", "sunrise", "twilight", "frost"]'), "Pingu must rotate through distinct winter backdrops");
assert.ok(css.includes('.pingu-stage[data-scenery="aurora"]') && css.includes('.pingu-stage[data-scenery="frost"]') && css.includes("@media(max-width:480px)"), "Pingu stage must have refined responsive seasonal backdrops");
assert.ok(html.includes("pingu-widget.js?v=20261218-17") && html.includes("pingu-widget.css?v=20261218-17"), "The page must load current assets");
for (const feature of ["reminderTimers","reminderStorageKey","nextReminderDate","scheduleReminder","restoreReminders","pingu-conversation-v1","persistConversation","restoreConversation"]) assert.ok(widget.includes(feature), `Missing Pingu 6.0 continuity feature: ${feature}`);
assert.ok(widget.includes('["once","daily","weekdays"]') && widget.includes("Notification.requestPermission"), "Reminders must support explicit permission and repeat modes");
assert.ok(widget.includes("Math.min(delay, 2147480000)") && widget.includes("reminderTimers.delete(item.id)"), "Reminder scheduling must be bounded and clean up one-time jobs");
assert.ok(css.includes(".pingu-reminder-list") && css.includes(".pingu-reminder-row") && css.includes(":focus-visible"), "Reminder and keyboard-focus styles must be available");
assert.ok(widget.includes("catch (error)") && widget.includes("Connection interrupted"), "Chat failures must recover without leaving the composer disabled");
assert.ok(!/speechSynthesis|SpeechSynthesisUtterance|SpeechRecognition|data-mic|data-voice-toggle|showVoice|recognition/.test(widget), "Pingu must not contain voice input or synthetic speech functionality");
assert.ok(widget.includes("const alternatives = variants.filter") && widget.includes("fallbacks[Math.floor(Math.random() * fallbacks.length)]"), "Offline replies must vary and avoid repeating the last reply");
assert.ok(css.includes(".pingu-toolbar button:hover") && css.includes("html[data-theme=\\"dark\\"] .pingu-bubble.pingu"), "Pingu refreshed navigation and dark-mode answer styles must be present");
assert.ok(html.includes("pingu-widget.js?v=20261219-01"), "The page must load the updated Pingu module");

console.log("Pingu rich experience contract checks passed.");
