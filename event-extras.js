import { raceSupabase } from "./supabase-client.js";

const leaderboardSortButtons = [...document.querySelectorAll("[data-leaderboard-sort]")];
let leaderboardSortBy = "km";
const leaderboardBody = document.querySelector("[data-leaderboard-body]");
const leaderboardStatus = document.querySelector("[data-leaderboard-status]");
const leaderboardDescription = document.querySelector("[data-leaderboard-description]");
const leaderboardState = document.querySelector("[data-leaderboard-state]");
const leaderboardFootnote = document.querySelector("[data-leaderboard-footnote]");
const clubRankingHost = document.querySelector("[data-public-club-ranking-list]");
const clubRankingTitle = document.querySelector("[data-club-ranking-title]");
let leaderboardRows = [];
let leaderboardOffset = 0;
let leaderboardHasMore = true;
let leaderboardLoadingMore = false;
let leaderboardRequestId = 0;
const LEADERBOARD_PAGE_SIZE = 10;
let leaderboardExpandButton = null;
const LEADERBOARD_MOVEMENT_STORAGE_KEY = "vntr-2026-27-public-leaderboard-ranks-v1";
let leaderboardMovementByKey = new Map();

function recordLeaderboardMovement(rows, { merge = false } = {}) {
  if (!merge) leaderboardMovementByKey = new Map();
  if (!Array.isArray(rows) || !rows.length) return;

  let saved = {};
  try {
    const parsed = JSON.parse(window.localStorage.getItem(LEADERBOARD_MOVEMENT_STORAGE_KEY) || "{}");
    saved = parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    saved = {};
  }

  const movementSnapshotKey = leaderboardSortBy + ":" + leaderboardPeriod;
  const previousModeSnapshot = saved[movementSnapshotKey];
  const modeSnapshot = previousModeSnapshot && typeof previousModeSnapshot === "object" && !Array.isArray(previousModeSnapshot)
    ? { ...previousModeSnapshot }
    : {};

  rows.forEach((entry) => {
    const key = String(entry.colour_key || "").trim();
    const currentRank = Number(entry.rank_no);
    if (!key || !Number.isInteger(currentRank) || currentRank < 1) return;

    const previousRank = Number(modeSnapshot[key]);
    if (Number.isInteger(previousRank) && previousRank > 0) {
      const difference = previousRank - currentRank;
      if (difference > 0) {
        leaderboardMovementByKey.set(key, { direction: "up", places: difference });
      } else if (difference < 0) {
        leaderboardMovementByKey.set(key, { direction: "down", places: Math.abs(difference) });
      } else {
        leaderboardMovementByKey.delete(key);
      }
    } else {
      leaderboardMovementByKey.delete(key);
    }

    modeSnapshot[key] = currentRank;
  });

  saved[movementSnapshotKey] = modeSnapshot;
  try {
    window.localStorage.setItem(LEADERBOARD_MOVEMENT_STORAGE_KEY, JSON.stringify(saved));
  } catch {
    // The ranking remains usable when browser storage is disabled or unavailable.
  }
}

function getLeaderboardMovementLabel(movement) {
  const language = document.documentElement.lang || "bs";
  const places = Number(movement?.places) || 0;
  if (language === "en") {
    return movement.direction === "up"
      ? `Moved up ${places} ${places === 1 ? "place" : "places"} since the previous visit.`
      : `Moved down ${places} ${places === 1 ? "place" : "places"} since the previous visit.`;
  }
  if (language === "de") {
    return movement.direction === "up"
      ? `Seit dem letzten Besuch um ${places} ${places === 1 ? "Platz" : "Plätze"} gestiegen.`
      : `Seit dem letzten Besuch um ${places} ${places === 1 ? "Platz" : "Plätze"} gefallen.`;
  }
  return movement.direction === "up"
    ? `Napredovao za ${places} mjesta od prethodnog pregleda.`
    : `Nazadovao za ${places} mjesta od prethodnog pregleda.`;
}

const copy = {
  bs: {
    totals: "Podaci uživo iz odobrenih prijava i potvrđenih aktivnosti.",
    unavailable: "Zbirna statistika trenutno nije dostupna.",
    loading: "Učitavanje javnog poretka…",
    empty: "Još nema registrovanih učesnika.",
    error: "Javni poredak trenutno nije dostupan. Pokušaj ponovo kasnije.",
    description: "Prati svoj plasman i takmiči se s učesnicima iz cijelog svijeta. Rang-lista prikazuje odobrene učesnike i njihove potvrđene rezultate. Svaki odobreni kilometar i aktivnost ulaze u poredak nakon provjere organizatora. Poredak se ažurira kako novi rezultati budu odobravani. Strelica uz broj mjesta prikazuje promjenu od prethodnog pregleda na ovom uređaju; prvi pregled postavlja početno stanje.",
    provisional: "Privremeni poredak",
    final: "Konačni poredak",
    footnote: "Ime i naziv kluba prikazuju se prema postojećoj saglasnosti za javni prikaz imena; bez saglasnosti koristi se oznaka učesnika, bez naziva kluba. Svi odobreni učesnici ulaze u poredak s 0 km i 0 aktivnosti.",
    rank: "#", code: "Učesnik", country: "Odobrene aktivnosti", age: "Odobreni km", years: "Godine", pace: "Pace (min/km)", paceHelp: "Prosječni tempo trčanja i hodanja iz svih odobrenih aktivnosti s validnim trajanjem.", paceNote: "Tempo se računa kao zbir trajanja podijeljen sa zbirom kilometara. Aktivnosti izvan raspona 2:00–30:00 min/km ne ulaze u obračun.", km: "Kilometri", sortBy: "Rangiraj prema", sortKm: "Kilometrima", sortActivities: "Broju aktivnosti", clubsTitle: "Najbrojniji klubovi · TOP 5", clubMembers: "učesnika", clubKm: "odobreni kilometri", clubsEmpty: "Klubovi će se prikazati nakon odobrenja prijava.", showMore: "Prikaži još", newParticipant: "NOVO", downloadBib: "Preuzmi startni broj", bibLoading: "Priprema startnog broja…", bibError: "Startni broj trenutno nije moguće pripremiti."
  },
  en: {
    totals: "Live totals from approved registrations and verified activities.",
    unavailable: "Community statistics are currently unavailable.",
    loading: "Loading public leaderboard…",
    empty: "No participants have registered yet.",
    error: "The public leaderboard is temporarily unavailable. Please try again later.",
    description: "Track your position and compete with participants from around the world. The leaderboard shows approved participants and their verified results. Each kilometre and activity is added after review by the organizer. The ranking is updated as new results are approved. The arrow beside a rank shows movement since the previous visit on this device; the first visit sets the baseline.",
    provisional: "Provisional ranking",
    final: "Final ranking",
    footnote: "Names and club names are shown according to the existing public-name consent; otherwise, a participant label is used without a club name. Every approved participant enters the ranking with 0 km and 0 activities.",
    rank: "#", code: "Participant", country: "Approved activities", age: "Approved km", years: "Age", pace: "Pace (min/km)", paceHelp: "Average running and walking pace from approved activities with a valid duration.", paceNote: "Pace is total duration divided by total distance. Activities outside 2:00–30:00 min/km are excluded.", km: "Kilometres", sortBy: "Rank by", sortKm: "Kilometres", sortActivities: "Activities", clubsTitle: "Largest clubs · TOP 5", clubMembers: "participants", clubKm: "approved kilometres", clubsEmpty: "Clubs will appear after registrations are approved.", showMore: "Show", newParticipant: "NEW", downloadBib: "Download race bib", bibLoading: "Preparing race bib…", bibError: "The race bib could not be created."
  },
  de: {
    totals: "Live-Summen aus bestätigten Anmeldungen und Aktivitäten.",
    unavailable: "Die Gemeinschaftsstatistik ist derzeit nicht verfügbar.",
    loading: "Öffentliche Rangliste wird geladen…",
    empty: "Noch keine Teilnehmenden registriert.",
    error: "Die öffentliche Rangliste ist vorübergehend nicht verfügbar. Bitte später erneut versuchen.",
    description: "Verfolge deine Platzierung und tritt gegen Teilnehmende aus aller Welt an. Die Rangliste zeigt bestätigte Teilnehmende und ihre geprüften Ergebnisse. Jeder Kilometer und jede Aktivität wird nach der Prüfung durch die Organisation berücksichtigt. Die Rangliste wird aktualisiert, sobald neue Ergebnisse bestätigt sind. Der Pfeil neben dem Rang zeigt die Veränderung seit dem letzten Besuch auf diesem Gerät; beim ersten Besuch wird der Ausgangsstand gespeichert.",
    provisional: "Vorläufige Rangliste",
    final: "Endgültige Rangliste",
    footnote: "Namen und Vereinsnamen werden gemäß der bestehenden Zustimmung zur öffentlichen Namensanzeige dargestellt; andernfalls wird eine Teilnehmenden-Kennung ohne Vereinsnamen verwendet. Alle bestätigten Teilnehmenden erscheinen mit 0 km und 0 Aktivitäten.",
    rank: "#", code: "Teilnehmende", country: "Bestätigte Aktivitäten", age: "Bestätigte km", years: "Alter", pace: "Pace (min/km)", paceHelp: "Durchschnittliches Lauf- und Gehtempo aus bestätigten Aktivitäten mit gültiger Dauer.", paceNote: "Tempo ist Gesamtdauer geteilt durch Gesamtdistanz. Aktivitäten außerhalb 2:00–30:00 min/km werden ausgeschlossen.", km: "Kilometer", sortBy: "Rangfolge nach", sortKm: "Kilometern", sortActivities: "Aktivitäten", clubsTitle: "Größte Vereine · TOP 5", clubMembers: "Teilnehmende", clubKm: "bestätigte Kilometer", clubsEmpty: "Vereine erscheinen nach der Bestätigung der Anmeldungen.", showMore: "Mehr anzeigen", newParticipant: "NEU", downloadBib: "Startnummer herunterladen", bibLoading: "Startnummer wird erstellt…", bibError: "Die Startnummer konnte nicht erstellt werden."
  }
};

