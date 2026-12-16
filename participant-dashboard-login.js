import { raceSupabase } from "./supabase-client.js";

const t = (value) => window.raceTranslate ? window.raceTranslate(value) : value;
const form = document.querySelector("#participant-email-login-form");
const legacyForm = document.querySelector("#participant-status-form");

if (form && legacyForm) {
  const search = form.elements.namedItem("participant_search");
  const results = form.querySelector("[data-directory-results]");
  const selectedView = form.querySelector("[data-selected-participant]");
  const email = form.elements.namedItem("participant_email");
  const emailToggle = form.querySelector("[data-email-fallback]");
  const emailWrap = form.querySelector("[data-email-wrap]");
  const requestButton = form.querySelector("[data-request-code]");
  const codeStep = form.querySelector("[data-code-step]");
  const code = form.elements.namedItem("verification_code");
  const verifyButton = form.querySelector("[data-verify-code]");
  const message = form.querySelector("[data-login-message]");

  let challengeId = "";
  let timer = 0;
  let searchSequence = 0;
  let requestSequence = 0;
  let selectedParticipantCode = "";
  let progressRefreshTimer = 0;

  const normalizeQuery = (value) => String(value || "").trim().replace(/\s+/g, " ");
  const clearSelection = () => {
    if (progressRefreshTimer) window.clearInterval(progressRefreshTimer);
    progressRefreshTimer = 0;
    selectedParticipantCode = "";
    selectedView.hidden = true;
    selectedView.textContent = "";
    form.querySelector("[data-public-progress-card]")?.remove();
  };
  const clearResults = () => {
    results.replaceChildren();
    results.hidden = true;
  };
  const resetChallenge = () => {
    challengeId = "";
    codeStep.hidden = true;
    code.value = "";
    verifyButton.disabled = true;
  };
  const say = (value, error = false) => {
    message.textContent = t(value);
    message.dataset.state = error ? "error" : "info";
  };
  const ensurePublicCard = () => {
    let card = form.querySelector("[data-public-progress-card]");
    if (!card) {
      card = document.createElement("section");
      card.className = "public-progress-card";
      card.dataset.publicProgressCard = "true";
      card.setAttribute("aria-live", "polite");
      selectedView.insertAdjacentElement("afterend", card);
    }
    return card;
  };
  const formatDuration = (seconds) => {
    if (!Number.isFinite(Number(seconds)) || Number(seconds) <= 0) return "—";
    const n = Math.round(Number(seconds)), h = Math.floor(n / 3600), m = Math.floor((n % 3600) / 60), s = n % 60;
    return h ? h + ":" + String(m).padStart(2,"0") + ":" + String(s).padStart(2,"0") : m + ":" + String(s).padStart(2,"0");
  };
  const formatPace = (seconds) => {
    if (!Number.isFinite(Number(seconds)) || Number(seconds) <= 0) return "—";
    const n = Math.round(Number(seconds));
    return Math.floor(n / 60) + ":" + String(n % 60).padStart(2,"0") + " min/km";
  };
  const loadPublicProgress = async (person) => {
    const card = ensurePublicCard(); card.replaceChildren();\n    card.dataset.state = "loading";
    const loading = document.createElement("p"); loading.textContent = "Učitavamo odobrene aktivnosti i trkačke pokazatelje…"; card.append(loading);
    const participantCode = String(person.participant_code || "").trim();
    if (!/^VNT27-[0-9]{6}$/.test(participantCode)) { card.textContent = "Javna kartica napretka trenutno nije dostupna za ovaj profil."; return; }
    try {
      const { data, error } = await raceSupabase.rpc("get_public_participant_activity_card", { p_participant_code: participantCode });
      if (error) throw error;
      if (!data) { card.textContent = "Javna kartica nije dostupna. Ime možda nije odobreno za javni prikaz."; return; }
      const heading = document.createElement("h3"); heading.textContent = "Trkački napredak · " + String(data.display_name || person.display_name);
      const intro = document.createElement("p"); intro.className = "public-progress-card__meta";
      intro.textContent = "BIB " + String(data.bib_number || "—") + (data.club_name ? " · " + data.club_name : "");
      const metrics = document.createElement("div"); metrics.className = "public-progress-card__metrics";
      const addMetric = (label, value, hint = "") => {
        const item = document.createElement("article"); item.className = "public-progress-card__metric";
        const strong = document.createElement("strong"); strong.textContent = value;
        const caption = document.createElement("span"); caption.textContent = label; item.append(strong, caption);
        if (hint) { const small = document.createElement("small"); small.textContent = hint; item.append(small); }
        metrics.append(item);
      };
      addMetric("ODOBRENI KILOMETRI", Number(data.total_km || 0).toLocaleString("bs-BA", { maximumFractionDigits: 2 }) + " km");
      addMetric("ODOBRENE AKTIVNOSTI", String(Number(data.activity_count || 0)));
      addMetric("PROSJEČNI PACE", formatPace(data.average_pace_seconds_per_km), "Samo trčanje s evidentiranim trajanjem");
      const speed = Number(data.average_speed_kmh);
      addMetric("PROSJEČNA BRZINA", Number.isFinite(speed) && speed > 0 ? speed.toLocaleString("bs-BA", { maximumFractionDigits: 2 }) + " km/h" : "—");
      const vo2 = Number(data.estimated_vo2max);
      addMetric("PROCJENA VO₂MAX", Number.isFinite(vo2) && vo2 > 0 ? vo2.toFixed(1) + " ml/kg/min" : "—", "Procjena iz vremenski evidentiranih trkačkih rezultata; nije laboratorijsko mjerenje");
      const historyTitle = document.createElement("h4"); historyTitle.textContent = "Odobrene aktivnosti";
      const list = document.createElement("div"); list.className = "public-progress-card__history";
      const activities = Array.isArray(data.activities) ? data.activities : [];
      if (!activities.length) { const empty = document.createElement("p"); empty.textContent = "Još nema odobrenih aktivnosti. Kilometraža i broj aktivnosti su trenutno 0."; list.append(empty); }
      else activities.forEach((activity) => {
        const row = document.createElement("article"), name = document.createElement("strong"), meta = document.createElement("span");
        const labels = { running: "Trčanje", walking: "Hodanje", hiking: "Planinarenje", cycling: "Biciklizam", swimming: "Plivanje", ferata: "Ferata", other: "Ostalo" };
        name.textContent = labels[activity.activity_type] || "Aktivnost";
        const date = activity.activity_date ? new Intl.DateTimeFormat("bs-BA", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(String(activity.activity_date) + "T12:00:00Z")) : "—";
        meta.textContent = date + " · " + Number(activity.distance_km || 0).toLocaleString("bs-BA", { maximumFractionDigits: 2 }) + " km" + (activity.duration_seconds ? " · " + formatDuration(activity.duration_seconds) : "");
        row.append(name, meta); list.append(row);
      });
      const privacy = document.createElement("p"); privacy.className = "public-progress-card__privacy";
      privacy.textContent = "Prikazane su samo odobrene aktivnosti. Statistike se automatski ažuriraju nakon odobrenja organizatora.";
      card.dataset.state = "ready";\n      card.replaceChildren(heading, intro, metrics, historyTitle, list, privacy);
    } catch (error) { card.dataset.state = "error"; card.textContent = error?.message || "Trenutno nije moguće učitati trkački napredak."; }
  };
  const chooseParticipant = (person) => {
    selectedParticipantCode = String(person.participant_code || ""); clearResults();
    selectedView.textContent = "Odabran učesnik: " + String(person.display_name || ""); selectedView.hidden = false;
    search.value = String(person.display_name || ""); resetChallenge(); requestButton.hidden = false;
    say("Javni trkački napredak je učitan. E-mail prijava je odvojena opcija za privatni profil.");
    void loadPublicProgress(person);
    if (progressRefreshTimer) window.clearInterval(progressRefreshTimer);
    progressRefreshTimer = window.setInterval(() => {
      if (!document.hidden && selectedParticipantCode === String(person.participant_code || "")) void loadPublicProgress(person);
    }, 60000);
  };

  const fillDirectory = async (query, sequence) => {
    if (sequence !== searchSequence) return;
    if (query.length < 2) {
      clearResults();
      say("Unesi najmanje dva slova imena ili prezimena za pretragu.");
      return;
    }
    say("Pretražujemo listu prijavljenih učesnika…");
    try {
      const { data, error } = await raceSupabase.functions.invoke("activity-email-auth", {
        body: { action: "directory", query }
      });
      if (error) throw error;
      if (sequence !== searchSequence || normalizeQuery(search.value) !== query) return;
      const people = Array.isArray(data?.participants) ? data.participants : [];
      const validPeople = people.filter((person) => person?.participant_code && String(person.display_name || "").trim());
      clearResults();
      for (const person of validPeople) {
        const option = document.createElement("button");
        option.type = "button";
        option.className = "participant-directory-option";
        option.setAttribute("role", "option");
        const name = document.createElement("span");
        name.textContent = String(person.display_name).trim();
        option.append(name);
        if (person.bib_number) {
          const bib = document.createElement("small");
          bib.textContent = "BIB " + person.bib_number;
          bib.style.cssText = "flex:none;color:#6b8293;font-size:11px;font-weight:700";
          option.append(bib);
        }
        option.addEventListener("click", () => chooseParticipant(person));
        results.append(option);
      }
      if (!validPeople.length) {
        const empty = document.createElement("p");
        empty.className = "participant-directory-empty";
        empty.textContent = "Nema javno prikazanih imena koja odgovaraju ovom unosu. Provjeri pravopis ili koristi e-mail adresu.";
        results.append(empty);
        results.hidden = false;
        say("Pretraga je završena. Nema podudaranja za uneseni pojam.");
      } else {
        results.hidden = false;
        say("Pronađeno: " + validPeople.length + ". Odaberi svoje ime sa liste.");
      }
    } catch (error) {
      if (sequence !== searchSequence) return;
      clearResults();
      const status = error?.context?.status;
      say(status === 429
        ? "Previše pretraga u kratkom periodu. Sačekaj malo pa pokušaj ponovo."
        : (error?.message || "Pretraga trenutno nije dostupna. Pokušaj ponovo."), true);
    }
  };

  search?.addEventListener("input", () => {
    clearTimeout(timer);
    searchSequence += 1;
    requestSequence += 1;
    requestButton.disabled = false;
    clearSelection();
    clearResults();
    resetChallenge();
    const sequence = searchSequence;
    const query = normalizeQuery(search.value);
    if (query.length < 2) {
      say("Unesi najmanje dva slova imena ili prezimena za pretragu.");
      return;
    }
    say("Pretraga će se pokrenuti nakon kratke pauze…");
    timer = setTimeout(() => fillDirectory(query, sequence), 220);
  });

  emailToggle?.addEventListener("click", () => {
    const show = emailWrap.hidden;
    if (show) {
      searchSequence += 1;
      requestSequence += 1;
      requestButton.disabled = false;
      clearTimeout(timer);
      search.value = "";
      clearSelection();
      clearResults();
      resetChallenge();
    }
    emailWrap.hidden = !show;
    email.required = show;
    emailToggle.setAttribute("aria-expanded", String(show));
    emailToggle.textContent = t(show ? "Sakrij e-mail opciju" : "Ne vidim svoje ime — koristi e-mail");
    if (show) email.focus();
  });

  requestButton?.addEventListener("click", async () => {
    const participantCode = selectedParticipantCode;
    const suppliedEmail = emailWrap.hidden ? "" : String(email.value || "").trim().toLowerCase();
    if (!participantCode && !suppliedEmail) {
      say("Prvo pronađi i odaberi svoje ime ili otvori e-mail opciju.", true);
      search.focus();
      return;
    }
    if (suppliedEmail && !email.checkValidity()) {
      email.reportValidity();
      return;
    }
    requestButton.disabled = true;
    const currentRequest = ++requestSequence;
    say("Šaljemo jednokratni kod na e-mail adresu iz registracije…");
    try {
      const { data, error } = await raceSupabase.functions.invoke("activity-email-auth", {
        body: { action: "request_dashboard", participant_code: participantCode || undefined, email: suppliedEmail || undefined }
      });
      if (error) throw error;
      if (currentRequest !== requestSequence) return;
      if (!data?.success || !data?.challenge_id) throw new Error(data?.error || "Kod trenutno nije moguće poslati.");
      challengeId = data.challenge_id;
      codeStep.hidden = false;
      code.required = true;
      code.disabled = false;
      verifyButton.disabled = false;
      code.focus();
      say(data.message || "Ako podaci odgovaraju prijavi, kod je poslan. Provjeri i neželjenu poštu.");
    } catch (error) {
      if (currentRequest !== requestSequence) return;
      let detail = error?.message || "Kod trenutno nije moguće poslati.";
      try { const payload = await error?.context?.json?.(); if (payload?.error) detail = payload.error; } catch {}
      say(detail, true);
    } finally {
      if (currentRequest === requestSequence) requestButton.disabled = false;
    }
  });

  document.addEventListener("race-participant-dashboard-logout", () => {
    form.hidden = false;
    code.value = "";
    codeStep.hidden = true;
    clearSelection();
    clearResults();
  });

  verifyButton?.addEventListener("click", async () => {
    const enteredCode = String(code.value || "").trim();
    if (!challengeId || !/^\d{6}$/.test(enteredCode)) {
      say("Unesi šestocifreni kod iz e-maila.", true);
      code.focus();
      return;
    }
    verifyButton.disabled = true;
    const currentVerification = ++requestSequence;
    say("Provjeravamo kod i otvaramo tvoj profil…");
    try {
      const { data, error } = await raceSupabase.functions.invoke("activity-email-auth", {
        body: { action: "verify", challenge_id: challengeId, code: enteredCode }
      });
      if (error) throw error;
      if (currentVerification !== requestSequence) return;
      if (!data?.success || !data?.session_token) throw new Error(data?.error || "Kod nije moguće potvrditi.");
      const { data: identity, error: identityError } = await raceSupabase.functions.invoke("activity-email-auth", {
        body: { action: "dashboard_identity", session_token: data.session_token }
      });
      if (currentVerification !== requestSequence) return;
      if (identityError || !identity?.participant_code) throw identityError || new Error("Nije moguće učitati prijavu.");
      legacyForm.elements.namedItem("participant_code").value = identity.participant_code;
      legacyForm.elements.namedItem("access_token").value = data.session_token;
      const remember = legacyForm.elements.namedItem("remember_participant_session");
      if (remember) remember.checked = false;
      challengeId = "";
      say("E-mail je potvrđen. Učitavamo tvoj lični trkački napredak.");
      document.addEventListener("race-participant-progress-updated", () => { form.hidden = true; }, { once: true });
      legacyForm.requestSubmit();
    } catch (error) {
      if (currentVerification !== requestSequence) return;
      let detail = error?.message || "Kod nije moguće potvrditi.";
      try { const payload = await error?.context?.json?.(); if (payload?.error) detail = payload.error; } catch {}
      say(detail, true);
      verifyButton.disabled = false;
    }
  });
}
