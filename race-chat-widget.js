import { raceSupabase } from "./supabase-client.js";

const make = (tag, cls = "", value = "") => {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (value) el.textContent = value;
  return el;
};
const fmt = (value) => {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "" : new Intl.DateTimeFormat("bs-BA", { day:"2-digit", month:"2-digit", hour:"2-digit", minute:"2-digit" }).format(d);
};
async function invoke(body) {
  const { data, error } = await raceSupabase.functions.invoke("race-chat", { body });
  if (error) throw error;
  if (data?.error) throw new Error(data.error);
  return data;
}

function mount() {
  if (document.querySelector("#race-chat-messenger")) return;
  const shell = make("div", "race-messenger");
  shell.id = "race-chat-messenger";
  const launcher = make("button", "race-messenger-launcher");
  launcher.type = "button";
  launcher.setAttribute("aria-label", "Otvori chat trkača");
  launcher.setAttribute("aria-expanded", "false");
  const launcherIcon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  launcherIcon.setAttribute("viewBox", "0 0 24 24");
  launcherIcon.setAttribute("aria-hidden", "true");
  launcherIcon.classList.add("race-messenger-icon-svg");
  const iconPath = document.createElementNS("http://www.w3.org/2000/svg", "path");
  iconPath.setAttribute("d", "M20 11.5a7.5 7.5 0 0 1-7.5 7.5H6l-3 2v-6.5A7.5 7.5 0 1 1 20 11.5Z");
  launcherIcon.append(iconPath);
  const launcherIconWrap = make("span", "race-messenger-launcher-icon");
  launcherIconWrap.append(launcherIcon);
  launcher.append(launcherIconWrap, make("span", "race-messenger-launcher-label", "Chat trkača"));
  const panel = make("section", "race-messenger-panel");
  panel.hidden = true;
  panel.setAttribute("aria-label", "Zajednički chat trkača");
  const top = make("header", "race-messenger-top");
  const avatar = make("span", "race-messenger-avatar", "V");
  const heading = make("div", "race-messenger-heading");
  heading.append(make("strong", "", "Zajednica trkača"), make("small", "", "Virtualna novogodišnja trka · beta"));
  const close = make("button", "race-messenger-close", "×");
  close.type = "button"; close.setAttribute("aria-label", "Zatvori chat");
  const settings = make("div", "race-messenger-settings");
  const clearButton = make("button", "race-messenger-setting race-messenger-clear", "Očisti chat");
  clearButton.type = "button"; clearButton.hidden = true;
  const activityToggle = make("button", "race-messenger-setting", "● Aktivnost: ON");
  const soundToggle = make("button", "race-messenger-setting", "♫ Zvuk: ON");
  const muteToggle = make("button", "race-messenger-setting", "Zzz Utišano: OFF");
  [activityToggle, soundToggle, muteToggle].forEach(button => { button.type = "button"; });
  settings.append(activityToggle, soundToggle, muteToggle, clearButton);
  top.append(avatar, heading, close);
  const pinned = make("aside", "race-messenger-pinned");
  pinned.hidden = true;
  pinned.append(make("strong", "", "VAŽNA PORUKA ORGANIZATORA"), make("p", "race-messenger-pinned-body"));
  const auth = make("div", "race-messenger-auth");
  auth.append(make("div", "race-messenger-auth-mark", "✉"), make("h3", "", "Pridruži se razgovoru"), make("p", "", "Prijavi se e-mail adresom koju si koristio/la prilikom registracije za trku. Poslat ćemo ti sigurnosni link za pristup."));
  const authForm = make("form", "race-messenger-auth-form");
  const email = make("input", "race-messenger-email");
  email.type = "email"; email.required = true; email.maxLength = 254; email.autocomplete = "email"; email.placeholder = "Tvoja e-mail adresa";
  email.setAttribute("aria-label", "E-mail adresa korištena za registraciju");
  const authButton = make("button", "race-messenger-auth-button", "Pošalji link za prijavu");
  authButton.type = "submit";
  authForm.append(email, authButton);
  const authStatus = make("p", "race-messenger-auth-status");
  authStatus.setAttribute("role", "status"); authStatus.setAttribute("aria-live", "polite");
  auth.append(authForm, authStatus);
  const chat = make("div", "race-messenger-chat");
  chat.hidden = true;
  const feed = make("div", "race-messenger-feed");
  feed.setAttribute("role", "log"); feed.setAttribute("aria-live", "polite"); feed.setAttribute("aria-relevant", "additions text");
  const status = make("p", "race-messenger-status"); status.setAttribute("role", "status");
  const profileBar = make("div", "race-messenger-profilebar");
  const profileButton = make("button", "race-messenger-profile", "Ime i prezime");
  profileButton.type = "button"; profileButton.title = "Klikni za promjenu profilne fotografije";
  const photoInput = make("input", "race-messenger-photo-input");
  photoInput.type = "file"; photoInput.accept = "image/jpeg,image/png,image/webp"; photoInput.hidden = true;
  profileBar.append(profileButton, photoInput);
  const compose = make("form", "race-messenger-compose");
  const input = make("textarea", "race-messenger-input");
  input.rows = 1; input.maxLength = 600; input.required = true; input.placeholder = "Napiši poruku…";
  input.setAttribute("aria-label", "Napiši poruku u chat");
  const send = make("button", "race-messenger-send", "➤"); send.type = "submit"; send.setAttribute("aria-label", "Pošalji poruku");
  compose.append(input, send);
  const footer = make("div", "race-messenger-footer");
  footer.append(make("span", "", "Piši pristojno i ne dijeli lične podatke."));
  const logout = make("button", "race-messenger-logout", "Odjava"); logout.type = "button";
  footer.append(logout);
  chat.append(feed, status, profileBar, compose, footer);
  panel.append(top, settings, pinned, auth, chat);
  shell.append(launcher, panel);
  document.body.append(shell);

  let sessionToken = "";
  let poller = null;
  let active = false;
  let busy = false;
  let lastId = "";
  let first = true;
  let authSubscription = null;
  const prefKey = "race-chat-preferences";
  let preferences = { activity:true, sound:true, muted:false };
  try { preferences = { ...preferences, ...JSON.parse(localStorage.getItem(prefKey) || "{}") }; } catch {}
  let previousMessageIds = new Set();
  let firstMessageLoad = true;
  let canClearChat = false;
  let currentProfileName = "Ime i prezime";
  let currentAvatarUrl = "";
  const savePreferences = () => { try { localStorage.setItem(prefKey, JSON.stringify(preferences)); } catch {} };
  const updatePreferenceButtons = () => {
    activityToggle.textContent = preferences.activity ? "● Aktivnost: ON" : "○ Aktivnost: OFF";
    soundToggle.textContent = preferences.sound ? "♫ Zvuk: ON" : "♫ Zvuk: OFF";
    muteToggle.textContent = preferences.muted ? "Zzz Utišano: ON" : "Zzz Utišano: OFF";
    activityToggle.classList.toggle("is-enabled", preferences.activity);
    soundToggle.classList.toggle("is-enabled", preferences.sound);
    muteToggle.classList.toggle("is-enabled", preferences.muted);
    activityToggle.setAttribute("aria-pressed", String(preferences.activity));
    soundToggle.setAttribute("aria-pressed", String(preferences.sound));
    muteToggle.setAttribute("aria-pressed", String(preferences.muted));
  };
  const playMessageSound = () => {
    if (!preferences.activity || !preferences.sound || preferences.muted) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx(), oscillator = ctx.createOscillator(), gain = ctx.createGain();
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(740, ctx.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(520, ctx.currentTime + .12);
      gain.gain.setValueAtTime(.0001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(.09, ctx.currentTime + .015);
      gain.gain.exponentialRampToValueAtTime(.0001, ctx.currentTime + .18);
      oscillator.connect(gain); gain.connect(ctx.destination);
      oscillator.start(); oscillator.stop(ctx.currentTime + .19);
      oscillator.onended = () => ctx.close();
    } catch {}
  };
  updatePreferenceButtons();
  activityToggle.addEventListener("click", () => { preferences.activity = !preferences.activity; savePreferences(); updatePreferenceButtons(); });
  soundToggle.addEventListener("click", () => { preferences.sound = !preferences.sound; savePreferences(); updatePreferenceButtons(); });
  muteToggle.addEventListener("click", () => { preferences.muted = !preferences.muted; savePreferences(); updatePreferenceButtons(); });

  const setStatus = (message, error = false) => { status.textContent = message; status.dataset.error = String(error); };
  const setOpen = (open) => {
    panel.hidden = !open;
    launcher.setAttribute("aria-expanded", String(open));
    launcher.classList.toggle("is-open", open);
    if (open && active) input.focus();
  };
  const revoke = async () => {
    if (poller) clearInterval(poller);
    poller = null;
    const token = sessionToken; sessionToken = ""; active = false;
    if (token) { try { await invoke({ action:"revoke", session_token:token }); } catch {} }
  };
  const render = (messages) => {
    const bottom = first || feed.scrollHeight - feed.scrollTop - feed.clientHeight < 80;
    const oldTop = feed.scrollTop;
    feed.replaceChildren();
    if (!messages.length) feed.append(make("p", "race-messenger-empty", "Još nema poruka. Započni razgovor s trkačima."));
    const pinnedMessage = messages.find(m => m.pinned_at);
    pinned.hidden = !pinnedMessage;
    pinned.querySelector(".race-messenger-pinned-body").textContent = pinnedMessage?.body || "";
    for (const item of messages) {
      const row = make("article", "race-messenger-message" + (item.sender_role === "organizer" ? " is-organizer" : "") + (item.is_mine ? " is-mine" : ""));
      const bubble = make("div", "race-messenger-bubble");
      const meta = make("div", "race-messenger-meta");
      const senderName = make(item.is_mine ? "button" : "strong", item.is_mine ? "race-messenger-own-name" : "", item.sender_label || (item.sender_role === "organizer" ? "Organizator" : "Trkač"));
      if (item.is_mine) { senderName.type = "button"; senderName.title = "Klikni za promjenu profilne fotografije"; senderName.addEventListener("click", () => photoInput.click()); }
      if (item.avatar_url) {
        const photo = make("img", "race-messenger-message-avatar");
        photo.src = item.avatar_url; photo.alt = ""; photo.loading = "lazy";
        meta.append(photo);
      }
      meta.append(senderName, make("time", "", fmt(item.created_at)));
      bubble.append(meta, make("p", "", item.body || ""));
      if (item.is_mine) {
        const receipt = make("span", "race-messenger-receipt", item.seen_at ? "✓✓" : "✓");
        receipt.setAttribute("aria-label", item.seen_at ? "Viđeno" : "Poslano");
        receipt.title = item.seen_at ? "Viđeno" : "Poslano";
        bubble.append(receipt);
      }
      row.append(bubble);
      if (!item.is_mine) {
        const report = make("button", "race-messenger-report", "Prijavi poruku"); report.type = "button";
        report.addEventListener("click", async () => {
          report.disabled = true;
          try { await invoke({ action:"report", session_token:sessionToken, message_id:item.id, reason:"Prijava zbog spama ili neprimjerenog sadržaja." }); report.textContent = "Prijavljeno"; setStatus("Prijava je proslijeđena moderatoru."); }
          catch(e) { report.disabled = false; setStatus(e.message || "Prijava nije uspjela.", true); }
        });
        row.append(report);
      }
      feed.append(row);
    }
    if (bottom) feed.scrollTop = feed.scrollHeight; else feed.scrollTop = oldTop;
    first = false;
  };
  const load = async () => {
    if (!active || !sessionToken || busy) return;
    try {
      const result = await invoke({ action:"list", session_token:sessionToken });
      if (!active) return;
      const messages = Array.isArray(result.messages) ? result.messages : [];
      const hasNewIncoming = !firstMessageLoad && messages.some(m => !previousMessageIds.has(m.id) && !m.is_mine);
      if (hasNewIncoming && !document.hidden) playMessageSound();
      previousMessageIds = new Set(messages.map(m => m.id));
      firstMessageLoad = false;
      render(messages);
      lastId = messages.at(-1)?.id || "";
      setStatus("Povezano · poruke se osvježavaju automatski.");
    } catch(e) {
      setStatus(e.message || "Veza je privremeno prekinuta.", true);
    }
  };
  const startSession = async () => {
    if (busy || active) return;
    busy = true;
    authButton.disabled = true;
    authStatus.textContent = "Provjeravamo prijavu…";
    try {
      const result = await invoke({ action:"session" });
      sessionToken = String(result.session_token || "");
      if (!/^[0-9a-f]{64}$/i.test(sessionToken)) throw new Error("Chat sesija nije ispravno otvorena.");
      active = true; firstMessageLoad = true; previousMessageIds = new Set(); auth.hidden = true; chat.hidden = false;
      currentProfileName = String(result.sender_label || "Ime i prezime");
      currentAvatarUrl = String(result.avatar_url || "");
      canClearChat = result.can_clear === true;
      clearButton.hidden = !canClearChat;
      profileButton.textContent = "Profil: " + currentProfileName + " · Promijeni sliku";
      setStatus("Dobro došao/la, " + currentProfileName + ".");
      await load();
      poller = setInterval(() => { if (!document.hidden) load(); }, 5000);
    } catch(e) {
      auth.hidden = false; chat.hidden = true;
      const message = e.message || "Ova e-mail adresa nema aktivnu prijavu za trku.";
      if (/nije povezana s odobrenom prijavom|e-mail prijava nije potvrđena/i.test(message)) {
        await raceSupabase.auth.signOut();
      }
      authStatus.textContent = message;
      authStatus.dataset.error = "true";
    } finally { busy = false; authButton.disabled = false; }
  };

  authForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!authForm.reportValidity()) return;
    authButton.disabled = true; authStatus.textContent = "Šaljemo sigurnosni link…"; authStatus.dataset.error = "false";
    try {
      const { error } = await raceSupabase.auth.signInWithOtp({
        email: email.value.trim().toLowerCase(),
        options: { shouldCreateUser: true, emailRedirectTo: window.location.origin + window.location.pathname }
      });
      if (error) throw error;
      authStatus.textContent = "Link za prijavu je poslan. Otvori e-mail na ovom uređaju i klikni link. Nakon povratka na stranicu chat će se otvoriti automatski.";
    } catch(e) {
      authStatus.textContent = e.message || "Link nije moguće poslati. Pokušaj ponovo.";
      authStatus.dataset.error = "true";
    } finally { authButton.disabled = false; }
  });
  profileButton.addEventListener("click", () => photoInput.click());
  photoInput.addEventListener("change", async () => {
    const file = photoInput.files?.[0];
    photoInput.value = "";
    if (!file || !active) return;
    if (!["image/jpeg","image/png","image/webp"].includes(file.type) || file.size > 2 * 1024 * 1024) {
      setStatus("Odaberi JPG, PNG ili WebP sliku do 2 MB.", true); return;
    }
    profileButton.disabled = true; setStatus("Pripremamo profilnu fotografiju…");
    try {
      const bitmap = await createImageBitmap(file);
      const scale = Math.min(1, 512 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close?.();
      const dataUrl = canvas.toDataURL("image/jpeg", .82);
      const result = await invoke({ action:"avatar_upload", session_token:sessionToken, mime_type:"image/jpeg", image_base64:dataUrl.split(",")[1] });
      currentAvatarUrl = result.avatar_url || "";
      setStatus("Profilna fotografija je sačuvana.");
      await load();
    } catch (e) { setStatus(e.message || "Fotografiju nije moguće sačuvati.", true); }
    finally { profileButton.disabled = false; }
  });
  clearButton.addEventListener("click", async () => {
    if (!canClearChat || !window.confirm("Trajno obrisati sve poruke iz zajedničkog chata za sve korisnike? Ova radnja se ne može poništiti.")) return;
    clearButton.disabled = true;
    try {
      await invoke({ action:"clear" });
      await load();
      setStatus("Historija chata je trajno očišćena.");
    } catch (e) { setStatus(e.message || "Chat nije moguće očistiti.", true); }
    finally { clearButton.disabled = false; }
  });

  compose.addEventListener("submit", async (event) => {
    event.preventDefault();
    const message = input.value.trim();
    if (!message || !active || busy) return;
    busy = true; send.disabled = true; input.disabled = true; setStatus("Šaljemo poruku…");
    try {
      await invoke({ action:"send", session_token:sessionToken, message });
      input.value = ""; await load(); setStatus("Poruka je poslana.");
    } catch(e) { setStatus(e.message || "Poruku nije moguće poslati.", true); }
    finally { busy = false; send.disabled = false; input.disabled = false; input.focus(); }
  });
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); compose.requestSubmit(); }
  });
  let dragged = false;
  let dragState = null;
  const isMobile = () => window.matchMedia("(max-width: 640px)").matches;
  try {
    const saved = JSON.parse(localStorage.getItem("race-chat-launcher-position") || "null");
    if (isMobile() && saved && Number.isFinite(saved.left) && Number.isFinite(saved.top)) {
      shell.style.left = Math.max(8, Math.min(window.innerWidth - 76, saved.left)) + "px";
      shell.style.top = Math.max(8, Math.min(window.innerHeight - 76, saved.top)) + "px";
      shell.style.right = "auto"; shell.style.bottom = "auto";
    }
  } catch {}
  launcher.addEventListener("pointerdown", (event) => {
    if (!isMobile() || event.button !== 0) return;
    dragged = false;
    const rect = shell.getBoundingClientRect();
    dragState = { id:event.pointerId, x:event.clientX, y:event.clientY, left:rect.left, top:rect.top };
    launcher.setPointerCapture?.(event.pointerId);
  });
  launcher.addEventListener("pointermove", (event) => {
    if (!dragState || dragState.id !== event.pointerId || !isMobile()) return;
    const dx = event.clientX - dragState.x, dy = event.clientY - dragState.y;
    if (!dragged && Math.hypot(dx, dy) < 7) return;
    dragged = true;
    const left = Math.max(8, Math.min(window.innerWidth - 76, dragState.left + dx));
    const top = Math.max(8, Math.min(window.innerHeight - 76, dragState.top + dy));
    shell.style.left = left + "px"; shell.style.top = top + "px";
    shell.style.right = "auto"; shell.style.bottom = "auto";
  });
  const finishDrag = (event) => {
    if (!dragState || dragState.id !== event.pointerId) return;
    if (dragged) {
      const rect = shell.getBoundingClientRect();
      try { localStorage.setItem("race-chat-launcher-position", JSON.stringify({left:rect.left,top:rect.top})); } catch {}
      setTimeout(() => { dragged = false; }, 80);
    }
    dragState = null;
  };
  launcher.addEventListener("pointerup", finishDrag);
  launcher.addEventListener("pointercancel", finishDrag);
  launcher.addEventListener("click", (event) => {
    if (dragged) { event.preventDefault(); return; }
    setOpen(panel.hidden);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !panel.hidden) {
      setOpen(false);
      launcher.focus();
    }
  });
  close.addEventListener("click", () => setOpen(false));
  logout.addEventListener("click", async () => {
    await revoke();
    await raceSupabase.auth.signOut();
    chat.hidden = true; auth.hidden = false; authStatus.textContent = "Odjavljen/a si iz chata.";
  });
  document.addEventListener("visibilitychange", () => { if (!document.hidden && active) load(); });
  raceSupabase.auth.getSession().then(({ data }) => { if (data?.session?.access_token) startSession(); });
  const { data } = raceSupabase.auth.onAuthStateChange((event, session) => {
    if (event === "SIGNED_IN" && session?.access_token) setTimeout(startSession, 0);
    if (event === "SIGNED_OUT") {
      revoke(); auth.hidden = false; chat.hidden = true;
    }
  });
  authSubscription = data?.subscription || null;
  window.addEventListener("beforeunload", () => {
    if (poller) clearInterval(poller);
    authSubscription?.unsubscribe();
  }, { once:true });
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount, { once:true });
else mount();