function localeCopy() {
  return copy[document.documentElement.lang] || copy.bs;
}

function ensureLeaderboardExpandButton() {
  if (!leaderboardBody || leaderboardExpandButton) return;
  const tableWrap = leaderboardBody.closest(".leaderboard-table-wrap");
  if (!tableWrap) return;
  leaderboardExpandButton = document.createElement("button");
  leaderboardExpandButton.type = "button";
  leaderboardExpandButton.className = "leaderboard-expand-more";
  leaderboardExpandButton.addEventListener("click", loadMoreLeaderboard);
  tableWrap.insertAdjacentElement("afterend", leaderboardExpandButton);
}

function updateLeaderboardVisibility() {
  if (!leaderboardBody) return;
  ensureLeaderboardExpandButton();
  // Filter visibility is owned by applyLeaderboardFilters(). Never unhide rows here:
  // this function also runs after filtered loads and was undoing filters on mobile.
  if (!leaderboardExpandButton) return;
  const labels = localeCopy();
  const remaining = leaderboardHasMore;
  leaderboardExpandButton.hidden = !remaining;
  leaderboardExpandButton.disabled = leaderboardLoadingMore;
  leaderboardExpandButton.textContent = leaderboardLoadingMore
    ? (document.documentElement.lang === "en" ? "Loading…" : document.documentElement.lang === "de" ? "Wird geladen…" : "Učitavanje…")
    : (document.documentElement.lang === "en" ? "Load 10 more" : document.documentElement.lang === "de" ? "Weitere 10 laden" : "Učitaj još 10");
  leaderboardExpandButton.setAttribute("aria-label", leaderboardExpandButton.textContent);
  leaderboardExpandButton.setAttribute("aria-busy", String(leaderboardLoadingMore));
}

async function loadMoreLeaderboard() {
  if (leaderboardLoadingMore || !leaderboardHasMore) return;
  loadFinalResults({ append: true });
}


const BIB_TEMPLATE_URL = new URL("./assets/file_00000000edc481f58d09a4f4dd19bb61.png", import.meta.url).href;
const BIB_PATCH_URL = new URL("./assets/participant-bib-patch-clean.svg?v=20261210-05", import.meta.url).href;
let bibImagesPromise;

function loadBibImage(url) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Race bib artwork could not be loaded."));
    image.src = url;
  });
}

function getBibImages() {
  if (!bibImagesPromise) {
    bibImagesPromise = Promise.all([
      loadBibImage(BIB_TEMPLATE_URL),
      loadBibImage(BIB_PATCH_URL)
    ]).catch((error) => {
      bibImagesPromise = null;
      throw error;
    });
  }
  return bibImagesPromise;
}

function fitCanvasText(context, text, family, initialSize, maxWidth, minSize, weight = 900) {
  let size = initialSize;
  while (size > minSize) {
    context.font = `italic ${weight} ${size}px ${family}`;
    if (context.measureText(text).width <= maxWidth) break;
    size -= 2;
  }
  return size;
}

async function downloadParticipantBib(bibValue, displayName, button) {
  const labels = localeCopy();
  if (button.disabled) return;
  button.disabled = true;
  button.classList.remove("has-error");
  button.classList.add("is-loading");
  button.title = labels.bibLoading;
  try {
    const [template, cleanPatch] = await getBibImages();
    const canvas = document.createElement("canvas");
    canvas.width = 1536;
    canvas.height = 1024;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas is not available.");

    context.drawImage(template, 0, 0, canvas.width, canvas.height);
    context.drawImage(cleanPatch, 330, 480, 860, 420);

    const bib = String(Number(bibValue)).padStart(3, "0");
    context.fillStyle = "#0b2140";
    context.textAlign = "center";
    context.textBaseline = "middle";
    fitCanvasText(context, bib, '"Arial Black", Arial, sans-serif', 285, 590, 190);
    context.fillText(bib, 760, 625);

    const safeName = String(displayName || "Učesnik").trim().slice(0, 120);
    context.fillStyle = "#0b2140";
    context.textAlign = "center";
    context.textBaseline = "middle";
    fitCanvasText(context, safeName, 'Georgia, "Times New Roman", serif', 86, 800, 38);
    context.fillText(safeName, 760, 845);

    const blob = await new Promise((resolve, reject) => {
      canvas.toBlob((result) => result ? resolve(result) : reject(new Error("PNG export failed.")), "image/png");
    });
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = `Startni-broj-${bib}.png`;
    link.hidden = true;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
  } catch (error) {
    console.warn("Race bib download failed.", error);
    button.title = labels.bibError;
    button.setAttribute("aria-label", labels.bibError);
    button.classList.add("has-error");
    window.setTimeout(() => {
      button.classList.remove("has-error");
      if (!button.disabled) {
        button.title = labels.downloadBib + " " + String(Number(bibValue)).padStart(3, "0");
        button.setAttribute("aria-label", button.title);
      }
    }, 4000);
  } finally {
    button.disabled = false;
    button.classList.remove("is-loading");
    if (!button.classList.contains("has-error")) {
      button.title = labels.downloadBib + " " + String(Number(bibValue)).padStart(3, "0");
      button.setAttribute("aria-label", button.title);
    }
  }
}


const DIPLOMA_TEMPLATE_URL = new URL("./assets/diploma.png?v=20261215-03", import.meta.url).href;
let diplomaTemplatePromise;
function getDiplomaTemplate() {
  if (!diplomaTemplatePromise) {
    diplomaTemplatePromise = new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("Predložak diplome nije dostupan."));
      image.src = DIPLOMA_TEMPLATE_URL;
    }).catch(error => { diplomaTemplatePromise = null; throw error; });
  }
  return diplomaTemplatePromise;
}
function createDiplomaButton(entry) {
  const hasBib = Number.isInteger(Number(entry.bib_number)) && Number(entry.bib_number) > 0;
  const eligible = Number(entry.total_km) >= 4;
  const button = document.createElement("button");
  button.type = "button";
  button.className = "leaderboard-diploma-icon " + (eligible ? "is-available" : "is-locked");
  button.disabled = !hasBib || !eligible;
  button.title = eligible ? "Preuzmi diplomu · cilj od 4 km ostvaren" : "Diploma dostupna nakon 4 odobrena km";
  button.setAttribute("aria-label", button.title);
  button.innerHTML = '<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false"><path d="M8 3.5h12l5 5V21H8z" fill="#fff9e9" stroke="#9b7029" stroke-width="1.7" stroke-linejoin="round"/><path d="M20 3.8v5h5M11.5 13h9M11.5 16.5h7" fill="none" stroke="#9b7029" stroke-width="1.5" stroke-linecap="round"/><circle cx="21.5" cy="23" r="5.1" fill="#e7c477" stroke="#9b7029" stroke-width="1.4"/><path d="m19 27-1 3.3 3.5-1.4 3.5 1.4-1-3.3" fill="#d9ad58" stroke="#9b7029" stroke-width="1" stroke-linejoin="round"/><path d="m21.5 20.2.8 1.7 1.8.3-1.3 1.3.3 1.8-1.6-.9-1.6.9.3-1.8-1.3-1.3 1.8-.3z" fill="#fff8e5"/></svg>';
  if (eligible && hasBib) button.addEventListener("click", () => downloadParticipantDiploma(entry.display_name || "Učesnik", button, entry.bib_number));
  return button;
}
async function downloadParticipantDiploma(displayName, button, bibNumber) {
  if (button.disabled) return;
  button.disabled = true;
  button.classList.add("is-loading");
  try {
    const template = await getDiplomaTemplate();
    const canvas = document.createElement("canvas");
    canvas.width = 1536; canvas.height = 1024;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("PNG izvoz nije dostupan.");
    context.drawImage(template, 0, 0, canvas.width, canvas.height);

    // Keep the participant-specific name on every downloaded public diploma.
    // The leaderboard only supplies the consent-safe public display name.
    const name = String(displayName || "Učesnik")
      .normalize("NFKC")
      .trim()
      .replace(/\s+/g, " ")
      .slice(0, 120);
    const words = name.split(/\s+/);
    let lines = [name], fontSize = 62;
    const maxWidth = 820;
    const setFont = () => { context.font = '700 ' + fontSize + 'px Georgia, "Times New Roman", serif'; };
    context.textAlign = "center"; context.textBaseline = "middle"; setFont();
    if (context.measureText(name).width > maxWidth && words.length > 1) {
      lines = []; let line = "";
      for (const word of words) {
        const candidate = line ? line + " " + word : word;
        if (line && context.measureText(candidate).width > maxWidth) { lines.push(line); line = word; }
        else line = candidate;
      }
      if (line) lines.push(line);
    }
    while (fontSize > 24) {
      setFont();
      if (Math.max(...lines.map(line => context.measureText(line).width)) <= maxWidth) break;
      fontSize--;
    }
    if (lines.length > 2) lines = [lines.slice(0, -1).join(" "), lines[lines.length - 1]];
    if (lines.length > 1) fontSize = Math.min(fontSize, 36);
    setFont();
    // Softly erase the pre-printed name without a hard white rectangle.
    const nameFade = context.createRadialGradient(768, 704, 80, 768, 704, 390);
    nameFade.addColorStop(0, "rgba(249,251,255,1)");
    nameFade.addColorStop(0.72, "rgba(249,251,255,.98)");
    nameFade.addColorStop(1, "rgba(249,251,255,0)");
    context.fillStyle = nameFade;
    context.fillRect(350, 660, 836, 90);
    context.fillStyle = "#102b55";
    context.shadowColor = "rgba(255,255,255,.7)";
    context.shadowBlur = 2;
    const lineHeight = lines.length > 1 ? Math.min(42, fontSize * 1.1) : Math.min(68, fontSize * 1.12);
    const firstY = 704 - ((lines.length - 1) * lineHeight) / 2;
    lines.forEach((line, index) => context.fillText(line, 768, firstY + index * lineHeight, maxWidth));
    context.shadowBlur = 0;
    const blob = await new Promise((resolve, reject) => canvas.toBlob(result => result ? resolve(result) : reject(new Error("Diplomu nije moguće izvesti.")), "image/png"));
    const url = URL.createObjectURL(blob), link = document.createElement("a");
    link.href = url;
    link.download = "diploma-" + name.toLowerCase().split(" ").join("-") + ".png";
    document.body.append(link); link.click(); link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  } catch (error) {
    console.warn("Diploma download failed.", error);
    button.title = error && error.message ? error.message : "Preuzimanje diplome nije uspjelo.";
  } finally {
    button.disabled = false; button.classList.remove("is-loading");
  }
}

