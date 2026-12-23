import { raceSupabase } from "./supabase-client.js";

const make = (tag, cls = "", value = "") => {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (value) el.textContent = value;
  return el;
};
const appendChatTextWithMentions = (parent, value) => {
  const text = String(value || "");
  const pattern = /@(?:\d{1,8}|everyone)\b/gi;
  let cursor = 0;
  for (const match of text.matchAll(pattern)) {
    const index = match.index ?? 0;
    if (index > cursor) parent.append(document.createTextNode(text.slice(cursor, index)));
    const mention = document.createElement("span");
    mention.className = "race-messenger-mention";
    mention.textContent = match[0];
    parent.append(mention);
    cursor = index + match[0].length;
  }
  if (cursor < text.length) parent.append(document.createTextNode(text.slice(cursor)));
};
const svgIcon = (name) => {
  const paths = {
    sparkles: "M12 3l1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7L12 3Zm7 12 .9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15Z",
    grid: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
    settings: "M12 8.2a3.8 3.8 0 1 0 0 7.6 3.8 3.8 0 0 0 0-7.6Zm0-5.2 1.1 2.2 2.4.8 2.2-1.1 1.7 1.7-1.1 2.2.8 2.4 2.2 1.1v2.4l-2.2 1.1-.8 2.4 1.1 2.2-1.7 1.7-2.2-1.1-2.4.8L12 22l-1.1-2.2-2.4-.8-2.2 1.1-1.7-1.7 1.1-2.2-.8-2.4-2.2-1.1v-2.4l2.2-1.1.8-2.4-1.1-2.2 1.7-1.7 2.2 1.1 2.4-.8L12 3Z",
    close: "M6 6l12 12M18 6 6 18",
    plus: "M12 5v14M5 12h14",
    mic: "M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3Zm-7 8a7 7 0 0 0 14 0M12 18v3m-4 0h8",
    send: "M4 12 20 4l-5 16-3-6-8-2Zm8 2 8-10"
  };
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.9");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  svg.classList.add("race-messenger-svg-icon");
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", paths[name] || paths.sparkles);
  svg.append(path);
  return svg;
};
const setButtonIcon = (button, name) => {
  button.replaceChildren(svgIcon(name));
  button.classList.add("race-messenger-icon-button");
};
const fmt = (value) => {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "" : new Intl.DateTimeFormat("bs-BA", { day:"2-digit", month:"2-digit", hour:"2-digit", minute:"2-digit" }).format(d);
};
async function invoke(body) {
  const { data, error } = await raceSupabase.functions.invoke("race-chat", { body });
  if (error) {
    let serverMessage = "";
    const response = error?.context;
    if (response && typeof response.json === "function") {
      try {
        const payload = await response.json();
        if (typeof payload?.error === "string") serverMessage = payload.error;
      } catch {}
    }
    const fallbackMessage = error?.message === "Edge Function returned a non-2xx status code"
      ? "Chat trenutno nije dostupan. Pokušaj ponovo."
      : error?.message;
    throw new Error(serverMessage || fallbackMessage || "Chat trenutno nije dostupan.");
  }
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
  const launcherLabel = make("span", "race-messenger-launcher-label", "Chat trkača");
  const unreadBadge = make("span","race-messenger-unread",""); unreadBadge.hidden = true;
  let groupUnreadCount = 0;
  let directUnreadCount = 0;
  const updateLauncherUnread = () => {
    const total = groupUnreadCount + directUnreadCount;
    unreadBadge.hidden = total < 1;
    unreadBadge.textContent = total > 99 ? "99+" : String(total);
    launcher.setAttribute("aria-label", total ? "Otvori chat trkača, " + total + " nepročitanih poruka" : "Otvori chat trkača");
  };
  window.addEventListener("race-chat-direct-unread", event => {
    directUnreadCount = Math.max(0, Number(event.detail?.count) || 0);
    updateLauncherUnread();
  });
  launcher.append(launcherIconWrap, launcherLabel, unreadBadge);
  const panel = make("section", "race-messenger-panel");
  panel.hidden = true;
  panel.setAttribute("aria-label", "Zajednički chat trkača");
  const top = make("header", "race-messenger-top");
  const avatar = make("span", "race-messenger-avatar", "V");
  const heading = make("div", "race-messenger-heading");
  heading.append(make("strong", "", "Zajednica trkača"), make("small", "", "Virtualna novogodišnja trka · beta"));
  const hubButton=make("button","race-messenger-hub-open");hubButton.type="button";hubButton.setAttribute("aria-label","Aktivnosti zajednice");setButtonIcon(hubButton,"sparkles");
  const galleryButton = make("button", "race-messenger-gallery-open"); galleryButton.type="button"; galleryButton.setAttribute("aria-label","Otvori galeriju zajednice"); galleryButton.title="Fotografije i videozapisi";setButtonIcon(galleryButton,"grid");
  const settingsButton = make("button", "race-messenger-settings-open"); settingsButton.type = "button"; settingsButton.setAttribute("aria-label", "Otvori postavke chata"); settingsButton.setAttribute("aria-expanded", "false");setButtonIcon(settingsButton,"settings");
  const close = make("button", "race-messenger-close");
  close.type = "button"; close.setAttribute("aria-label", "Zatvori chat");setButtonIcon(close,"close");
  const settingsPanel = make("section", "race-messenger-settings-panel"); settingsPanel.hidden = true; settingsPanel.id = "race-chat-settings-panel"; settingsPanel.setAttribute("aria-label", "Postavke chata");
  settingsButton.setAttribute("aria-controls", settingsPanel.id);
  const settingsIntro = make("div", "race-messenger-settings-intro");
  settingsIntro.append(make("strong", "", "POSTAVKE CHATA"), make("small", "", "Uredi izgled, čitljivost i zvuk razgovora."));
  const settings = make("div", "race-messenger-settings");
  const clearButton = make("button", "race-messenger-setting race-messenger-clear", "Očisti chat");
  clearButton.type = "button"; clearButton.hidden = true;
  const activityToggle = make("button", "race-messenger-setting", "● Aktivnost: ON");
  const soundToggle = make("button", "race-messenger-setting", "♫ Zvuk: ON");
  const muteToggle = make("button", "race-messenger-setting", "Zzz Utišano: OFF");
  activityToggle.title = "Uključi ili isključi zvuk za nove dolazne poruke";
  soundToggle.title = "Uključi ili isključi zvuk tipkanja i slanja poruka";
  muteToggle.title = "Privremeno utišaj sve zvukove chata";
  [activityToggle, soundToggle, muteToggle].forEach(button => { button.type = "button"; button.setAttribute("aria-live", "polite"); });
  settings.append(activityToggle, soundToggle, muteToggle, clearButton);
  const appearance = make("div", "race-messenger-appearance");
  appearance.append(make("h3", "", "Izgled i čitljivost"));
  const darkLabel = make("label", "race-messenger-option");
  const darkToggle = make("input"); darkToggle.type = "checkbox"; darkLabel.append(darkToggle, make("span", "", "Tamna tema"));
  const largeLabel = make("label", "race-messenger-option");
  const largeTextToggle = make("input"); largeTextToggle.type = "checkbox"; largeLabel.append(largeTextToggle, make("span", "", "Veći tekst"));
  const motionLabel = make("label", "race-messenger-option");
  const reduceMotionToggle = make("input"); reduceMotionToggle.type = "checkbox"; motionLabel.append(reduceMotionToggle, make("span", "", "Smanji animacije"));
  const compactLabel = make("label", "race-messenger-option");
  const compactToggle = make("input"); compactToggle.type = "checkbox"; compactLabel.append(compactToggle, make("span", "", "Kompaktne poruke"));
  const compactMediaLabel = make("label", "race-messenger-option");
  const compactMediaToggle = make("input"); compactMediaToggle.type = "checkbox"; compactMediaLabel.append(compactMediaToggle, make("span", "", "Manje fotografije i videi"));
  const avatarsLabel = make("label", "race-messenger-option");
  const avatarsToggle = make("input"); avatarsToggle.type = "checkbox"; avatarsLabel.append(avatarsToggle, make("span", "", "Prikaži avatare"));
  const contrastLabel = make("label", "race-messenger-option");
  const contrastToggle = make("input"); contrastToggle.type = "checkbox"; contrastLabel.append(contrastToggle, make("span", "", "Pojačan kontrast"));
  const rolesLabel = make("label", "race-messenger-option");
  const rolesToggle = make("input"); rolesToggle.type = "checkbox"; rolesLabel.append(rolesToggle, make("span", "", "Prikaži oznake uloga"));
  const resetAppearanceButton = make("button", "race-messenger-reset-appearance", "Vrati preporučeni izgled");
  resetAppearanceButton.type = "button";
  resetAppearanceButton.title = "Vrati preporučene boje, pozadinu i prikaz poruka";
  const colorsTitle = make("p", "race-messenger-colors-title", "Boje pozadine · automatski kontrast");
  const colorInputs = [];
  const colorsRow = make("div", "race-messenger-colors");
  for (let i = 0; i < 3; i++) {
    const label = make("label", "race-messenger-color"); label.append(make("span", "", "Boja " + (i + 1)));
    const picker = make("input"); picker.type = "color"; picker.setAttribute("aria-label", "Boja gradijenta " + (i + 1));
    colorInputs.push(picker); label.append(picker); colorsRow.append(label);
  }
  const paletteTitle = make("p", "race-messenger-colors-title", "Brze palete");
  const paletteGrid = make("div", "race-messenger-palette-grid");
  const palettes = [
    {id:"arctic",name:"Arctic",colors:["#dcecf6","#8dc7d5","#e5f0ff"]},
    {id:"lagoon",name:"Laguna",colors:["#d7f3ee","#73c9bb","#b9e8e3"]},
    {id:"sky",name:"Nebo",colors:["#dce8ff","#91b6ed","#c9dcfa"]},
    {id:"coral",name:"Koral",colors:["#ffe1d6","#f2a58e","#f9d7c7"]},
    {id:"lilac",name:"Lila",colors:["#eee5ff","#b6a4e8","#d9cff8"]},
    {id:"mint",name:"Menta",colors:["#e0f2df","#9bcba8","#c6e5d0"]},
    {id:"sand",name:"Pijesak",colors:["#f6ead7","#d9bd91","#ead9bc"]},
    {id:"night",name:"Noć",colors:["#b8d2e6","#547e9b","#9bb7cf"]}
  ];
  const paletteButtons = palettes.map(palette => {
    const button = make("button","race-messenger-palette",palette.name);
    button.type = "button"; button.dataset.palette = palette.id;
    button.style.setProperty("--palette-preview","linear-gradient(110deg,"+palette.colors.join(",")+")");
    button.setAttribute("aria-label","Primijeni paletu "+palette.name);
    return {button,palette};
  });
  paletteButtons.forEach(item => paletteGrid.append(item.button));
  const patternTitle = make("p", "race-messenger-colors-title", "Uzorak pozadine");
  const patternGrid = make("div","race-messenger-pattern-grid");
  const patterns = [{id:"waves",name:"Valovi"},{id:"honeycomb",name:"Saće"},{id:"topography",name:"Topografija"},{id:"paper",name:"Papir"},{id:"sport",name:"Trka"},{id:"mesh",name:"Mreža"},{id:"none",name:"Bez uzorka"}];
  const patternButtons = patterns.map(pattern => {
    const button = make("button","race-messenger-pattern",pattern.name);
    button.type="button"; button.dataset.pattern=pattern.id;
    button.setAttribute("aria-label","Uzorak: "+pattern.name);
    return {button,pattern};
  });
  patternButtons.forEach(item => patternGrid.append(item.button));
  const directionTitle = make("p","race-messenger-colors-title","Smjer gradijenta");
  const directionSelect = make("div","race-messenger-direction");
  const directions = [{id:"135deg",name:"↘"},{id:"45deg",name:"↗"},{id:"90deg",name:"→"}];
  const directionButtons = directions.map(direction => {
    const button=make("button","race-messenger-direction-button",direction.name);
    button.type="button";button.dataset.direction=direction.id;
    button.setAttribute("aria-label","Smjer gradijenta "+direction.id);
    return {button,direction};
  });
  directionButtons.forEach(item=>directionSelect.append(item.button));
  const colorsPreview = make("div", "race-messenger-colors-preview");
  colorsPreview.setAttribute("role", "img");
  colorsPreview.setAttribute("aria-label", "Pregled gradijenta razgovora");
  const optionsGrid = make("div", "race-messenger-appearance-options");
  optionsGrid.append(darkLabel, largeLabel, motionLabel, compactLabel, compactMediaLabel, avatarsLabel, contrastLabel, rolesLabel);
  const paletteSection = make("section", "race-messenger-appearance-section");
  paletteSection.append(paletteTitle, paletteGrid);
  const patternSection = make("section", "race-messenger-appearance-section");
  patternSection.append(patternTitle, patternGrid);
  const directionSection = make("section", "race-messenger-appearance-section");
  directionSection.append(directionTitle, directionSelect);
  const colorsSection = make("section", "race-messenger-appearance-section race-messenger-colors-section");
  colorsSection.append(colorsTitle, colorsRow, colorsPreview);
  const avatarFramesSection = make("section", "race-messenger-appearance-section race-messenger-avatar-frames");
  const avatarFramesTitle = make("p", "race-messenger-colors-title", "Profilni okviri · 20 stilova");
  const avatarFramesHint = make("small", "race-messenger-frame-hint", "Odaberi okvir; neki imaju diskretnu animaciju.");
  const avatarFramesGrid = make("div", "race-messenger-avatar-frame-grid");
  const avatarFrames = [
    ["classic","Klasični"],["silver","Srebro"],["gold","Zlato"],["aurora","Aurora"],
    ["neon","Neon"],["ice","Led"],["fire","Plamen"],["forest","Šuma"],
    ["ocean","Ocean"],["royal","Kraljevski"],["pixel","Pixel"],["rainbow","Duga"],
    ["pulse","Puls"],["orbit","Orbita"],["spark","Iskre"],["holo","Hologram"],
    ["sport","Sport"],["velvet","Baršun"],["crystal","Kristal"],["minimal","Minimal"]
  ];
  const avatarFrameButtons = avatarFrames.map(([id,label]) => {
    const button = make("button","race-messenger-avatar-frame-choice");
    button.type = "button"; button.dataset.frame = id;
    button.setAttribute("aria-label","Profilni okvir: "+label);
    button.setAttribute("aria-pressed","false");
    const sample = make("span","race-messenger-frame-sample", "M");
    sample.dataset.frame = id;
    const caption = make("span","race-messenger-frame-caption",label);
    button.append(sample,caption); avatarFramesGrid.append(button);
    return {button,id};
  });
  const saveAvatarFrameButton = make("button","race-messenger-save-frame","☆ Sačuvaj odabrani okvir");
  saveAvatarFrameButton.type = "button";
  const savedAvatarFramesLabel = make("small","race-messenger-saved-frames-label","Sačuvani okviri: još nema sačuvanih.");
  avatarFramesSection.append(avatarFramesTitle,avatarFramesHint,avatarFramesGrid,saveAvatarFrameButton,savedAvatarFramesLabel);
  appearance.append(optionsGrid, paletteSection, patternSection, directionSection, colorsSection, avatarFramesSection, resetAppearanceButton);
  settingsPanel.append(settingsIntro, settings, appearance);
  const savedSection = make("section", "race-messenger-saved-section");
  savedSection.append(make("strong", "", "Sačuvane poruke"), make("small", "", "Ostaju sačuvane na ovom uređaju."));
  const savedList = make("div", "race-messenger-saved-list");
  savedSection.append(savedList);
  const renderSavedMessages = () => {
    savedList.replaceChildren();
    if (!savedMessages.length) { savedList.append(make("p", "race-messenger-saved-empty", "Još nema sačuvanih poruka.")); return; }
    for (const saved of [...savedMessages].reverse()) {
      const item = make("article", "race-messenger-saved-item");
      const body = make("p", "", saved.body || "Prilog iz razgovora");
      const meta = make("small", "", (saved.sender || "Član") + " · " + (saved.date || ""));
      const remove = make("button", "", "Ukloni"); remove.type = "button";
      remove.addEventListener("click", () => { savedMessages = savedMessages.filter(entry => entry.id !== saved.id); persistSavedMessages(); renderSavedMessages(); });
      item.append(body, meta, remove); savedList.append(item);
    }
  };
  const savedToggle = make("button", "race-messenger-setting race-messenger-saved-toggle", "★ Sačuvane poruke");
  savedToggle.type = "button"; savedToggle.setAttribute("aria-expanded", "false");
  savedToggle.addEventListener("click", () => { const open = savedSection.hidden; savedSection.hidden = !open; savedToggle.setAttribute("aria-expanded", String(open)); if (open) renderSavedMessages(); });
  settingsPanel.append(savedToggle, savedSection);
  savedSection.hidden = true;
  top.append(avatar, heading, hubButton, galleryButton, settingsButton, close);
  const pinned = make("aside", "race-messenger-pinned");
  pinned.hidden = true;
  pinned.append(make("strong", "", "VAŽNA PORUKA ORGANIZATORA"), make("p", "race-messenger-pinned-body"));
  const auth = make("div", "race-messenger-auth");
  auth.append(make("div", "race-messenger-auth-mark", "✓"), make("h3", "", "Dobro došao/la u zajednicu!"));
  const authIntro = make("p", "", "Uđi kao gost ili nastavi s potvrđenim profilom učesnika.");
  const authForm = make("div", "race-messenger-auth-form");
  const guestNameLabel = make("label", "race-messenger-guest-name-label", "Kako želiš da te zovemo?");
  const guestNameInput = make("input", "race-messenger-guest-name");
  guestNameInput.type = "text"; guestNameInput.maxLength = 32; guestNameInput.minLength = 2;
  guestNameInput.autocomplete = "nickname"; guestNameInput.placeholder = "Unesi ime ili nadimak";
  guestNameInput.setAttribute("aria-label", "Ime prikazano u chatu");
  guestNameLabel.htmlFor = "race-chat-guest-name"; guestNameInput.id = "race-chat-guest-name";
  guestNameLabel.hidden = true; guestNameInput.hidden = true;
  const authButton = make("button", "race-messenger-auth-button", "Pokušaj ponovo");
  authButton.type = "button";
  authForm.append(guestNameLabel, guestNameInput, authButton);
  const authStatus = make("p", "race-messenger-auth-status");
  authStatus.setAttribute("role", "status"); authStatus.setAttribute("aria-live", "polite");
  auth.append(authIntro, authForm, authStatus);

  const welcome = make("section", "race-messenger-welcome");
  welcome.setAttribute("aria-labelledby", "race-chat-welcome-title");
  welcome.innerHTML = '<div class="race-messenger-welcome-orbit" aria-hidden="true"><span>V</span><i></i><i></i><i></i></div><p class="race-messenger-welcome-eyebrow">VIRTUALNA NOVOGODIŠNJA TRKA</p><h2 id="race-chat-welcome-title">Zajedno smo jači.</h2><p class="race-messenger-welcome-copy">Upoznaj druge trkače, podijeli napredak i budi dio naše zajednice.</p><div class="race-messenger-welcome-highlights"><span><b>01</b> Razgovaraj</span><span><b>02</b> Reaguj</span><span><b>03</b> Podrži</span></div>';
  const welcomeEnter = make("button", "race-messenger-welcome-enter", "Uđi u zajednicu");
  welcomeEnter.type = "button";
  const welcomeNote = make("small", "race-messenger-welcome-note", "Prijavljeni učesnici nastavljaju bez ponovnog unosa podataka.");
  welcome.append(welcomeEnter, welcomeNote);

  const attachmentPreview = make("div", "race-messenger-attachment-pending");
  attachmentPreview.hidden = true;
  const pendingThumb = make("img", "race-messenger-attachment-pending-thumb");
  pendingThumb.alt = "Pregled fotografije za slanje";
  const pendingVideoPreview = make("video", "race-messenger-video-pending-preview");
  pendingVideoPreview.controls = true; pendingVideoPreview.playsInline = true; pendingVideoPreview.preload = "metadata"; pendingVideoPreview.hidden = true;
  const pendingMeta = make("div", "race-messenger-attachment-pending-meta");
  const pendingMetaLabel = make("small", "", "Pregled priloga");
  pendingMeta.append(make("strong", "", "Fotografija spremna za slanje"), pendingMetaLabel);
  const removeAttachment = make("button", "race-messenger-attachment-remove", "Ukloni");
  removeAttachment.type = "button";
  removeAttachment.setAttribute("aria-label", "Ukloni fotografiju iz poruke");
  attachmentPreview.append(pendingThumb, pendingVideoPreview, pendingMeta, removeAttachment);
  const voicePreview = make("div", "race-messenger-voice-pending"); voicePreview.hidden = true;
  const voicePreviewAudio = make("audio", "race-messenger-voice-preview"); voicePreviewAudio.controls = true; voicePreviewAudio.preload = "metadata";
  const voicePreviewMeta = make("div", "race-messenger-voice-pending-meta");
  const voicePreviewTitle = make("strong", "", "Glasovna poruka spremna");
  const voicePreviewHint = make("small", "", "Preslušaj prije slanja · najviše 45 sekundi"); voicePreviewMeta.append(voicePreviewTitle, voicePreviewHint);
  const voicePreviewActions = make("div", "race-messenger-voice-pending-actions");
  const voiceCancel = make("button", "", "Obriši"); voiceCancel.type = "button";
  const voiceSend = make("button", "", "Pošalji"); voiceSend.type = "button"; voicePreviewActions.append(voiceCancel, voiceSend);
  voicePreview.append(voicePreviewAudio, voicePreviewMeta, voicePreviewActions);
  const recordingStatus = make("div", "race-messenger-recording-status"); recordingStatus.hidden = true;
  recordingStatus.setAttribute("role", "status"); recordingStatus.setAttribute("aria-live", "polite");
  const recordingDot = make("span", "race-messenger-recording-dot");
  const recordingLabel = make("strong", "", "Snimanje glasovne poruke");
  const recordingTime = make("time", "", "00:00"); recordingStatus.append(recordingDot, recordingLabel, recordingTime);

  const hub=make("section","race-messenger-hub");hub.hidden=true;
  const hubHead=make("header","race-messenger-hub-head");hubHead.append(make("strong","","Aktivnosti zajednice"));const hubClose=make("button","race-messenger-hub-close","×");hubClose.type="button";hubHead.append(hubClose);
  const hubTabs=make("nav","race-messenger-hub-tabs"),hubContent=make("div","race-messenger-hub-content");hub.append(hubHead,hubTabs,hubContent);
  const gallery = make("section","race-messenger-gallery"); gallery.hidden=true; gallery.setAttribute("role","dialog"); gallery.setAttribute("aria-modal","true"); gallery.setAttribute("aria-label","Galerija fotografija i videozapisa");
  const galleryHeader=make("header","race-messenger-gallery-header");
  const galleryTitle=make("div","race-messenger-gallery-title"); galleryTitle.append(make("strong","","Galerija zajednice"),make("small","","Fotografije i videozapisi podijeljeni u razgovoru"));
  const galleryClose=make("button","race-messenger-gallery-close","×"); galleryClose.type="button"; galleryClose.setAttribute("aria-label","Zatvori galeriju");
  const galleryFilters=make("div","race-messenger-gallery-filters");
  const galleryGrid=make("div","race-messenger-gallery-grid"); galleryGrid.setAttribute("aria-live","polite");
  galleryHeader.append(galleryTitle,galleryClose); gallery.append(galleryHeader,galleryFilters,galleryGrid);
  const galleryVideoLightbox=make("div","race-messenger-gallery-video-lightbox"); galleryVideoLightbox.hidden=true; galleryVideoLightbox.setAttribute("role","dialog"); galleryVideoLightbox.setAttribute("aria-modal","true");
  const galleryVideoClose=make("button","race-messenger-gallery-video-close","×"); galleryVideoClose.type="button"; galleryVideoClose.setAttribute("aria-label","Zatvori video");
  const galleryVideo=make("video","race-messenger-gallery-video"); galleryVideo.controls=true; galleryVideo.playsInline=true;
  galleryVideoLightbox.append(galleryVideoClose,galleryVideo);
  const lightbox = make("div", "race-messenger-lightbox");
  lightbox.hidden = true;
  lightbox.setAttribute("role", "dialog"); lightbox.setAttribute("aria-modal", "true"); lightbox.setAttribute("aria-label", "Pregled fotografije");
  const lightboxClose = make("button", "race-messenger-lightbox-close", "×"); lightboxClose.type = "button"; lightboxClose.setAttribute("aria-label", "Zatvori pregled fotografije");
  const lightboxImage = make("img", "race-messenger-lightbox-image"); lightboxImage.alt = "Uvećana fotografija iz chata";
  lightbox.append(lightboxClose, lightboxImage);

  const chat = make("div", "race-messenger-chat");
  chat.hidden = true;
  const feed = make("div", "race-messenger-feed");
  feed.setAttribute("role", "log"); feed.setAttribute("aria-live", "polite"); feed.setAttribute("aria-relevant", "additions text");
  const newMessagesButton = make("button", "race-messenger-new-messages", "↓ Nove poruke");
  newMessagesButton.type = "button"; newMessagesButton.hidden = true;
  newMessagesButton.setAttribute("aria-label", "Idi na najnovije poruke");
  const status = make("p", "race-messenger-status"); status.setAttribute("role", "status");
  const statusRetry = make("button", "race-messenger-status-retry", "Pokušaj ponovo");
  statusRetry.type = "button"; statusRetry.hidden = true;
  const profileBar = make("div", "race-messenger-profilebar");
  const profileButton = make("button", "race-messenger-profile", "Gostujući profil");
  profileButton.type = "button"; profileButton.title = "Promijeni ime prikazano u chatu";
  const profileEditor = make("div", "race-messenger-profile-editor");
  profileEditor.hidden = true;
  const profileNameInput = make("input", "race-messenger-profile-name");
  profileNameInput.type = "text"; profileNameInput.maxLength = 32; profileNameInput.minLength = 2;
  profileNameInput.autocomplete = "nickname"; profileNameInput.setAttribute("aria-label", "Novo ime gosta");
  profileNameInput.placeholder = "Unesi ime (2–32 znaka)";
  const saveProfileName = make("button", "race-messenger-profile-save", "Sačuvaj");
  saveProfileName.type = "button";
  const cancelProfileName = make("button", "race-messenger-profile-cancel", "Odustani");
  cancelProfileName.type = "button";
  profileEditor.append(profileNameInput, saveProfileName, cancelProfileName);
  const profileAvatar = make("span", "race-messenger-profile-avatar", "M");
  profileAvatar.setAttribute("aria-hidden", "true");
  const profileNameLabel = make("span", "race-messenger-profile-name-label", "Gostujući profil");
  profileButton.replaceChildren(profileAvatar, profileNameLabel);
  const photoButton = make("button", "race-messenger-profile-photo", "＋ Fotografija");
  photoButton.type = "button"; photoButton.title = "Promijeni profilnu fotografiju";
  photoButton.setAttribute("aria-label", "Promijeni profilnu fotografiju");
  const photoInput = make("input", "race-messenger-photo-input");
  photoInput.type = "file"; photoInput.accept = "image/jpeg,image/png,image/webp"; photoInput.hidden = true;
  profileBar.append(profileButton, profileEditor, photoButton, photoInput);
  const replyBar = make("div","race-messenger-replybar"); replyBar.hidden = true;
  const replyText = make("span","","");
  const cancelReply = make("button","","×"); cancelReply.type="button"; cancelReply.setAttribute("aria-label","Odustani od odgovora");
  replyBar.append(replyText,cancelReply);
  const announceLabel = make("label","race-messenger-announce");
  const announceToggle = make("input"); announceToggle.type="checkbox";
  announceLabel.append(announceToggle,make("span","","Objava organizatora")); announceLabel.hidden=true;
  const mentionPicker = make("div", "race-messenger-mention-picker");
  mentionPicker.hidden = true;
  mentionPicker.setAttribute("role", "listbox");
  mentionPicker.setAttribute("aria-label", "Prijedlozi učesnika za spominjanje");
  const compose = make("form", "race-messenger-compose");
  const attachButton = make("button","race-messenger-attach"); attachButton.type="button"; attachButton.setAttribute("aria-label","Dodaj fotografiju ili video"); attachButton.title = "Dodaj fotografiju ili video do 45 sekundi";setButtonIcon(attachButton,"plus");
  const attachmentInput = make("input","race-messenger-attachment-input"); attachmentInput.type="file"; attachmentInput.accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime"; attachmentInput.hidden=true;
  const voiceButton = make("button", "race-messenger-voice-button"); voiceButton.type = "button"; voiceButton.setAttribute("aria-label", "Snimi glasovnu poruku"); voiceButton.title = "Snimi glasovnu poruku (do 45 sekundi)";setButtonIcon(voiceButton,"mic");
  const emojiButton = make("button", "race-messenger-emoji-button", "☺"); emojiButton.type = "button"; emojiButton.setAttribute("aria-label", "Otvori izbor emotikona"); emojiButton.title = "Dodaj emotikon";
  const emojiPicker = make("div", "race-messenger-emoji-picker"); emojiPicker.hidden = true; emojiPicker.setAttribute("role", "group"); emojiPicker.setAttribute("aria-label", "Emotikoni");
  for (const emoji of ["😀","😃","😄","😁","😂","😊","😍","🤩","🙂","😉","🙌","👏","💪","❤️","🔥","🎉","🏃","🏅","🎄","⭐"]) {
    const option = make("button", "race-messenger-emoji-option", emoji); option.type = "button"; option.setAttribute("aria-label", "Dodaj " + emoji);
    option.addEventListener("click", () => {
      const start = input.selectionStart ?? input.value.length;
      const end = input.selectionEnd ?? start;
      input.setRangeText(emoji, start, end, "end");
      input.dispatchEvent(new Event("input", { bubbles: true }));
      emojiPicker.hidden = true; input.focus();
    });
    emojiPicker.append(option);
  }
  emojiButton.addEventListener("click", () => { emojiPicker.hidden = !emojiPicker.hidden; emojiButton.setAttribute("aria-expanded", String(!emojiPicker.hidden)); if (!emojiPicker.hidden) emojiPicker.querySelector("button")?.focus(); });
  const input = make("textarea", "race-messenger-input");
  input.rows = 1; input.maxLength = 600; input.required = false; input.placeholder = "Napiši poruku…";
  input.setAttribute("aria-label", "Napiši poruku u chat");
  const send = make("button", "race-messenger-send"); send.type = "submit"; send.setAttribute("aria-label", "Pošalji poruku");setButtonIcon(send,"send");
  compose.append(attachButton, emojiButton, input, voiceButton, send, attachmentInput, emojiPicker);
  const footer = make("div", "race-messenger-footer");
  const logout = make("button", "race-messenger-logout", "Odjava"); logout.type = "button"; logout.setAttribute("aria-label", "Odjava iz chata");
  footer.append(logout);
  const typingIndicator = make("p","race-messenger-typing",""); typingIndicator.hidden=true;
  chat.append(feed, newMessagesButton, status, statusRetry, typingIndicator, profileBar, announceLabel, replyBar, attachmentPreview, voicePreview, recordingStatus, mentionPicker, compose, footer);
  panel.append(top, welcome, settingsPanel, pinned, auth, chat, hub, gallery, galleryVideoLightbox, lightbox);
  shell.append(launcher, panel);
  document.body.append(shell);

  let sessionToken = "";
  let participantCredentials = null;
  let guestMode = false;
  let chatAutoLoginBlocked = false;
  let poller = null;
  let loadPromise = null;
  let renderedMessageSignature = null;
  let active = false;
  let welcomeDismissed = false;
  let busy = false;
  let lastId = "";
  let first = true;
  let authSubscription = null;
  let revokePromise = null;
  const prefKey = "race-chat-preferences";
  let preferences = { activity:true, sound:true, muted:false, darkMode:false, largeText:false, reduceMotion:false, compactMessages:false, showAvatars:true, bgColors:["#dcecf6","#8dc7d5","#e5f0ff"] };
  try { preferences = { ...preferences, ...JSON.parse(localStorage.getItem(prefKey) || "{}") }; } catch {}
  let previousMessageIds = new Set();
  let incomingMessageIds = new Set();
  let pendingBelowCount = 0;
  let firstMessageLoad = true;
  let canClearChat = false;
  let currentProfileName = "Ime i prezime";
  let currentAvatarUrl = "";
  let currentReply = null;
  const renderProfileIdentity = () => {
    profileNameLabel.textContent = currentProfileName || "Gost";
    profileAvatar.textContent = (currentProfileName || "G").trim().charAt(0).toLocaleUpperCase("bs-BA");
    profileAvatar.style.backgroundImage = currentAvatarUrl ? `url("${currentAvatarUrl.replace(/["\\\\]/g, "")}")` : "none";
    profileAvatar.classList.toggle("has-photo", Boolean(currentAvatarUrl));
    profileButton.setAttribute("aria-label", (guestMode ? "Ime gosta: " : "Profil: ") + currentProfileName + ". Promijeni ime.");
  };
  const savedMessagesKey = "race-chat-saved-messages-v1";
  const draftMessageKey = "race-chat-group-draft-v1";
  let savedMessages = [];
  try { savedMessages = JSON.parse(localStorage.getItem(savedMessagesKey) || "[]"); if (!Array.isArray(savedMessages)) savedMessages = []; } catch { savedMessages = []; }
  const persistSavedMessages = () => { try { localStorage.setItem(savedMessagesKey, JSON.stringify(savedMessages.slice(-200))); } catch {} };
  const persistDraftMessage = () => { try { localStorage.setItem(draftMessageKey, input.value || ""); } catch {} };
  let latestGalleryMessages = [];
  let galleryFilter = "all";
  let hubData={polls:[],events:[]},hubTab="polls";
  let pendingAttachment = null;
  let pendingPreviewObjectUrl = "";
  let voiceRecorder = null, voiceStream = null, voiceChunks = [], voiceBlob = null, voiceObjectUrl = "", voiceStartedAt = 0, voiceClock = null, voiceDiscarding = false;
  let typingTimer = null;
  let realtimeChannel = null;
  let realtimeReady = false;
  let connectRealtime = () => {};
  let disconnectRealtime = () => {};
  let canAnnounce = false;
  const savePreferences = () => { try { localStorage.setItem(prefKey, JSON.stringify(preferences)); } catch {} };
  const applyAppearance = () => {
    shell.classList.toggle("is-dark", preferences.darkMode === true);
    shell.classList.toggle("is-large-text", preferences.largeText === true);
    shell.classList.toggle("is-reduced-motion", preferences.reduceMotion === true);
    shell.classList.toggle("is-compact-messages", preferences.compactMessages === true);
    shell.classList.toggle("is-compact-media", preferences.compactMedia !== false);
    shell.classList.toggle("has-message-avatars", preferences.showAvatars !== false);
    shell.classList.toggle("is-high-contrast", preferences.highContrast === true);
    shell.classList.toggle("has-role-tags", preferences.showRoleTags !== false);
    const validAvatarFrames = ["classic","silver","gold","aurora","neon","ice","fire","forest","ocean","royal","pixel","rainbow","pulse","orbit","spark","holo","sport","velvet","crystal","minimal"];
    preferences.avatarFrame = validAvatarFrames.includes(preferences.avatarFrame) ? preferences.avatarFrame : "classic";
    shell.dataset.avatarFrame = preferences.avatarFrame;
    avatarFrameButtons.forEach(({button,id}) => {
      const active = preferences.avatarFrame === id;
      button.classList.toggle("is-active",active);
      button.setAttribute("aria-pressed",String(active));
    });
    const savedFrames = Array.isArray(preferences.savedAvatarFrames) ? preferences.savedAvatarFrames : [];
    savedAvatarFramesLabel.textContent = savedFrames.length ? "Sačuvani okviri: " + savedFrames.map(id => avatarFrames.find(frame => frame[0] === id)?.[1] || id).join(" · ") : "Sačuvani okviri: još nema sačuvanih.";
    saveAvatarFrameButton.textContent = savedFrames.includes(preferences.avatarFrame) ? "★ Ukloni iz sačuvanih" : "☆ Sačuvaj odabrani okvir";
    const defaults = ["#dcecf6", "#8dc7d5", "#e5f0ff"];
    const storedColors = Array.isArray(preferences.bgColors) ? preferences.bgColors : [];
    const safeColors = defaults.map((fallback, i) => /^#[0-9a-f]{6}$/i.test(storedColors[i] || "") ? storedColors[i] : fallback);
    preferences.bgColors = safeColors;
    const direction = ["135deg","45deg","90deg"].includes(preferences.gradientDirection) ? preferences.gradientDirection : "135deg";
    const patternIds = ["none","waves","honeycomb","topography","paper","sport","mesh"];
    const pattern = patternIds.includes(preferences.chatPattern) ? preferences.chatPattern : "waves";
    preferences.gradientDirection = direction; preferences.chatPattern = pattern;
    feed.dataset.pattern = pattern;
    shell.style.setProperty("--race-chat-gradient-direction", direction);
    shell.style.setProperty("--race-chat-color-1", safeColors[0]);
    shell.style.setProperty("--race-chat-color-2", safeColors[1]);
    shell.style.setProperty("--race-chat-color-3", safeColors[2]);
    shell.style.setProperty("--race-chat-user-gradient", "linear-gradient(135deg," + safeColors.join(",") + ")");
    const luminance = hex => {
      const rgb = [1,3,5].map(offset => parseInt(hex.slice(offset, offset + 2), 16) / 255)
        .map(value => value <= .04045 ? value / 12.92 : Math.pow((value + .055) / 1.055, 2));
      return .2126 * rgb[0] + .7152 * rgb[1] + .0722 * rgb[2];
    };
    const averageLuminance = safeColors.reduce((sum,color) => sum + luminance(color), 0) / safeColors.length;
    const autoDark = averageLuminance < .43;
    shell.dataset.autoContrast = autoDark ? "dark" : "light";
    shell.style.setProperty("--race-chat-auto-text", autoDark ? "#f1f7fa" : "#233f4e");
    shell.style.setProperty("--race-chat-auto-muted", autoDark ? "#c0d2db" : "#607986");
    shell.style.setProperty("--race-chat-auto-surface", autoDark ? "rgba(11,31,45,.78)" : "rgba(255,255,255,.82)");
    shell.style.setProperty("--race-chat-auto-border", autoDark ? "rgba(211,235,245,.2)" : "rgba(42,83,101,.14)");
    colorsPreview.style.background = "linear-gradient(" + direction + "," + safeColors.join(",") + ")";
    colorsPreview.dataset.contrast = autoDark ? "dark" : "light";
    paletteButtons.forEach(({button,palette}) => {
      const active = palette.colors.every((color,i) => color.toLowerCase() === safeColors[i].toLowerCase());
      button.classList.toggle("is-active",active); button.setAttribute("aria-pressed",String(active));
    });
    patternButtons.forEach(({button,pattern:item}) => {
      const active = item.id === pattern;
      button.classList.toggle("is-active",active); button.setAttribute("aria-pressed",String(active));
    });
    directionButtons.forEach(({button,direction:item}) => {
      const active = item.id === direction;
      button.classList.toggle("is-active",active); button.setAttribute("aria-pressed",String(active));
    });
    darkToggle.checked = preferences.darkMode === true;
    largeTextToggle.checked = preferences.largeText === true;
    reduceMotionToggle.checked = preferences.reduceMotion === true;
    compactToggle.checked = preferences.compactMessages === true;
    compactMediaToggle.checked = preferences.compactMedia !== false;
    avatarsToggle.checked = preferences.showAvatars !== false;
    contrastToggle.checked = preferences.highContrast === true;
    rolesToggle.checked = preferences.showRoleTags !== false;
    colorInputs.forEach((picker, i) => { picker.value = safeColors[i]; });
  };
  const updatePreferenceButtons = () => {
    activityToggle.textContent = preferences.activity ? "● Aktivnost: uključena" : "○ Aktivnost: isključena";
    soundToggle.textContent = preferences.sound ? "♫ Zvuk: ON" : "♫ Zvuk: OFF";
    muteToggle.textContent = preferences.muted ? "Zzz Utišano: ON" : "Zzz Utišano: OFF";
    activityToggle.classList.toggle("is-enabled", preferences.activity);
    soundToggle.classList.toggle("is-enabled", preferences.sound);
    muteToggle.classList.toggle("is-enabled", preferences.muted);
    activityToggle.setAttribute("aria-pressed", String(preferences.activity));
    soundToggle.setAttribute("aria-pressed", String(preferences.sound));
    muteToggle.setAttribute("aria-pressed", String(preferences.muted));
  };
  let chatAudioContext = null;
  const getChatAudioContext = () => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!chatAudioContext) chatAudioContext = new AudioCtx();
      if (chatAudioContext.state === "suspended") chatAudioContext.resume().catch(() => {});
      return chatAudioContext;
    } catch { return null; }
  };
  const playUiSound = (kind) => {
    if (preferences.muted) return;
    if ((kind === "activity" || kind === "incoming") && !preferences.activity) return;
    if ((kind === "typing" || kind === "send") && !preferences.sound) return;
    const ctx = getChatAudioContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const notes = kind === "typing" ? [{ f: 1320, at: 0, d: .045, v: .065 }] :
        kind === "send" ? [{ f: 620, at: 0, d: .09, v: .085 }, { f: 920, at: .075, d: .15, v: .075 }] :
        kind === "incoming" ? [{ f: 880, at: 0, d: .12, v: .105 }, { f: 1175, at: .11, d: .19, v: .095 }] :
        [{ f: 740, at: 0, d: .16, v: .075 }, { f: 560, at: .12, d: .16, v: .06 }];
      for (const note of notes) {
        const oscillator = ctx.createOscillator(), gain = ctx.createGain();
        oscillator.type = kind === "typing" ? "triangle" : "sine";
        oscillator.frequency.setValueAtTime(note.f, now + note.at);
        if (kind === "activity") oscillator.frequency.exponentialRampToValueAtTime(510, now + note.at + note.d);
        gain.gain.setValueAtTime(.0001, now + note.at);
        gain.gain.exponentialRampToValueAtTime(note.v, now + note.at + .008);
        gain.gain.exponentialRampToValueAtTime(.0001, now + note.at + note.d);
        oscillator.connect(gain); gain.connect(ctx.destination);
        oscillator.start(now + note.at); oscillator.stop(now + note.at + note.d + .01);
      }
    } catch {}
  };
  updatePreferenceButtons(); applyAppearance();
  settingsButton.addEventListener("click", () => {
    settingsPanel.hidden = !settingsPanel.hidden;
    settingsButton.setAttribute("aria-expanded", String(!settingsPanel.hidden));
    settingsButton.setAttribute("aria-label", settingsPanel.hidden ? "Otvori postavke chata" : "Zatvori postavke chata");
    settingsButton.classList.toggle("is-open", !settingsPanel.hidden);
  });
  darkToggle.addEventListener("change", () => { preferences.darkMode = darkToggle.checked; savePreferences(); applyAppearance(); });
  largeTextToggle.addEventListener("change", () => { preferences.largeText = largeTextToggle.checked; savePreferences(); applyAppearance(); });
  reduceMotionToggle.addEventListener("change", () => { preferences.reduceMotion = reduceMotionToggle.checked; savePreferences(); applyAppearance(); });
  compactToggle.addEventListener("change", () => { preferences.compactMessages = compactToggle.checked; savePreferences(); applyAppearance(); });
  compactMediaToggle.addEventListener("change", () => { preferences.compactMedia = compactMediaToggle.checked; savePreferences(); applyAppearance(); });
  avatarsToggle.addEventListener("change", () => { preferences.showAvatars = avatarsToggle.checked; savePreferences(); applyAppearance(); });
  avatarFrameButtons.forEach(({button,id}) => button.addEventListener("click", () => {
    preferences.avatarFrame = id; savePreferences(); applyAppearance();
    // Update already-rendered messages immediately; no polling or re-render required.
    feed.querySelectorAll(".race-messenger-message-avatar").forEach(avatar => { avatar.dataset.frame = id; });
  }));
  saveAvatarFrameButton.addEventListener("click", () => {
    const saved = new Set(Array.isArray(preferences.savedAvatarFrames) ? preferences.savedAvatarFrames : []);
    if (saved.has(preferences.avatarFrame)) saved.delete(preferences.avatarFrame);
    else saved.add(preferences.avatarFrame);
    preferences.savedAvatarFrames = [...saved];
    savePreferences(); applyAppearance();
  });
  contrastToggle.addEventListener("change", () => { preferences.highContrast = contrastToggle.checked; savePreferences(); applyAppearance(); });
  rolesToggle.addEventListener("change", () => { preferences.showRoleTags = rolesToggle.checked; savePreferences(); applyAppearance(); });
  colorInputs.forEach((picker, index) => picker.addEventListener("input", () => { const current = Array.isArray(preferences.bgColors) ? [...preferences.bgColors] : ["#f4f8fb","#eaf5f2","#ffffff"]; current[index] = picker.value; preferences.bgColors = current; savePreferences(); applyAppearance(); }));
  resetAppearanceButton.addEventListener("click", () => {
    preferences.bgColors = ["#dcecf6","#8dc7d5","#e5f0ff"];
    preferences.chatPattern = "waves";
    preferences.gradientDirection = "135deg";
    preferences.darkMode = false;
    preferences.largeText = false;
    preferences.reduceMotion = false;
    preferences.compactMessages = false;
    preferences.compactMedia = true;
    preferences.savedAvatarFrames = [];
    preferences.showAvatars = true;
    preferences.highContrast = false;
    preferences.showRoleTags = true;
    preferences.avatarFrame = "classic";
    savePreferences();
    applyAppearance();
  });
  paletteButtons.forEach(({button,palette}) => button.addEventListener("click", () => { preferences.bgColors = [...palette.colors]; savePreferences(); applyAppearance(); }));
  patternButtons.forEach(({button,pattern}) => button.addEventListener("click", () => { preferences.chatPattern = pattern.id; savePreferences(); applyAppearance(); }));
  directionButtons.forEach(({button,direction}) => button.addEventListener("click", () => { preferences.gradientDirection = direction.id; savePreferences(); applyAppearance(); }));
  activityToggle.addEventListener("click", () => { preferences.activity = !preferences.activity; savePreferences(); updatePreferenceButtons(); if (preferences.activity) playUiSound("activity"); });
  soundToggle.addEventListener("click", () => { preferences.sound = !preferences.sound; savePreferences(); updatePreferenceButtons(); if (preferences.sound) playUiSound("send"); });
  muteToggle.addEventListener("click", () => { preferences.muted = !preferences.muted; savePreferences(); updatePreferenceButtons(); if (!preferences.muted) playUiSound("send"); });

  const setStatus = (message, error = false) => {
    status.textContent = message;
    status.dataset.error = String(error);
    status.hidden = !message;
    statusRetry.hidden = !error;
  };
  statusRetry.addEventListener("click", () => { statusRetry.disabled = true; void load().finally(() => { statusRetry.disabled = false; }); });
  const updateNewMessagesButton = () => {
    const awayFromBottom = feed.scrollHeight - feed.scrollTop - feed.clientHeight > 80;
    newMessagesButton.hidden = pendingBelowCount < 1 || !awayFromBottom;
    newMessagesButton.textContent = "↓ " + (pendingBelowCount > 99 ? "99+" : pendingBelowCount) + " novih poruka";
  };
  feed.addEventListener("scroll", () => {
    if (feed.scrollHeight - feed.scrollTop - feed.clientHeight < 80) {
      pendingBelowCount = 0;
      newMessagesButton.hidden = true;
    } else updateNewMessagesButton();
  });
  newMessagesButton.addEventListener("click", () => {
    pendingBelowCount = 0;
    feed.scrollTop = feed.scrollHeight;
    newMessagesButton.hidden = true;
  });
  const setOpen = (open) => {
    if (open) getChatAudioContext();
    panel.hidden = !open;
    if (!open) {
      settingsPanel.hidden = true;
      settingsButton.setAttribute("aria-expanded", "false");
      settingsButton.setAttribute("aria-label", "Otvori postavke chata");
      settingsButton.classList.remove("is-open");
    }
    launcher.setAttribute("aria-expanded", String(open));
    launcher.classList.toggle("is-open", open);
    if (open) {
      connectRealtime();
      const showWelcome = !active && !welcomeDismissed;
      welcome.hidden = !showWelcome;
      auth.hidden = showWelcome || active;
      chat.hidden = !active;
      if (active) input.focus();
    } else {
      welcome.hidden = true;
    }
    if (!open) disconnectRealtime();
  };
  const revoke = () => {
    cancelVoiceRecording(); clearVoicePreview();
    if (revokePromise) return revokePromise;
    window.dispatchEvent(new CustomEvent("race-chat-session-ended"));
    if (poller) clearInterval(poller);
    poller = null;
    disconnectRealtime();
    const token = sessionToken; sessionToken = ""; active = false;
    revokePromise = (async () => {
      if (token) { try { await invoke({ action:"revoke", session_token:token }); } catch {} }
    })().finally(() => { revokePromise = null; });
    return revokePromise;
  };
  const render = (messages) => {
    const signature = JSON.stringify(messages.map(item => [
      item.id, item.body, item.created_at, item.is_mine, item.pinned_at,
      item.read_count, item.read_by_me, item.attachment_url, item.attachment_type, item.attachment_name, item.avatar_url,
      item.reply_to, item.reply_count, item.reactions, item.is_system
    ]));
    if (signature === renderedMessageSignature) return;
    renderedMessageSignature = signature;
    const bottom = first || feed.scrollHeight - feed.scrollTop - feed.clientHeight < 80;
    const oldTop = feed.scrollTop;
    if (bottom) pendingBelowCount = 0;
    else if (incomingMessageIds.size) pendingBelowCount += incomingMessageIds.size;
    feed.replaceChildren();
    if (!messages.length) feed.append(make("p", "race-messenger-empty", "Još nema poruka. Započni razgovor s trkačima."));
    const firstUnreadId = bottom ? "" : (messages.find(item => incomingMessageIds.has(item.id))?.id || "");
    let unreadDividerAdded = false;
    const pinnedMessage = messages.find(m => m.pinned_at);
    let previousDay = "";
    let previousMessage = null;
    pinned.hidden = !pinnedMessage || !canClearChat;
    pinned.querySelector(".race-messenger-pinned-body").textContent = pinnedMessage?.body || "";
    pinned.dataset.messageId = pinnedMessage?.id || "";
    pinned.setAttribute("role", "button");
    pinned.setAttribute("tabindex", pinnedMessage ? "0" : "-1");
    pinned.setAttribute("aria-label", "Idi na istaknutu poruku organizatora");
    const jumpToPinned = () => {
      if (!pinnedMessage) return;
      const target = Array.from(feed.children).find(node => node.dataset.messageId === pinnedMessage.id);
      target?.scrollIntoView({ behavior: "smooth", block: "center" });
      target?.classList.add("is-pinned-target");
    };
    pinned.onclick = jumpToPinned;
    pinned.onkeydown = event => {
      if (event.key === "Enter" || event.key === " ") { event.preventDefault(); jumpToPinned(); }
    };
    for (const item of messages) {
      if (!unreadDividerAdded && firstUnreadId && item.id === firstUnreadId) {
        const unreadDivider = make("button", "race-messenger-unread-divider", "Nove poruke · idi na prvo nepročitano");
        unreadDivider.type = "button";
        unreadDivider.addEventListener("click", () => {
          const target = Array.from(feed.children).find(node => node.dataset.messageId === firstUnreadId);
          target?.scrollIntoView({ behavior: "smooth", block: "center" });
          target?.classList.add("is-unread-target");
        });
        feed.append(unreadDivider);
        unreadDividerAdded = true;
      }
      const date = new Date(item.created_at);
      const dayKey = Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString("bs-BA");
      if (dayKey && dayKey !== previousDay) {
        const dayLabel = date.toLocaleDateString("bs-BA", { day: "numeric", month: "long", year: "numeric" });
        feed.append(make("div", "race-messenger-day-separator", dayLabel));
        previousDay = dayKey;
        previousMessage = null;
      }
      if (item.is_system) {
        previousMessage = null;
        const systemRow = make("article", "race-messenger-system-event");
        const systemPill = make("div", "race-messenger-system-event-pill");
        systemPill.append(make("span", "race-messenger-system-event-icon", "✦"), make("span", "race-messenger-system-event-copy", item.body), make("time", "", fmt(item.created_at)));
        systemRow.append(systemPill);
        feed.append(systemRow);
        continue;
      }
      const senderRole = item.sender_role === "guest" ? "guest" : item.sender_role === "organizer" ? "organizer" : "runner";
      const roleLabel = senderRole === "guest" ? "GOST" : senderRole === "organizer" ? "ORGANIZATOR" : "TRKAČ";
      const senderKey = String(item.sender_id || item.sender_label || senderRole);
      const previousSenderKey = previousMessage ? String(previousMessage.sender_id || previousMessage.sender_label || (previousMessage.sender_role || "runner")) : "";
      const previousTime = previousMessage ? new Date(previousMessage.created_at).getTime() : NaN;
      const currentTime = date.getTime();
      const isGrouped = Boolean(previousMessage && !previousMessage.is_system &&
        previousSenderKey === senderKey && previousMessage.is_mine === item.is_mine &&
        Number.isFinite(previousTime) && Number.isFinite(currentTime) && currentTime - previousTime >= 0 && currentTime - previousTime <= 5 * 60 * 1000);
      const row = make("article", "race-messenger-message is-" + senderRole + (item.is_mine ? " is-mine" : "") + (isGrouped ? " is-grouped" : "") + (incomingMessageIds.has(item.id) ? " is-new-message" : ""));
      row.dataset.messageId = item.id;
      const bubble = make("div", "race-messenger-bubble");
      const meta = make("div", "race-messenger-meta");
      const bubbleFooter = make("div", "race-messenger-bubble-footer");
      const messageTime = make("time", "race-messenger-message-time", fmt(item.created_at));
      if (!Number.isNaN(date.getTime())) messageTime.dateTime = date.toISOString();
      bubbleFooter.append(messageTime);
      const canEditOwnProfile = item.is_mine && !guestMode && senderRole === "runner";
      const senderName = make(canEditOwnProfile ? "button" : "strong", canEditOwnProfile ? "race-messenger-own-name" : "", item.sender_label || (senderRole === "organizer" ? "Organizator" : senderRole === "guest" ? "Gost" : "Trkač"));
      if (canEditOwnProfile) { senderName.type = "button"; senderName.title = "Klikni za promjenu profilne fotografije"; senderName.addEventListener("click", () => photoInput.click()); }
      const messageAvatar = make("span", "race-messenger-message-avatar", String(item.sender_label || roleLabel).trim().split(/\s+/).slice(0, 2).map(part => part.charAt(0)).join("").toUpperCase() || "•");
      messageAvatar.setAttribute("aria-hidden", "true");
      const messageAvatarUrl = item.avatar_url || (item.is_mine ? currentAvatarUrl : "");
      if (messageAvatarUrl) {
        const photo = make("img", "", "");
        photo.src = messageAvatarUrl; photo.alt = ""; photo.loading = "eager";
        photo.decoding = "async";
        photo.onerror = () => { photo.remove(); messageAvatar.textContent = String(item.sender_label || roleLabel).trim().split(/\\s+/).slice(0, 2).map(part => part.charAt(0)).join("").toUpperCase() || "•"; };
        messageAvatar.textContent = ""; messageAvatar.append(photo);
      }
      messageAvatar.dataset.frame = preferences.avatarFrame || "classic";
      messageAvatar.title = messageAvatarUrl ? "Profilna fotografija: " + (item.sender_label || "učesnik") : "Avatar: početno slovo imena";
      meta.append(senderName, make("span", "race-messenger-role-tag is-" + senderRole, roleLabel));
      if (!item.is_mine && senderRole !== "organizer") {
        const profileToggle = make("button", "race-messenger-profile-trigger", "Profil");
        profileToggle.type = "button";
        profileToggle.setAttribute("aria-expanded", "false");
        profileToggle.setAttribute("aria-label", "Prikaži informacije o pošiljaocu " + (item.sender_label || "učesniku"));
        const profileCard = make("div", "race-messenger-sender-card");
        profileCard.hidden = true;
        profileCard.append(make("strong", "", item.sender_label || "Trkač"));
        profileCard.append(make("span", "", roleLabel + " · " + fmt(item.created_at)));
        profileToggle.addEventListener("click", () => {
          profileCard.hidden = !profileCard.hidden;
          profileToggle.setAttribute("aria-expanded", String(!profileCard.hidden));
        });
        meta.append(profileToggle);
        bubble.append(meta, profileCard);
      } else {
        bubble.append(meta);
      }
      if (item.is_announcement) {
        const official = make("span","race-messenger-official-tag","SLUŽBENO · ORGANIZATOR");
        bubble.append(official);
      }
      if (item.reply_preview) {
        const quoted = make("button","race-messenger-quoted",item.reply_preview.sender_label + ": " + item.reply_preview.body);
        quoted.type = "button";
        quoted.setAttribute("aria-label", "Idi na originalnu poruku");
        quoted.addEventListener("click", () => {
          const target = Array.from(feed.children).find(node => node.dataset.messageId === item.reply_to);
          if (target) {
            target.scrollIntoView({ behavior: "smooth", block: "center" });
            target.classList.add("is-reply-target");
          } else window.dispatchEvent(new CustomEvent("race-chat-open-context", { detail: { messageId: item.reply_to } }));
        });
        bubble.append(quoted);
      }
      const messageContent = make("div", "race-messenger-message-content");
      const hasPhotoAttachment = Boolean(item.attachment_url && item.attachment_type !== "voice" && item.attachment_type !== "video");
      if (hasPhotoAttachment) {
        const image = make("img","race-messenger-attachment-preview");
        image.src=item.attachment_url; image.alt="Fotografija u chat poruci"; image.loading="lazy";
        image.tabIndex = 0; image.setAttribute("role", "button"); image.setAttribute("aria-label", "Otvori uvećani pregled fotografije");
        image.addEventListener("click",()=>openAttachmentPreview(item.attachment_url));
        image.addEventListener("keydown",event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();openAttachmentPreview(item.attachment_url);}});
        messageContent.append(image);
      }
      if (item.body && item.body !== "📷 Fotografija") {
        const messageBody = make("p", "race-messenger-message-body");
        appendChatTextWithMentions(messageBody, item.body);
        messageContent.append(messageBody);
      }
      if (item.attachment_url && item.attachment_type === "voice") {
        const audio = make("audio", "race-messenger-message-audio"); audio.controls = true; audio.preload = "none"; audio.src = item.attachment_url;
        audio.setAttribute("aria-label", "Glasovna poruka od " + (item.sender_label || roleLabel)); messageContent.append(audio);
      } else if (item.attachment_url && item.attachment_type === "video") {
        const video = make("video", "race-messenger-video-preview"); video.controls = true; video.playsInline = true; video.preload = "metadata"; video.src = item.attachment_url;
        video.setAttribute("aria-label", "Video poruka od " + (item.sender_label || roleLabel)); messageContent.append(video);
      }
      if (item.attachment_url && item.attachment_name) {
        const fileLink = make("a", "race-messenger-attachment-name", item.attachment_name);
        fileLink.href = item.attachment_url; fileLink.target = "_blank"; fileLink.rel = "noopener noreferrer"; fileLink.download = item.attachment_name;
        fileLink.title = "Otvori ili preuzmi " + item.attachment_name; messageContent.append(fileLink);
      }
      if (messageContent.childNodes.length) bubble.append(messageContent);
      const reactionRow=make("div","race-messenger-reactions");
      if (item.reactions?.length) {
        for (const reaction of item.reactions) {
          const chip=make("button","race-messenger-reaction"+(reaction.mine?" is-mine":""),reaction.emoji+" "+reaction.count);
          chip.type="button";
          const names = Array.isArray(reaction.reacted_by) ? reaction.reacted_by : [];
          const reactedByLabel = names.length ? "Reagovali: " + names.join(", ") : "";
          chip.title = reactedByLabel || "Pregled reakcija";
          chip.setAttribute("aria-label", reaction.emoji + ", " + reaction.count + " reakcija" + (reactedByLabel ? ". " + reactedByLabel : ""));
          chip.addEventListener("click",async()=>{try{await invoke({action:"react",session_token:sessionToken,message_id:item.id,reaction:reaction.emoji});await load();}catch(e){setStatus(e.message,true);}});
          reactionRow.append(chip);
          if (names.length) reactionRow.append(make("span","race-messenger-reaction-names",names.join(", ")));
        }
      } else {
        reactionRow.append(make("span","race-messenger-no-reactions","Još nema reakcija"));
      }
      bubble.append(reactionRow);
      if (item.is_mine) {
        if (item.body && !item.attachment_type) {
          const editButton = make("button", "race-messenger-edit-message", "Uredi"); editButton.type = "button";
          editButton.title = "Uredi poruku u roku od 15 minuta";
          editButton.addEventListener("click", () => {
            if (bubble.querySelector(".race-messenger-inline-editor")) return;
            const editor = make("form", "race-messenger-inline-editor");
            const textarea = make("textarea", "race-messenger-inline-editor-input");
            textarea.maxLength = 600; textarea.rows = 2; textarea.value = item.body || "";
            textarea.setAttribute("aria-label", "Uredi tekst poruke");
            const save = make("button", "", "Sačuvaj"); save.type = "submit";
            const cancel = make("button", "", "Odustani"); cancel.type = "button";
            cancel.addEventListener("click", () => { editor.remove(); editButton.focus(); });
            editor.append(textarea, save, cancel);
            editor.addEventListener("submit", async event => {
              event.preventDefault();
              const nextText = textarea.value.trim();
              if (!nextText) { textarea.focus(); return; }
              save.disabled = true;
              try {
                await invoke({ action:"edit", session_token:sessionToken, message_id:item.id, message:nextText });
                await load(); setStatus("Poruka je uređena.");
              } catch(error) { setStatus(error.message || "Poruku nije moguće urediti.", true); save.disabled = false; }
            });
            bubble.append(editor); textarea.focus();
          });
          bubble.append(editButton);
        }
        if (item.edited_at) bubble.append(make("small", "race-messenger-edited-label", "Uređeno"));
        const deleteButton = make("button", "race-messenger-delete-message", "Obriši"); deleteButton.type = "button";
        deleteButton.addEventListener("click", async () => {
          if (!window.confirm("Obrisati ovu poruku za sve učesnike?")) return;
          deleteButton.disabled = true;
          try { await invoke({ action:"delete", session_token:sessionToken, message_id:item.id }); await load(); setStatus("Poruka je obrisana."); }
          catch(error) { deleteButton.disabled = false; setStatus(error.message || "Poruku nije moguće obrisati.", true); }
        });
        bubble.append(deleteButton);
        const readCount = Number(item.read_count || 0);
        const wasRead = readCount > 0 || Boolean(item.seen_at);
        const receipt = make("span", "race-messenger-receipt", wasRead ? "✓✓" : "✓");
        receipt.setAttribute("aria-label", wasRead ? "Pročitano" : "Poslano");
        receipt.title = readCount > 0 ? "Pročitano od " + readCount + " učesnika" : (item.seen_at ? "Pročitano" : "Poslano");
        bubbleFooter.append(receipt);
      }
      bubble.append(bubbleFooter);
      row.append(messageAvatar, bubble);
      {
        const actions=make("div","race-messenger-message-actions");
        const replyButton=make("button","","Odgovori"); replyButton.type="button";
        replyButton.addEventListener("click",()=>{currentReply={id:item.id,label:item.sender_label,body:item.body};replyText.textContent="Odgovor na "+item.sender_label+": "+(item.body||"Fotografija");replyBar.hidden=false;input.focus();});
        actions.append(replyButton);
        if (Number(item.reply_count) > 0) {
          const replyCount = make("span", "race-messenger-reply-count", item.reply_count + (item.reply_count === 1 ? " odgovor" : " odgovora"));
          replyCount.setAttribute("aria-label", item.reply_count + " odgovora na ovu poruku");
          actions.append(replyCount);
        }
        const reactionPicker=make("div","race-messenger-reaction-picker"); reactionPicker.hidden = true;
        const react = async emoji => { try { await invoke({action:"react",session_token:sessionToken,message_id:item.id,reaction:emoji}); reactionPicker.hidden = true; reactionToggle.setAttribute("aria-expanded","false"); await load(); } catch(e) { setStatus(e.message,true); } };
        for(const emoji of ["❤️","👍","🔥","😂","👏","🎉","💪","😍","😮","🙏","💯","😢"]){const b=make("button","",emoji);b.type="button";b.setAttribute("aria-label","Reakcija "+emoji);b.addEventListener("click",()=>react(emoji));reactionPicker.append(b);}
        const reactionToggle = make("button", "race-messenger-action race-messenger-reaction-open", "＋"); reactionToggle.type = "button"; reactionToggle.setAttribute("aria-label","Dodaj reakciju"); reactionToggle.setAttribute("aria-expanded","false"); reactionToggle.title = "Dodaj reakciju";
        reactionToggle.addEventListener("click", () => { reactionPicker.hidden = !reactionPicker.hidden; reactionToggle.setAttribute("aria-expanded",String(!reactionPicker.hidden)); });
        const copyButton = make("button", "race-messenger-action race-messenger-copy", "Kopiraj"); copyButton.type = "button";
        copyButton.addEventListener("click", async () => {
          const textToCopy = item.body || item.attachment_url || "";
          if (!textToCopy) return;
          try { await navigator.clipboard.writeText(textToCopy); copyButton.textContent = "Kopirano"; setStatus("Sadržaj poruke je kopiran."); }
          catch { setStatus("Kopiranje nije dostupno u ovom pregledniku.", true); }
        });
        const isSaved = savedMessages.some(entry => entry.id === item.id);
        const saveButton = make("button", "race-messenger-action race-messenger-save", isSaved ? "★ Sačuvano" : "☆ Sačuvaj");
        saveButton.type = "button"; saveButton.setAttribute("aria-pressed", String(isSaved));
        saveButton.addEventListener("click", () => {
          const exists = savedMessages.some(entry => entry.id === item.id);
          savedMessages = exists ? savedMessages.filter(entry => entry.id !== item.id) : [...savedMessages, { id:item.id, body:item.body || "", sender:item.sender_label || "Član", date:fmt(item.created_at), attachment_url:item.attachment_url || null }].slice(-200);
          persistSavedMessages(); saveButton.textContent = exists ? "☆ Sačuvaj" : "★ Sačuvano"; saveButton.setAttribute("aria-pressed", String(!exists));
          if (!savedSection.hidden) renderSavedMessages();
        });
        actions.append(copyButton, saveButton);
        actions.append(reactionToggle, reactionPicker); row.append(actions);
        let pressTimer = null, pressMoved = false, longPressed = false;
        bubble.addEventListener("pointerdown", event => { if (event.button !== 0) return; pressMoved = false; longPressed = false; pressTimer = window.setTimeout(() => { longPressed = true; reactionPicker.hidden = false; reactionToggle.setAttribute("aria-expanded","true"); row.classList.add("has-reaction-picker"); }, 520); });
        bubble.addEventListener("pointermove", event => { if (pressTimer && Math.hypot(event.movementX || 0, event.movementY || 0) > 8) { pressMoved = true; clearTimeout(pressTimer); pressTimer = null; } });
        ["pointerup","pointercancel","pointerleave"].forEach(name => bubble.addEventListener(name, () => { if (pressTimer) clearTimeout(pressTimer); pressTimer = null; }));
        bubble.addEventListener("contextmenu", event => { event.preventDefault(); reactionPicker.hidden = false; reactionToggle.setAttribute("aria-expanded","true"); row.classList.add("has-reaction-picker"); });
      }
      if (!guestMode && !item.is_mine) {
        const report = make("button", "race-messenger-report", "Prijavi poruku"); report.type = "button";
        report.addEventListener("click", async () => {
          report.disabled = true;
          try { await invoke({ action:"report", session_token:sessionToken, message_id:item.id, reason:"Prijava zbog spama ili neprimjerenog sadržaja." }); report.textContent = "Prijavljeno"; setStatus("Prijava je proslijeđena moderatoru."); }
          catch(e) { report.disabled = false; setStatus(e.message || "Prijava nije uspjela.", true); }
        });
        row.append(report);
      }
      feed.append(row);
      previousMessage = item;
    }
    if (bottom) feed.scrollTop = feed.scrollHeight; else feed.scrollTop = oldTop;
    updateNewMessagesButton();
    first = false;
  };
  window.addEventListener("race-chat-open-context", async event => {
    const messageId = String(event.detail?.messageId || "");
    if (!active || !sessionToken || !/^[0-9a-f-]{36}$/i.test(messageId)) return;
    try {
      const result = await invoke({ action: "message_context", session_token: sessionToken, message_id: messageId });
      if (!active || !Array.isArray(result.messages)) return;
      incomingMessageIds = new Set();
      render(result.messages);
      const target = Array.from(feed.children).find(node => node.dataset.messageId === messageId);
      target?.scrollIntoView({ behavior: "smooth", block: "center" });
      target?.classList.add("is-search-target");
      setStatus("");
    } catch (error) {
      setStatus(error.message || "Historiju oko poruke nije moguće učitati.", true);
    }
  });
  const load = () => {
    if (!active || !sessionToken) return Promise.resolve();
    if (loadPromise) return loadPromise;
    loadPromise = (async () => {
      try {
        if (firstMessageLoad && !feed.childElementCount) {
          const loading = make("div", "race-messenger-loading");
          loading.setAttribute("role", "status");
          loading.textContent = "Učitavamo razgovor…";
          feed.append(loading);
        }
        const result = await invoke({ action:"list", session_token:sessionToken, mark_seen:!panel.hidden });
        if (!active) return;
        const messages = Array.isArray(result.messages) ? result.messages : [];
        latestGalleryMessages = messages;
        if (!gallery.hidden) renderGallery();
        const newlyArrived = firstMessageLoad ? [] : messages.filter(m => !previousMessageIds.has(m.id) && !m.is_mine && !m.is_system);
        incomingMessageIds = new Set(newlyArrived.map(m => m.id));
        if (newlyArrived.length && !document.hidden) playUiSound("incoming");
        previousMessageIds = new Set(messages.map(m => m.id));
        firstMessageLoad = false;
        statusRetry.hidden = true;
        render(messages);
        const typingCount = Number(result.typing_count || 0);
        typingIndicator.hidden = typingCount < 1;
        const typingNames = Array.isArray(result.typing_names) ? result.typing_names.filter(Boolean) : [];
        const visibleTypingNames = typingNames.slice(0, 3);
        const typingCopy = visibleTypingNames.length
          ? visibleTypingNames.join(", ") + (typingCount > visibleTypingNames.length ? " i još " + (typingCount - visibleTypingNames.length) : "") + (typingCount === 1 ? " piše" : " pišu")
          : (typingCount === 1 ? "Neko piše" : typingCount + " učesnika piše");
        const typingDots = make("span", "race-messenger-typing-dots");
        for (let dot = 0; dot < 3; dot++) typingDots.append(make("i"));
        typingIndicator.replaceChildren(make("span", "race-messenger-typing-copy", typingCopy), typingDots);
        groupUnreadCount = Math.max(0, Number(result.unread_count || 0));
        updateLauncherUnread();
        setStatus("");
      } catch(e) {
        setStatus(e.message || "Veza je privremeno prekinuta.", true);
        if (!feed.childElementCount || feed.querySelector(".race-messenger-loading")) {
          feed.replaceChildren(make("p", "race-messenger-load-error", "Poruke trenutno nisu dostupne. Provjeri vezu i pokušaj ponovo."));
        }
      } finally {
        loadPromise = null;
      }
    })();
    return loadPromise;
  };
  connectRealtime = () => {
    if (realtimeChannel) return;
    try {
      realtimeChannel = raceSupabase.channel("race-chat:main", { config: { private: true } })
        .on("broadcast", { event: "chat_changed" }, () => { if (active && !document.hidden) void load(); })
        .subscribe(status => {
          realtimeReady = status === "SUBSCRIBED";
          if (realtimeReady && active && !document.hidden) void load();
        });
    } catch { realtimeChannel = null; realtimeReady = false; }
  };
  disconnectRealtime = () => {
    const channel = realtimeChannel; realtimeChannel = null; realtimeReady = false;
    if (channel) void raceSupabase.removeChannel(channel);
  };
  const getParticipantCredentials = () => {
    const inMemory = window.raceParticipantChatSession;
    if (inMemory?.code && inMemory?.token) {
      participantCredentials = { code:String(inMemory.code), token:String(inMemory.token) };
      return participantCredentials;
    }
    if (participantCredentials?.code && participantCredentials?.token) return participantCredentials;
    try {
      const saved = JSON.parse(sessionStorage.getItem("vnt27-participant-session") || "null");
      if (saved && typeof saved.code === "string" && typeof saved.token === "string") {
        if (saved.expiresAt && Number(saved.expiresAt) <= Date.now()) {
          sessionStorage.removeItem("vnt27-participant-session");
        } else {
          participantCredentials = { code: saved.code, token: saved.token };
          return participantCredentials;
        }
      }
    } catch {}
    return null;
  };
  const rememberedChatSessionKey = "vnt27-chat-participant-session";
  const rememberedGuestSessionKey = "vnt27-chat-guest-session";
  const getRememberedGuestSession = () => {
    try {
      const saved = JSON.parse(localStorage.getItem(rememberedGuestSessionKey) || "null");
      if (!saved || !/^[0-9a-f]{64}$/i.test(String(saved.token || ""))) {
        localStorage.removeItem(rememberedGuestSessionKey);
        return null;
      }
      return saved;
    } catch { return null; }
  };
  const getRememberedChatSession = () => {
    try {
      const saved = JSON.parse(localStorage.getItem(rememberedChatSessionKey) || "null");
      if (!saved || !/^[0-9a-f]{64}$/i.test(String(saved.token || ""))) {
        localStorage.removeItem(rememberedChatSessionKey);
        return null;
      }
      if (saved.expiresAt && Number(saved.expiresAt) <= Date.now()) {
        localStorage.removeItem(rememberedChatSessionKey);
        return null;
      }
      return saved;
    } catch { return null; }
  };
  const showGuestNameGate = (message = "Unesi ime koje će ostalim članovima biti prikazano uz tvoje poruke.") => {
    auth.hidden = false; chat.hidden = true;
    authIntro.textContent = "Prije ulaska u razgovor predstavi se ostalim trkačima.";
    guestNameLabel.hidden = false; guestNameInput.hidden = false;
    authButton.textContent = "Uđi u chat";
    authStatus.textContent = message; authStatus.dataset.error = "false";
    guestNameInput.focus({ preventScroll: true });
  };
  const hideGuestNameGate = () => {
    guestNameLabel.hidden = true; guestNameInput.hidden = true;
    authIntro.textContent = "Uđi kao gost ili nastavi s potvrđenim profilom učesnika.";
    authButton.textContent = "Pokušaj ponovo";
  };
  const normalizeGuestName = value => String(value || "").normalize("NFC").replace(/\s+/g, " ").trim().slice(0, 32);
  const startSession = async (guestNickname = "") => {
    if (revokePromise) await revokePromise;
    if (busy || active || chatAutoLoginBlocked) return;
    busy = true;
    authButton.disabled = true;
    authStatus.textContent = "Otvaramo chat…";
    authStatus.dataset.error = "false";
    try {
      const credentials = getParticipantCredentials();
      const remembered = getRememberedChatSession();
      let payload;
      const rememberedGuest = getRememberedGuestSession();
      if (remembered) {
        payload = { action:"session", resume_session_token:remembered.token };
      } else if (credentials) {
        payload = { action:"session", participant_code:credentials.code, access_token:credentials.token };
      } else if (rememberedGuest) {
        payload = { action:"session", resume_guest_session_token:rememberedGuest.token };
      } else {
        const { data: authData } = await raceSupabase.auth.getSession();
        payload = authData?.session?.access_token ? { action:"session" } : { action:"session", guest:true };
      }
      const selectedGuestName = normalizeGuestName(guestNickname || rememberedGuest?.nickname || "");
      if (payload.guest === true && !selectedGuestName) { showGuestNameGate(); return; }
      let result;
      try {
        result = await invoke(payload);
      } catch (error) {
        if (payload.resume_session_token) {
          if (!/Chat sesija je istekla|Chat sesija nije ispravna|Pristup chatu više nije dostupan/i.test(error.message || "")) throw error;
          localStorage.removeItem(rememberedChatSessionKey);
          if (credentials) result = await invoke({ action:"session", participant_code:credentials.code, access_token:credentials.token });
          else {
            const { data: authData } = await raceSupabase.auth.getSession();
            const fallbackPayload = authData?.session?.access_token ? { action:"session" } : { action:"session", guest:true, nickname:selectedGuestName };
            if (fallbackPayload.guest && !selectedGuestName) { showGuestNameGate(); return; }
            result = await invoke(fallbackPayload);
          }
        } else if (payload.resume_guest_session_token) {
          if (!/Gostujuća chat sesija je istekla|Gostujuća chat sesija je odjavljena|Chat sesija nije ispravna/i.test(error.message || "")) throw error;
          localStorage.removeItem(rememberedGuestSessionKey);
          if (!selectedGuestName) { showGuestNameGate("Prethodna gostujuća sesija je istekla. Unesi ime za novi ulazak."); return; }
          result = await invoke({ action:"session", guest:true, nickname:selectedGuestName });
        } else if (payload.guest !== true) {
          if (!selectedGuestName) { showGuestNameGate(); return; }
          result = await invoke({ action:"session", guest:true, nickname:selectedGuestName });
        } else throw error;
      }
      sessionToken = String(result.session_token || "");
      if (!/^[0-9a-f]{64}$/i.test(sessionToken)) throw new Error("Chat sesija nije ispravno otvorena.");
      active = true; guestMode = result.guest_mode === true;
      firstMessageLoad = true; previousMessageIds = new Set(); renderedMessageSignature = null; auth.hidden = true; chat.hidden = false;
      if (!guestMode && Number(result.expires_in) >= 2592000 && result.can_clear !== true) {
        try { localStorage.setItem(rememberedChatSessionKey, JSON.stringify({ token:sessionToken, expiresAt:Date.now() + Number(result.expires_in) * 1000 })); } catch {}
      } else if (guestMode) {
        try {
          localStorage.removeItem(rememberedChatSessionKey);
          localStorage.setItem(rememberedGuestSessionKey, JSON.stringify({
            token:sessionToken, expiresAt:Date.now() + Number(result.expires_in || 14400) * 1000,
            nickname:String(result.sender_label || selectedGuestName)
          }));
        } catch {}
      }
      hideGuestNameGate();
      guestNameInput.value = "";
      profileBar.hidden = false;
      announceLabel.hidden = guestMode || !canAnnounce;
      attachButton.hidden = false;
      currentProfileName = String(result.sender_label || "Učesnik");
      currentAvatarUrl = String(result.avatar_url || "");
      canClearChat = result.can_clear === true;
      canAnnounce = canClearChat;
      clearButton.hidden = !canClearChat;
      announceLabel.hidden = !canAnnounce;
      renderProfileIdentity();
      photoButton.hidden = !guestMode;
      setStatus("Dobro došao/la, " + currentProfileName + ".");
      await load();
      if (!guestMode) {
        window.dispatchEvent(new CustomEvent("race-chat-session-ready", { detail: { invoke, sessionToken, profile: { label: currentProfileName, avatarUrl: currentAvatarUrl } } }));
      }
      if (!panel.hidden) connectRealtime();
      poller = setInterval(() => { if (!document.hidden && (!realtimeReady || panel.hidden)) load(); }, 4000);
    } catch(e) {
      auth.hidden = false; chat.hidden = true;
      const message = e.message || "Prvo potvrdi svoju prijavu u Zoni za učesnike.";
      authStatus.textContent = /Prijavi se e-mail adresom|E-mail prijava nije potvrđena/i.test(message)
        ? "Prvo se prijavi u Zoni za učesnike. Chat će zatim koristiti tu potvrđenu sesiju, bez ponovnog unosa e-maila."
        : message;
      authStatus.dataset.error = "true";
    } finally { busy = false; authButton.disabled = false; }
  };
  authButton.addEventListener("click", () => {
    if (!guestNameInput.hidden) {
      const nickname = normalizeGuestName(guestNameInput.value);
      if (nickname.length < 2) { authStatus.textContent = "Unesi ime od najmanje 2 znaka."; authStatus.dataset.error = "true"; guestNameInput.focus(); return; }
      void startSession(nickname);
    } else void startSession();
  });
  guestNameInput.addEventListener("keydown", event => {
    if (event.key === "Enter") { event.preventDefault(); authButton.click(); }
  });
  window.addEventListener("race-participant-authenticated", event => {
    const detail = event.detail || {};
    if (!detail.participantCode || !detail.accessToken) return;
    participantCredentials = { code:String(detail.participantCode), token:String(detail.accessToken) };
    window.raceParticipantChatSession = participantCredentials;
    chatAutoLoginBlocked = false;
    if (guestMode && active) {
      guestMode = false;
      void revoke().then(() => { if (!panel.hidden) void startSession(); });
    } else if (!active && !panel.hidden) {
      void startSession();
    }
  });
  document.addEventListener("race-participant-session-ended", () => {
    if (guestMode) return;
    participantCredentials = null;
    window.raceParticipantChatSession = null;
    try { localStorage.removeItem(rememberedChatSessionKey); } catch {}
    chatAutoLoginBlocked = false;
    void revoke();
    auth.hidden = false; chat.hidden = true;
    authStatus.textContent = "Sesija učesnika je završena. Možeš nastaviti kao gost ili se ponovo prijaviti u Zoni za učesnike.";
  });
  const closeProfileEditor = () => { profileEditor.hidden = true; profileButton.hidden = false; };
  profileButton.addEventListener("click", () => {
    if (!active || !guestMode) return;
    profileNameInput.value = currentProfileName;
    profileButton.hidden = true;
    profileEditor.hidden = false;
    profileNameInput.focus({ preventScroll: true });
    profileNameInput.select();
  });
  cancelProfileName.addEventListener("click", closeProfileEditor);
  const saveGuestProfileName = async () => {
    if (!active || !guestMode || saveProfileName.disabled) return;
    const nickname = profileNameInput.value.trim().split(/\s+/).filter(Boolean).join(" ").slice(0, 32);
    if (nickname.length < 2) { setStatus("Ime mora imati najmanje 2 znaka.", true); profileNameInput.focus(); return; }
    saveProfileName.disabled = true;
    cancelProfileName.disabled = true;
    try {
      const result = await invoke({ action:"guest_profile_update", session_token:sessionToken, nickname });
      currentProfileName = String(result.nickname || nickname);
      renderProfileIdentity();
      closeProfileEditor();
      setStatus("Ime gosta je sačuvano. Ostat će zapamćeno i nakon osvježavanja stranice.");
      await load();
    } catch (error) {
      setStatus(error.message || "Ime nije moguće sačuvati. Provjeri vezu i pokušaj ponovo.", true);
    } finally {
      saveProfileName.disabled = false;
      cancelProfileName.disabled = false;
    }
  };
  saveProfileName.addEventListener("click", saveGuestProfileName);
  profileNameInput.addEventListener("keydown", event => {
    if (event.key === "Enter") { event.preventDefault(); void saveGuestProfileName(); }
    if (event.key === "Escape") { event.preventDefault(); closeProfileEditor(); }
  });
  const photoEditor = make("section", "race-messenger-photo-editor");
  photoEditor.hidden = true;
  photoEditor.setAttribute("role", "dialog");
  photoEditor.setAttribute("aria-modal", "true");
  photoEditor.setAttribute("aria-labelledby", "race-chat-photo-editor-title");
  const photoEditorCard = make("div", "race-messenger-photo-editor-card");
  const photoEditorHead = make("div", "race-messenger-photo-editor-head");
  const photoEditorTitle = make("h3", "", "Uredi profilnu fotografiju");
  photoEditorTitle.id = "race-chat-photo-editor-title";
  const photoEditorClose = make("button", "race-messenger-photo-editor-close", "×");
  photoEditorClose.type = "button"; photoEditorClose.setAttribute("aria-label", "Zatvori uređivanje fotografije");
  photoEditorHead.append(photoEditorTitle, photoEditorClose);
  const photoCanvas = make("canvas", "race-messenger-photo-canvas");
  photoCanvas.width = 512; photoCanvas.height = 512;
  photoCanvas.setAttribute("aria-label", "Pregled izreza profilne fotografije");
  const photoEditorHint = make("p", "race-messenger-photo-editor-hint", "Povuci klizače da zumiraš i pomjeriš fotografiju unutar kvadrata.");
  const photoControls = make("div", "race-messenger-photo-controls");
  const makePhotoSlider = (labelText, min, max, value, step) => {
    const label = make("label", "race-messenger-photo-slider");
    const title = make("span", "", labelText);
    const slider = make("input"); slider.type = "range"; slider.min = String(min); slider.max = String(max); slider.step = String(step); slider.value = String(value);
    label.append(title, slider); photoControls.append(label); return slider;
  };
  const photoZoom = makePhotoSlider("Zumiranje", 1, 3, 1, .01);
  const photoX = makePhotoSlider("Pomjeri lijevo / desno", -1, 1, 0, .01);
  const photoY = makePhotoSlider("Pomjeri gore / dolje", -1, 1, 0, .01);
  const photoEditorActions = make("div", "race-messenger-photo-editor-actions");
  const photoEditorCancel = make("button", "race-messenger-photo-cancel", "Odustani");
  photoEditorCancel.type = "button";
  const photoEditorSave = make("button", "race-messenger-photo-save", "Sačuvaj fotografiju");
  photoEditorSave.type = "button";
  photoEditorActions.append(photoEditorCancel, photoEditorSave);
  photoEditorCard.append(photoEditorHead, photoCanvas, photoEditorHint, photoControls, photoEditorActions);
  photoEditor.append(photoEditorCard);
  shell.append(photoEditor);
  let photoSource = null;
  let photoSourceUrl = "";
  let photoSourceWidth = 0, photoSourceHeight = 0;
  const drawPhotoCrop = () => {
    if (!photoSource) return;
    const ctx = photoCanvas.getContext("2d");
    const size = photoCanvas.width;
    const baseScale = Math.max(size / photoSourceWidth, size / photoSourceHeight);
    const scale = baseScale * Number(photoZoom.value || 1);
    const drawWidth = photoSourceWidth * scale, drawHeight = photoSourceHeight * scale;
    const overflowX = Math.max(0, drawWidth - size), overflowY = Math.max(0, drawHeight - size);
    const dx = (size - drawWidth) / 2 - Number(photoX.value) * overflowX / 2;
    const dy = (size - drawHeight) / 2 - Number(photoY.value) * overflowY / 2;
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = "#111827"; ctx.fillRect(0, 0, size, size);
    ctx.drawImage(photoSource, dx, dy, drawWidth, drawHeight);
  };
  const closePhotoEditor = () => {
    photoEditor.hidden = true;
    if (photoSource?.close) photoSource.close();
    photoSource = null;
    if (photoSourceUrl) URL.revokeObjectURL(photoSourceUrl);
    photoSourceUrl = "";
    photoZoom.value = "1"; photoX.value = "0"; photoY.value = "0";
  };
  [photoZoom, photoX, photoY].forEach(slider => slider.addEventListener("input", drawPhotoCrop));
  photoEditorClose.addEventListener("click", closePhotoEditor);
  photoEditorCancel.addEventListener("click", closePhotoEditor);
  photoEditor.addEventListener("click", event => { if (event.target === photoEditor) closePhotoEditor(); });
  photoButton.addEventListener("click", () => photoInput.click());
  photoInput.addEventListener("change", async () => {
    const file = photoInput.files?.[0];
    photoInput.value = "";
    if (!file || !active) return;
    if (!["image/jpeg","image/png","image/webp"].includes(file.type) || file.size > 30 * 1024 * 1024) {
      setStatus("Odaberi JPG, PNG ili WebP sliku do 30 MB.", true); return;
    }
    let bitmap = null;
    const previousAvatarUrl = currentAvatarUrl;
    const localPreviewUrl = URL.createObjectURL(file);
    photoButton.disabled = true;
    try {
      // Show the selected photo immediately while the optimized upload runs.
      currentAvatarUrl = localPreviewUrl;
      renderProfileIdentity();
      feed.querySelectorAll(".race-messenger-message.is-mine .race-messenger-message-avatar img").forEach(image => { image.src = localPreviewUrl; });
      setStatus("Fotografija je prikazana. Čuvamo profilnu sliku…");
      if (typeof createImageBitmap === "function") {
        try { bitmap = await createImageBitmap(file); } catch {}
      }
      if (!bitmap) {
        bitmap = await new Promise((resolve, reject) => {
          const image = new Image();
          image.onload = () => resolve(image);
          image.onerror = () => reject(new Error("Fotografiju nije moguće otvoriti."));
          image.src = localPreviewUrl;
        });
      }
      const sourceWidth = bitmap.width, sourceHeight = bitmap.height;
      if (!sourceWidth || !sourceHeight) throw new Error("Dimenzije fotografije nisu ispravne.");
      const canvas = document.createElement("canvas");
      canvas.width = 512; canvas.height = 512;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Priprema fotografije nije uspjela.");
      const scale = Math.max(512 / sourceWidth, 512 / sourceHeight);
      const drawWidth = sourceWidth * scale, drawHeight = sourceHeight * scale;
      ctx.drawImage(bitmap, (512 - drawWidth) / 2, (512 - drawHeight) / 2, drawWidth, drawHeight);
      bitmap.close?.(); bitmap = null;
      const dataUrl = canvas.toDataURL("image/jpeg", .80);
      const result = await invoke({ action:"avatar_upload", session_token:sessionToken, mime_type:"image/jpeg", image_base64:dataUrl.split(",")[1] });
      currentAvatarUrl = result.avatar_url || "";
      renderProfileIdentity();
      feed.querySelectorAll(".race-messenger-message.is-mine .race-messenger-message-avatar img").forEach(image => { image.src = currentAvatarUrl; });
      setStatus("Profilna fotografija je ažurirana.");
    } catch (e) {
      currentAvatarUrl = previousAvatarUrl;
      renderProfileIdentity();
      feed.querySelectorAll(".race-messenger-message.is-mine .race-messenger-message-avatar img").forEach(image => {
        if (previousAvatarUrl) image.src = previousAvatarUrl;
      });
      setStatus(e.message || "Fotografiju nije moguće sačuvati.", true);
    } finally {
      bitmap?.close?.();
      URL.revokeObjectURL(localPreviewUrl);
      photoButton.disabled = false;
    }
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

  const openAttachmentPreview = (url) => { if (!url) return; lightboxImage.src = url; lightbox.hidden = false; lightboxClose.focus(); };
  const closeAttachmentPreview = () => { lightbox.hidden = true; lightboxImage.removeAttribute("src"); };
  lightboxClose.addEventListener("click", closeAttachmentPreview);
  lightbox.addEventListener("click", event => { if (event.target === lightbox) closeAttachmentPreview(); });
  document.addEventListener("keydown", event => { if (event.key === "Escape" && !lightbox.hidden) closeAttachmentPreview(); });
  const clearPendingAttachment = () => {
    pendingAttachment = null;
    pendingThumb.removeAttribute("src"); pendingThumb.hidden = false;
    pendingVideoPreview.pause(); pendingVideoPreview.removeAttribute("src"); pendingVideoPreview.load(); pendingVideoPreview.hidden = true;
    attachmentPreview.hidden = true;
    if (pendingPreviewObjectUrl) URL.revokeObjectURL(pendingPreviewObjectUrl);
    pendingPreviewObjectUrl = "";
    pendingMetaLabel.textContent = "Pregled priloga";
  };
  removeAttachment.addEventListener("click", clearPendingAttachment);
  const stopVoiceTracks = () => { voiceStream?.getTracks().forEach(track => track.stop()); voiceStream = null; };
  const stopVoiceClock = () => { if (voiceClock) window.clearInterval(voiceClock); voiceClock = null; };
  const formatVoiceTime = seconds => String(Math.floor(seconds / 60)).padStart(2, "0") + ":" + String(seconds % 60).padStart(2, "0");
  const clearVoicePreview = () => { voiceBlob = null; voicePreviewAudio.pause(); voicePreviewAudio.removeAttribute("src"); voicePreviewAudio.load(); if (voiceObjectUrl) URL.revokeObjectURL(voiceObjectUrl); voiceObjectUrl = ""; voicePreview.hidden = true; };
  const stopVoiceRecording = () => { if (voiceRecorder?.state === "recording") voiceRecorder.stop(); stopVoiceClock(); };
  const cancelVoiceRecording = () => { if (voiceRecorder?.state === "recording") { voiceDiscarding = true; voiceRecorder.stop(); } stopVoiceClock(); stopVoiceTracks(); voiceRecorder = null; voiceChunks = []; recordingStatus.hidden = true; voiceButton.classList.remove("is-recording"); voiceButton.textContent = "🎙"; voiceButton.setAttribute("aria-label", "Snimi glasovnu poruku"); };
  voiceCancel.addEventListener("click", () => { clearVoicePreview(); setStatus("Glasovna poruka je obrisana."); });
  voiceSend.addEventListener("click", async () => {
    if (!voiceBlob || !active || busy) return;
    if (voiceBlob.size > 5 * 1024 * 1024) { setStatus("Glasovna poruka može imati najviše 5 MB.", true); return; }
    busy = true; voiceSend.disabled = true; voiceButton.disabled = true; send.disabled = true; setStatus("Učitavamo glasovnu poruku…");
    try {
      const dataUrl = await new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = () => reject(new Error("Snimak nije moguće pripremiti.")); reader.readAsDataURL(voiceBlob); });
      const uploaded = await invoke({ action: "voice_upload", session_token: sessionToken, mime_type: voiceBlob.type.split(";")[0] || "audio/webm", audio_base64: dataUrl.split(",")[1] });
      await invoke({ action: "send", session_token: sessionToken, message: input.value.trim(), reply_to: currentReply?.id || null, voice_path: uploaded.voice_path, attachment_type: "voice", is_announcement: false });
      input.value = ""; currentReply = null; replyBar.hidden = true; clearVoicePreview(); playUiSound("send"); await load(); setStatus("Glasovna poruka je poslana.");
    } catch (error) { setStatus(error.message || "Glasovnu poruku nije moguće poslati.", true); }
    finally { busy = false; voiceSend.disabled = false; voiceButton.disabled = false; send.disabled = false; }
  });
  voiceButton.addEventListener("click", async () => {
    if (voiceRecorder?.state === "recording") { stopVoiceRecording(); return; }
    if (voiceBlob) { setStatus("Prvo pošalji ili obriši pripremljenu glasovnu poruku."); return; }
    if (pendingAttachment) { setStatus("Prvo ukloni ili pošalji fotografiju.", true); return; }
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) { setStatus("Ovaj preglednik ne podržava snimanje glasa.", true); return; }
    try {
      voiceStream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      const mimeType = ["audio/webm;codecs=opus", "audio/ogg;codecs=opus", "audio/mp4"].find(type => MediaRecorder.isTypeSupported(type)) || "";
      voiceRecorder = new MediaRecorder(voiceStream, mimeType ? { mimeType } : undefined); voiceChunks = []; voiceStartedAt = Date.now();
      voiceRecorder.addEventListener("dataavailable", event => { if (event.data?.size) voiceChunks.push(event.data); });
      voiceRecorder.addEventListener("stop", () => {
        if (voiceDiscarding) { voiceDiscarding = false; stopVoiceTracks(); return; }
        stopVoiceTracks(); stopVoiceClock(); recordingStatus.hidden = true; voiceButton.classList.remove("is-recording"); voiceButton.textContent = "●"; voiceButton.setAttribute("aria-label", "Snimi glasovnu poruku");
        voiceBlob = new Blob(voiceChunks, { type: voiceRecorder?.mimeType || "audio/webm" }); voiceRecorder = null; voiceChunks = [];
        if (!voiceBlob.size || voiceBlob.size > 5 * 1024 * 1024) { const tooLarge = voiceBlob.size > 5 * 1024 * 1024; clearVoicePreview(); setStatus(tooLarge ? "Snimak je veći od 5 MB. Snimi kraću poruku." : "Snimak je prazan. Pokušaj ponovo.", true); return; }
        voiceObjectUrl = URL.createObjectURL(voiceBlob); voicePreviewAudio.src = voiceObjectUrl; voicePreview.hidden = false;
        voicePreviewHint.textContent = "Trajanje " + formatVoiceTime(Math.max(1, Math.round((Date.now() - voiceStartedAt) / 1000))) + " · preslušaj prije slanja"; setStatus("Snimak je spreman. Preslušaj ga, pa pošalji ili obriši.");
      }, { once: true });
      voiceRecorder.start(250); recordingStatus.hidden = false; voiceButton.classList.add("is-recording"); voiceButton.textContent = "■"; voiceButton.setAttribute("aria-label", "Zaustavi snimanje");
      const tick = () => { const elapsed = Math.min(45, Math.floor((Date.now() - voiceStartedAt) / 1000)); recordingTime.textContent = formatVoiceTime(elapsed) + " / 00:45"; recordingLabel.textContent = "SNIMANJE GLASOVNE PORUKE"; if (elapsed >= 45) stopVoiceRecording(); };
      tick(); voiceClock = window.setInterval(tick, 250); setStatus("Snimanje je aktivno. Pritisni dugme ponovo za završetak.");
    } catch (error) { stopVoiceTracks(); setStatus(error.name === "NotAllowedError" ? "Dozvoli pristup mikrofonu u postavkama preglednika." : error.message || "Nije moguće pokrenuti snimanje.", true); }
  });

  cancelReply.addEventListener("click",()=>{currentReply=null;replyBar.hidden=true;});
  attachButton.addEventListener("click",()=>attachmentInput.click());
  attachmentInput.addEventListener("change",async()=>{
    const file=attachmentInput.files?.[0]; attachmentInput.value="";
    if(!file||!active)return;
    const isImage=["image/jpeg","image/png","image/webp"].includes(file.type);
    const isVideo=["video/mp4","video/webm","video/quicktime"].includes(file.type);
    const maxVideoBytes=25*1024*1024;
    if(!isImage&&!isVideo){setStatus("Podržani su JPG, PNG, WebP i MP4/WebM/MOV videozapisi.",true);return;}
    if(isImage&&file.size>5*1024*1024){setStatus("Fotografija može imati najviše 5 MB.",true);return;}
    if(isVideo&&file.size>maxVideoBytes){setStatus("Video može imati najviše 25 MB i 45 sekundi.",true);return;}
    attachButton.disabled=true; removeAttachment.disabled=true;
    pendingMetaLabel.textContent=isVideo?"Provjeravamo video…":"Pripremamo fotografiju…";
    try {
      pendingPreviewObjectUrl=URL.createObjectURL(file);
      attachmentPreview.hidden=false;
      if(isVideo){
        pendingThumb.hidden=true; pendingVideoPreview.hidden=false;
        pendingVideoPreview.src=pendingPreviewObjectUrl;
        const duration=await new Promise((resolve,reject)=>{
          const onLoaded=()=>{cleanup();resolve(pendingVideoPreview.duration);};
          const onError=()=>{cleanup();reject(new Error("Video nije moguće otvoriti u ovom pregledniku."));};
          const cleanup=()=>{pendingVideoPreview.removeEventListener("loadedmetadata",onLoaded);pendingVideoPreview.removeEventListener("error",onError);};
          pendingVideoPreview.addEventListener("loadedmetadata",onLoaded,{once:true});
          pendingVideoPreview.addEventListener("error",onError,{once:true});
          pendingVideoPreview.load();
        });
        if(!Number.isFinite(duration)||duration<=0)throw new Error("Trajanje videa nije moguće provjeriti.");
        if(duration>45.05)throw new Error("Video je duži od 45 sekundi. Skrati ga i pokušaj ponovo.");
        pendingMeta.querySelector("strong").textContent="Video spreman za slanje";
        pendingMetaLabel.textContent="Trajanje "+Math.ceil(duration)+" s · "+(file.size/1024/1024).toFixed(1)+" MB";
        setStatus("Video je u redu. Pripremamo siguran upload…");
        const signed=await invoke({action:"video_upload",session_token:sessionToken,mime_type:file.type,file_size:file.size});
        const {data:uploadedData,error:uploadError}=await raceSupabase.storage.from("race-chat-attachments").uploadToSignedUrl(signed.path,signed.token,file,{contentType:file.type,cacheControl:"3600"});
        if(uploadError)throw uploadError;
        const publicUrl=raceSupabase.storage.from("race-chat-attachments").getPublicUrl(signed.path).data.publicUrl;
        pendingAttachment={url:publicUrl,type:"video",name:file.name};
        pendingVideoPreview.src=publicUrl; pendingVideoPreview.load();
        URL.revokeObjectURL(pendingPreviewObjectUrl); pendingPreviewObjectUrl="";
        setStatus("Video je spreman. Možeš dodati tekst ili ga odmah poslati.");
      }else{
        pendingThumb.hidden=false; pendingVideoPreview.hidden=true;
        pendingThumb.src=pendingPreviewObjectUrl;
        setStatus("Pregled fotografije je spreman. Učitavamo privitak…");
        let bitmap;
        if(typeof createImageBitmap==="function"){try{bitmap=await createImageBitmap(file);}catch{}}
        if(!bitmap)bitmap=await new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>reject(new Error("Fotografiju nije moguće otvoriti na ovom uređaju."));image.src=pendingPreviewObjectUrl;});
        const scale=Math.min(1,1200/Math.max(bitmap.width,bitmap.height));
        const canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
        const context=canvas.getContext("2d");if(!context)throw new Error("Priprema fotografije nije uspjela.");
        context.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close?.();
        const data=canvas.toDataURL("image/jpeg",.76);
        const uploaded=await invoke({action:"attachment_upload",session_token:sessionToken,mime_type:"image/jpeg",image_base64:data.split(",")[1]});
        pendingAttachment={url:uploaded.attachment_url,type:uploaded.attachment_type||"image",name:file.name};
        pendingThumb.src=uploaded.attachment_url;
        URL.revokeObjectURL(pendingPreviewObjectUrl);pendingPreviewObjectUrl="";
        pendingMeta.querySelector("strong").textContent="Fotografija spremna za slanje";
        pendingMetaLabel.textContent=file.name+" · "+(file.size/1024/1024).toFixed(1)+" MB";
        setStatus("Fotografija je spremna. Možeš dodati tekst ili je odmah poslati.");
      }
    }catch(e){clearPendingAttachment();setStatus(e.message||"Prilog nije moguće učitati.",true);}
    finally{attachButton.disabled=false;removeAttachment.disabled=false;}
  });
  let typingLastSent=0;
  let lastTypingSoundAt=0;
  const playTypingKeySound = () => {
    const now = Date.now();
    if (now - lastTypingSoundAt > 45) {
      lastTypingSoundAt = now;
      playUiSound("typing");
    }
  };
  input.addEventListener("keydown", event => {
    if (!active || event.ctrlKey || event.metaKey || event.altKey || event.key.length !== 1) return;
    playTypingKeySound();
  });
  input.addEventListener("keydown", event => {
    if (event.key !== "Enter" || event.shiftKey || event.isComposing || event.keyCode === 229) return;
    if (!active || busy || !mentionPicker.hidden) return;
    event.preventDefault();
    if (typeof compose.requestSubmit === "function") compose.requestSubmit();
    else send.click();
  });
  input.addEventListener("beforeinput", event => {
    if (!active || !event.inputType?.startsWith("insert") || event.inputType === "insertFromPaste") return;
    playTypingKeySound();
  });
  try { input.value = localStorage.getItem(draftMessageKey) || ""; } catch {}
  let mentionSearchTimer = null;
  let mentionRequestSequence = 0;
  let mentionCandidates = [];
  let mentionActiveIndex = 0;
  let mentionTokenRange = null;
  const hideMentionPicker = () => {
    mentionPicker.hidden = true;
    mentionPicker.replaceChildren();
    mentionCandidates = [];
    mentionTokenRange = null;
    mentionActiveIndex = 0;
  };
  const chooseMentionCandidate = candidate => {
    if (!candidate || !mentionTokenRange) return;
    if (candidate.token === "@everyone" && canAnnounce) announceToggle.checked = true;
    const before = input.value.slice(0, mentionTokenRange.start);
    const after = input.value.slice(input.selectionStart ?? mentionTokenRange.end);
    const inserted = candidate.token + " ";
    input.value = before + inserted + after;
    const caret = before.length + inserted.length;
    input.setSelectionRange(caret, caret);
    hideMentionPicker();
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.focus();
  };
  const renderMentionPicker = candidates => {
    mentionPicker.replaceChildren();
    mentionCandidates = candidates;
    mentionActiveIndex = 0;
    if (!candidates.length) {
      mentionPicker.append(make("p", "race-messenger-mention-empty", "Nema pronađenih učesnika."));
      mentionPicker.hidden = false;
      return;
    }
    candidates.forEach((candidate, index) => {
      const option = make("button", "race-messenger-mention-option", "");
      option.type = "button";
      option.setAttribute("role", "option");
      option.setAttribute("aria-selected", String(index === mentionActiveIndex));
      option.append(make("strong", "", candidate.label), make("small", "", candidate.token));
      option.addEventListener("mousedown", event => event.preventDefault());
      option.addEventListener("click", () => chooseMentionCandidate(candidate));
      mentionPicker.append(option);
    });
    mentionPicker.hidden = false;
  };
  const updateMentionSuggestions = () => {
    clearTimeout(mentionSearchTimer);
    const caret = input.selectionStart ?? input.value.length;
    const before = input.value.slice(0, caret);
    const match = before.match(/(^|\\s)@([^\\s@]{1,24})$/);
    if (!active || guestMode || !match) { hideMentionPicker(); return; }
    const query = match[2];
    mentionTokenRange = { start: caret - match[0].length + match[1].length, end: caret };
    if (canAnnounce && /^everyone$/i.test(query)) {
      renderMentionPicker([{ label: "Svi odobreni učesnici", token: "@everyone" }]);
      return;
    }
    const request = ++mentionRequestSequence;
    mentionSearchTimer = setTimeout(async () => {
      try {
        const result = await invoke({ action: "mention_candidates", session_token: sessionToken, query });
        if (request !== mentionRequestSequence) return;
        const current = input.value.slice(0, input.selectionStart ?? input.value.length);
        if (!/(^|\\s)@([^\\s@]{1,24})$/.test(current)) return hideMentionPicker();
        renderMentionPicker(Array.isArray(result.candidates) ? result.candidates : []);
      } catch {
        if (request === mentionRequestSequence) hideMentionPicker();
      }
    }, 180);
  };
  input.addEventListener("input", () => { persistDraftMessage(); updateMentionSuggestions(); });
  input.addEventListener("keydown", event => {
    if (mentionPicker.hidden || !mentionCandidates.length) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      mentionActiveIndex = (mentionActiveIndex + (event.key === "ArrowDown" ? 1 : -1) + mentionCandidates.length) % mentionCandidates.length;
      mentionPicker.querySelectorAll(".race-messenger-mention-option").forEach((option, index) => {
        option.setAttribute("aria-selected", String(index === mentionActiveIndex));
      });
    } else if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      chooseMentionCandidate(mentionCandidates[mentionActiveIndex]);
    } else if (event.key === "Escape") {
      hideMentionPicker();
    }
  });
  input.addEventListener("input",()=>{
    if(!active)return;
    const now=Date.now();
    if(now-typingLastSent>2500){typingLastSent=now;invoke({action:"typing",session_token:sessionToken,typing:true}).catch(()=>{});}
    clearTimeout(typingTimer);
    typingTimer=setTimeout(()=>invoke({action:"typing",session_token:sessionToken,typing:false}).catch(()=>{}),3500);
  });
  input.addEventListener("blur",()=>{clearTimeout(typingTimer);if(active)invoke({action:"typing",session_token:sessionToken,typing:false}).catch(()=>{});});

  compose.addEventListener("submit", async (event) => {
    event.preventDefault();
    const message = input.value.trim();
    hideMentionPicker();
    if ((!message && !pendingAttachment) || !active || busy || voiceBlob || voiceRecorder?.state === "recording") return;
    const attachmentToSend = pendingAttachment ? { ...pendingAttachment } : null;
    const replyToSend = currentReply?.id || null;
    const announcementToSend = canAnnounce && announceToggle.checked;
    const sentText = message;
    busy = true; send.disabled = true; compose.setAttribute("aria-busy", "true");
    if (!attachmentToSend) {
      input.value = "";
      persistDraftMessage();
    }
    setStatus("Šaljemo poruku…");
    try {
      await invoke({ action:"send", session_token:sessionToken, message:sentText, reply_to:replyToSend, attachment_url:attachmentToSend?.url||null, attachment_type:attachmentToSend?.type||null, attachment_name:attachmentToSend?.name||null, is_announcement:announcementToSend });
      playUiSound("send");
      if (attachmentToSend) clearPendingAttachment();
      if (input.value === sentText) input.value = "";
      persistDraftMessage(); currentReply=null; replyBar.hidden=true; announceToggle.checked=false;
      void invoke({action:"typing",session_token:sessionToken,typing:false}).catch(()=>{});
      setStatus("Poruka je poslana.");
      void load();
    } catch(e) {
      if (!attachmentToSend && !input.value) { input.value = sentText; persistDraftMessage(); }
      setStatus(e.message || "Poruku nije moguće poslati.", true);
    } finally {
      busy = false; send.disabled = false; compose.removeAttribute("aria-busy");
      if (active && !input.disabled) input.focus();
    }
  });
  const loadHub=async()=>{hubContent.replaceChildren(make("p","race-messenger-hub-empty","Učitavamo…"));try{const d=await invoke({action:"community_list",session_token:sessionToken});hubData={polls:d.polls||[],events:d.events||[]};drawHub();}catch(e){hubContent.replaceChildren(make("p","race-messenger-hub-empty",e.message||"Greška učitavanja."));}};
  const drawHub=()=>{
    hubTabs.replaceChildren();for(const [key,label] of [["polls","Ankete"],["events","Događaji"]]){const b=make("button","race-messenger-hub-tab",label);b.type="button";b.classList.toggle("is-active",hubTab===key);b.onclick=()=>{hubTab=key;drawHub();};hubTabs.append(b);}
    hubContent.replaceChildren();const create=make("button","race-messenger-hub-create",hubTab==="polls"?"+ Nova anketa":"+ Novi događaj");create.type="button";
    const form=make("form","race-messenger-hub-form");form.hidden=true;const field=(label,placeholder,max,type="text")=>{const l=make("label","race-messenger-hub-field");l.append(make("span","",label));const i=make("input");i.type=type;i.placeholder=placeholder;i.maxLength=max;i.required=true;l.append(i);form.append(l);return i;};
    const first=field(hubTab==="polls"?"Pitanje ankete":"Naziv događaja",hubTab==="polls"?"Kada organizujemo trening?":"Zajedničko trčanje",hubTab==="polls"?180:120);
    let opts=[],desc,loc,dt;
    if(hubTab==="polls"){for(let n=0;n<2;n++)opts.push(field("Odgovor "+(n+1),"Unesi odgovor",80));const add=make("button","race-messenger-hub-add-option","+ Odgovor");add.type="button";add.onclick=()=>{if(opts.length<6)opts.push(field("Odgovor "+(opts.length+1),"Unesi odgovor",80));};form.append(add);}
    else{desc=field("Opis","Detalji događaja",500);desc.required=false;loc=field("Lokacija","Mjesto okupljanja",160);dt=field("Datum i vrijeme","",30,"datetime-local");}
    const submit=make("button","race-messenger-hub-submit","Objavi");submit.type="submit";form.append(submit);create.onclick=()=>form.hidden=!form.hidden;
    form.onsubmit=async e=>{e.preventDefault();submit.disabled=true;try{if(hubTab==="polls")await invoke({action:"poll_create",session_token:sessionToken,question:first.value,options:opts.map(x=>x.value)});else await invoke({action:"event_create",session_token:sessionToken,title:first.value,description:desc.value,location:loc.value,starts_at:new Date(dt.value).toISOString()});await loadHub();}catch(err){setStatus(err.message||"Objava nije uspjela.",true);}finally{submit.disabled=false;}};
    hubContent.append(create,form);
    const items=hubTab==="polls"?hubData.polls:hubData.events;if(!items.length){hubContent.append(make("p","race-messenger-hub-empty",hubTab==="polls"?"Još nema anketa.":"Još nema događaja."));return;}
    for(const item of items){const card=make("article","race-messenger-hub-card");
      if(hubTab==="polls"){card.append(make("strong","race-messenger-hub-question",item.question),make("small","race-messenger-hub-by","Objavio/la "+item.owner_label));for(const o of item.options){const b=make("button","race-messenger-hub-vote",o.label+" · "+o.count);b.type="button";b.disabled=item.my_vote!==null;b.classList.toggle("is-selected",item.my_vote===o.index);b.onclick=async()=>{try{await invoke({action:"poll_vote",session_token:sessionToken,poll_id:item.id,option_index:o.index});await loadHub();}catch(e){setStatus(e.message||"Glasanje nije uspjelo.",true);}};card.append(b);}}
      else{card.append(make("strong","race-messenger-hub-question",item.title),make("p","race-messenger-hub-description",item.description||""),make("small","race-messenger-hub-by",new Date(item.starts_at).toLocaleString("bs-BA")+" · "+item.location+" · "+item.attendee_count+" prijavljenih"));const b=make("button","race-messenger-hub-rsvp",item.attending?"Otkaži prijavu":"Prijavi dolazak");b.type="button";b.onclick=async()=>{try{await invoke({action:"event_rsvp",session_token:sessionToken,event_id:item.id});await loadHub();}catch(e){setStatus(e.message||"Prijava nije uspjela.",true);}};card.append(b);}
      hubContent.append(card);
    }
  };
  hubButton.addEventListener("click",()=>{hub.hidden=false;loadHub();});hubClose.addEventListener("click",()=>hub.hidden=true);
  const closeGallery = () => { gallery.hidden=true; galleryVideoLightbox.hidden=true; galleryVideo.pause(); galleryVideo.removeAttribute("src"); galleryVideo.load(); galleryButton.focus(); };
  const openGalleryVideo = url => { galleryVideo.src=url; galleryVideoLightbox.hidden=false; galleryVideo.play().catch(()=>{}); };
  const renderGallery = () => {
    const media=latestGalleryMessages.filter(item=>item.attachment_url && (item.attachment_type==="image"||item.attachment_type==="video"));
    const filtered=media.filter(item=>galleryFilter==="all" || item.attachment_type===galleryFilter);
    galleryGrid.replaceChildren();
    galleryFilters.replaceChildren();
    for(const [value,label] of [["all","Sve"],["image","Fotografije"],["video","Videozapisi"]]){
      const button=make("button","race-messenger-gallery-filter",label);button.type="button";button.classList.toggle("is-active",galleryFilter===value);
      button.addEventListener("click",()=>{galleryFilter=value;renderGallery();});galleryFilters.append(button);
    }
    if(!filtered.length){galleryGrid.append(make("p","race-messenger-gallery-empty",media.length?"Nema sadržaja u ovoj kategoriji.":"Još nema podijeljenih fotografija i videa."));return;}
    for(const item of [...filtered].reverse()){
      const card=make("button","race-messenger-gallery-item");card.type="button";
      const mediaNode=item.attachment_type==="video"?make("video","race-messenger-gallery-thumb"):make("img","race-messenger-gallery-thumb");
      mediaNode.src=item.attachment_url;
      if(item.attachment_type==="video"){mediaNode.muted=true;mediaNode.playsInline=true;mediaNode.preload="metadata";}
      else mediaNode.alt="Fotografija koju je podijelio/la "+(item.sender_label||"član zajednice");
      const overlay=make("span","race-messenger-gallery-kind",item.attachment_type==="video"?"▶ Video":"Fotografija");
      const meta=make("span","race-messenger-gallery-meta");
      const author=make("strong","",item.sender_label||"Član zajednice");
      const date=make("small","",item.created_at?new Date(item.created_at).toLocaleDateString("bs-BA",{day:"2-digit",month:"short"}):"");
      meta.append(author,date);card.append(mediaNode,overlay,meta);
      card.addEventListener("click",()=>{
        if(item.attachment_type==="video")openGalleryVideo(item.attachment_url);
        else{lightboxImage.src=item.attachment_url;lightbox.hidden=false;gallery.hidden=true;}
      });
      galleryGrid.append(card);
    }
  };
  galleryButton.addEventListener("click",()=>{renderGallery();gallery.hidden=false;galleryClose.focus();});
  galleryClose.addEventListener("click",closeGallery);
  galleryVideoClose.addEventListener("click",()=>{galleryVideo.pause();galleryVideo.removeAttribute("src");galleryVideo.load();galleryVideoLightbox.hidden=true;});
  gallery.addEventListener("click",event=>{if(event.target===gallery)closeGallery();});
  galleryVideoLightbox.addEventListener("click",event=>{if(event.target===galleryVideoLightbox){galleryVideoClose.click();}});
  document.addEventListener("keydown",event=>{if(event.key==="Escape"){if(!galleryVideoLightbox.hidden)galleryVideoClose.click();else if(!gallery.hidden)closeGallery();}});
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
    const opening = panel.hidden;
    setOpen(opening);
    if (opening && active) input.focus();
    else if (opening && !active) {
      // An already approved participant can enter with the verified participant
      // session; the Edge Function re-checks approval before issuing chat access.
      if (getParticipantCredentials() || getRememberedChatSession()) {
        welcome.hidden = true;
        welcomeDismissed = true;
        void startSession();
      } else welcome.hidden = false;
    }
  });
  welcomeEnter.addEventListener("click", () => {
    welcome.hidden = true;
    welcomeDismissed = true;
    if (active) { auth.hidden = true; chat.hidden = false; input.focus(); }
    else { auth.hidden = false; chat.hidden = true; void startSession(); }
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !panel.hidden) {
      setOpen(false);
      launcher.focus();
    }
  });
  close.addEventListener("click", () => setOpen(false));
  logout.addEventListener("click", async () => {
    const wasGuest = guestMode;
    chatAutoLoginBlocked = !wasGuest;
    participantCredentials = null;
    window.raceParticipantChatSession = null;
    try {
      localStorage.removeItem(rememberedChatSessionKey);
      localStorage.removeItem(rememberedGuestSessionKey);
    } catch {}
    await revoke();
    guestMode = false;
    profileBar.hidden = false;
    attachButton.hidden = false;
    announceLabel.hidden = !canAnnounce;
    chat.hidden = true; auth.hidden = false;
    if (wasGuest) showGuestNameGate("Izašao/la si iz chata. Unesi ime za novi ulazak u zajednicu.");
    else { hideGuestNameGate(); authStatus.textContent = "Odjavljen/a si iz chata. Za ponovni ulazak prijavi se u Zoni za učesnike."; }
  });
  document.addEventListener("visibilitychange", () => { if (!document.hidden && active) load(); });
  const { data } = raceSupabase.auth.onAuthStateChange((event) => {
    if (event === "SIGNED_OUT" && !guestMode) {
      try { localStorage.removeItem(rememberedChatSessionKey); } catch {}
      void revoke(); auth.hidden = false; chat.hidden = true;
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
