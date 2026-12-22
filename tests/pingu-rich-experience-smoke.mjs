import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const [widget, css, edge, html, setup] = await Promise.all([
  readFile(new URL("../pingu-widget.js", import.meta.url), "utf8"),
  readFile(new URL("../pingu-widget.css", import.meta.url), "utf8"),
  readFile(new URL("../supabase/functions/pingu-chat/index.ts", import.meta.url), "utf8"),
  readFile(new URL("../index.html", import.meta.url), "utf8"),
  readFile(new URL("../PINGU_SETUP.md", import.meta.url), "utf8")
]);

const browserSource = widget.replace(/^import\s+\{\s*SUPABASE_URL,\s*SUPABASE_PUBLISHABLE_KEY\s*\}\s+from\s+["'][^"']+["'];\s*/m, "");
assert.doesNotThrow(() => new Function(browserSource), "Pingu browser module must remain syntactically valid");

for (const feature of [
  "renderAssistantBody", "appendInline", "addNextStepCard(question)", "addFourKmPlanner",
  "addEvidenceChecklist", "addDailyChallenge", "addCommunityCards", "showCoach", "showBadges",
  "showStyle", "showGuide", "create2DPingu", "pingu-static-orbit", "pingu-static-avatar",
  "showCalendar", "showInsights", "showWinterWorld", "showDiary", "showChallenge", "showQuiz",
  "showReminder", "showHelp", "showPhotoGuide", "showMotivation", "pingu-goal", "pingu-missions",
  "pingu-calendar-grid", "pingu-insight-grid", "pingu-winter-world", "persistConversation",
  "restoreConversation", "scheduleReminder", "restoreReminders"
]) assert.ok(widget.includes(feature), `Missing Pingu feature: ${feature}`);

assert.ok(widget.includes("replace(/[\\u0300-\\u036f]/g"), "Offline intent matching must normalize accented characters");
assert.ok(widget.includes("const fresh = variants.filter") && widget.includes("pool[Math.floor(Math.random() * pool.length)]"), "Offline answers must vary");
assert.ok(!/speechSynthesis|SpeechSynthesisUtterance|SpeechRecognition|data-mic|data-voice-toggle|showVoice|recognition/.test(widget), "Pingu must not contain voice input or synthetic speech");
assert.ok(!widget.includes("requestAnimationFrame") && !widget.includes("startAmbient") && !widget.includes("ambientMessages"), "Pingu must not run animation loops or inject unsolicited ambient messages");
assert.ok(widget.includes('data-hint') && widget.includes('data-lang'), "Mascot copy and language switching hooks must remain available");
const toolbarTools = [...widget.matchAll(/data-tool="([a-z-]+)"/g)].map(match => match[1]);
const referencedTools = [...widget.matchAll(/\$\("\[data-tool=([a-z-]+)\]"\)/g)].map(match => match[1]);
assert.ok(referencedTools.every(tool => toolbarTools.includes(tool)), "Language refresh must only target toolbar controls that exist");

assert.ok(css.includes(".pingu-static-orbit") && css.includes("@keyframes pingu-idle-bob"), "Pingu must have a circular, subtle idle animation");
assert.ok(widget.includes("5 * 60 * 1000") && widget.includes("chatPalettes"), "Chat palette must rotate every five minutes");
assert.ok(css.includes('data-chat-palette="aurora"') && css.includes("backdrop-filter:blur(22px)"), "Chat must cycle through glass palettes");
assert.ok(css.includes("--pingu-glass-text") && css.includes("var(--pingu-glass-text)"), "Chat foreground colors must adapt to each palette");
assert.ok(widget.includes("data-unread") && widget.includes("updateUnread(unreadCount+1)") && widget.includes("updateUnread(0)"), "Closed chat must show and clear unread reply notifications");
assert.ok(css.includes(".pingu-launcher-penguin") && css.includes("@keyframes pingu-launcher-idle"), "The launcher mascot must have a subtle idle animation");
assert.ok(css.includes("@media(prefers-reduced-motion:reduce)") && css.includes("animation:none !important"), "Reduced-motion preferences must disable mascot motion");
assert.ok(css.includes(".pingu-bubble.pingu>p") && css.includes("@media(max-width:480px)") && css.includes('html[data-theme="dark"] .pingu-bubble.pingu'), "Chat styles must remain responsive and support dark mode");
assert.ok(css.includes(".pingu-diary-log") && css.includes(".pingu-reminder-list") && css.includes(".pingu-calendar-grid"), "Feature styles must remain present");