function createBibDownloadButton(entry) {
  const labels = localeCopy();
  const bib = String(Number(entry.bib_number)).padStart(3, "0");
  const button = document.createElement("button");
  button.type = "button";
  button.className = "leaderboard-bib-download";
  button.title = labels.downloadBib + " " + bib;
  button.setAttribute("aria-label", button.title);
  button.dataset.bibNumber = bib;
  button.innerHTML = '<svg class="leaderboard-bib-icon" viewBox="0 0 32 32" aria-hidden="true" focusable="false"><path d="M6 4.5h20a2 2 0 0 1 2 2v4.1a4.4 4.4 0 0 0 0 8.8v4.1a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-4.1a4.4 4.4 0 0 0 0-8.8V6.5a2 2 0 0 1 2-2Z" fill="#f4d58b" stroke="#173451" stroke-width="1.8" stroke-linejoin="round"/><path d="M10.5 6.2v19.6" fill="none" stroke="#173451" stroke-width="1.25" stroke-dasharray="1.5 2" opacity=".7"/><path d="M15.1 23.3h9.7" fill="none" stroke="#173451" stroke-width="1.2" stroke-linecap="round" opacity=".55"/></svg>';
  button.addEventListener("click", () => downloadParticipantBib(entry.bib_number, entry.display_name || "Učesnik", button));
  return button;
}

function renderLeaderboardPodium() {
  const podium = document.querySelector("[data-leaderboard-podium]");
  const host = document.querySelector("[data-leaderboard-podium-list]");
  const mode = document.querySelector("[data-leaderboard-podium-mode]");
  const kicker = document.querySelector("[data-leaderboard-podium-kicker]");
  const title = document.querySelector("[data-leaderboard-podium-title]");
  if (!podium || !host) return;

  const language = document.documentElement.lang;
  const labels = {
    bs: { kicker: "NAJBOLJI REZULTATI", title: "Trenutni TOP 3", kmMode: "TOP 3 prema potvrđenim kilometrima.", activitiesMode: "TOP 3 prema broju potvrđenih aktivnosti.", place: ["1. MJESTO", "2. MJESTO", "3. MJESTO"], kmUnit: "potvrđenih km", activitiesUnit: "aktivnosti", empty: "Lideri će se prikazati čim budu dostupni odobreni rezultati." },
    en: { kicker: "TOP RESULTS", title: "Current TOP 3", kmMode: "TOP 3 by verified kilometres.", activitiesMode: "TOP 3 by verified activities.", place: ["1ST PLACE", "2ND PLACE", "3RD PLACE"], kmUnit: "verified km", activitiesUnit: "activities", empty: "The podium will appear when approved results are available." },
    de: { kicker: "DIE BESTEN ERGEBNISSE", title: "Aktuelle TOP 3", kmMode: "TOP 3 nach bestätigten Kilometern.", activitiesMode: "TOP 3 nach bestätigten Aktivitäten.", place: ["1. PLATZ", "2. PLATZ", "3. PLATZ"], kmUnit: "geprüfte km", activitiesUnit: "Aktivitäten", empty: "Das Podium erscheint, sobald bestätigte Ergebnisse vorliegen." }
  }[language] || {
    kicker: "NAJBOLJI REZULTATI", title: "Trenutni TOP 3", kmMode: "TOP 3 prema potvrđenim kilometrima.", activitiesMode: "TOP 3 prema broju potvrđenih aktivnosti.", place: ["1. MJESTO", "2. MJESTO", "3. MJESTO"], kmUnit: "potvrđenih km", activitiesUnit: "aktivnosti", empty: "Lideri će se prikazati čim budu dostupni odobreni rezultati."
  };
  if (kicker) kicker.textContent = labels.kicker;
  if (title) title.textContent = labels.title;
  if (mode) mode.textContent = leaderboardSortBy === "activities" ? labels.activitiesMode : labels.kmMode;

  const leaders = (Array.isArray(leaderboardRows) ? leaderboardRows : []).slice(0, 3);
  host.replaceChildren();
  if (!leaders.length) {
    const empty = document.createElement("p");
    empty.className = "leaderboard-podium-empty";
    empty.textContent = labels.empty;
    host.append(empty);
    return;
  }

  leaders.forEach((entry, index) => {
    const card = document.createElement("article");
    card.className = "leaderboard-podium-card leaderboard-podium-card--" + (index + 1);
    card.dataset.rank = String(index + 1);

    const medal = document.createElement("span");
    medal.className = "leaderboard-podium-medal";
    medal.setAttribute("aria-hidden", "true");
    medal.textContent = ["✦", "◆", "✧"][index];

    const place = document.createElement("span");
    place.className = "leaderboard-podium-place";
    place.textContent = labels.place[index];

    const name = document.createElement("strong");
    name.className = "leaderboard-podium-name";
    name.textContent = String(entry.display_name || "Učesnik");

    const value = document.createElement("strong");
    value.className = "leaderboard-podium-value";
    const number = leaderboardSortBy === "activities" ? Number(entry.activity_count || 0) : Number(entry.total_km || 0);
    value.textContent = new Intl.NumberFormat(language || "bs", {
      maximumFractionDigits: leaderboardSortBy === "activities" ? 0 : 2
    }).format(Number.isFinite(number) ? number : 0);

    const unit = document.createElement("span");
    unit.className = "leaderboard-podium-unit";
    unit.textContent = leaderboardSortBy === "activities" ? labels.activitiesUnit : labels.kmUnit;

    const club = document.createElement("span");
    club.className = "leaderboard-podium-club";
    club.textContent = String(entry.club_name || "").trim();

    card.append(medal, place, name, value, unit);
    if (club.textContent) card.append(club);
    host.append(card);
  });
}

function formatLeaderboardPace(rawSeconds) {
  const secondsPerKm = Number(rawSeconds);
  if (!Number.isFinite(secondsPerKm) || secondsPerKm <= 0) return "—";
  const total = Math.round(secondsPerKm);
  return Math.floor(total / 60) + ":" + String(total % 60).padStart(2, "0");
}

// Missing or invalid duration must remain unavailable, never display as 0:00.
function getLeaderboardPace(entry) {
  const value = entry?.average_pace_seconds_per_km;
  if (value === null || value === undefined || value === "") return "—";
  return formatLeaderboardPace(value);
}

