const el = (tag, cls = "", value = "") => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (value !== "") node.textContent = value;
  return node;
};
const formatTime = value => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : new Intl.DateTimeFormat("bs-BA", { hour: "2-digit", minute: "2-digit" }).format(date);
};
const formatDay = value => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : new Intl.DateTimeFormat("bs-BA", { day: "numeric", month: "long" }).format(date);
};
const avatarInitial = value => String(value || "T").trim().slice(0, 1).toUpperCase() || "T";
let activeController = null;
let originalChatNodes = null;
let originalPinnedNode = null;

function mount({ invoke, sessionToken }) {
  activeController?.abort();
  const controller = new AbortController();
  activeController = controller;

  const chat = document.querySelector(".race-messenger-chat");
  const panel = chat?.closest(".race-messenger-panel");
  if (!chat || !panel) return;

  const topbar = panel.querySelector(".race-messenger-top");
  topbar?.querySelector(".race-messenger-theme-toggle")?.remove();
  const closeButton = topbar?.querySelector(".race-messenger-close");
  const themeToggle = topbar ? el("button", "race-messenger-theme-toggle") : null;
  let selectedTheme = "dark";
  try {
    const savedTheme = localStorage.getItem("race-chat-theme");
    selectedTheme = savedTheme === "light" ? "light" : "dark";
  } catch {}
  const applyTheme = theme => {
    if (!themeToggle) return;
    selectedTheme = theme === "dark" ? "dark" : "light";
    panel.dataset.theme = selectedTheme;
    themeToggle.textContent = selectedTheme === "dark" ? "☀" : "☾";
    themeToggle.setAttribute("aria-label", selectedTheme === "dark" ? "Uključi svijetlu temu" : "Uključi tamnu temu");
    themeToggle.setAttribute("aria-pressed", String(selectedTheme === "dark"));
    themeToggle.title = selectedTheme === "dark" ? "Prebaci na svijetlu temu" : "Prebaci na tamnu temu";
  };
  if (themeToggle) {
    themeToggle.type = "button";
    themeToggle.classList.add("race-messenger-theme-toggle");
    topbar.insertBefore(themeToggle, closeButton || null);
    applyTheme(selectedTheme);
    themeToggle.addEventListener("click", () => {
      applyTheme(selectedTheme === "dark" ? "light" : "dark");
      try { localStorage.setItem("race-chat-theme", selectedTheme); } catch {}
    }, { signal: controller.signal });
  }

  if (!originalChatNodes) {
    originalChatNodes = [...chat.childNodes];
    originalPinnedNode = panel.querySelector(".race-messenger-pinned");
  } else {
    chat.replaceChildren(...originalChatNodes);
    if (originalPinnedNode && originalPinnedNode.parentElement !== panel) {
      const auth = panel.querySelector(".race-messenger-auth");
      panel.insertBefore(originalPinnedNode, auth || chat);
    }
  }

  const feed = chat.querySelector(".race-messenger-feed");
  const mainStatus = chat.querySelector(".race-messenger-status");
  const typing = chat.querySelector(".race-messenger-typing");
  const profileBar = chat.querySelector(".race-messenger-profilebar");
  const announceLabel = chat.querySelector(".race-messenger-announce");
  const replyBar = chat.querySelector(".race-messenger-replybar");
  const groupCompose = chat.querySelector(".race-messenger-compose");
  const groupFooter = chat.querySelector(".race-messenger-footer");
  if (!feed || !mainStatus || !groupCompose) return;

  const nav = el("nav", "race-chat-nav");
  nav.setAttribute("role", "tablist");
  nav.setAttribute("aria-label", "Vrsta razgovora");
  const groupTab = el("button", "race-chat-tab is-active", "Zajednički chat");
  groupTab.type = "button";
  groupTab.id = "race-chat-group-tab";
  groupTab.setAttribute("role", "tab");
  groupTab.setAttribute("aria-controls", "race-chat-group-panel");
  groupTab.setAttribute("aria-selected", "true");
  groupTab.tabIndex = 0;
  const dmTab = el("button", "race-chat-tab", "Privatne poruke");
  dmTab.type = "button";
  dmTab.id = "race-chat-dm-tab";
  dmTab.setAttribute("role", "tab");
  dmTab.setAttribute("aria-controls", "race-chat-dm-panel");
  dmTab.setAttribute("aria-selected", "false");
  dmTab.tabIndex = -1;
  nav.append(groupTab, dmTab);

  const groupView = el("section", "race-chat-group-view");
  groupView.id = "race-chat-group-panel";
  groupView.setAttribute("role", "tabpanel");
  groupView.setAttribute("aria-labelledby", groupTab.id);
  groupView.tabIndex = 0;
  const groupToolbar = el("div", "race-chat-group-toolbar");
  const online = el("span", "race-chat-online", "Provjeravamo aktivnost…");
  online.setAttribute("role", "status");
  const searchForm = el("form", "race-chat-search");
  searchForm.setAttribute("aria-busy", "false");
  const searchInput = el("input", "race-chat-search-input");
  searchInput.type = "search";
  searchInput.maxLength = 80;
  searchInput.placeholder = "Pretraži poruke";
  searchInput.setAttribute("aria-label", "Pretraži zajednički chat");
  const searchButton = el("button", "race-chat-search-button", "Traži");
  searchButton.type = "submit";
  const searchFilters = el("div", "race-chat-search-filters");
  const searchFrom = el("input", "race-chat-search-date");
  searchFrom.type = "date"; searchFrom.setAttribute("aria-label", "Pretraga od datuma");
  const searchTo = el("input", "race-chat-search-date");
  searchTo.type = "date"; searchTo.setAttribute("aria-label", "Pretraga do datuma");
  const searchSender = el("select", "race-chat-search-sender");
  searchSender.setAttribute("aria-label", "Filtriraj po pošiljaocu");
  const allSenders = el("option", "", "Svi pošiljaoci"); allSenders.value = "";
  searchSender.append(allSenders);
  searchFilters.append(searchFrom, searchTo, searchSender);
  searchForm.append(searchInput, searchButton, searchFilters);
  const searchResults = el("div", "race-chat-search-results");
  searchResults.setAttribute("role", "region");
  searchResults.setAttribute("aria-live", "polite");
  searchResults.setAttribute("aria-label", "Rezultati pretrage poruka");
  searchResults.setAttribute("aria-busy", "false");
  let latestSearchResults = [];
  function renderFilteredSearchResults() {
    searchResults.replaceChildren();
    const from = searchFrom.value ? new Date(searchFrom.value + "T00:00:00").getTime() : -Infinity;
    const to = searchTo.value ? new Date(searchTo.value + "T23:59:59.999").getTime() : Infinity;
    if (from > to) {
      searchResults.append(el("p", "race-chat-search-empty", "Datum početka mora biti prije datuma završetka."));
      return;
    }
    const filtered = latestSearchResults.filter(item => {
      const timestamp = new Date(item.created_at).getTime();
      return timestamp >= from && timestamp <= to && (!searchSender.value || item.sender_label === searchSender.value);
    });
    if (!filtered.length) {
      searchResults.append(el("p", "race-chat-search-empty", latestSearchResults.length ? "Nema rezultata za odabrane filtere." : "Nema poruka koje odgovaraju pretrazi."));
      return;
    }
    for (const item of filtered) {
      const hit = el("button", "race-chat-search-hit");
      hit.type = "button";
      hit.append(el("strong", "", (item.sender_label || "Trkač") + " · " + formatTime(item.created_at)),
        el("span", "", item.body || "Fotografija"));
      hit.addEventListener("click", () => {
        searchResults.hidden = true;
        updateTabs("group");
        const target = Array.from(feed.children).find(node => node.dataset.messageId === item.id);
        if (target) {
          target.scrollIntoView({ behavior: "smooth", block: "center" });
          target.classList.add("is-search-target");
          window.setTimeout(() => target.classList.remove("is-search-target"), 1600);
        } else {
          setStatus("Učitavamo historiju oko pronađene poruke…");
          window.dispatchEvent(new CustomEvent("race-chat-open-context", { detail: { messageId: item.id } }));
        }
      });
      searchResults.append(hit);
    }
  }
  searchFrom.addEventListener("change", () => { searchTo.min = searchFrom.value; renderFilteredSearchResults(); });
  searchTo.addEventListener("change", () => { searchFrom.max = searchTo.value; renderFilteredSearchResults(); });
  searchSender.addEventListener("change", renderFilteredSearchResults);
  searchResults.hidden = true;
  const galleryButton = el("button", "race-chat-gallery-button", "Galerija priloga");
  galleryButton.type = "button";
  galleryButton.setAttribute("aria-label", "Otvori galeriju fotografija iz zajedničkog chata");
  const gallery = el("div", "race-chat-gallery");
  gallery.hidden = true;
  gallery.setAttribute("role", "dialog");
  gallery.setAttribute("aria-modal", "true");
  gallery.setAttribute("aria-label", "Galerija fotografija");
  gallery.tabIndex = -1;
  const galleryClose = el("button", "race-chat-gallery-close", "×");
  galleryClose.type = "button"; galleryClose.setAttribute("aria-label", "Zatvori galeriju");
  const galleryImage = el("img", "race-chat-gallery-image"); galleryImage.alt = "Fotografija iz zajedničkog chata"; galleryImage.decoding = "async";
  const galleryCaption = el("p", "race-chat-gallery-caption");
  galleryCaption.id = "race-chat-gallery-caption";
  galleryCaption.setAttribute("aria-live", "polite");
  gallery.setAttribute("aria-describedby", galleryCaption.id);
  let galleryReturnFocus = null;
  const galleryPrev = el("button", "race-chat-gallery-prev", "Prethodna");
  const galleryNext = el("button", "race-chat-gallery-next", "Sljedeća");
  galleryPrev.type = galleryNext.type = "button";
  gallery.append(galleryClose, galleryImage, galleryCaption, galleryPrev, galleryNext);
  let galleryItems = [], galleryIndex = 0;
  function renderGallery() {
    if (!galleryItems.length) { gallery.hidden = true; return; }
    const item = galleryItems[galleryIndex];
    galleryImage.alt = item.name ? "Fotografija: " + item.name : "Fotografija iz zajedničkog chata";
    galleryImage.src = item.src;
    galleryCaption.textContent = (galleryIndex + 1) + " / " + galleryItems.length + (item.name ? " · " + item.name : "");
    galleryPrev.disabled = galleryIndex === 0;
    galleryNext.disabled = galleryIndex === galleryItems.length - 1;
  }
  galleryButton.addEventListener("click", () => {
    galleryItems = Array.from(feed.querySelectorAll(".race-messenger-attachment-preview"))
      .map(img => ({ src: img.currentSrc || img.src, name: img.alt || "" })).filter(item => item.src);
    if (!galleryItems.length) { setStatus("U zajedničkom chatu još nema fotografija.", true); return; }
    galleryReturnFocus = document.activeElement;
    galleryIndex = 0; renderGallery(); gallery.hidden = false; galleryClose.focus();
  });
  galleryClose.addEventListener("click", () => {
    gallery.hidden = true;
    galleryImage.removeAttribute("src");
    const returnTarget = galleryReturnFocus;
    galleryReturnFocus = null;
    if (returnTarget?.isConnected && typeof returnTarget.focus === "function") returnTarget.focus({ preventScroll: true });
    else galleryButton.focus({ preventScroll: true });
  });
  galleryPrev.addEventListener("click", () => { galleryIndex = Math.max(0, galleryIndex - 1); renderGallery(); });
  galleryNext.addEventListener("click", () => { galleryIndex = Math.min(galleryItems.length - 1, galleryIndex + 1); renderGallery(); });
  gallery.addEventListener("keydown", event => {
    if (event.key === "Escape") { galleryClose.click(); return; }
    if (event.key === "ArrowLeft") { galleryPrev.click(); return; }
    if (event.key === "ArrowRight") { galleryNext.click(); return; }
    if (event.key !== "Tab") return;
    const focusable = [...gallery.querySelectorAll("button:not(:disabled):not([hidden])")];
    if (!focusable.length) return;
    const first = focusable[0], last = focusable[focusable.length - 1];
    if (event.shiftKey && (document.activeElement === first || !gallery.contains(document.activeElement))) {
      event.preventDefault(); last.focus();
    } else if (!event.shiftKey && (document.activeElement === last || !gallery.contains(document.activeElement))) {
      event.preventDefault(); first.focus();
    }
  });
  groupToolbar.append(galleryButton, searchForm);

  const storiesSection = el("section", "race-chat-stories");
  storiesSection.setAttribute("aria-label", "Status objave učesnika");
  const storiesHeading = el("div", "race-chat-stories-heading");
  storiesHeading.append(el("strong", "", "Statusi zajednice"), el("small", "", "Objave nestaju nakon 24 sata"));
  const storyForm = el("form", "race-chat-story-form");
  const storyInput = el("textarea", "race-chat-story-input");
  storyInput.rows = 2; storyInput.maxLength = 280;
  storyInput.placeholder = "Podijeli kratku novost ili motivaciju…";
  storyInput.setAttribute("aria-label", "Napiši status do 280 znakova");
  const storySubmit = el("button", "race-chat-story-submit", "Objavi status");
  storySubmit.type = "submit";
  const storyCount = el("small", "race-chat-story-count", "0/280");
  storyForm.append(storyInput, storySubmit, storyCount);
  const storyList = el("div", "race-chat-story-list");
  storyList.setAttribute("aria-live", "polite");
  storyList.append(el("p", "race-chat-story-empty", "Učitavamo statuse…"));
  storiesSection.append(storiesHeading, storyForm, storyList);

  const dmPanel = el("section", "race-chat-dm-panel");
  dmPanel.hidden = true;
  dmPanel.id = "race-chat-dm-panel";
  dmPanel.setAttribute("role", "tabpanel");
  dmPanel.setAttribute("aria-labelledby", dmTab.id);
  dmPanel.tabIndex = 0;
  dmPanel.setAttribute("aria-label", "Privatni razgovori");
  const dmSidebar = el("aside", "race-chat-dm-sidebar");
  const dmSidebarHead = el("div", "race-chat-dm-sidebar-head");
  dmSidebarHead.append(
    el("strong", "", "Privatni razgovori"),
    el("small", "", "Razgovori jedan-na-jedan")
  );
  const notificationButton = el("button", "race-chat-notification-button", "Obavijesti");
  notificationButton.type = "button";
  notificationButton.setAttribute("aria-expanded", "false");
  notificationButton.setAttribute("aria-label", "Otvori obavijesti");
  const notificationBadge = el("span", "race-chat-notification-badge", "0");
  notificationBadge.hidden = true;
  notificationButton.append(notificationBadge);
  const myProfileButton = el("button", "race-chat-my-profile", "Moj profil");
  myProfileButton.type = "button";
  dmSidebarHead.append(notificationButton, myProfileButton);
  const notificationPanel = el("section", "race-chat-notification-panel");
  notificationPanel.hidden = true;
  notificationPanel.setAttribute("aria-label", "Obavijesti o privatnim porukama");
  notificationPanel.setAttribute("aria-live", "polite");
  const notificationPanelHead = el("div", "race-chat-notification-panel-head");
  notificationPanelHead.append(el("strong", "", "Obavijesti"), el("small", "", "Privatne poruke i spominjanja"));
  const notificationList = el("div", "race-chat-notification-list");
  notificationPanel.append(notificationPanelHead, notificationList);
  notificationList.append(el("p", "race-chat-notification-empty", "Još nema obavijesti."));
  const dmStartForm = el("form", "race-chat-dm-start");
  dmStartForm.setAttribute("aria-busy", "false");
  const participantCode = el("input", "race-chat-dm-start-input");
  participantCode.type = "text";
  participantCode.maxLength = 32;
  participantCode.autocomplete = "off";
  participantCode.placeholder = "Startni broj ili kod učesnika";
  participantCode.setAttribute("aria-label", "Startni broj ili jedinstveni kod učesnika");
  participantCode.required = true;
  const dmStartButton = el("button", "race-chat-dm-start-button", "Novi razgovor");
  dmStartButton.type = "submit";
  dmStartForm.append(participantCode, dmStartButton);
  const dmConversationSearch = el("input", "race-chat-dm-conversation-search");
  dmConversationSearch.type = "search";
  dmConversationSearch.maxLength = 80;
  dmConversationSearch.placeholder = "Pretraži razgovore…";
  dmConversationSearch.setAttribute("aria-label", "Pretraži privatne razgovore po imenu ili posljednjoj poruci");
    const dmFilter = el("select", "race-chat-dm-filter");
  dmFilter.setAttribute("aria-label", "Filtriraj privatne razgovore");
  for (const [value, label] of [["all", "Svi razgovori"], ["unread", "Nepročitani"], ["favorites", "Favoriti"], ["archived", "Arhivirani"], ["muted", "Utišani"]]) {
    const option = el("option", "", label); option.value = value; dmFilter.append(option);
  }
  const dmList = el("div", "race-chat-dm-list");
  dmList.setAttribute("aria-label", "Lista privatnih razgovora");
  dmSidebar.append(dmSidebarHead, notificationPanel, dmStartForm, dmConversationSearch, dmFilter, dmList);

  const dmMain = el("section", "race-chat-dm-main");
  const dmEmpty = el("div", "race-chat-dm-empty");
  dmEmpty.append(
    el("span", "race-chat-dm-empty-icon", "✉"),
    el("strong", "", "Odaberi razgovor"),
    el("p", "", "Izaberi učesnika s lijeve strane ili započni novi razgovor pomoću startnog broja.")
  );
  const dmWindow = el("section", "race-chat-dm-window");
  dmWindow.hidden = true;
  const profileDialog = el("div", "race-chat-profile-dialog");
  profileDialog.hidden = true;
  profileDialog.setAttribute("role", "dialog");
  profileDialog.setAttribute("aria-modal", "true");
  profileDialog.setAttribute("aria-label", "Profil učesnika");
  const profileCard = el("section", "race-chat-profile-card");
  const profileClose = el("button", "race-chat-profile-close", "×");
  profileClose.type = "button";
  profileClose.setAttribute("aria-label", "Zatvori profil");
  const profileAvatar = el("span", "race-chat-profile-avatar", "T");
  const profileName = el("strong", "race-chat-profile-name", "Trkač");
  const profileBib = el("small", "race-chat-profile-bib", "Učesnik trke");
  const profileNote = el("p", "race-chat-profile-note", "");
  const profileDetails = el("div", "race-chat-profile-details");
  const profileBio = el("p", "race-chat-profile-bio");
  const profileClub = el("p", "race-chat-profile-club");
  profileDetails.append(profileBio, profileClub);
  const profileEdit = el("label", "race-chat-profile-edit", "Promijeni profilnu fotografiju");
  const profileFile = el("input", "race-chat-profile-file");
  profileFile.type = "file";
  profileFile.accept = "image/jpeg,image/png,image/webp";
  profileEdit.append(profileFile);
  const profileEditFields = el("div", "race-chat-profile-edit-fields");
  const profileBioLabel = el("label", "", "Kratki opis");
  const profileBioInput = el("textarea", "race-chat-profile-bio-input");
  profileBioInput.maxLength = 240;
  profileBioInput.rows = 3;
  profileBioInput.placeholder = "Napiši nekoliko riječi o sebi…";
  profileBioLabel.append(profileBioInput);
  const profileClubLabel = el("label", "", "Klub / tim");
  const profileClubInput = el("input", "race-chat-profile-club-input");
  profileClubInput.type = "text";
  profileClubInput.maxLength = 80;
  profileClubInput.placeholder = "Naziv kluba ili tima";
  profileClubLabel.append(profileClubInput);
  const profileConsentLabel = el("label", "race-chat-profile-consent");
  const profileConsent = el("input");
  profileConsent.type = "checkbox";
  profileConsentLabel.append(profileConsent, document.createTextNode("Dozvoljavam javni prikaz opisa i kluba u profilu."));
  const profileSave = el("button", "race-chat-profile-save", "Sačuvaj profil");
  profileSave.type = "button";
  profileEditFields.append(profileBioLabel, profileClubLabel, profileConsentLabel, profileSave);
  profileCard.append(profileClose, profileAvatar, profileName, profileBib, profileNote, profileDetails, profileEdit, profileEditFields);
  profileDialog.append(profileCard);
  const dmHeader = el("header", "race-chat-dm-header");
  const dmBack = el("button", "race-chat-dm-back", "‹");
  dmBack.type = "button";
  dmBack.setAttribute("aria-label", "Nazad na listu razgovora");
  const dmIdentity = el("div", "race-chat-dm-identity");
  const dmAvatar = el("span", "race-chat-dm-avatar", "T");
  const dmIdentityCopy = el("span", "race-chat-dm-identity-copy");
  const dmHeading = el("strong", "", "Privatni razgovor");
  const dmSubheading = el("small", "", "Samo ti i odabrani učesnik");
  dmIdentityCopy.append(dmHeading, dmSubheading);
  dmIdentity.append(dmAvatar, dmIdentityCopy);
  dmHeader.append(dmBack, dmIdentity);
  const dmFeed = el("div", "race-chat-dm-feed");
  const dmJumpLatest = el("button", "race-chat-dm-jump-latest", "↓ Najnovije poruke");
  dmJumpLatest.type = "button";
  dmJumpLatest.hidden = true;
  dmJumpLatest.setAttribute("aria-label", "Idi na najnovije poruke");
  dmFeed.setAttribute("role", "log");
  dmFeed.setAttribute("aria-live", "polite");
  dmFeed.setAttribute("aria-relevant", "additions text");
  dmFeed.setAttribute("aria-atomic", "false");
  dmFeed.setAttribute("aria-label", "Poruke u privatnom razgovoru");
  const dmStatus = el("p", "race-chat-dm-status");
  dmStatus.setAttribute("role", "status");
  const dmRetry = el("button", "race-chat-dm-retry", "Pokušaj ponovo");
  dmRetry.type = "button"; dmRetry.hidden = true;
  const dmCompose = el("form", "race-chat-dm-compose");
  const dmInput = el("textarea", "race-chat-dm-input");
  dmInput.rows = 1;
  dmInput.maxLength = 600;
  dmInput.placeholder = "Napiši privatnu poruku…";
  dmInput.setAttribute("aria-label", "Napiši privatnu poruku");
  const voiceButton = el("button", "race-chat-dm-voice", "●");
  voiceButton.type = "button";
  voiceButton.setAttribute("aria-label", "Snimi glasovnu poruku");
  voiceButton.setAttribute("aria-pressed", "false");
  const dmSend = el("button", "race-chat-dm-send", "➤");
  dmSend.type = "submit";
  dmSend.setAttribute("aria-label", "Pošalji privatnu poruku");
  dmCompose.append(dmInput, voiceButton, dmSend);
  dmWindow.append(dmHeader, dmFeed, dmJumpLatest, dmStatus, dmRetry, dmCompose, profileDialog);
  dmMain.append(dmEmpty, dmWindow);
  const dmLayout = el("div", "race-chat-dm-layout");
  dmLayout.append(dmSidebar, dmMain);
  dmPanel.append(dmLayout);

  // Desktop workspace: persistent navigation, conversation canvas and live roster.
  const desktopLayout = el("div", "race-chat-desktop-layout");
  const leftSidebar = el("aside", "race-chat-desktop-sidebar");
  leftSidebar.setAttribute("aria-label", "Navigacija zajednice");
  const sidebarBrand = el("div", "race-chat-desktop-brand");
  sidebarBrand.append(el("span", "race-chat-desktop-brand-mark", "V"),
    el("span", "", "VNT · Zajednica"));
  const sidebarSection = el("p", "race-chat-desktop-section-label", "RAZGOVORI");
  const sidebarNotifications = el("div", "race-chat-desktop-notifications");
  sidebarNotifications.append(notificationButton, notificationPanel, myProfileButton);
  leftSidebar.append(sidebarBrand, sidebarSection, nav, sidebarNotifications);

  const conversationCanvas = el("main", "race-chat-desktop-main");
  conversationCanvas.append(groupView, dmPanel);

  const rightSidebar = el("aside", "race-chat-desktop-roster");
  rightSidebar.setAttribute("aria-label", "Aktivni učesnici");
  const rosterHeading = el("div", "race-chat-roster-heading");
  rosterHeading.append(el("strong", "", "Učesnici trke"), el("small", "", "Prisustvo uživo"));
  const rosterCount = el("span", "race-chat-roster-count", "—");
  const rosterSearch = el("input", "race-chat-roster-search");
  rosterSearch.type = "search";
  rosterSearch.placeholder = "Pretraži učesnike…";
  rosterSearch.setAttribute("aria-label", "Pretraži aktivne učesnike po imenu ili startnom broju");
  rosterSearch.autocomplete = "off";
  const rosterList = el("div", "race-chat-roster-list");
  rosterList.setAttribute("aria-live", "polite");
  rosterList.append(el("p", "race-chat-roster-empty", "Učitavamo aktivne učesnike…"));
  const organizerInfo = el("section", "race-chat-organizer-info");
  organizerInfo.append(el("strong", "", "Organizatori"),
    el("p", "", "Objave organizatora u razgovoru imaju posebnu oznaku. Online status organizatora nije dostupan u ovom prikazu."));
  rightSidebar.append(rosterHeading, rosterCount, rosterSearch, rosterList, organizerInfo);
  desktopLayout.append(leftSidebar, conversationCanvas, rightSidebar);

  const pinned = originalPinnedNode;
  const groupNodes = [feed, document.querySelector(".race-messenger-new-messages"), mainStatus, document.querySelector(".race-messenger-status-retry"), typing, profileBar, announceLabel, replyBar, groupCompose, groupFooter].filter(Boolean);
  groupView.append(groupToolbar, storiesSection, searchResults, gallery);
  if (pinned) groupView.append(pinned);
  groupNodes.forEach(node => groupView.append(node));
  chat.replaceChildren(desktopLayout);

  let currentTab = "group";
  let currentConversation = "";
  let conversations = [];
  let myProfile = null;
  let profileReturnFocus = null;
  let conversationRequestSequence = 0;
  let currentDmFilter = "all";
  let conversationSearchQuery = "";
  let conversationSignature = "";
  let dmMessageRequestSequence = 0;
  const dmAttachmentCache = new Map();
  const stableVoiceUrl = message => {
    if (!message.attachment_url) return "";
    const cached = dmAttachmentCache.get(message.id);
    if (cached && cached.expiresAt > Date.now() + 60_000) return cached.url;
    let expiresAt = Date.now() + 12 * 60_000;
    try {
      const token = new URL(message.attachment_url).searchParams.get("token") || "";
      const payload = token.split(".")[1] || "";
      if (payload) {
        const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
        const decoded = JSON.parse(atob(normalized + "=".repeat((4 - normalized.length % 4) % 4)));
        if (Number(decoded.exp) > 0) expiresAt = Number(decoded.exp) * 1000;
      }
    } catch {}
    dmAttachmentCache.set(message.id, { url: message.attachment_url, expiresAt });
    return message.attachment_url;
  };
  let dmMessageSignature = "";
  let dmFirstRender = true;
  let heartbeatTimer = null;
  let storiesPoller = null;
  let privatePoller = null;
  let notificationPoller = null;
  let privateBusy = false;
  let notifications = [];
  let mediaRecorder = null;
  let recordingStream = null;
  let audioChunks = [];
  let recordingConversation = "";

  const isAborted = () => controller.signal.aborted;
  const setStatus = (message, error = false) => {
    mainStatus.textContent = message;
    mainStatus.dataset.error = String(error);
    dmStatus.textContent = message;
    dmStatus.dataset.error = String(error);
  };

  let stories = [];
  function renderStories() {
    storyList.replaceChildren();
    if (!stories.length) {
      storyList.append(el("p", "race-chat-story-empty", "Još nema statusa. Podijeli prvi kratki trenutak s učesnicima."));
      return;
    }
    for (const story of stories) {
      const card = el("article", "race-chat-story-card");
      const top = el("div", "race-chat-story-card-top");
      top.append(el("strong", "", story.owner_label || "Učesnik"), el("time", "", formatTime(story.created_at)));
      const body = el("p", "", story.body || "");
      card.append(top, body);
      if (story.is_mine) {
        const remove = el("button", "race-chat-story-delete", "Obriši");
        remove.type = "button";
        remove.addEventListener("click", async () => {
          remove.disabled = true;
          try {
            await invoke({ action: "story_delete", session_token: sessionToken, story_id: story.id });
            stories = stories.filter(item => item.id !== story.id);
            renderStories();
            setStatus("Status je obrisan.");
          } catch (error) { setStatus(error.message || "Status nije moguće obrisati.", true); remove.disabled = false; }
        });
        card.append(remove);
      }
      storyList.append(card);
    }
  }
  async function loadStories() {
    if (isAborted()) return;
    try {
      const result = await invoke({ action: "story_list", session_token: sessionToken });
      if (isAborted()) return;
      stories = Array.isArray(result.stories) ? result.stories : [];
      renderStories();
    } catch (error) {
      if (!isAborted()) storyList.replaceChildren(el("p", "race-chat-story-empty", error.message || "Statusi trenutno nisu dostupni."));
    }
  }
  storyInput.addEventListener("input", () => { storyCount.textContent = storyInput.value.length + "/280"; });
  storyForm.addEventListener("submit", async event => {
    event.preventDefault();
    const message = storyInput.value.trim();
    if (message.length < 2) { setStatus("Status mora imati najmanje 2 znaka.", true); return; }
    storySubmit.disabled = true;
    storyForm.setAttribute("aria-busy", "true");
    try {
      const result = await invoke({ action: "story_create", session_token: sessionToken, message });
      if (isAborted()) return;
      if (result.story) stories = [result.story, ...stories.filter(item => item.id !== result.story.id)];
      storyInput.value = ""; storyCount.textContent = "0/280";
      renderStories();
      setStatus("Status je objavljen.");
    } catch (error) { setStatus(error.message || "Status nije moguće objaviti.", true); }
    finally { storySubmit.disabled = false; storyForm.setAttribute("aria-busy", "false"); }
  });
  void loadStories();
  storiesPoller = setInterval(loadStories, 90 * 1000);

  const updateTabs = (tab, refreshCurrent = true) => {
    currentTab = tab;
    const inGroup = tab === "group";
    groupView.hidden = !inGroup;
    dmPanel.hidden = inGroup;
    groupTab.classList.toggle("is-active", inGroup);
    dmTab.classList.toggle("is-active", !inGroup);
    groupTab.setAttribute("aria-selected", String(inGroup));
    dmTab.setAttribute("aria-selected", String(!inGroup));
    groupTab.tabIndex = inGroup ? 0 : -1;
    dmTab.tabIndex = inGroup ? -1 : 0;
    if (!inGroup) {
      loadConversations().catch(error => setStatus(error.message || "Razgovori nisu dostupni.", true));
      if (refreshCurrent && currentConversation) {
        loadDmMessages(true).catch(error => setStatus(error.message || "Poruke nisu dostupne.", true));
      }
    }
  };
  groupTab.addEventListener("click", () => updateTabs("group"));
  dmTab.addEventListener("click", () => updateTabs("direct"));
  nav.addEventListener("keydown", event => {
    const tabs = [groupTab, dmTab];
    const currentIndex = tabs.indexOf(document.activeElement);
    if (currentIndex < 0) return;
    let nextIndex = currentIndex;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") nextIndex = (currentIndex + 1) % tabs.length;
    else if (event.key === "ArrowLeft" || event.key === "ArrowUp") nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = tabs.length - 1;
    else return;
    event.preventDefault();
    tabs[nextIndex].focus();
    tabs[nextIndex].click();
  });

  let dmReturnFocus = null;
  const dmDraftKey = id => "race-chat-dm-draft:" + String(id || "");
  const saveDmDraft = () => {
    if (!currentConversation) return;
    try {
      const value = dmInput.value || "";
      if (value) localStorage.setItem(dmDraftKey(currentConversation), value);
      else localStorage.removeItem(dmDraftKey(currentConversation));
    } catch {}
  };
  function showConversationList() {
    saveDmDraft();
    currentConversation = "";
    dmWindow.hidden = true;
    dmEmpty.hidden = false;
    dmPanel.classList.remove("has-open-conversation");
    dmList.querySelectorAll(".race-chat-dm-open").forEach(button => button.classList.remove("is-active"));
    dmInput.value = "";
    dmInput.style.height = "auto";
    dmMessageSignature = "";
    dmFirstRender = true;
    dmMessageRequestSequence++;
    const returnTarget = dmReturnFocus;
    dmReturnFocus = null;
    if (returnTarget?.isConnected) returnTarget.focus({ preventScroll: true });
    else dmStartButton.focus({ preventScroll: true });
  }

  let onlineRosterEntries = [];
  function renderOnlineParticipants(participants) {
    onlineRosterEntries = Array.isArray(participants) ? participants : [];
    rosterCount.textContent = String(onlineRosterEntries.length);
    renderFilteredOnlineParticipants();
  }

  function renderFilteredOnlineParticipants() {
    rosterList.replaceChildren();
    const query = rosterSearch.value.trim().toLocaleLowerCase();
    const entries = onlineRosterEntries.filter(participant =>
      [participant.label, participant.bib_number].some(value =>
        String(value || "").toLocaleLowerCase().includes(query)
      )
    );
    if (!onlineRosterEntries.length) {
      rosterList.append(el("p", "race-chat-roster-empty", "Trenutno nema drugih aktivnih učesnika."));
      return;
    }
    if (!entries.length) {
      rosterList.append(el("p", "race-chat-roster-empty", "Nema učesnika koji odgovaraju pretrazi."));
      return;
    }
    for (const participant of entries) {
      const button = el("button", "race-chat-roster-person");
      button.type = "button";
      button.title = "Otvori privatni razgovor s " + participant.label;
      const avatar = el("span", "race-chat-roster-avatar", avatarInitial(participant.label));
      if (participant.avatar_url) {
        const image = el("img");
        image.src = participant.avatar_url;
        image.alt = "";
        image.loading = "lazy";
        avatar.replaceChildren(image);
      }
      const copy = el("span", "race-chat-roster-copy");
      copy.append(el("strong", "", participant.label || "Učesnik"),
        el("small", "", participant.bib_number ? "Startni broj " + participant.bib_number : "Učesnik"));
      button.append(avatar, copy, el("span", "race-chat-roster-online-dot", "●"));
      button.addEventListener("click", async () => {
        if (!participant.bib_number) return;
        button.disabled = true;
        try {
          const result = await invoke({ action: "dm_start", session_token: sessionToken, participant_code: String(participant.bib_number) });
          await loadConversations();
          updateTabs("direct");
          await openConversation(result.conversation_id, result.participant.label);
        } catch (error) {
          setStatus(error.message || "Privatni razgovor nije moguće otvoriti.", true);
        } finally { if (button.isConnected) button.disabled = false; }
      });
      rosterList.append(button);
    }
  }

  rosterSearch.addEventListener("input", renderFilteredOnlineParticipants);

  async function heartbeat() {
    if (isAborted() || document.hidden || panel.hidden) return;
    try {
      const result = await invoke({ action: "presence", session_token: sessionToken });
      if (isAborted()) return;
      online.textContent = result.online_count + (result.online_count === 1 ? " učesnik online" : " učesnika online");
      online.dataset.online = "true";
      renderOnlineParticipants(result.online_participants);
    } catch {
      if (!isAborted()) {
        online.textContent = "Status aktivnosti nije dostupan";
        online.dataset.online = "false";
        rosterCount.textContent = "—";
        rosterList.replaceChildren(el("p", "race-chat-roster-empty", "Lista aktivnih učesnika trenutno nije dostupna."));
      }
    }
  }

  function renderNotifications() {
    const unread = notifications.filter(item => !item.read_at).length;
    notificationBadge.hidden = unread < 1;
    notificationBadge.textContent = unread > 99 ? "99+" : String(unread);
    notificationButton.setAttribute("aria-label", unread ? unread + " nepročitanih obavijesti" : "Otvori obavijesti");
    notificationList.replaceChildren();
    if (!notifications.length) {
      notificationList.append(el("p", "race-chat-notification-empty", "Još nema obavijesti ni spominjanja."));
      return;
    }
    for (const item of notifications) {
      const button = el("button", "race-chat-notification-item" + (!item.read_at ? " is-unread" : ""));
      button.type = "button";
      const name = el("strong", "", item.type === "mention" ? (item.sender_label || "Učesnik") + " te je spomenuo/la" : (item.sender_label || "Učesnik"));
      const preview = el("span", "", item.message_preview || (item.type === "mention" ? "Spominjanje u zajedničkom chatu" : "Nova privatna poruka"));
      const time = el("time", "", formatTime(item.created_at));
      button.classList.toggle("is-mention", item.type === "mention");
      button.append(name, preview, time);
      button.addEventListener("click", async () => {
        button.disabled = true;
        try {
          if (!item.read_at) {
            await invoke({ action: "notification_read", session_token: sessionToken, notification_id: item.id });
            item.read_at = new Date().toISOString();
            renderNotifications();
          }
          notificationPanel.hidden = true;
          notificationButton.setAttribute("aria-expanded", "false");
          if (item.type === "mention" && item.message_id) {
            updateTabs("group");
            window.dispatchEvent(new CustomEvent("race-chat-open-context", { detail: { messageId: item.message_id } }));
          } else {
            await openConversation(item.conversation_id, item.sender_label, item.avatar_url || "");
          }
        } catch (error) {
          setStatus(error.message || "Obavijest trenutno nije moguće otvoriti.", true);
        } finally { if (button.isConnected) button.disabled = false; }
      });
      notificationList.append(button);
    }
  }
  async function loadNotifications() {
    if (isAborted()) return;
    const result = await invoke({ action: "notifications_list", session_token: sessionToken });
    if (isAborted()) return;
    notifications = Array.isArray(result.notifications) ? result.notifications : [];
    renderNotifications();
  }
  function closeNotifications(returnFocus = false) {
    if (notificationPanel.hidden) return;
    notificationPanel.hidden = true;
    notificationButton.setAttribute("aria-expanded", "false");
    if (returnFocus && notificationButton.isConnected) notificationButton.focus({ preventScroll: true });
  }
  notificationButton.addEventListener("click", async () => {
    const opening = notificationPanel.hidden;
    notificationPanel.hidden = !opening;
    notificationButton.setAttribute("aria-expanded", String(opening));
    if (opening) {
      try { await loadNotifications(); }
      catch (error) { notificationList.replaceChildren(el("p", "race-chat-notification-empty", error.message || "Obavijesti nisu dostupne.")); }
    }
  });
  document.addEventListener("pointerdown", event => {
    if (notificationPanel.hidden || notificationPanel.contains(event.target) || notificationButton.contains(event.target)) return;
    closeNotifications();
  }, { signal: controller.signal });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !notificationPanel.hidden) {
      event.preventDefault();
      event.stopPropagation();
      closeNotifications(true);
      return;
    }
    if (!(event.ctrlKey || event.metaKey) || event.altKey || event.key.toLowerCase() !== "k") return;
    if (panel.hidden || profileDialog.hidden === false) return;
    event.preventDefault();
    closeNotifications();
    updateTabs("direct");
    if (window.matchMedia("(max-width: 1099px)").matches && currentConversation) showConversationList();
    dmConversationSearch.focus({ preventScroll: true });
  }, { capture: true, signal: controller.signal });

  function renderConversationList() {
    const directUnreadCount = conversations.reduce((total, item) => total + Math.max(0, Number(item.unread_count) || 0), 0);
    window.dispatchEvent(new CustomEvent("race-chat-direct-unread", { detail: { count: directUnreadCount } }));
    const normalizeSearch = value => String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("bs");
    const query = normalizeSearch(conversationSearchQuery);
    const visibleConversations = conversations.filter(item => {
      if (currentDmFilter === "favorites" && item.is_favorite !== true) return false;
      if (currentDmFilter === "archived" && item.is_archived !== true) return false;
      if (currentDmFilter === "muted" && item.is_muted !== true) return false;
      if (currentDmFilter === "unread" && (item.is_archived === true || Number(item.unread_count) < 1)) return false;
      if (currentDmFilter === "all" && item.is_archived === true) return false;
      if (query && !normalizeSearch(item.label + " " + item.last_message).includes(query)) return false;
      return true;
    });
    const nextSignature = JSON.stringify([currentDmFilter, query, visibleConversations.map(item => [
      item.id, item.label, item.last_message, item.last_message_at, item.avatar_url, item.unread_count,
      item.is_favorite, item.is_archived, item.is_muted
    ])]);
    if (nextSignature === conversationSignature) {
      dmList.querySelectorAll(".race-chat-dm-open").forEach(button => {
        button.classList.toggle("is-active", button.dataset.conversationId === currentConversation);
      });
      return;
    }
    const oldScroll = dmList.scrollTop;
    conversationSignature = nextSignature;
    dmList.replaceChildren();
    if (!visibleConversations.length) {
      const empty = el("div", "race-chat-dm-list-empty");
      const emptyText = conversations.length ? (query ? "Nema razgovora koji odgovaraju pretrazi." : "Nema razgovora u ovom filteru.") : "Započni razgovor unosom BIB broja ili koda učesnika.";
      empty.append(el("strong", "", conversations.length ? "Nema rezultata" : "Još nema razgovora"), el("small", "", emptyText));
      dmList.append(empty);
      return;
    }
    for (const conversation of visibleConversations) {
      const item = el("article", "race-chat-dm-item");
      const button = el("button", "race-chat-dm-open");
      button.type = "button";
      button.dataset.conversationId = conversation.id;
      button.classList.toggle("is-active", conversation.id === currentConversation);
      const avatar = el("span", "race-chat-dm-item-avatar", avatarInitial(conversation.label));
      if (conversation.avatar_url) {
        avatar.textContent = "";
        const image = el("img");
        image.src = conversation.avatar_url;
        image.alt = "";
        image.loading = "lazy";
        avatar.append(image);
      }
      const copy = el("span", "race-chat-dm-item-copy");
      const titleRow = el("span", "race-chat-dm-item-title");
      titleRow.append(el("strong", "", conversation.label), el("time", "", formatTime(conversation.last_message_at)));
      if (Number(conversation.unread_count) > 0 && conversation.is_muted !== true) {
        const unread = el("span", "race-chat-dm-unread", Number(conversation.unread_count) > 99 ? "99+" : String(conversation.unread_count));
        unread.setAttribute("aria-label", conversation.unread_count + " nepročitanih poruka");
        titleRow.append(unread);
      }
      copy.append(titleRow, el("small", "", conversation.last_message || "Započni razgovor"));
      if (conversation.is_muted) copy.append(el("small", "race-chat-dm-muted", "Razgovor je utišan"));
      button.append(avatar, copy);
      const actions = el("div", "race-chat-dm-item-actions");
      item.addEventListener("click", event => {
        if (event.target.closest(".race-chat-dm-item-actions")) return;
        dmReturnFocus = button;
        openConversation(conversation.id, conversation.label, conversation.avatar_url);
      });
      const controls = [
        ["is_favorite", conversation.is_favorite === true, conversation.is_favorite ? "★" : "☆", conversation.is_favorite ? "Ukloni iz favorita" : "Dodaj u favorite"],
        ["is_archived", conversation.is_archived === true, conversation.is_archived ? "Vrati" : "Arhiviraj", conversation.is_archived ? "Vrati iz arhive" : "Arhiviraj razgovor"],
        ["is_muted", conversation.is_muted === true, conversation.is_muted ? "Utišan" : "Utišaj", conversation.is_muted ? "Prikaži oznake nepročitanih poruka" : "Sakrij oznake nepročitanih poruka"]
      ];
      for (const [field, active, label, aria] of controls) {
        const control = el("button", "race-chat-dm-preference" + (active ? " is-active" : ""), label);
        control.type = "button";
        control.title = aria;
        control.setAttribute("aria-label", aria);
        control.setAttribute("aria-pressed", String(active));
        control.addEventListener("click", event => {
          event.stopPropagation();
          void setConversationPreference(conversation.id, field, !active, control);
        });
        actions.append(control);
      }
      item.append(button, actions);
      dmList.append(item);
    }
    dmList.scrollTop = oldScroll;
  }

  dmConversationSearch.addEventListener("input", () => {
    conversationSearchQuery = dmConversationSearch.value.trim();
    conversationSignature = "";
    renderConversationList();
  });

  dmFilter.addEventListener("change", () => {
    currentDmFilter = dmFilter.value;
    conversationSignature = "";
    renderConversationList();
  });

  async function setConversationPreference(conversationId, field, value, control) {
    if (control?.disabled || isAborted()) return;
    if (control) control.disabled = true;
    try {
      await invoke({ action: "dm_preferences", session_token: sessionToken, conversation_id: conversationId, field, value });
      const item = conversations.find(conversation => conversation.id === conversationId);
      if (item) item[field] = value;
      conversationSignature = "";
      renderConversationList();
    } catch (error) {
      setStatus(error.message || "Postavku razgovora nije moguće sačuvati.", true);
    } finally {
      if (control?.isConnected) control.disabled = false;
    }
  }

  async function loadConversations() {
    const requestSequence = ++conversationRequestSequence;
    const result = await invoke({ action: "dm_list", session_token: sessionToken });
    if (isAborted() || requestSequence !== conversationRequestSequence) return;
    conversations = Array.isArray(result.conversations) ? result.conversations : [];
    myProfile = result.my_profile || myProfile;
    renderConversationList();
  }

  async function toggleDmReaction(messageId, emoji, trigger) {
    if (!currentConversation || trigger.disabled || isAborted()) return;
    const conversationId = currentConversation;
    trigger.disabled = true;
    try {
      await invoke({
        action: "dm_react",
        session_token: sessionToken,
        conversation_id: conversationId,
        message_id: messageId,
        reaction: emoji
      });
      if (isAborted() || conversationId !== currentConversation) return;
      await loadDmMessages(false);
    } catch (error) {
      setStatus(error.message || "Reakciju nije moguće sačuvati.", true);
    } finally {
      if (trigger.isConnected) trigger.disabled = false;
    }
  }

  function updateDmJumpLatest() {
    const distanceFromBottom = dmFeed.scrollHeight - dmFeed.scrollTop - dmFeed.clientHeight;
    dmJumpLatest.hidden = distanceFromBottom < 96;
  }

  dmFeed.addEventListener("scroll", updateDmJumpLatest, { passive: true });
  dmJumpLatest.addEventListener("click", () => {
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    dmFeed.scrollTo({ top: dmFeed.scrollHeight, behavior: reducedMotion ? "auto" : "smooth" });
    updateDmJumpLatest();
  });

  function renderDmMessages(messages, forceBottom = false) {
    const prepared = messages.map(message => ({
      ...message,
      resolvedAttachmentUrl: message.attachment_type === "voice" ? stableVoiceUrl(message) : ""
    }));
    const signature = JSON.stringify(prepared.map(message => [
      message.id, message.body, message.created_at, message.is_mine, message.attachment_type,
      message.resolvedAttachmentUrl, message.edited_at, message.delivered_at, message.read_at,
      (message.reactions || []).map(reaction => [reaction.emoji, reaction.count, reaction.mine, reaction.reacted_by])
    ]));
    if (signature === dmMessageSignature) return;
    const wasNearBottom = dmFirstRender || dmFeed.scrollHeight - dmFeed.scrollTop - dmFeed.clientHeight < 72;
    const oldTop = dmFeed.scrollTop;
    dmMessageSignature = signature;
    dmFeed.replaceChildren();
    if (!messages.length) {
      dmFeed.append(el("p", "race-chat-dm-feed-empty", "Ovo je početak vašeg razgovora. Pošalji prvu poruku."));
    }
    let previousDay = "";
    let previousMessage = null;
    for (const message of prepared) {
      const day = String(message.created_at || "").slice(0, 10);
      if (day && day !== previousDay) {
        dmFeed.append(el("div", "race-chat-dm-day", formatDay(message.created_at)));
        previousDay = day;
        previousMessage = null;
      }
      const previousTime = previousMessage ? new Date(previousMessage.created_at).getTime() : NaN;
      const currentTime = new Date(message.created_at).getTime();
      const isGrouped = Boolean(previousMessage && previousMessage.is_mine === message.is_mine &&
        Number.isFinite(previousTime) && Number.isFinite(currentTime) &&
        currentTime - previousTime >= 0 && currentTime - previousTime <= 5 * 60 * 1000);
      const row = el("article", "race-chat-dm-message" + (message.is_mine ? " is-mine" : "") + (isGrouped ? " is-grouped" : ""));
      const bubble = el("div", "race-chat-dm-bubble");
      if (message.body) bubble.append(el("p", "", message.body));
      if (message.attachment_type === "voice" && message.resolvedAttachmentUrl) {
        const audio = el("audio", "race-chat-dm-audio");
        audio.controls = true;
        audio.preload = "none";
        audio.src = message.resolvedAttachmentUrl;
        audio.setAttribute("aria-label", "Glasovna poruka");
        bubble.append(audio);
      }
      const reactionTools = el("div", "race-chat-dm-reaction-tools");
      const messageReactions = message.reactions || [];
      if (messageReactions.length) {
        for (const reaction of messageReactions) {
          const chip = el("button",
            "race-chat-dm-reaction" + (reaction.mine ? " is-mine" : ""),
            reaction.emoji + " " + reaction.count
          );
          chip.type = "button";
          chip.setAttribute("aria-pressed", String(reaction.mine));
          const names = Array.isArray(reaction.reacted_by) ? reaction.reacted_by : [];
          const reactedByLabel = names.length ? "Reagovali: " + names.join(", ") : "";
          chip.setAttribute("aria-label", reaction.emoji + ", " + reaction.count + " reakcija" + (reactedByLabel ? ". " + reactedByLabel : ""));
          chip.title = reactedByLabel || "Pregled reakcija";
          chip.addEventListener("click", () => toggleDmReaction(message.id, reaction.emoji, chip));
          reactionTools.append(chip);
          if (names.length) reactionTools.append(el("span", "race-chat-dm-reaction-names", names.join(", ")));
        }
      } else {
        reactionTools.append(el("span", "race-chat-dm-no-reactions", "Još nema reakcija"));
      }

      const addReaction = el("button", "race-chat-dm-add-reaction", "＋");
      addReaction.type = "button";
      addReaction.setAttribute("aria-label", "Dodaj reakciju na poruku");
      addReaction.setAttribute("aria-expanded", "false");
      const reactionPicker = el("div", "race-chat-dm-reaction-picker");
      reactionPicker.hidden = true;
      addReaction.addEventListener("click", () => {
        reactionPicker.hidden = !reactionPicker.hidden;
        addReaction.setAttribute("aria-expanded", String(!reactionPicker.hidden));
      });
      for (const emoji of ["👍", "❤️", "😂", "🔥", "👏", "😍", "🎉", "💪", "😮", "🙏", "💯", "😢"]) {
        const choice = el("button", "race-chat-dm-reaction-choice", emoji);
        choice.type = "button";
        choice.setAttribute("aria-label", "Reaguj sa " + emoji);
        choice.addEventListener("click", () => {
          reactionPicker.hidden = true;
          addReaction.setAttribute("aria-expanded", "false");
          toggleDmReaction(message.id, emoji, choice);
        });
        reactionPicker.append(choice);
      }
      reactionTools.append(addReaction, reactionPicker);

      const meta = el("div", "race-chat-dm-message-meta");
      meta.append(el("time", "", formatTime(message.created_at)));
      if (message.edited_at) meta.append(el("span", "", "Uređeno"));
      if (message.body) {
        const copy = el("button", "race-chat-dm-message-action race-chat-dm-copy", "Kopiraj");
        copy.type = "button";
        copy.setAttribute("aria-label", "Kopiraj tekst poruke");
        copy.addEventListener("click", async () => {
          try {
            if (!navigator.clipboard?.writeText) throw new Error("Clipboard API nije dostupan.");
            await navigator.clipboard.writeText(message.body);
            setStatus("Tekst poruke je kopiran.");
          } catch {
            setStatus("Kopiranje nije dostupno u ovom pregledniku.", true);
          }
        });
        meta.append(copy);
      }
      if (message.is_mine) {
        const readTimestamp = message.read_at ? formatDay(message.read_at) + " u " + formatTime(message.read_at) : "";
        const receiptText = message.read_at ? "✓✓ Pročitano · " + readTimestamp : message.delivered_at ? "✓✓ Isporučeno" : "✓ Poslano";
        const receipt = el("time", "race-chat-dm-receipt", receiptText);
        if (message.read_at) receipt.dateTime = message.read_at;
        receipt.title = message.read_at ? "Poruka pročitana: " + readTimestamp : message.delivered_at ? "Poruka je isporučena na uređaj primaoca" : "Poruka je poslana";
        meta.append(receipt);
      }
      if (message.is_mine) {
        if (!message.attachment_type) {
          const edit = el("button", "race-chat-dm-message-action", "Uredi");
          edit.type = "button";
          edit.title = "Uredi poruku u roku od 15 minuta";
          edit.addEventListener("click", () => {
            if (bubble.querySelector(".race-chat-dm-inline-editor")) return;
            const editor = el("form", "race-chat-dm-inline-editor");
            const textarea = el("textarea", "race-chat-dm-inline-editor-input");
            textarea.rows = 2; textarea.maxLength = 600; textarea.value = message.body || "";
            textarea.setAttribute("aria-label", "Uredi privatnu poruku");
            const save = el("button", "", "Sačuvaj"); save.type = "submit";
            const cancel = el("button", "", "Odustani"); cancel.type = "button";
            cancel.addEventListener("click", () => { editor.remove(); edit.focus(); });
            editor.append(textarea, save, cancel);
            editor.addEventListener("submit", async event => {
              event.preventDefault();
              const nextText = textarea.value.trim();
              if (!nextText) { textarea.focus(); return; }
              save.disabled = true;
              try {
                await invoke({ action: "dm_edit", session_token: sessionToken, conversation_id: currentConversation, message_id: message.id, message: nextText });
                await loadDmMessages(false);
                setStatus("Privatna poruka je uređena.");
              } catch (error) { setStatus(error.message || "Poruku nije moguće urediti.", true); save.disabled = false; }
            });
            bubble.append(editor); textarea.focus();
          });
          meta.append(edit);
        }
        const remove = el("button", "race-chat-dm-message-action is-danger", "Obriši");
        remove.type = "button";
        remove.title = "Obriši poruku u roku od 15 minuta";
        remove.addEventListener("click", async () => {
          if (!window.confirm("Obrisati ovu privatnu poruku za oba učesnika?")) return;
          remove.disabled = true;
          try {
            await invoke({ action: "dm_delete", session_token: sessionToken, conversation_id: currentConversation, message_id: message.id });
            await loadDmMessages(false);
            await loadConversations();
            setStatus("Privatna poruka je obrisana.");
          } catch (error) { setStatus(error.message || "Poruku nije moguće obrisati.", true); }
          finally { remove.disabled = false; }
        });
        meta.append(remove);
      }
      row.append(bubble, reactionTools, meta);
      dmFeed.append(row);
      previousMessage = message;
    }
    dmRetry.hidden = true;
    if (forceBottom || wasNearBottom) dmFeed.scrollTop = dmFeed.scrollHeight;
    else dmFeed.scrollTop = oldTop;
    updateDmJumpLatest();
    dmFirstRender = false;
  }

  async function loadDmMessages(forceBottom = false) {
    if (!currentConversation) return;
    const conversationId = currentConversation;
    const requestSequence = ++dmMessageRequestSequence;
    if (dmFirstRender && !dmFeed.childElementCount) {
      dmFeed.replaceChildren(el("p", "race-chat-dm-loading", "Učitavamo privatni razgovor…"));
    }
    try {
      const result = await invoke({
        action: "dm_messages",
        session_token: sessionToken,
        conversation_id: conversationId
      });
      if (isAborted() || conversationId !== currentConversation || requestSequence !== dmMessageRequestSequence) return;
      dmRetry.hidden = true;
      renderDmMessages(Array.isArray(result.messages) ? result.messages : [], forceBottom);
    } catch (error) {
      if (isAborted() || conversationId !== currentConversation || requestSequence !== dmMessageRequestSequence) return;
      dmFeed.replaceChildren(el("p", "race-chat-dm-load-error", "Privatne poruke trenutno nisu dostupne."));
      dmRetry.hidden = false;
      throw error;
    }
  }
  dmRetry.addEventListener("click", () => {
    dmRetry.disabled = true;
    void loadDmMessages(true).catch(error => setStatus(error.message || "Poruke nisu dostupne.", true)).finally(() => { dmRetry.disabled = false; });
  });

  function showProfile(profile, isMine = false, trigger = null) {
    if (!profile) return;
    profileReturnFocus = trigger || document.activeElement;
    profileName.textContent = profile.label || "Trkač";
    profileBib.textContent = profile.bib_number ? "Startni broj: " + profile.bib_number : "Učesnik trke";
    profileNote.textContent = profile.public_name_consent === true && profile.public_name
      ? "Ime je javno prikazano uz saglasnost učesnika."
      : "Ime nije javno prikazano jer saglasnost nije evidentirana.";
    profileBio.textContent = profile.bio ? profile.bio : "";
    profileClub.textContent = profile.club ? "Klub / tim: " + profile.club : "";
    profileDetails.hidden = !profile.bio && !profile.club;
    profileAvatar.replaceChildren();
    if (profile.avatar_url) {
      const image = el("img"); image.src = profile.avatar_url; image.alt = ""; image.loading = "lazy"; profileAvatar.append(image);
    } else profileAvatar.textContent = avatarInitial(profile.label);
    profileEdit.hidden = !isMine;
    profileEditFields.hidden = !isMine;
    profileBioInput.value = profile.bio || "";
    profileClubInput.value = profile.club || "";
    profileConsent.checked = profile.public_profile_consent === true;
    profileFile.value = "";
    profileDialog.hidden = false;
    profileClose.focus();
  }
  function closeProfile() {
    profileDialog.hidden = true;
    const target = profileReturnFocus; profileReturnFocus = null;
    if (target?.isConnected) target.focus({ preventScroll: true });
  }
  myProfileButton.addEventListener("click", () => myProfile ? showProfile(myProfile, true, myProfileButton) : setStatus("Profil trenutno nije dostupan.", true));
  profileSave.addEventListener("click", async () => {
    if (!myProfile || profileSave.disabled) return;
    const bio = profileBioInput.value.trim();
    const club = profileClubInput.value.trim();
    if (bio.length > 240 || club.length > 80) {
      setStatus("Opis može imati do 240, a naziv kluba do 80 znakova.", true);
      return;
    }
    profileSave.disabled = true;
    try {
      const result = await invoke({
        action: "profile_update", session_token: sessionToken,
        bio, club, public_profile_consent: profileConsent.checked
      });
      if (isAborted()) return;
      Object.assign(myProfile, result.profile || {});
      const ownPublicName = myProfile.public_name_consent === true && myProfile.public_name
        ? myProfile.public_name : myProfile.label;
      profileName.textContent = ownPublicName || myProfile.label || "Trkač";
      profileBio.textContent = myProfile.bio || "";
      profileClub.textContent = myProfile.club ? "Klub / tim: " + myProfile.club : "";
      profileDetails.hidden = !myProfile.bio && !myProfile.club;
      await loadConversations();
      setStatus("Profil je sačuvan.");
    } catch (error) {
      setStatus(error.message || "Profil nije moguće sačuvati.", true);
    } finally { profileSave.disabled = false; }
  });
  profileClose.addEventListener("click", closeProfile);
  profileDialog.addEventListener("click", event => { if (event.target === profileDialog) closeProfile(); });
  profileDialog.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      event.preventDefault();
      closeProfile();
      return;
    }
    if (event.key !== "Tab") return;
    const focusable = [...profileDialog.querySelectorAll(
      'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )].filter(node => !node.hidden && node.getClientRects().length);
    if (!focusable.length) {
      event.preventDefault();
      profileClose.focus();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
  profileFile.addEventListener("change", async () => {
    const file = profileFile.files?.[0];
    profileFile.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 30 * 1024 * 1024) {
      setStatus("Odaberi JPG, PNG ili WebP sliku do 30 MB.", true); return;
    }
    const previousUrl = myProfile?.avatar_url || "";
    const previewUrl = URL.createObjectURL(file);
    let bitmap = null;
    try {
      myProfile.avatar_url = previewUrl;
      const preview = el("img"); preview.src = previewUrl; preview.alt = ""; profileAvatar.replaceChildren(preview);
      setStatus("Fotografija je prikazana. Čuvamo profilnu sliku…");
      if (typeof createImageBitmap === "function") {
        try { bitmap = await createImageBitmap(file); } catch {}
      }
      if (!bitmap) bitmap = await new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error("Fotografiju nije moguće otvoriti."));
        image.src = previewUrl;
      });
      const canvas = document.createElement("canvas");
      canvas.width = 512; canvas.height = 512;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Priprema fotografije nije uspjela.");
      const scale = Math.max(512 / bitmap.width, 512 / bitmap.height);
      const width = bitmap.width * scale, height = bitmap.height * scale;
      ctx.drawImage(bitmap, (512 - width) / 2, (512 - height) / 2, width, height);
      bitmap.close?.(); bitmap = null;
      const data = canvas.toDataURL("image/jpeg", .80);
      const result = await invoke({ action: "avatar_upload", session_token: sessionToken, mime_type: "image/jpeg", image_base64: data.split(",")[1] });
      if (isAborted()) return;
      myProfile.avatar_url = result.avatar_url;
      const image = el("img"); image.src = result.avatar_url; image.alt = ""; profileAvatar.replaceChildren(image);
      setStatus("Profilna fotografija je ažurirana.");
      await loadConversations();
    } catch (error) {
      if (myProfile) myProfile.avatar_url = previousUrl;
      if (previousUrl) {
        const image = el("img"); image.src = previousUrl; image.alt = ""; profileAvatar.replaceChildren(image);
      } else profileAvatar.textContent = avatarInitial(myProfile?.label);
      setStatus(error.message || "Fotografiju nije moguće sačuvati.", true);
    } finally {
      bitmap?.close?.();
      URL.revokeObjectURL(previewUrl);
    }
  });

  async function openConversation(id, label, avatarUrl = "") {
    if (currentConversation && currentConversation !== id) saveDmDraft();
    currentConversation = id;
    dmHeading.textContent = label;
    dmAvatar.replaceChildren();
    if (avatarUrl) {
      const image = el("img");
      image.src = avatarUrl;
      image.alt = "";
      image.loading = "lazy";
      dmAvatar.append(image);
    } else {
      dmAvatar.textContent = avatarInitial(label);
    }
    dmEmpty.hidden = true;
    dmWindow.hidden = false;
    dmPanel.classList.add("has-open-conversation");
    dmList.querySelectorAll(".race-chat-dm-open").forEach(button => {
      button.classList.toggle("is-active", button.dataset.conversationId === id);
    });
    dmMessageSignature = "";
    dmFirstRender = true;
    try { dmInput.value = localStorage.getItem(dmDraftKey(id)) || ""; } catch { dmInput.value = ""; }
    dmInput.style.height = "auto";
    dmInput.style.height = Math.min(120, dmInput.scrollHeight) + "px";
    updateTabs("direct", false);
    try {
      await loadDmMessages(true);
      await loadConversations();
      setStatus("Privatni razgovor je otvoren.");
    } catch (error) {
      setStatus(error.message || "Poruke nisu dostupne.", true);
    }
  }

  dmIdentity.setAttribute("role", "button");
  dmIdentity.tabIndex = 0;
  dmIdentity.setAttribute("aria-label", "Otvori profil učesnika");
  const openCurrentProfile = () => {
    const profile = conversations.find(item => item.id === currentConversation);
    if (profile) showProfile(profile, false, dmIdentity);
  };
  dmIdentity.addEventListener("click", openCurrentProfile);
  dmIdentity.addEventListener("keydown", event => {
    if (event.key === "Enter" || event.key === " ") { event.preventDefault(); openCurrentProfile(); }
  });
  dmBack.addEventListener("click", showConversationList);

  searchForm.addEventListener("submit", async event => {
    event.preventDefault();
    const query = searchInput.value.trim();
    if (query.length < 2) {
      searchResults.hidden = false;
      searchResults.replaceChildren(el("p", "", "Unesi najmanje dva znaka za pretragu."));
      return;
    }
    const fromDate = searchFrom.value ? new Date(searchFrom.value + "T00:00:00").getTime() : -Infinity;
    const toDate = searchTo.value ? new Date(searchTo.value + "T23:59:59.999").getTime() : Infinity;
    if (fromDate > toDate) {
      searchResults.hidden = false;
      searchResults.replaceChildren(el("p", "race-chat-search-empty", "Datum početka mora biti prije datuma završetka."));
      return;
    }
    searchButton.disabled = true;
    searchForm.setAttribute("aria-busy", "true");
    searchResults.setAttribute("aria-busy", "true");
    searchResults.hidden = false;
    searchResults.replaceChildren(el("p", "race-chat-search-loading", "Pretražujemo poruke…"));
    try {
      const result = await invoke({ action: "search", session_token: sessionToken, query });
      if (isAborted()) return;
      latestSearchResults = Array.isArray(result.results) ? result.results : [];
      const senderNames = [...new Set(latestSearchResults.map(item => item.sender_label).filter(Boolean))].sort((a,b) => a.localeCompare(b, "bs"));
      searchSender.replaceChildren();
      const allOption = el("option", "", "Svi pošiljaoci"); allOption.value = ""; searchSender.append(allOption);
      senderNames.forEach(name => { const option = el("option", "", name); option.value = name; searchSender.append(option); });
      renderFilteredSearchResults();
    } catch (error) {
      searchResults.replaceChildren(el("p", "race-chat-search-empty", error.message || "Pretraga nije uspjela."));
    } finally {
      searchButton.disabled = false;
      searchForm.setAttribute("aria-busy", "false");
      searchResults.setAttribute("aria-busy", "false");
    }
  });

  dmStartForm.addEventListener("submit", async event => {
    event.preventDefault();
    const targetCode = participantCode.value.trim();
    if (!targetCode) return;
    dmStartButton.disabled = true;
    dmStartForm.setAttribute("aria-busy", "true");
    setStatus("Otvaramo privatni razgovor…");
    try {
      const result = await invoke({
        action: "dm_start",
        session_token: sessionToken,
        participant_code: targetCode
      });
      if (isAborted()) return;
      participantCode.value = "";
      await loadConversations();
      await openConversation(result.conversation_id, result.participant.label);
    } catch (error) {
      setStatus(error.message || "Razgovor nije moguće otvoriti.", true);
    } finally {
      dmStartButton.disabled = false;
      dmStartForm.setAttribute("aria-busy", "false");
    }
  });

  dmCompose.addEventListener("submit", async event => {
    event.preventDefault();
    const message = dmInput.value.trim();
    if (!currentConversation || !message || dmSend.disabled) return;
    const targetConversation = currentConversation;
    dmSend.disabled = true;
    dmCompose.setAttribute("aria-busy", "true");
    dmInput.disabled = true;
    try {
      await invoke({
        action: "dm_send",
        session_token: sessionToken,
        conversation_id: targetConversation,
        message
      });
      if (isAborted() || targetConversation !== currentConversation) return;
      dmInput.value = "";
      try { localStorage.removeItem(dmDraftKey(targetConversation)); } catch {}
      dmInput.style.height = "auto";
      await Promise.all([loadDmMessages(true), loadConversations()]);
      setStatus("Poruka je poslana.");
    } catch (error) {
      setStatus(error.message || "Poruku nije moguće poslati.", true);
    } finally {
      dmSend.disabled = false;
      dmCompose.setAttribute("aria-busy", "false");
      dmInput.disabled = false;
      if (!isAborted() && targetConversation === currentConversation) dmInput.focus({ preventScroll: true });
    }
  });
  dmInput.addEventListener("input", () => {
    saveDmDraft();
    dmInput.style.height = "auto";
    dmInput.style.height = Math.min(120, dmInput.scrollHeight) + "px";
  });
  dmInput.addEventListener("keydown", event => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      dmCompose.requestSubmit();
    }
  });

  voiceButton.addEventListener("click", async () => {
    if (mediaRecorder?.state === "recording") {
      mediaRecorder.stop();
      voiceButton.textContent = "●";
      voiceButton.classList.remove("is-recording");
      voiceButton.setAttribute("aria-label", "Snimi glasovnu poruku");
      voiceButton.setAttribute("aria-pressed", "false");
      return;
    }
    if (!currentConversation) {
      setStatus("Prvo odaberi privatni razgovor.", true);
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      setStatus("Ovaj preglednik ne podržava snimanje glasa.", true);
      return;
    }
    try {
      recordingStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (isAborted() || !currentConversation) {
        recordingStream.getTracks().forEach(track => track.stop());
        recordingStream = null;
        return;
      }
      const supportedMime = ["audio/webm;codecs=opus", "audio/ogg;codecs=opus", "audio/mp4"]
        .find(type => MediaRecorder.isTypeSupported(type)) || "";
      mediaRecorder = new MediaRecorder(recordingStream, supportedMime ? { mimeType: supportedMime } : undefined);
      recordingConversation = currentConversation;
      audioChunks = [];
      mediaRecorder.addEventListener("dataavailable", event => {
        if (event.data.size) audioChunks.push(event.data);
      });
      mediaRecorder.addEventListener("stop", async () => {
        recordingStream?.getTracks().forEach(track => track.stop());
        recordingStream = null;
        voiceButton.textContent = "●";
        voiceButton.classList.remove("is-recording");
        voiceButton.setAttribute("aria-label", "Snimi glasovnu poruku");
        voiceButton.setAttribute("aria-pressed", "false");
        if (isAborted()) return;
        const blob = new Blob(audioChunks, { type: mediaRecorder?.mimeType || "audio/webm" });
        if (!blob.size || blob.size > 5 * 1024 * 1024) {
          setStatus("Snimak mora biti manji od 5 MB.", true);
          return;
        }
        setStatus("Učitavamo glasovnu poruku…");
        try {
          const dataUrl = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = reject;
            reader.readAsDataURL(blob);
          });
          const uploaded = await invoke({
            action: "voice_upload",
            session_token: sessionToken,
            mime_type: blob.type,
            audio_base64: String(dataUrl).split(",")[1]
          });
          await invoke({
            action: "dm_send",
            session_token: sessionToken,
            conversation_id: recordingConversation,
            message: "",
            voice_path: uploaded.voice_path
          });
          if (recordingConversation === currentConversation) await loadDmMessages(true);
          await loadConversations();
          setStatus("Glasovna poruka je poslana.");
        } catch (error) {
          setStatus(error.message || "Glasovnu poruku nije moguće poslati.", true);
        }
      }, { once: true });
      mediaRecorder.start();
      voiceButton.textContent = "■";
      voiceButton.classList.add("is-recording");
      voiceButton.setAttribute("aria-label", "Zaustavi snimanje");
      voiceButton.setAttribute("aria-pressed", "true");
      setStatus("Snimanje je aktivno. Pritisni dugme ponovo za slanje.");
    } catch (error) {
      recordingStream?.getTracks().forEach(track => track.stop());
      recordingStream = null;
      setStatus(error.message || "Nije moguće pristupiti mikrofonu.", true);
    }
  });

  function refreshPrivate() {
    if (isAborted() || currentTab !== "direct" || document.hidden || panel.hidden || privateBusy) return;
    privateBusy = true;
    Promise.all([
      loadConversations(),
      loadNotifications(),
      currentConversation ? loadDmMessages(false) : Promise.resolve()
    ]).catch(error => setStatus(error.message || "Privatni razgovori se ne mogu osvježiti.", true))
      .finally(() => { privateBusy = false; });
  }

  heartbeat();
  heartbeatTimer = window.setInterval(heartbeat, 30000);
  loadConversations().catch(() => {});
  loadNotifications().catch(() => {});
  privatePoller = window.setInterval(refreshPrivate, 8000);
  notificationPoller = window.setInterval(() => {
    if (!document.hidden && currentTab === "direct" && !panel.hidden) loadNotifications().catch(() => {});
  }, 12000);

  document.addEventListener("keydown", event => {
    if (event.key !== "Escape" || panel.hidden) return;
    if (!gallery.hidden) {
      galleryClose.click();
      event.preventDefault();
      return;
    }
    if (currentTab === "direct" && currentConversation) {
      showConversationList();
      event.preventDefault();
    }
  }, { signal: controller.signal });

  const cleanup = () => {
    saveDmDraft();
    profileDialog.hidden = true;
    dmAttachmentCache.clear();
    if (heartbeatTimer) clearInterval(heartbeatTimer);
    if (storiesPoller) clearInterval(storiesPoller);
    if (privatePoller) clearInterval(privatePoller);
    if (notificationPoller) clearInterval(notificationPoller);
    if (mediaRecorder?.state === "recording") mediaRecorder.stop();
    recordingStream?.getTracks().forEach(track => track.stop());
    recordingStream = null;
    themeToggle?.remove();
    chat.replaceChildren(...originalChatNodes);
    if (originalPinnedNode && originalPinnedNode.parentElement !== panel) {
      const auth = panel.querySelector(".race-messenger-auth");
      panel.insertBefore(originalPinnedNode, auth || chat);
    }
  };
  controller.signal.addEventListener("abort", cleanup, { once: true });
  window.addEventListener("race-chat-session-ended", () => {
    controller.abort();
    activeController = null;
  }, { once: true });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && currentTab === "direct") refreshPrivate();
    if (!document.hidden) heartbeat();
  }, { signal: controller.signal });
}

window.addEventListener("race-chat-session-ready", event => {
  if (event.detail?.invoke && event.detail?.sessionToken) mount(event.detail);
});
window.addEventListener("race-chat-session-ended", () => {
  activeController?.abort();
  activeController = null;
});
