import { RACE_CHAT_VAPID_PUBLIC_KEY } from "./supabase-config.js";

const el = (tag, cls = "", value = "") => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (value !== "") node.textContent = value;
  return node;
};
const b64ToBytes = value => {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(normalized + "=".repeat((4 - normalized.length % 4) % 4));
  return Uint8Array.from(raw, char => char.charCodeAt(0));
};
const time = value => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : new Intl.DateTimeFormat("bs-BA", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).format(date);
};

let activeController = null;
function mount({ invoke, sessionToken }) {
  activeController?.abort();
  const controller = new AbortController();
  activeController = controller;
  const chat = document.querySelector(".race-messenger-chat");
  if (!chat || chat.querySelector(".race-chat-community-tools")) return;
  const tools = el("section", "race-chat-community-tools");
  tools.setAttribute("aria-label", "Napredne funkcije chata");

  const online = el("p", "race-chat-online", "Provjeravamo aktivnost učesnika…");
  online.setAttribute("role", "status");
  const searchForm = el("form", "race-chat-search");
  const searchInput = el("input", "race-chat-search-input");
  searchInput.type = "search"; searchInput.maxLength = 80; searchInput.placeholder = "Pretraži zajednički chat…";
  searchInput.setAttribute("aria-label", "Pretraži zajednički chat");
  const searchButton = el("button", "", "Traži"); searchButton.type = "submit";
  searchForm.append(searchInput, searchButton);
  const searchResults = el("div", "race-chat-search-results"); searchResults.hidden = true;

  const dmPanel = el("section", "race-chat-dm-panel");
  const dmTitle = el("h4", "", "Privatne poruke");
  const dmStartForm = el("form", "race-chat-dm-start");
  const participantCode = el("input", ""); participantCode.maxLength = 32; participantCode.placeholder = "Startni kod učesnika";
  participantCode.setAttribute("aria-label", "Startni kod učesnika za privatni razgovor"); participantCode.required = true;
  const dmStartButton = el("button", "", "Novi razgovor"); dmStartButton.type = "submit";
  dmStartForm.append(participantCode, dmStartButton);
  const dmList = el("div", "race-chat-dm-list");
  const dmStatus = el("p", "race-chat-dm-status", "Privatne poruke su vidljive samo učesnicima razgovora."); dmStatus.setAttribute("role", "status");
  const dmWindow = el("section", "race-chat-dm-window"); dmWindow.hidden = true;
  const dmHeader = el("div", "race-chat-dm-header");
  const dmHeading = el("strong", "", "Privatni razgovor");
  const dmClose = el("button", "", "Zatvori"); dmClose.type = "button";
  dmHeader.append(dmHeading, dmClose);
  const dmFeed = el("div", "race-chat-dm-feed"); dmFeed.setAttribute("role", "log"); dmFeed.setAttribute("aria-live", "polite");
  const dmCompose = el("form", "race-chat-dm-compose");
  const dmInput = el("textarea", ""); dmInput.rows = 1; dmInput.maxLength = 600; dmInput.placeholder = "Privatna poruka…"; dmInput.setAttribute("aria-label", "Privatna poruka");
  const dmSend = el("button", "", "Pošalji"); dmSend.type = "submit";
  const voiceButton = el("button", "", "Snimaj glas"); voiceButton.type = "button";
  dmCompose.append(dmInput, dmSend, voiceButton);
  dmWindow.append(dmHeader, dmFeed, dmCompose);
  dmPanel.append(dmTitle, dmStartForm, dmList, dmStatus, dmWindow);

  const pushButton = el("button", "race-chat-push-button", "Uključi push obavijesti");
  pushButton.type = "button";
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !RACE_CHAT_VAPID_PUBLIC_KEY) {
    pushButton.disabled = true;
    pushButton.title = "Push dostava zahtijeva VAPID ključeve i serversku konfiguraciju.";
    pushButton.textContent = "Push obavijesti – čeka konfiguraciju";
  }
  tools.append(online, searchForm, searchResults, dmPanel, pushButton);
  const feed = chat.querySelector(".race-messenger-feed");
  chat.insertBefore(tools, feed || chat.firstChild);

  let currentConversation = "";
  let conversations = [];
  let mediaRecorder = null;
  let audioChunks = [];
  let presenceTimer = null;
  const status = (message, error = false) => { dmStatus.textContent = message; dmStatus.dataset.error = String(error); };
  const stopPresence = () => { if (presenceTimer) clearInterval(presenceTimer); presenceTimer = null; };

  async function heartbeat() {
    try {
      const result = await invoke({ action: "presence", session_token: sessionToken });
      if (!controller.signal.aborted) online.textContent = result.online_count + (result.online_count === 1 ? " učesnik aktivan" : " učesnika aktivno");
    } catch { if (!controller.signal.aborted) online.textContent = "Status aktivnosti trenutno nije dostupan."; }
  }
  async function loadConversations() {
    const result = await invoke({ action: "dm_list", session_token: sessionToken });
    conversations = Array.isArray(result.conversations) ? result.conversations : [];
    dmList.replaceChildren();
    if (!conversations.length) dmList.append(el("p", "", "Još nema privatnih razgovora."));
    for (const conversation of conversations) {
      const button = el("button", "race-chat-dm-item");
      button.type = "button";
      button.append(el("strong", "", conversation.label), el("small", "", conversation.last_message || "Započni razgovor"));
      button.addEventListener("click", () => openConversation(conversation.id, conversation.label));
      dmList.append(button);
    }
  }
  async function openConversation(id, label) {
    currentConversation = id;
    dmHeading.textContent = label;
    dmWindow.hidden = false;
    dmFeed.replaceChildren(el("p", "", "Učitavamo poruke…"));
    try {
      const result = await invoke({ action: "dm_messages", session_token: sessionToken, conversation_id: id });
      dmFeed.replaceChildren();
      for (const message of result.messages || []) {
        const row = el("article", "race-chat-dm-message" + (message.is_mine ? " is-mine" : ""));
        row.append(el("time", "", time(message.created_at)));
        if (message.body) row.append(el("p", "", message.body));
        if (message.attachment_type === "voice" && message.attachment_url) {
          const audio = el("audio", ""); audio.controls = true; audio.preload = "none"; audio.src = message.attachment_url; row.append(audio);
        }
        if (message.edited_at) row.append(el("small", "", "Uređeno"));
        dmFeed.append(row);
      }
      dmFeed.scrollTop = dmFeed.scrollHeight;
      status("Razgovor je otvoren.");
    } catch (error) { status(error.message || "Poruke nisu dostupne.", true); }
  }

  searchForm.addEventListener("submit", async event => {
    event.preventDefault();
    const query = searchInput.value.trim();
    if (query.length < 2) { searchResults.hidden = false; searchResults.textContent = "Unesi najmanje dva znaka."; return; }
    searchButton.disabled = true; searchResults.hidden = false; searchResults.textContent = "Pretražujemo…";
    try {
      const result = await invoke({ action: "search", session_token: sessionToken, query });
      searchResults.replaceChildren();
      if (!result.results?.length) searchResults.append(el("p", "", "Nema rezultata."));
      for (const item of result.results || []) {
        const hit = el("button", "race-chat-search-hit"); hit.type = "button";
        hit.append(el("strong", "", item.sender_label + " · " + time(item.created_at)), el("span", "", item.body));
        hit.addEventListener("click", () => {
          searchResults.hidden = true;
          const feed = document.querySelector(".race-messenger-feed");
          const target = Array.from(feed?.children || []).find(node => node.dataset.messageId === item.id);
          target?.scrollIntoView({ behavior: "smooth", block: "center" });
        });
        searchResults.append(hit);
      }
    } catch (error) { searchResults.textContent = error.message || "Pretraga nije uspjela."; }
    finally { searchButton.disabled = false; }
  });

  dmStartForm.addEventListener("submit", async event => {
    event.preventDefault(); dmStartButton.disabled = true;
    try {
      const result = await invoke({ action: "dm_start", session_token: sessionToken, participant_code: participantCode.value.trim() });
      participantCode.value = "";
      await loadConversations();
      await openConversation(result.conversation_id, result.participant.label);
    } catch (error) { status(error.message || "Razgovor nije moguće otvoriti.", true); }
    finally { dmStartButton.disabled = false; }
  });
  dmClose.addEventListener("click", () => { dmWindow.hidden = true; currentConversation = ""; });
  dmCompose.addEventListener("submit", async event => {
    event.preventDefault();
    const message = dmInput.value.trim();
    if (!currentConversation || !message) return;
    dmSend.disabled = true;
    try {
      await invoke({ action: "dm_send", session_token: sessionToken, conversation_id: currentConversation, message });
      dmInput.value = "";
      await openConversation(currentConversation, dmHeading.textContent);
      await loadConversations();
    } catch (error) { status(error.message || "Poruku nije moguće poslati.", true); }
    finally { dmSend.disabled = false; }
  });

  voiceButton.addEventListener("click", async () => {
    if (mediaRecorder?.state === "recording") { mediaRecorder.stop(); voiceButton.textContent = "Snimaj glas"; return; }
    if (!currentConversation) { status("Prvo otvori privatni razgovor.", true); return; }
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) { status("Ovaj preglednik ne podržava snimanje glasa.", true); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = ["audio/webm;codecs=opus", "audio/ogg;codecs=opus", "audio/mp4"].find(type => MediaRecorder.isTypeSupported(type)) || "";
      mediaRecorder = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      audioChunks = [];
      mediaRecorder.ondataavailable = event => { if (event.data.size) audioChunks.push(event.data); };
      mediaRecorder.onstop = async () => {
        stream.getTracks().forEach(track => track.stop());
        const blob = new Blob(audioChunks, { type: mediaRecorder.mimeType || "audio/webm" });
        if (!blob.size || blob.size > 5 * 1024 * 1024) { status("Snimak mora biti manji od 5 MB.", true); return; }
        status("Učitavamo glasovnu poruku…");
        try {
          const dataUrl = await new Promise((resolve, reject) => {
            const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = reject; reader.readAsDataURL(blob);
          });
          const uploaded = await invoke({ action: "voice_upload", session_token: sessionToken, mime_type: blob.type, audio_base64: String(dataUrl).split(",")[1] });
          await invoke({ action: "dm_send", session_token: sessionToken, conversation_id: currentConversation, message: "", voice_path: uploaded.voice_path });
          await openConversation(currentConversation, dmHeading.textContent); await loadConversations();
          status("Glasovna poruka je poslana.");
        } catch (error) { status(error.message || "Glasovnu poruku nije moguće poslati.", true); }
      };
      mediaRecorder.start(); voiceButton.textContent = "Zaustavi snimanje"; status("Snimanje je aktivno…");
    } catch (error) { status(error.message || "Nije moguće pristupiti mikrofonu.", true); }
  });

  pushButton.addEventListener("click", async () => {
    if (!RACE_CHAT_VAPID_PUBLIC_KEY || !("serviceWorker" in navigator)) return;
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") throw new Error("Dozvola za obavijesti nije odobrena.");
      const registration = await navigator.serviceWorker.register("./race-chat-sw.js");
      const subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(RACE_CHAT_VAPID_PUBLIC_KEY) });
      const result = await invoke({ action: "push_subscribe", session_token: sessionToken, subscription: subscription.toJSON() });
      status(result.delivery_configured ? "Push pretplata je aktivirana." : "Pretplata je sačuvana; serverska VAPID dostava još nije konfigurirana.", !result.delivery_configured);
    } catch (error) { status(error.message || "Push pretplatu nije moguće aktivirati.", true); }
  });

  heartbeat();
  presenceTimer = window.setInterval(heartbeat, 30000);
  loadConversations().catch(() => {});
  controller.signal.addEventListener("abort", () => {
    stopPresence();
    if (mediaRecorder?.state === "recording") mediaRecorder.stop();
  }, { once: true });
  window.addEventListener("race-chat-session-ended", () => { controller.abort(); tools.remove(); }, { once: true });
}
window.addEventListener("race-chat-session-ready", event => {
  if (event.detail?.invoke && event.detail?.sessionToken) mount(event.detail);
});
window.addEventListener("race-chat-session-ended", () => {
  activeController?.abort(); activeController = null;
});