assert.ok(edge.includes("max_completion_tokens: 700") && edge.includes("Usually use 1-4 sentences"), "AI responses must remain structured and readable");
assert.ok(html.includes("pingu-widget.css?v=20261222-03") && html.includes("pingu-widget.js?v=20261222-03"), "The page must load the current Pingu 9.0 assets");


assert.ok(widget.includes("pinguFunReplies") && widget.includes("chooseFresh") && widget.includes("slice(-8)"), "Offline responses must rotate and avoid recently used wording");
assert.ok(widget.includes("showFunDeck") && widget.includes('data-tool="fun"') && widget.includes("PINGUOV KUTAK ZANIMLJIVOSTI"), "Pingu must provide an interactive curiosity corner");
assert.ok(widget.includes("neolitskog sojeničkog naselja") && widget.includes("243 zemaljska dana") && widget.includes("tri slana jezera"), "Pingu must include Tuzla and world facts");
assert.ok(edge.includes("Never repeat an earlier answer verbatim") || edge.includes("Avoid stock greetings, repetitive encouragement"), "The AI persona must avoid repeated answers and retain a playful identity");
assert.ok(edge.includes("Use recent conversation history to understand follow-ups") && edge.includes("Ako korisnik napiše „npr.“, daj primjer"), "Pingu must interpret short messages from conversational context");
assert.ok(widget.includes("const shortReply = () =>") && widget.includes('group = "example"') && widget.includes("concise"), "Offline short replies must react to yes/no/ok/example messages instead of repeating generic text");
assert.ok(edge.includes("Verified optional fun facts") && edge.includes("roughly 7,000 years ago"), "The AI prompt must contain sourced Tuzla and world facts");
assert.ok(css.includes(".pingu-fun-result") && css.includes(".pingu-fun-controls"), "The curiosity corner must be styled");

assert.ok(widget.includes(String.raw`[/4\s?km|four kilomet|distance/i`), "English offline distance intent must match whitespace between 4 and km");
assert.ok(widget.includes("classifyLanguage") && widget.includes("moderationWarnings"), "Pingu detects profanity and responds with graduated reminders");
assert.ok(widget.includes("pingu-approved-memory-v2") && widget.includes("readApprovedMemories") && widget.includes("saveApprovedMemories"), "Pingu memory supports multiple categorized notes");
assert.ok(widget.includes("items.length>=8") && widget.includes("Personal") && widget.includes("Interesi"), "Pingu memory supports a bounded set of categories and notes");
assert.ok(widget.includes('["priroda"') && widget.includes('["nauka"') && widget.includes('["svemir"'), "Pingu curiosity corner covers nature, science and space");
assert.ok(widget.includes("The Moon moves away from Earth") && widget.includes("Morske vidre") && widget.includes("Munja"), "Pingu curiosity library contains a broader set of facts");
assert.ok(widget.includes("detectMood") && widget.includes("memoryKey"), "Pingu detects conversational mood and supports opt-in local memory");
assert.ok(widget.includes("showGameDeck") && widget.includes("showMemorySettings"), "Pingu includes independent games and memory controls");
assert.ok(widget.includes("memory: getApprovedMemory()"), "Only consented local memory is sent as context");
assert.ok(edge.includes("general-purpose conversational assistant") && edge.includes("USER-APPROVED LOCAL MEMORY"), "Pingu AI supports open-topic conversation and approved memory");
console.log("Pingu rich experience contract checks passed.");

assert.ok(widget.includes('class="pingu-header-icon pingu-refresh"') && widget.includes('class="pingu-header-icon pingu-close"'), "Pingu header must expose distinct refresh and close controls");
assert.ok(widget.includes("saved Pingu memory and diary remain untouched") && widget.includes("if (!confirmed) return;"), "Starting a new chat must confirm and preserve approved memory and diary");
assert.ok(css.includes(".pingu-header-actions") && css.includes(".pingu-toolbar{flex-wrap:nowrap;overflow-x:auto"), "Header controls and tool navigation must be polished and horizontally scrollable");