let leaderboardFilterHost = null;
let leaderboardSearchValue = "";
let leaderboardClubFilter = "";
let leaderboardStatusFilter = "all";
let leaderboardPeriod = "all";
let leaderboardFilterReloadTimer = 0;

function hasActiveLocalLeaderboardFilters() {
  const minKm = Number(leaderboardFilterHost?.querySelector(".leaderboard-filter-km select")?.value || 0);
  const minActivities = Number(leaderboardFilterHost?.querySelector(".leaderboard-filter-activities select")?.value || 0);
  return Boolean(leaderboardSearchValue || leaderboardClubFilter || leaderboardStatusFilter !== "all" || minKm > 0 || minActivities > 0);
}

function scheduleLeaderboardFilterReload() {
  window.clearTimeout(leaderboardFilterReloadTimer);
  leaderboardFilterReloadTimer = window.setTimeout(() => {
    if (hasActiveLocalLeaderboardFilters()) loadAllLeaderboardRowsForFilters();
    else loadFinalResults();
  }, 180);
}

async function loadAllLeaderboardRowsForFilters() {
  if (!leaderboardBody) return;
  const requestId = ++leaderboardRequestId;
  const labels = localeCopy();
  leaderboardLoadingMore = true;
  if (leaderboardStatus) leaderboardStatus.textContent = labels.loading;
  updateLeaderboardVisibility();
  try {
    const allRows = [];
    let total = Infinity;
    const pageSize = 50;
    const maxRows = 10000;
    for (let offset = 0; offset < total && offset < maxRows; offset += pageSize) {
      const page = await requestLeaderboardRows(offset, pageSize);
      if (requestId !== leaderboardRequestId) return;
      if (!Array.isArray(page)) throw new Error("Invalid filtered leaderboard response");
      if (page.length && Number.isFinite(Number(page[0].total_count))) total = Math.min(maxRows, Number(page[0].total_count));
      allRows.push(...page);
      if (page.length < pageSize || page.length === 0) break;
    }
    if (requestId !== leaderboardRequestId) return;
    leaderboardBody.replaceChildren();
    leaderboardRows = allRows;
    leaderboardOffset = allRows.length;
    leaderboardHasMore = false;
    recordLeaderboardMovement(allRows.slice(0, LEADERBOARD_PAGE_SIZE));
    renderLeaderboard(allRows);
    if (leaderboardStatus) leaderboardStatus.textContent = "";
  } catch (error) {
    if (requestId !== leaderboardRequestId) return;
    console.warn("Filtered public leaderboard could not load all participants.", error);
    if (leaderboardStatus) leaderboardStatus.textContent = labels.error;
  } finally {
    if (requestId === leaderboardRequestId) {
      leaderboardLoadingMore = false;
      updateLeaderboardVisibility();
    }
  }
}

