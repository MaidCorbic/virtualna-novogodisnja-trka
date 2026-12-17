import { raceSupabase } from "./supabase-client.js";

const panel = document.querySelector("#admin-race-chat");
const chatNavLink = document.querySelector('.admin-quick-nav a[href="#admin-race-chat"]');
const recoveryCallbackInUrl = /type=recovery|[?&]code=/i.test(window.location.hash + window.location.search);
const messagesHost = document.querySelector("#admin-race-chat-messages");
const reportsHost = document.querySelector("#admin-race-chat-reports");
const status = document.querySelector("#admin-race-chat-status");
const count = document.querySelector("#admin-race-chat-count");
const form = document.querySelector("#admin-race-chat-compose");
const input = form?.querySelector("textarea");
const sendButton = form?.querySelector('button[type="submit"]');
const refreshButton = document.querySelector("#admin-race-chat-refresh");
let timer = null;
let authorized = false;
let loading = false;

const node = (tag, cls = "", text = "") => {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text !== "") el.textContent = text;
  return el;
};
const dateLabel = value => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : new Intl.DateTimeFormat("bs-BA", { dateStyle: "short", timeStyle: "short" }).format(date);
};
const mutesHost = node("section", "race-chat-admin-mutes");
mutesHost.setAttribute("aria-label", "Aktivna ograničenja učesnika");
mutesHost.append(node("h3", "", "Aktivna privremena ograničenja"));
const auditHost = node("section", "race-chat-admin-audit");
auditHost.setAttribute("aria-label", "Evidencija moderatorskih radnji");
auditHost.append(node("h3", "", "Evidencija moderatorskih radnji"));
reportsHost?.parentElement?.append(mutesHost, auditHost);
const setStatus = (value, kind = "") => {
  if (!status) return;
  status.textContent = value;
  status.dataset.state = kind;
};
async function invoke(body) {
  const { data, error } = await raceSupabase.functions.invoke("race-chat", { body });
  if (error) throw error;
  if (data?.error) throw new Error(data.error);
  return data;
}
function stop() {
  if (timer) window.clearInterval(timer);
  timer = null;
  authorized = false;
}
async function checkPermission() {
  const { data: sessionData } = await raceSupabase.auth.getSession();
  if (!sessionData?.session) {
    stop();
    if (panel) panel.hidden = true;
    if (chatNavLink) chatNavLink.hidden = true;
    return false;
  }
  const { data, error } = await raceSupabase.rpc("has_event_admin_permission", { p_permission: "support.manage" });
  if (error || data !== true) {
    stop();
    if (panel) panel.hidden = true;
    if (chatNavLink) chatNavLink.hidden = true;
    return false;
  }
  authorized = true;
  if (panel) panel.hidden = false;
  if (chatNavLink) chatNavLink.hidden = false;
  if (!timer) timer = window.setInterval(() => load().catch(() => {}), 10000);
  return true;
}
function renderMessages(items) {
  messagesHost.replaceChildren();
  if (!items.length) {
    messagesHost.append(node("p", "race-chat-admin-empty", "Još nema poruka u zajedničkom chatu."));
    return;
  }
  for (const item of items) {
    if (item.is_system) {
      const systemCard = node("article", "race-chat-admin-message is-system");
      systemCard.id = "admin-race-chat-" + item.id;
      const systemHead = node("div", "race-chat-admin-message-head");
      systemHead.append(node("strong", "", "SISTEMSKA OBAVIJEST"));
      systemHead.append(node("time", "", dateLabel(item.created_at)));
      systemCard.append(systemHead, node("p", "race-chat-admin-message-text", item.body || ""));
      messagesHost.append(systemCard);
      continue;
    }
    const card = node("article", "race-chat-admin-message" + (item.sender_role === "organizer" ? " is-organizer" : "") + (item.hidden_at ? " is-hidden" : ""));
    card.id = "admin-race-chat-" + item.id;
    const head = node("div", "race-chat-admin-message-head");
    head.append(node("strong", "", item.sender_label || "Korisnik"));
    head.append(node("span", "race-chat-role", item.sender_role === "organizer" ? "ORGANIZATOR" : "TRKAČ"));
    if (item.pinned_at) head.append(node("span", "race-chat-role", "PINOVANO"));
    head.append(node("time", "", dateLabel(item.created_at)));
    const text = node("p", "race-chat-admin-message-text", item.body || "");
    if (item.is_announcement) card.append(node("span","race-chat-admin-official","SLUŽBENO · OBJAVA ORGANIZATORA"));
    if (item.reply_preview) card.append(node("blockquote","race-chat-admin-reply",item.reply_preview.sender_label + ": " + item.reply_preview.body));
    if (item.attachment_url) { const photo=node("img","race-chat-admin-photo"); photo.src=item.attachment_url; photo.alt="Fotografija iz chata"; card.append(photo); }
    const actions = node("div", "race-chat-admin-actions");
    const pin = node("button", "", item.pinned_at ? "Ukloni pin" : "Pinuj");
    pin.type = "button";
    pin.addEventListener("click", () => moderate(item, item.pinned_at ? "unpin" : "pin", pin));
    const hide = node("button", "", item.hidden_at ? "Vrati poruku" : "Sakrij poruku");
    hide.type = "button";
    hide.addEventListener("click", () => moderate(item, item.hidden_at ? "unhide" : "hide", hide));
    actions.append(pin, hide);
    if (item.sender_role === "runner" && item.participant_id) {
      for (const [minutes, label] of [[15, "15 min"], [60, "1 h"], [1440, "24 h"], [10080, "7 dana"]]) {
        const mute = node("button", "", "Utišaj " + label);
        mute.type = "button";
        mute.addEventListener("click", () => muteUser(item, minutes, mute));
        actions.append(mute);
      }
    }
    card.append(head, text);
    if (item.reactions?.length) card.append(node("p","race-chat-admin-reactions",item.reactions.map(r=>r.emoji+" "+r.count).join(" · ")));
    card.append(actions);
    messagesHost.append(card);
  }
}
function renderReports(items) {
  reportsHost.replaceChildren();
  if (!items.length) {
    reportsHost.append(node("p", "race-chat-admin-empty", "Nema otvorenih prijava poruka."));
    return;
  }
  for (const item of items) {
    const card = node("article", "race-chat-admin-report");
    card.append(node("strong", "", "Prijava poruke"));
    card.append(node("p", "", item.reason || "Nije naveden razlog."));
    card.append(node("small", "", dateLabel(item.created_at) + " · " + String(item.message_id || "").slice(0, 8)));
    const actions = node("div", "race-chat-admin-actions");
    const jump = node("button", "", "Pronađi poruku");
    jump.type = "button";
    jump.addEventListener("click", () => {
      document.querySelector("#admin-race-chat-" + item.message_id)?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
    const hide = node("button", "", "Sakrij i riješi");
    hide.type = "button";
    hide.addEventListener("click", async () => {
      hide.disabled = true;
      try {
        await invoke({ action: "moderate", message_id: item.message_id, operation: "hide" });
        await invoke({ action: "resolve_report", report_id: item.id, status: "resolved" });
        await load();
      } catch (error) {
        setStatus(error?.message || "Prijavu trenutno nije moguće obraditi.", "error");
        hide.disabled = false;
      }
    });
    const resolve = node("button", "", "Označi riješeno");
    resolve.type = "button";
    resolve.addEventListener("click", async () => {
      resolve.disabled = true;
      try {
        await invoke({ action: "resolve_report", report_id: item.id, status: "resolved" });
        await load();
      } catch (error) {
        setStatus(error?.message || "Prijavu trenutno nije moguće obraditi.", "error");
        resolve.disabled = false;
      }
    });
    actions.append(jump, hide, resolve);
    card.append(actions);
    reportsHost.append(card);
  }
}
async function moderate(item, operation, button) {
  button.disabled = true;
  try {
    await invoke({ action: "moderate", message_id: item.id, operation });
    setStatus(operation === "pin" ? "Poruka je zakačena na vrh chata." : "Promjena moderiranja je sačuvana.", "success");
    await load();
  } catch (error) {
    setStatus(error?.message || "Radnju trenutno nije moguće izvršiti.", "error");
    button.disabled = false;
  }
}
async function muteUser(item, minutes, button) {
  button.disabled = true;
  try {
    await invoke({ action: "mute", message_id: item.id, minutes });
    const label = minutes === 15 ? "15 minuta" : minutes === 60 ? "jedan sat" : minutes === 1440 ? "24 sata" : "sedam dana";
    setStatus("Učesniku je privremeno ograničeno slanje poruka na " + label + ".", "success");
    await load();
  } catch (error) {
    setStatus(error?.message || "Ograničenje trenutno nije moguće postaviti.", "error");
    button.disabled = false;
  }
}
function renderMutes(items) {
  mutesHost.replaceChildren(node("h3", "", "Aktivna privremena ograničenja"));
  if (!items.length) { mutesHost.append(node("p", "race-chat-admin-empty", "Nema aktivnih ograničenja.")); return; }
  for (const item of items) {
    const row = node("article", "race-chat-admin-mute");
    row.append(node("strong", "", item.participant_label || "Učesnik"));
    row.append(node("small", "", "Do " + dateLabel(item.muted_until)));
    const remove = node("button", "", "Ukloni ograničenje");
    remove.type = "button";
    remove.addEventListener("click", async () => {
      remove.disabled = true;
      try { await invoke({ action: "unmute", participant_id: item.participant_id }); await load(); setStatus("Ograničenje je uklonjeno.", "success"); }
      catch (error) { remove.disabled = false; setStatus(error?.message || "Ograničenje nije moguće ukloniti.", "error"); }
    });
    row.append(remove);
    mutesHost.append(row);
  }
}
function renderAudit(items) {
  auditHost.replaceChildren(node("h3", "", "Evidencija moderatorskih radnji"));
  if (!items.length) { auditHost.append(node("p", "race-chat-admin-empty", "Još nema evidentiranih moderatorskih radnji.")); return; }
  const labels = { pin: "Poruka zakačena", unpin: "Pin uklonjen", hide: "Poruka skrivena", unhide: "Poruka vraćena", mute: "Učesnik privremeno utišan", unmute: "Ograničenje uklonjeno", report_resolved: "Prijava riješena", report_dismissed: "Prijava odbačena" };
  for (const item of items) {
    const row = node("article", "race-chat-admin-audit-row");
    row.append(node("strong", "", labels[item.action] || item.action));
    row.append(node("small", "", dateLabel(item.created_at) + (item.actor_user_id ? " · moderator " + item.actor_user_id.slice(0, 8) : "") + (item.message_id ? " · poruka " + item.message_id.slice(0, 8) : "") + (item.target_participant_id ? " · učesnik " + item.target_participant_id.slice(0, 8) : "")));
    auditHost.append(row);
  }
}
async function load() {
  if (!authorized || loading) return;
  loading = true;
  if (refreshButton) refreshButton.disabled = true;
  try {
    const data = await invoke({ action: "admin_list" });
    renderMessages(Array.isArray(data.messages) ? data.messages : []);
    renderReports(Array.isArray(data.reports) ? data.reports : []);
    renderMutes(Array.isArray(data.mutes) ? data.mutes : []);
    renderAudit(Array.isArray(data.audit) ? data.audit : []);
    if (count) count.textContent = (data.messages?.length || 0) + " poruka · " + (data.reports?.length || 0) + " prijava · " + (data.mutes?.length || 0) + " ograničenja";
    setStatus("Podaci su ažurirani.", "success");
  } catch (error) {
    setStatus(error?.message || "Moderatorski prikaz trenutno nije dostupan.", "error");
  } finally {
    loading = false;
    if (refreshButton) refreshButton.disabled = false;
  }
}
form?.addEventListener("submit", async event => {
  event.preventDefault();
  const message = input?.value.trim() || "";
  if (!message || !authorized || !sendButton) return;
  sendButton.disabled = true;
  try {
    await invoke({ action: "send", message, is_announcement: true });
    if (input) input.value = "";
    setStatus("Poruka organizatora je objavljena.", "success");
    await load();
  } catch (error) {
    setStatus(error?.message || "Poruku trenutno nije moguće objaviti.", "error");
  } finally {
    sendButton.disabled = false;
  }
});
refreshButton?.addEventListener("click", () => load());
if (recoveryCallbackInUrl) {
  // Password recovery flow must not trigger chat/admin permission RPC calls.
  stop();
  if (panel) panel.hidden = true;
  if (chatNavLink) chatNavLink.hidden = true;
} else {
  raceSupabase.auth.onAuthStateChange(() => {
    window.setTimeout(async () => {
      await checkPermission();
      if (authorized) await load();
    }, 0);
  });
  checkPermission().then(ok => { if (ok) load(); }).catch(() => {
    if (panel) panel.hidden = true;
    if (chatNavLink) chatNavLink.hidden = true;
    setStatus("Pristup moderatorskom chatu trenutno nije moguće provjeriti.", "error");
  });
}