for (const category of ["race", "progress", "fun", "personal"]) {
  assert.ok(widget.includes('data-category="' + category + '"'), "Missing Pingu tool category: " + category);
}
assert.ok(widget.includes('class="pingu-tool-category"') && widget.includes('class="pingu-tool-items"'), "Pingu tools must be grouped into collapsible categories");
assert.ok(css.includes("#pingu-mascot .pingu-stage{") && css.includes("flex-basis:96px"), "Pingu stage must be compact on mobile");
assert.ok(css.includes("#pingu-mascot .pingu-panel[hidden]{display:none!important}"), "Closed chat panel must remain hidden despite ID-scoped layout styles");
assert.ok(css.includes("#pingu-mascot .pingu-messages{") && css.includes("flex:1 1 auto"), "Conversation must retain flexible priority space");
assert.ok(css.includes("#pingu-mascot .pingu-feature-card,") && css.includes("#pingu-mascot .pingu-action-card"), "Pingu cards must share a unified component system");
assert.ok(css.includes("prefers-reduced-motion:reduce") && css.includes("#pingu-mascot .pingu-tool-category>summary:focus-visible"), "Pingu navigation must support reduced motion and keyboard focus");
assert.ok(html.includes("pingu-widget.css?v=20261222-03") && html.includes("pingu-widget.js?v=20261222-03"), "The page must load the current Pingu assets");

assert.ok(edge.includes("You are a general-purpose conversational assistant") && edge.includes("Nikada ne vraćaj nepovezanu temu na trku"), "Pingu must answer broad everyday questions without forcing every topic back to the race");
assert.ok(edge.includes("max_completion_tokens: 700") && edge.includes("Vary sentence openings"), "Pingu must have enough response budget and explicit variety guidance");
assert.ok(widget.includes("Pitaj me bilo šta") && widget.includes("Tell me a surprising fact"), "Pingu must offer open-topic and curiosity prompt starters in both languages");
assert.ok(css.includes(".pingu-prompts button:first-child") && css.includes("Clearer, more inviting topic starters"), "Open-topic starters must have a distinct visual treatment");

assert.ok(widget.includes("if(!raceIntent)return;"), "General questions must not receive unrelated race next-step cards");
assert.ok(["historija","okean","tijelo","geografija","izumi"].every(topic=>widget.includes(topic)), "Pingu curiosity corner must cover history, oceans, the human body, geography and inventions");
assert.ok(widget.includes("pingu-fun-surprise") && widget.includes('en?"Surprise me":"Iznenadi me"'), "Pingu must offer a surprise-me fact picker across topics");
assert.ok(widget.includes("const bags=Object.fromEntries") && widget.includes("lastShown") && widget.includes("Nasumična oblast"), "Facts must shuffle without repeating until a category deck is exhausted and support random-topic mode");
assert.ok(widget.includes("Bluetooth SIG") && widget.includes("Kleopatra") && widget.includes("Canada has the longest coastline"), "Fact library must cover more varied details");
assert.ok(widget.includes("Which continent is also the world's largest desert?") && widget.includes("Curiosity is a workout for the mind"), "Games and motivation must include more varied content");
assert.ok(css.includes(".pingu-fun-controls button.pingu-fun-surprise") && css.includes("Expanded curiosity categories"), "Expanded curiosity controls must remain visually distinct and responsive");
const raceStatsStart=widget.indexOf("if(/rezultat|poredak|rang");
const raceStatsEnd=widget.indexOf("){",raceStatsStart);
assert.ok(!widget.slice(raceStatsStart,raceStatsEnd).includes("koliko"), "Generic 'how many' wording must not trigger race statistics");


// Privacy and interaction contract: conversation content must never be persisted to browser storage.
assert.ok(widget.includes("Chat transcripts stay in memory only"), "Pingu transcript storage policy must be explicit");
assert.ok(widget.includes("const persistConversation = () => {};") && widget.includes("const restoreConversation = () => {};"), "Pingu must not persist or restore chat transcripts");
assert.ok(widget.includes("submit.setAttribute(\"aria-busy\", \"true\")") && widget.includes("submit.removeAttribute(\"aria-busy\")"), "Sending must expose an accessible busy state and clear it afterward");
assert.ok(!widget.includes("pingu-conversation-v1"), "Legacy persistent transcript key must no longer be used");
assert.ok(setup.includes("never written to browser storage") && setup.includes("Optional, explicitly approved Pingu memory notes"), "Setup documentation must distinguish transient chat from optional approved memory");