function ensureLeaderboardFilters() {
  if (!leaderboardBody || leaderboardFilterHost) return;
  const tableWrap = leaderboardBody.closest(".leaderboard-table-wrap");
  if (!tableWrap) return;
  const language = document.documentElement.lang || "bs";
  const labels = {
    bs: { search: "Pretraži učesnike", club: "Svi klubovi", status: "Svi rezultati", finishers: "Finisheri · 4+ km", active: "S aktivnostima", new: "Novi učesnici", period: "Period", allTime: "Cijeli događaj", last7: "Posljednjih 7 dana", last30: "Posljednjih 30 dana", showing: "Prikazano", of: "od učitanih učesnika", empty: "Nema učesnika za odabrane filtere.", reset: "Poništi filtere" },
    en: { search: "Search participants", club: "All clubs", status: "All results", finishers: "Finishers · 4+ km", active: "With activities", new: "New participants", period: "Period", allTime: "Entire event", last7: "Last 7 days", last30: "Last 30 days", showing: "Showing", of: "loaded participants", empty: "No participants match these filters.", reset: "Reset filters" },
    de: { search: "Teilnehmende suchen", club: "Alle Vereine", status: "Alle Ergebnisse", finishers: "Finisher · 4+ km", active: "Mit Aktivitäten", new: "Neue Teilnehmende", period: "Zeitraum", allTime: "Gesamte Veranstaltung", last7: "Letzte 7 Tage", last30: "Letzte 30 Tage", showing: "Angezeigt", of: "geladene Teilnehmende", empty: "Keine Teilnehmenden für diese Filter.", reset: "Filter zurücksetzen" }
  }[language] || { search: "Pretraži učesnike", club: "Svi klubovi", status: "Svi rezultati", finishers: "Finisheri · 4+ km", active: "S aktivnostima", new: "Novi učesnici", period: "Period", allTime: "Cijeli događaj", last7: "Posljednjih 7 dana", last30: "Posljednjih 30 dana", showing: "Prikazano", of: "od učitanih učesnika", empty: "Nema učesnika za odabrane filtere.", reset: "Poništi filtere" };
  leaderboardFilterHost = document.createElement("div");
  leaderboardFilterHost.className = "leaderboard-smart-filters";
  leaderboardFilterHost.setAttribute("aria-label", language === "en" ? "Leaderboard filters" : language === "de" ? "Ranglistenfilter" : "Filter rang-liste");
  leaderboardFilterHost.innerHTML = '<div class="leaderboard-filters-heading"><div><span class="leaderboard-filters-eyebrow">RANG-LISTA</span><strong class="leaderboard-filters-title">Pronađi učesnika</strong><span class="leaderboard-filters-subtitle">Suzi rezultate prema učesniku, klubu i ostvarenim rezultatima.</span></div><span class="leaderboard-filters-mark" aria-hidden="true">⌕</span></div><div class="leaderboard-filter-grid"><label class="leaderboard-filter-search" data-filter-label="Pretraga"><input type="search" autocomplete="off" /></label><label class="leaderboard-filter-club" data-filter-label="Klub"><select></select></label><label class="leaderboard-filter-status" data-filter-label="Rezultat"><select></select></label><label class="leaderboard-filter-km" data-filter-label="Kilometri"><select aria-label="Minimalno kilometara"></select></label><label class="leaderboard-filter-activities" data-filter-label="Aktivnosti"><select aria-label="Minimalno aktivnosti"></select></label><label class="leaderboard-filter-period" data-filter-label="Period"><select aria-label="Period rang-liste"></select></label></div><div class="leaderboard-filter-footer"><p class="leaderboard-filter-count" aria-live="polite"></p><button type="button" class="leaderboard-filter-reset"></button></div>';
  const filterStyle = document.createElement("style");
  filterStyle.dataset.leaderboardFilterStyles = "true";
  filterStyle.textContent = `
    .leaderboard-smart-filters{position:relative;isolation:isolate;margin:18px 0 16px;padding:clamp(16px,2.2vw,24px);border:1px solid rgba(193,151,79,.32);border-radius:22px;background:linear-gradient(135deg,rgba(16,43,67,.98),rgba(22,58,83,.96) 58%,rgba(28,67,88,.96));box-shadow:0 16px 38px rgba(4,19,33,.18);color:#f7f3e9;overflow:hidden}
    .leaderboard-smart-filters:before{content:"";position:absolute;inset:0 0 auto;height:3px;background:linear-gradient(90deg,#d7ae62,#f0d59a 48%,#a97832);pointer-events:none}
    .leaderboard-filters-heading{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-bottom:20px}
    .leaderboard-filters-heading>div{display:grid;gap:4px;min-width:0}
    .leaderboard-filters-eyebrow{font-size:10px;font-weight:900;letter-spacing:.19em;color:#e2bd78}
    .leaderboard-filters-title{font-family:Georgia,serif;font-size:clamp(20px,2.3vw,27px);line-height:1.15;color:#fff;font-weight:700}
    .leaderboard-filters-subtitle{font-size:12px;line-height:1.5;color:rgba(245,243,235,.72)}
    .leaderboard-filters-mark{display:grid;place-items:center;flex:0 0 46px;width:46px;height:46px;border:1px solid rgba(231,197,132,.4);border-radius:15px;color:#e7c584;font-size:30px;line-height:1;background:rgba(255,255,255,.06)}
    .leaderboard-filter-grid{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:13px}
    .leaderboard-filter-grid>label{display:flex;flex-direction:column;gap:7px;min-width:0;color:#e6c98e}
    .leaderboard-filter-grid>label:before{content:attr(data-filter-label);font-size:10px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:rgba(244,225,188,.82)}
    .leaderboard-filter-search{grid-column:span 12}
    .leaderboard-filter-club,.leaderboard-filter-status{grid-column:span 6}
    .leaderboard-filter-km,.leaderboard-filter-activities,.leaderboard-filter-period{grid-column:span 4}
    .leaderboard-filter-grid input,.leaderboard-filter-grid select{display:block;box-sizing:border-box;width:100%;min-width:0;max-width:100%;height:46px;margin:0;padding:0 13px;border:1px solid rgba(226,198,147,.27);border-radius:12px;background:#f8f7f2;color:#18334b;font:600 14px/1.2 inherit;outline:none;box-shadow:0 2px 8px rgba(0,0,0,.08);color-scheme:light}
    .leaderboard-filter-grid input::placeholder{color:#667789;opacity:1}
    .leaderboard-filter-grid input:focus,.leaderboard-filter-grid select:focus{border-color:#e4c17f;box-shadow:0 0 0 3px rgba(228,193,127,.2)}
    .leaderboard-filter-footer{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:16px;padding-top:14px;border-top:1px solid rgba(235,216,181,.17)}
    .leaderboard-filter-count{margin:0;color:#f0d49d;font-size:12px;font-weight:700;line-height:1.4}
    .leaderboard-filter-reset{min-height:38px;padding:8px 14px;border:1px solid rgba(231,197,132,.45);border-radius:10px;background:rgba(255,255,255,.07);color:#f6e6c7;font:700 12px/1.2 inherit;cursor:pointer;white-space:nowrap}
    .leaderboard-filter-reset:hover{background:rgba(255,255,255,.14);border-color:#e7c584}
    .leaderboard-smart-filters [hidden]{display:none!important}
    @media(max-width:640px){.leaderboard-smart-filters{margin:14px 0;padding:16px 13px;border-radius:17px}.leaderboard-filters-heading{margin-bottom:15px}.leaderboard-filters-mark{flex-basis:40px;width:40px;height:40px;border-radius:13px}.leaderboard-filters-subtitle{max-width:29ch;font-size:11px}.leaderboard-filter-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:11px 9px}.leaderboard-filter-search,.leaderboard-filter-club,.leaderboard-filter-status,.leaderboard-filter-period{grid-column:1/-1}.leaderboard-filter-km,.leaderboard-filter-activities{grid-column:span 1}.leaderboard-filter-grid>label{gap:6px}.leaderboard-filter-grid input,.leaderboard-filter-grid select{height:44px;padding:0 10px;font-size:13px}.leaderboard-filter-footer{align-items:flex-start;flex-direction:column;gap:10px}.leaderboard-filter-reset{width:100%;min-height:42px}.leaderboard-filter-count{font-size:11px}}
    @media(prefers-reduced-motion:no-preference){.leaderboard-filter-grid input,.leaderboard-filter-grid select,.leaderboard-filter-reset{transition:border-color .16s ease,box-shadow .16s ease,background .16s ease}}
  `;
  if (!document.querySelector("style[data-leaderboard-filter-styles]")) document.head.append(filterStyle);
  const search = leaderboardFilterHost.querySelector('input[type="search"]');
  const club = leaderboardFilterHost.querySelector(".leaderboard-filter-club select");
  const status = leaderboardFilterHost.querySelector(".leaderboard-filter-status select");
  const kmMinimum = leaderboardFilterHost.querySelector(".leaderboard-filter-km select");
  const activityMinimum = leaderboardFilterHost.querySelector(".leaderboard-filter-activities select");
  const period = leaderboardFilterHost.querySelector(".leaderboard-filter-period select");
  const reset = leaderboardFilterHost.querySelector(".leaderboard-filter-reset");
  const heading = leaderboardFilterHost.querySelector(".leaderboard-filters-title");
  const subtitle = leaderboardFilterHost.querySelector(".leaderboard-filters-subtitle");
  if (heading) heading.textContent = language === "en" ? "Find a participant" : language === "de" ? "Teilnehmende finden" : "Pronađi učesnika";
  if (subtitle) subtitle.textContent = language === "en" ? "Narrow results by participant, club and verified performance." : language === "de" ? "Ergebnisse nach Person, Verein und bestätigten Leistungen filtern." : "Suzi rezultate prema učesniku, klubu i ostvarenim rezultatima.";
  const filterLabels = { search: language === "en" ? "Search" : language === "de" ? "Suche" : "Pretraga", club: language === "en" ? "Club" : language === "de" ? "Verein" : "Klub", status: language === "en" ? "Result" : language === "de" ? "Ergebnis" : "Rezultat", km: language === "en" ? "Distance" : language === "de" ? "Distanz" : "Kilometri", activities: language === "en" ? "Activities" : language === "de" ? "Aktivitäten" : "Aktivnosti", period: language === "en" ? "Period" : language === "de" ? "Zeitraum" : "Period" };
  Object.entries({ ".leaderboard-filter-search": filterLabels.search, ".leaderboard-filter-club": filterLabels.club, ".leaderboard-filter-status": filterLabels.status, ".leaderboard-filter-km": filterLabels.km, ".leaderboard-filter-activities": filterLabels.activities, ".leaderboard-filter-period": filterLabels.period }).forEach(([selector,label]) => leaderboardFilterHost.querySelector(selector)?.setAttribute("data-filter-label", label));
  search.placeholder = labels.search;
  search.setAttribute("aria-label", labels.search);
  club.setAttribute("aria-label", labels.club);
  status.setAttribute("aria-label", labels.status);
  period.setAttribute("aria-label", labels.period);
  [[ "all", labels.allTime ], [ "7d", labels.last7 ], [ "30d", labels.last30 ]].forEach(([value, label]) => period.add(new Option(label, value)));
  const clubDefault = new Option(labels.club, "");
  club.add(clubDefault);
  const statusOptions = [[ "all", labels.status ], [ "finishers", labels.finishers ], [ "active", labels.active ], [ "new", labels.new ]];
  statusOptions.forEach(([value, label]) => status.add(new Option(label, value)));
  const kmLabel = language === "en" ? "Min. distance" : language === "de" ? "Min. Distanz" : "Min. kilometara";
  const activityLabel = language === "en" ? "Min. activities" : language === "de" ? "Min. Aktivitäten" : "Min. aktivnosti";
  [[0,kmLabel],[1,"1+ km"],[4,"4+ km"],[10,"10+ km"],[25,"25+ km"]].forEach(([value,label])=>kmMinimum.add(new Option(label,String(value))));
  [[0,activityLabel],[1,"1+"],[3,"3+"],[5,"5+"],[10,"10+"]].forEach(([value,label])=>activityMinimum.add(new Option(label,String(value))));
  reset.textContent = labels.reset;
  search.addEventListener("input", () => { leaderboardSearchValue = search.value.trim().toLocaleLowerCase(); scheduleLeaderboardFilterReload(); });
  club.addEventListener("change", () => { leaderboardClubFilter = club.value; scheduleLeaderboardFilterReload(); });
  status.addEventListener("change", () => { leaderboardStatusFilter = status.value; scheduleLeaderboardFilterReload(); });
  kmMinimum.addEventListener("change", scheduleLeaderboardFilterReload);
  activityMinimum.addEventListener("change", scheduleLeaderboardFilterReload);
  period.addEventListener("change", () => {
    leaderboardPeriod = period.value || "all";
    leaderboardMovementByKey = new Map();
    if (hasActiveLocalLeaderboardFilters()) loadAllLeaderboardRowsForFilters();
    else loadFinalResults();
  });
  reset.addEventListener("click", () => {
    leaderboardSearchValue = ""; leaderboardClubFilter = ""; leaderboardStatusFilter = "all";
    search.value = ""; club.value = ""; status.value = "all"; kmMinimum.value = "0"; activityMinimum.value = "0"; period.value = "all"; leaderboardPeriod = "all"; applyLeaderboardFilters(); loadFinalResults();
  });
  tableWrap.parentElement.insertBefore(leaderboardFilterHost, tableWrap);
}

function refreshLeaderboardClubOptions() {
  if (!leaderboardFilterHost) return;
  const select = leaderboardFilterHost.querySelector(".leaderboard-filter-club select");
  const previous = leaderboardClubFilter;
  const names = [...new Set(leaderboardRows.map(row => String(row.club_name || "").trim()).filter(Boolean))]
    .sort((a,b) => a.localeCompare(b, document.documentElement.lang || "bs"));
  const labels = { en: "All clubs", de: "Alle Vereine", bs: "Svi klubovi" };
  select.replaceChildren(new Option(labels[document.documentElement.lang] || labels.bs, ""));
  names.forEach(name => select.add(new Option(name, name)));
  if (names.includes(previous)) select.value = previous;
  else { leaderboardClubFilter = ""; select.value = ""; }
}

