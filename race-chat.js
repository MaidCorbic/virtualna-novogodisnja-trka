import { raceSupabase } from "./supabase-client.js";

const make = (tag, className = "", text = "") => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== "") node.textContent = text;
  return node;
};
const formatTime = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : new Intl.DateTimeFormat("bs-BA", {
    day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit"
  }).format(date);
};
async function invoke(body) {
  const { data, error } = await raceSupabase.functions.invoke("race-chat", { body });
  if (error) throw error;
  if (data?.error) throw new Error(data.error);
  return data;
}

export async function mountRaceChat({ host, participantCode, accessToken }) {
  if (!host || !participantCode || !accessToken || host.querySelector(".race-chat")) return;

  const root = make("section", "race-chat");
  root.setAttribute("aria-labelledby", "race-chat-title");
  const header = make("header", "race-chat-header");
  const eyebrow = make("span", "race-chat-eyebrow", "Zajednica učesnika");
  const title = make("h3", "race-chat-title", "Zajednički chat trkača");
  title.id = "race-chat-title";
  const intro = make("p", "race-chat-intro", "Razmijeni iskustva, podrži druge trkače i prati važne poruke organizatora.");
  header.append(eyebrow, title, intro);

  const guide = make("div", "race-chat-guide");
  guide.setAttribute("aria-label", "Kako koristiti zajednički chat");
  const guideItems = [
    ["📢", "Obavijesti organizatora", "Prati zakačene poruke i važne informacije o trci."],
    ["🤝", "Podrška trkačima", "Podijeli iskustvo, motivaciju i čestitaj drugim učesnicima."],
    ["🛡️", "Sigurna komunikacija", "Ne objavljuj lične podatke. Neprimjerene poruke možeš prijaviti."]
  ];
  for (const [icon, heading, copy] of guideItems) {
    const item = make("article", "race-chat-guide-item");
    const symbol = make("span", "race-chat-guide-icon", icon);
    symbol.setAttribute("aria-hidden", "true");
    const textBlock = make("div", "race-chat-guide-copy");
    textBlock.append(make("strong", "", heading), make("p", "", copy));
    item.append(symbol, textBlock);
    guide.append(item);
  }
  const betaNote = make("p", "race-chat-beta-note", "BETA FAZA · Chat je u probnom radu. Ako primijetiš problem ili imaš prijedlog, javi organizatoru kroz opciju „Prijavi problem“.");
  header.append(guide, betaNote);

  const pinned = make("aside", "race-chat-pinned");
  pinned.hidden = true;
  pinned.setAttribute("aria-label", "Zakačena poruka organizatora");
  const pinnedTitle = make("strong", "race-chat-pinned-label", "ZAKAČENA PORUKA");
  const pinnedBody = make("p", "race-chat-pinned-body");
  pinned.append(pinnedTitle, pinnedBody);

  const feed = make("div", "race-chat-feed");
  feed.setAttribute("role", "log");
  feed.setAttribute("aria-live", "polite");
  feed.setAttribute("aria-relevant", "additions text");
  const status = make("p", "race-chat-status", "Povezujemo te s chatom…");
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");

  const form = make("form", "race-chat-compose");
  const textarea = make("textarea", "race-chat-input");
  textarea.rows = 2;
  textarea.maxLength = 600;
  textarea.required = true;
  textarea.placeholder = "Napiši poruku zajednici…";
  textarea.setAttribute("aria-label", "Poruka za zajednički chat");
  const composeFooter = make("div", "race-chat-compose-footer");
  const hint = make("small", "race-chat-compose-hint", "Poruke su vidljive svim odobrenim učesnicima i organizatorima.");
  const counter = make("small", "race-chat-counter", "0 / 600");
  const send = make("button", "race-chat-send", "Pošalji");
  send.type = "submit";
  composeFooter.append(hint, counter, send);
  form.append(textarea, composeFooter);
  root.append(header, pinned, feed, status, form);
  const historySection = host.querySelector('.participant-activity-history');
  host.insertBefore(root, historySection || host.firstChild);

  let sessionToken = "";
  let stopped = false;
  let timer = null;
  let launcher = null;
  let firstRender = true;
  let lastCount = 0;
  const setStatus = (message, kind = "") => {
    status.textContent = message;
    status.dataset.state = kind;
  };
  const stop = () => {
    if (stopped) return;
    stopped = true;
    if (timer) window.clearInterval(timer);
    if (launcher) launcher.remove();
    if (sessionToken) invoke({ action: "revoke", session_token: sessionToken }).catch(() => {});
    document.removeEventListener("race-participant-session-ended", stop);
    document.removeEventListener("visibilitychange", onVisibility);
    window.removeEventListener("beforeunload", stop);
  };
  const disableComposer = (message) => {
    textarea.disabled = true;
    send.disabled = true;
    setStatus(message, "error");
    stop();
  };
  const onVisibility = () => {
    if (!document.hidden && !stopped && sessionToken) loadMessages(false).catch(() => {});
  };
  document.addEventListener("race-participant-session-ended", stop);
  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("beforeunload", stop, { once: true });

  const renderPinned = (messages) => {
    const message = messages.find(item => item.pinned_at);
    if (!message) {
      pinned.hidden = true;
      pinnedBody.textContent = "";
      return;
    }
    pinned.hidden = false;
    pinnedBody.textContent = message.body;
  };

  const renderMessages = (messages) => {
    const wasAtBottom = firstRender || feed.scrollHeight - feed.scrollTop - feed.clientHeight < 80;
    const previousTop = feed.scrollTop;
    feed.replaceChildren();
    if (!messages.length) {
      feed.append(make("p", "race-chat-empty", "Još nema poruka. Započni razgovor s ostalim trkačima."));
    }
    for (const item of messages) {
      const article = make("article", "race-chat-message " + (item.sender_role === "organizer" ? "is-organizer" : "is-runner") + (item.is_mine ? " is-mine" : ""));
      const bubble = make("div", "race-chat-bubble");
      const meta = make("div", "race-chat-message-meta");
      const author = make("strong", "race-chat-author", item.sender_label || (item.sender_role === "organizer" ? "Organizator" : "Trkač"));
      const role = make("span", "race-chat-role", item.sender_role === "organizer" ? "ORGANIZATOR" : "TRKAČ");
      const time = make("time", "race-chat-time", formatTime(item.created_at));
      time.dateTime = item.created_at || "";
      meta.append(author, role, time);
      const body = make("p", "race-chat-message-body", item.body || "");
      bubble.append(meta, body);
      article.append(bubble);
      if (!item.is_mine) {
        const actions = make("div", "race-chat-message-actions");
        const report = make("button", "race-chat-report", "Prijavi poruku");
        report.type = "button";
        report.addEventListener("click", async () => {
          report.disabled = true;
          try {
            await invoke({
              action: "report",
              session_token: sessionToken,
              message_id: item.id,
              reason: "Prijava zbog spama ili neprimjerenog sadržaja."
            });
            report.textContent = "Prijavljeno";
            setStatus("Prijava je proslijeđena moderatoru.", "success");
          } catch (error) {
            report.disabled = false;
            setStatus(error?.message || "Poruku trenutno nije moguće prijaviti.", "error");
          }
        });
        actions.append(report);
        article.append(actions);
      }
      feed.append(article);
    }
    renderPinned(messages);
    if (wasAtBottom) feed.scrollTop = feed.scrollHeight;
    else feed.scrollTop = previousTop;
    firstRender = false;
    lastCount = messages.length;
  };

  async function loadMessages(showStatus = true) {
    if (stopped || !sessionToken) return;
    if (showStatus) setStatus("Učitavamo poruke…");
    try {
      const result = await invoke({ action: "list", session_token: sessionToken });
      if (stopped) return;
      const messages = Array.isArray(result.messages) ? result.messages : [];
      const changed = messages.length !== lastCount || (messages.at(-1)?.id !== feed.lastMessageId);
      // Re-render on every poll so edits, moderation and pin state are reflected.
      renderMessages(messages);
      if (messages.length) feed.lastMessageId = messages.at(-1)?.id || "";
      if (showStatus || changed) setStatus("Povezano · poruke se osvježavaju automatski.", "success");
    } catch (error) {
      const message = error?.message || "Veza s chatom je privremeno prekinuta.";
      if (/istekla|sesija|pristup chatu/i.test(message)) disableComposer(message);
      else setStatus(message, "error");
    }
  }

  textarea.addEventListener("input", () => { counter.textContent = textarea.value.length + " / 600"; });
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const message = textarea.value.trim();
    if (!message || send.disabled || stopped) return;
    send.disabled = true;
    textarea.disabled = true;
    setStatus("Šaljemo poruku…");
    try {
      await invoke({ action: "send", session_token: sessionToken, message });
      textarea.value = "";
      counter.textContent = "0 / 600";
      await loadMessages(false);
      setStatus("Poruka je poslana.", "success");
    } catch (error) {
      setStatus(error?.message || "Poruku trenutno nije moguće poslati.", "error");
    } finally {
      if (!stopped) {
        textarea.disabled = false;
        send.disabled = false;
        textarea.focus();
      }
    }
  });

  try {
    const session = await invoke({
      action: "session",
      participant_code: participantCode,
      access_token: accessToken
    });
    if (stopped) return;
    sessionToken = String(session.session_token || "");
    if (!/^[0-9a-f]{64}$/i.test(sessionToken)) throw new Error("Chat sesija nije ispravno otvorena.");
    setStatus("Dobro došao/la, " + String(session.sender_label || "trkaču") + ".", "success");
    launcher = make("button", "race-chat-launcher", "💬 Chat trkača");
    launcher.type = "button";
    launcher.setAttribute("aria-label", "Otvori zajednički chat trkača");
    launcher.setAttribute("aria-controls", "race-chat-title");
    launcher.addEventListener("click", () => {
      root.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
      title.setAttribute("tabindex", "-1");
      title.focus({ preventScroll: true });
    });
    document.body.append(launcher);
    await loadMessages(false);
    timer = window.setInterval(() => {
      if (!document.hidden && !stopped) loadMessages(false).catch(() => {});
    }, 5000);
  } catch (error) {
    textarea.disabled = true;
    send.disabled = true;
    setStatus(error?.message || "Chat trenutno nije dostupan. Pokušaj ponovo kasnije.", "error");
  }
}