function applyLeaderboardFilters() {
  if (!leaderboardBody) return;
  ensureLeaderboardFilters();
  refreshLeaderboardClubOptions();
  const rows = [...leaderboardBody.querySelectorAll("tr.leaderboard-participant-row")];
  let visible = 0;
  rows.forEach(row => {
    const matchesSearch = !leaderboardSearchValue || row.dataset.searchText.includes(leaderboardSearchValue);
    const matchesClub = !leaderboardClubFilter || row.dataset.club === leaderboardClubFilter;
    const matchesStatus = leaderboardStatusFilter === "all"
      || (leaderboardStatusFilter === "finishers" && row.dataset.finisher === "true")
      || (leaderboardStatusFilter === "active" && Number(row.dataset.activities) > 0)
      || (leaderboardStatusFilter === "new" && row.dataset.new === "true");
    const minKm = Number(leaderboardFilterHost?.querySelector(".leaderboard-filter-km select")?.value || 0);
    const minActivities = Number(leaderboardFilterHost?.querySelector(".leaderboard-filter-activities select")?.value || 0);
    const show = matchesSearch && matchesClub && matchesStatus && Number(row.dataset.km || 0) >= minKm && Number(row.dataset.activities || 0) >= minActivities;
    row.hidden = !show;
    if (show) row.style.removeProperty("display");
    else row.style.setProperty("display", "none", "important");
    if (show) visible += 1;
  });
  const labels = { bs: { showing: "Prikazano", of: "od učitanih učesnika", empty: "Nema učesnika za odabrane filtere." }, en: { showing: "Showing", of: "loaded participants", empty: "No participants match these filters." }, de: { showing: "Angezeigt", of: "geladene Teilnehmende", empty: "Keine Teilnehmenden für diese Filter." } }[document.documentElement.lang] || { showing: "Prikazano", of: "od učitanih učesnika", empty: "Nema učesnika za odabrane filtere." };
  const count = leaderboardFilterHost?.querySelector(".leaderboard-filter-count");
  if (count) count.textContent = labels.showing + " " + visible + " " + labels.of + " (" + leaderboardRows.length + ")";
  let empty = leaderboardBody.querySelector(".leaderboard-filter-empty");
  if (!visible && rows.length) {
    if (!empty) { empty = document.createElement("tr"); empty.className = "leaderboard-filter-empty"; const cell = document.createElement("td"); cell.colSpan = 7; cell.textContent = labels.empty; empty.append(cell); leaderboardBody.append(empty); }
  } else if (empty) empty.remove();
}

let leaderboardProfileDialog = null;
let leaderboardLongPressTimer = null;
let leaderboardLongPressTriggered = false;

function closeLeaderboardProfile() {
  if (!leaderboardProfileDialog) return;
  leaderboardProfileDialog.remove();
  leaderboardProfileDialog = null;
  document.removeEventListener("keydown", handleLeaderboardProfileKeydown);
}
function handleLeaderboardProfileKeydown(event) {
  if (event.key === "Escape") closeLeaderboardProfile();
}
function openLeaderboardProfile(entry) {
  closeLeaderboardProfile();
  const lang = document.documentElement.lang || "bs";
  const labels = {
    bs: { kicker: "KARTICA UČESNIKA", position: "POZICIJA", km: "ODOBRENI KILOMETRI", activities: "ODOBRENE AKTIVNOSTI", pace: "PROSJEČNI TEMPO", club: "KLUB", finisher: "FINISHER", active: "AKTIVAN UČESNIK", newcomer: "NOVI UČESNIK", publicOnly: "Prikazani su samo javni rezultati. Privatne medalje i podaci dostupni su isključivo vlasniku profila.", close: "Zatvori", recognition: "JAVNA DOSTIGNUĆA" },
    en: { kicker: "PARTICIPANT CARD", position: "RANK", km: "APPROVED KM", activities: "APPROVED ACTIVITIES", pace: "AVERAGE PACE", club: "CLUB", finisher: "FINISHER", active: "ACTIVE PARTICIPANT", newcomer: "NEW PARTICIPANT", publicOnly: "Only public results are shown. Private medals and details are visible only to the profile owner.", close: "Close", recognition: "PUBLIC HIGHLIGHTS" },
    de: { kicker: "TEILNEHMERKARTE", position: "PLATZ", km: "BESTÄTIGTE KM", activities: "BESTÄTIGTE AKTIVITÄTEN", pace: "DURCHSCHNITTSTEMPO", club: "VEREIN", finisher: "FINISHER", active: "AKTIV", newcomer: "NEU", publicOnly: "Es werden nur öffentliche Ergebnisse angezeigt. Private Medaillen sind nur für Profilinhaber sichtbar.", close: "Schließen", recognition: "ÖFFENTLICHE HIGHLIGHTS" }
  }[lang] || { kicker: "KARTICA UČESNIKA", position: "POZICIJA", km: "ODOBRENI KILOMETRI", activities: "ODOBRENE AKTIVNOSTI", pace: "PROSJEČNI TEMPO", club: "KLUB", finisher: "FINISHER", active: "AKTIVAN UČESNIK", newcomer: "NOVI UČESNIK", publicOnly: "Prikazani su samo javni rezultati. Privatne medalje i podaci dostupni su isključivo vlasniku profila.", close: "Zatvori", recognition: "JAVNA DOSTIGNUĆA" };
  const dialog = document.createElement("section");
  dialog.className = "leaderboard-profile-backdrop";
  dialog.setAttribute("role", "presentation");
  const card = document.createElement("article");
  card.className = "leaderboard-profile-card";
  card.setAttribute("role", "dialog");
  card.setAttribute("aria-modal", "true");
  card.setAttribute("aria-label", labels.kicker);
  const close = document.createElement("button");
  close.type = "button"; close.className = "leaderboard-profile-close"; close.textContent = "×"; close.setAttribute("aria-label", labels.close);
  close.addEventListener("click", closeLeaderboardProfile);
  const kicker = document.createElement("span"); kicker.className = "leaderboard-profile-kicker"; kicker.textContent = labels.kicker;
  const name = document.createElement("h3"); name.className = "leaderboard-profile-name"; name.textContent = String(entry.display_name || "Učesnik");
  const bib = document.createElement("span"); bib.className = "leaderboard-profile-bib"; bib.textContent = Number(entry.bib_number) > 0 ? "STARTNI BROJ · " + String(entry.bib_number).padStart(3,"0") : "VIRTUALNA TRKA";
  const stats = document.createElement("div"); stats.className = "leaderboard-profile-stats";
  const metric = (label,value,accent) => { const item=document.createElement("div"); item.className="leaderboard-profile-metric"+(accent?" is-accent":""); const l=document.createElement("small");l.textContent=label;const v=document.createElement("strong");v.textContent=value;item.append(l,v);return item; };
  const number = (v,d=0)=>new Intl.NumberFormat(lang,{maximumFractionDigits:d}).format(Number(v)||0);
  stats.append(metric(labels.position,"#"+String(entry.rank_no||"—"),true),metric(labels.km,number(entry.total_km,2)+" km"),metric(labels.activities,number(entry.activity_count)),metric(labels.pace,getLeaderboardPace(entry)));
  const club = String(entry.club_name||"").trim();
  if(club) stats.append(metric(labels.club,club));
  const recognition = document.createElement("div"); recognition.className="leaderboard-profile-recognition";
  const recognitionTitle=document.createElement("strong"); recognitionTitle.textContent=labels.recognition; recognition.append(recognitionTitle);
  const tags=document.createElement("div"); tags.className="leaderboard-profile-tags";
  const addTag=(text,kind)=>{const tag=document.createElement("span");tag.className="leaderboard-profile-tag "+kind;tag.textContent=text;tags.append(tag);};
  if(Number(entry.total_km)>=4)addTag(labels.finisher,"is-gold");
  if(Number(entry.activity_count)>0)addTag(labels.active,"is-blue");
  if(entry.is_new===true||entry.is_new==="true")addTag(labels.newcomer,"is-violet");
  if(!tags.childElementCount){const empty=document.createElement("small");empty.textContent="—";tags.append(empty);}
  recognition.append(tags);
  const privacy=document.createElement("p"); privacy.className="leaderboard-profile-privacy"; privacy.textContent=labels.publicOnly;
  const footer=document.createElement("span");footer.className="leaderboard-profile-footer";footer.textContent="VIRTUALNA NOVOGODIŠNJA TRKA · TUZLA";
  card.append(close,kicker,name,bib,stats,recognition,privacy,footer);dialog.append(card);
  dialog.addEventListener("click",event=>{if(event.target===dialog)closeLeaderboardProfile();});
  document.body.append(dialog);leaderboardProfileDialog=dialog;close.focus();
  document.addEventListener("keydown",handleLeaderboardProfileKeydown);
}
function renderLeaderboard(rows) {
  ensureLeaderboardFilters();
  renderLeaderboardPodium();
  if (!leaderboardBody) return;
  const pageRows = Array.isArray(rows) ? rows : [];
  const sortedRows = pageRows;
  const labels = localeCopy();
  const participantKeyFor = (entry) => String(entry.colour_key || entry.display_name || "");
  const existingRows = new Set([...leaderboardBody.querySelectorAll("tr.leaderboard-participant-row")].map((row) => row.dataset.participantKey));
  const rowsToRender = sortedRows.filter((entry) => !existingRows.has(participantKeyFor(entry)));
  if (!leaderboardBody.querySelector("tr.leaderboard-participant-row")) leaderboardBody.replaceChildren();
  if (!sortedRows.length) {
    if (!leaderboardBody.querySelector("tr.leaderboard-participant-row")) {
      const row = document.createElement("tr");
      const cell = document.createElement("td");
      cell.colSpan = 7;
      cell.textContent = labels.empty;
      row.append(cell);
      leaderboardBody.append(row);
    }
    updateLeaderboardVisibility();
    return;
  }
  const participantHueFor = (key) => {
    let colorHash = 2166136261;
    for (let charIndex = 0; charIndex < key.length; charIndex += 1) {
      colorHash ^= key.charCodeAt(charIndex);
      colorHash = Math.imul(colorHash, 16777619);
    }
    return (colorHash >>> 0) % 360;
  };

  rowsToRender.forEach((entry) => {
    const index = Number(entry.rank_no || 1) - 1;
    const row = document.createElement("tr");
    const participantKey = participantKeyFor(entry) || "Učesnik";
    const isNew = entry.is_new === true || entry.is_new === "true";
    const isFinisher = Number(entry.total_km) >= 4;
    const serverHue = Number(entry.colour_hue);
    const participantHue = Number.isInteger(serverHue) && serverHue >= 0 && serverHue < 360
      ? serverHue
      : participantHueFor(participantKey);
    row.classList.add("leaderboard-participant-row");
    row.dataset.participantKey = participantKey;
    row.dataset.club = String(entry.club_name || "").trim();
    row.dataset.activities = String(Number(entry.activity_count || 0));
    row.dataset.km = String(Number(entry.total_km || 0));
    row.dataset.finisher = String(isFinisher);
    row.dataset.new = String(isNew);
    row.dataset.searchText = [entry.display_name, entry.club_name, entry.bib_number, entry.rank_no].filter(Boolean).join(" ").toLocaleLowerCase();
    if (isNew) row.classList.add("leaderboard-participant-new");
    if (isFinisher) row.classList.add("leaderboard-participant-finisher");
    const values = [
      String(entry.rank_no ?? (index + 1)),
      entry.display_name || "Učesnik",
      new Intl.NumberFormat(document.documentElement.lang || "bs").format(Number(entry.activity_count || 0)),
      new Intl.NumberFormat(document.documentElement.lang || "bs", { maximumFractionDigits: 2 }).format(Number(entry.total_km || 0)),
      Number.isInteger(Number(entry.age)) && Number(entry.age) >= 18 && Number(entry.age) <= 120 ? String(Number(entry.age)) : "—",
      getLeaderboardPace(entry),
      String(entry.club_name || "").trim()
    ];
    values.forEach((value, cellIndex) => {
      const cell = document.createElement("td");
      const header = document.querySelectorAll(".leaderboard-table thead th")[cellIndex];
      cell.dataset.label = header ? header.textContent.trim() : "";
      let participantNameWrap = null;
      if (cellIndex === 4) {
        cell.className = "leaderboard-age";
        cell.title = labels.years;
        cell.textContent = value;
      } else if (cellIndex === 5) {
        cell.className = "leaderboard-pace";
        cell.title = labels.paceHelp;
        cell.textContent = value;
      } else if (cellIndex === 6) {
        cell.className = "leaderboard-club-cell";
        cell.textContent = value || "—";
        if (value) cell.classList.add("leaderboard-club-name");
      } else if (cellIndex === 1) {
        participantNameWrap = document.createElement("span");
        participantNameWrap.className = "leaderboard-name-and-bib";
        const participantName = document.createElement("span");
        participantName.className = "leaderboard-participant-name";
        participantName.textContent = value;
        participantName.setAttribute("role","button");
        participantName.setAttribute("tabindex","0");
        participantName.setAttribute("aria-haspopup","dialog");
        participantName.setAttribute("aria-label","Otvori karticu učesnika: "+value);
        participantName.classList.add("leaderboard-name-trigger");
        participantName.addEventListener("click",()=>{if(leaderboardLongPressTriggered){leaderboardLongPressTriggered=false;return;}openLeaderboardProfile(entry);});
        participantName.addEventListener("keydown",event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();openLeaderboardProfile(entry);}});
        participantName.addEventListener("pointerdown",()=>{leaderboardLongPressTriggered=false;clearTimeout(leaderboardLongPressTimer);leaderboardLongPressTimer=window.setTimeout(()=>{leaderboardLongPressTriggered=true;openLeaderboardProfile(entry);},550);});
        ["pointerup","pointerleave","pointercancel"].forEach(type=>participantName.addEventListener(type,()=>clearTimeout(leaderboardLongPressTimer)));
        participantNameWrap.append(participantName);
        if (Number.isInteger(Number(entry.bib_number)) && Number(entry.bib_number) > 0) {
          const bibLabel = document.createElement("span");
          bibLabel.className = "leaderboard-bib-number";
          bibLabel.textContent = "BR. " + String(Number(entry.bib_number)).padStart(3, "0");
          bibLabel.setAttribute("aria-label", "Startni broj " + Number(entry.bib_number));
          participantNameWrap.append(bibLabel);
        }
        if (isFinisher) {
          const finishBadge = document.createElement("span");
          finishBadge.className = "leaderboard-finisher-badge";
          finishBadge.textContent = "FINISHER";
          finishBadge.setAttribute("aria-label", "FINISHER – cilj od najmanje 4 odobrena kilometra je ostvaren");
          // Inline important text colours protect the badge from inherited
          // theme/gradient text-fill rules on desktop and mobile.
          finishBadge.style.setProperty("color", "#ffffff", "important");
          finishBadge.style.setProperty("-webkit-text-fill-color", "#ffffff", "important");
          finishBadge.style.setProperty("background-clip", "border-box", "important");
          finishBadge.style.setProperty("-webkit-background-clip", "border-box", "important");
          participantNameWrap.append(finishBadge);
        }
        if (Number.isInteger(Number(entry.bib_number)) && Number(entry.bib_number) > 0) {
          participantNameWrap.append(createBibDownloadButton(entry));
        }
        participantNameWrap.append(createDiplomaButton(entry));
        cell.append(participantNameWrap);
      } else if (cellIndex === 0) {
        const rankNumber = document.createElement("span");
        rankNumber.className = "leaderboard-rank-number";
        rankNumber.textContent = value;
        cell.append(rankNumber);

        const movement = leaderboardMovementByKey.get(String(entry.colour_key || ""));
        if (movement && ["up", "down"].includes(movement.direction) && movement.places > 0) {
          const marker = document.createElement("span");
          const movementLabel = getLeaderboardMovementLabel(movement);
          marker.className = "leaderboard-rank-change leaderboard-rank-change--" + movement.direction;
          marker.textContent = (movement.direction === "up" ? "↑" : "↓") + Math.min(99, movement.places) + (movement.places > 99 ? "+" : "");
          marker.setAttribute("aria-label", movementLabel);
          marker.setAttribute("title", movementLabel);
          cell.append(marker);
        }
      } else {
        cell.textContent = value;
      }
      if (cellIndex === 1 && isNew) {
        const marker = document.createElement("span");
        marker.className = "leaderboard-new-badge";
        marker.textContent = labels.newParticipant;
        participantNameWrap.append(marker);
      }
      if (cellIndex === 0) {
        cell.className = "leaderboard-rank leaderboard-participant-colour";
        cell.style.setProperty("--participant-hue", String(participantHue));
        const rankBackground = "hsl(" + participantHue + " 68% 84%)";
        const rankForeground = "hsl(" + participantHue + " 62% 23%)";
        cell.style.setProperty("background-color", rankBackground, "important");
        cell.style.setProperty("background-image", "none", "important");
        cell.style.setProperty("color", rankForeground, "important");
        cell.style.setProperty("border-bottom-color", "hsl(" + participantHue + " 34% 73%)", "important");
      }
      if (cellIndex === 3) cell.className = "leaderboard-distance";
      row.append(cell);
    });
    leaderboardBody.append(row);
  });
  updateLeaderboardVisibility();
  applyLeaderboardFilters();
}
function renderLeaderboardLanguage() {
  if (!leaderboardBody) return;
  const labels = localeCopy();
  const headers = document.querySelectorAll(".leaderboard-table thead th");
  const sortLabel = document.querySelector("[data-leaderboard-sort-label]");
  if (sortLabel) sortLabel.textContent = labels.sortBy;
  leaderboardSortButtons.forEach(button => {
    const key = button.dataset.leaderboardSort;
    const buttonLabel = key === "activities" ? labels.sortActivities : labels.sortKm;
    const labelNode = button.querySelector("span:last-child");
    if (labelNode && !labelNode.classList.contains("leaderboard-sort-icon")) labelNode.textContent = buttonLabel;
    else button.textContent = buttonLabel;
    const active = key === leaderboardSortBy;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
  });
  [labels.rank, labels.code, labels.country, labels.age, labels.years, labels.pace, document.documentElement.lang === "en" ? "Club" : document.documentElement.lang === "de" ? "Verein" : "Klub"].forEach((value, index) => {
    if (headers[index]) headers[index].textContent = value;
  });
  if (leaderboardDescription) leaderboardDescription.textContent = labels.description;
  renderLeaderboardPodium();
  if (leaderboardFilterHost) { const input = leaderboardFilterHost.querySelector('input[type="search"]'); if (input) input.placeholder = document.documentElement.lang === "en" ? "Search participants" : document.documentElement.lang === "de" ? "Teilnehmende suchen" : "Pretraži učesnike"; }
  if (leaderboardState) leaderboardState.textContent = labels.provisional;
  if (leaderboardFootnote) leaderboardFootnote.textContent = labels.footnote + " " + labels.paceNote;
  if (clubRankingTitle) clubRankingTitle.textContent = labels.clubsTitle;
}

async function loadPublicClubRanking() {
  if (!clubRankingHost) return;
  const labels = localeCopy();
  try {
    const { data, error } = await raceSupabase.rpc("get_public_club_leaderboard");
    if (error) throw error;
    clubRankingHost.replaceChildren();
    if (!Array.isArray(data) || !data.length) {
      const empty = document.createElement("li");
      empty.className = "public-club-ranking-empty";
      empty.textContent = labels.clubsEmpty;
      clubRankingHost.append(empty);
      return;
    }

    // Collapse case, Unicode and whitespace variants into one club entry.
    // The database ranking is based on approved registrations; if a normalized
    // name appears more than once, combine its counts before sorting the list.
    const uniqueClubs = new Map();
    data.forEach((entry) => {
      const clubName = String(entry?.club_name || "")
        .normalize("NFKC")
        .trim()
        .replace(/\s+/g, " ");
      if (!clubName) return;
      const key = clubName.toLocaleLowerCase("bs-BA");
      const participantCount = Math.max(0, Number(entry.participant_count) || 0);
      const approvedKm = Math.max(0, Number(entry.approved_km) || 0);
      const existing = uniqueClubs.get(key);
      if (existing) {
        existing.participant_count += participantCount;
        existing.approved_km += approvedKm;
        if (participantCount > existing.display_count) {
          existing.club_name = clubName;
          existing.display_count = participantCount;
        }
      } else {
        uniqueClubs.set(key, {
          club_name: clubName,
          participant_count: participantCount,
          approved_km: approvedKm,
          display_count: participantCount
        });
      }
    });

    const rankedClubs = [...uniqueClubs.values()]
      .sort((a, b) =>
        b.participant_count - a.participant_count ||
        b.approved_km - a.approved_km ||
        a.club_name.localeCompare(b.club_name, document.documentElement.lang || "bs")
      )
      .slice(0, 5);

    if (!rankedClubs.length) {
      const empty = document.createElement("li");
      empty.className = "public-club-ranking-empty";
      empty.textContent = labels.clubsEmpty;
      clubRankingHost.append(empty);
      return;
    }

    rankedClubs.forEach((club) => {
      const item = document.createElement("li");
      item.className = "public-club-ranking-row";
      const name = document.createElement("strong");
      name.className = "public-club-ranking-name";
      name.textContent = club.club_name;
      const members = document.createElement("span");
      members.className = "public-club-ranking-stats";
      members.textContent = new Intl.NumberFormat(document.documentElement.lang || "bs")
        .format(club.participant_count) + " " + labels.clubMembers;
      item.append(name, members);
      clubRankingHost.append(item);
    });
  } catch (error) {
    console.warn("Public club ranking is unavailable.", error);
    clubRankingHost.replaceChildren();
    const empty = document.createElement("li");
    empty.className = "public-club-ranking-empty";
    empty.textContent = labels.unavailable;
    clubRankingHost.append(empty);
  }
}

async function requestLeaderboardRows(offset, limit) {
  const { data, error } = await raceSupabase.rpc("get_public_rankings", {
    p_sort_by: leaderboardSortBy,
    p_limit: limit,
    p_offset: offset,
    p_period: leaderboardPeriod
  });
  if (error) throw error;
  if (!Array.isArray(data)) throw new Error("Invalid leaderboard response");
  return data;
}

function getLeaderboardTotal(rows, fallback) {
  const count = Number(rows?.[0]?.total_count);
  return Number.isFinite(count) && count >= 0 ? count : fallback;
}

async function loadFinalResults({ append = false, preserveLoaded = false } = {}) {
  if (!leaderboardBody) return;
  if (leaderboardLoadingMore && (append || preserveLoaded)) return;
  const labels = localeCopy();
  renderLeaderboardLanguage();
  const requestId = ++leaderboardRequestId;
  const loadedCount = leaderboardOffset;

  leaderboardLoadingMore = append || preserveLoaded;
  if (!append && !preserveLoaded) {
    leaderboardHasMore = false;
    leaderboardOffset = 0;
    leaderboardRows = [];
                leaderboardBody.replaceChildren();
    if (leaderboardStatus) leaderboardStatus.textContent = labels.loading;
  } else {
    updateLeaderboardVisibility();
  }

  try {
    if (append) {
      const page = await requestLeaderboardRows(leaderboardOffset, LEADERBOARD_PAGE_SIZE + 1);
      if (requestId !== leaderboardRequestId) return;
      const rows = page.slice(0, LEADERBOARD_PAGE_SIZE);
      const total = getLeaderboardTotal(page, leaderboardOffset + rows.length + (page.length > LEADERBOARD_PAGE_SIZE ? 1 : 0));

      if (rows.length) {
        leaderboardRows = [...leaderboardRows, ...rows];
        leaderboardOffset += rows.length;
        recordLeaderboardMovement(rows, { merge: true });
        renderLeaderboard(rows);
      }
      leaderboardHasMore = leaderboardOffset < total;
      if (leaderboardStatus) leaderboardStatus.textContent = "";
    } else if (preserveLoaded && loadedCount > 0) {
      // Refresh every row already revealed without collapsing the list back to five.
      // Fetch in server-sized batches so this remains safe for larger events too.
      const refreshedRows = [];
      let total = loadedCount;
      while (refreshedRows.length < loadedCount) {
        const remaining = loadedCount - refreshedRows.length;
        const batchSize = Math.min(50, remaining);
        const page = await requestLeaderboardRows(refreshedRows.length, batchSize);
        if (requestId !== leaderboardRequestId) return;
        if (!page.length) break;
        total = getLeaderboardTotal(page, total);
        refreshedRows.push(...page.slice(0, remaining));
        if (page.length < batchSize) break;
      }

      if (requestId !== leaderboardRequestId) return;
      leaderboardBody.replaceChildren();
      leaderboardRows = refreshedRows;
      leaderboardOffset = refreshedRows.length;
      leaderboardHasMore = leaderboardOffset < total;
      recordLeaderboardMovement(refreshedRows);
      renderLeaderboard(refreshedRows);
      if (leaderboardStatus) leaderboardStatus.textContent = "";
    } else {
      const page = await requestLeaderboardRows(0, LEADERBOARD_PAGE_SIZE + 1);
      if (requestId !== leaderboardRequestId) return;
      const rows = page.slice(0, LEADERBOARD_PAGE_SIZE);
      const total = getLeaderboardTotal(page, rows.length + (page.length > LEADERBOARD_PAGE_SIZE ? 1 : 0));

      leaderboardRows = rows;
      leaderboardOffset = rows.length;
      leaderboardHasMore = leaderboardOffset < total;
      recordLeaderboardMovement(rows);
      renderLeaderboard(rows);
      if (leaderboardStatus) leaderboardStatus.textContent = "";
    }
  } catch (error) {
    if (requestId !== leaderboardRequestId) return;
    console.warn("Public leaderboard is unavailable.", error);
    if (leaderboardStatus) leaderboardStatus.textContent = labels.error;
    if (!append && !preserveLoaded) {
      leaderboardHasMore = false;
      const row = document.createElement("tr");
      row.className = "leaderboard-load-error";
      const cell = document.createElement("td");
      cell.colSpan = 7;
      const language = document.documentElement.lang || "bs";
      cell.textContent = language === "en"
        ? "The public ranking could not be loaded. Refresh the page to try again."
        : language === "de"
          ? "Die Rangliste konnte nicht geladen werden. Bitte aktualisiere die Seite."
          : "Javni poredak trenutno nije moguće učitati. Osvježi stranicu i pokušaj ponovo.";
      row.append(cell);
      leaderboardBody.replaceChildren(row);
    }
  } finally {
    if (requestId === leaderboardRequestId) {
      leaderboardLoadingMore = false;
      updateLeaderboardVisibility();
    }
  }
}
loadFinalResults();
loadPublicClubRanking();
leaderboardSortButtons.forEach(button => {
  button.addEventListener("click", () => {
    const next = button.dataset.leaderboardSort;
    if (!["km", "activities"].includes(next) || next === leaderboardSortBy) return;
    leaderboardSortBy = next;
    leaderboardMovementByKey = new Map();
    renderLeaderboardLanguage();
    if (hasActiveLocalLeaderboardFilters()) loadAllLeaderboardRowsForFilters();
    else loadFinalResults();
  });
});
window.addEventListener("race-language-change", () => { renderLeaderboardLanguage(); updateLeaderboardVisibility(); loadFinalResults({ preserveLoaded: true }); loadPublicClubRanking(); });
window.addEventListener("resize", updateLeaderboardVisibility);
// Refresh the public ranking periodically so newly approved activities appear without a reload.
window.setInterval(() => {
  if (document.visibilityState === "visible") { loadFinalResults({ preserveLoaded: true }); loadPublicClubRanking(); }
}, 60000);
