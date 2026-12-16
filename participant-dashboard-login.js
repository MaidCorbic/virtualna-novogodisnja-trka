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
  let selectedParticipantName = "";

  const normalizeQuery = (value) => String(value || "").trim().replace(/\s+/g, " ");
  const clearSelection = () => {
    selectedParticipantCode = "";
    selectedParticipantName = "";
    selectedView.hidden = true;
    selectedView.textContent = "";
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
  const chooseParticipant = (person) => {
    selectedParticipantCode = String(person.participant_code || "");
    selectedParticipantName = String(person.display_name || "");
    clearResults();
    selectedView.textContent = "Odabran učesnik: " + selectedParticipantName;
    selectedView.hidden = false;
    search.value = selectedParticipantName;
    resetChallenge();
    say("Odabran je učesnik. Sada možeš zatražiti kod za prijavu.");
    requestButton.focus();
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
      clearResults();
      const validPeople = people.filter((person) => person?.participant_code && String(person.display_name || "").trim());
      for (const person of validPeople) {
        const option = document.createElement("button");
        option.type = "button";
        option.className = "participant-directory-option";
        option.setAttribute("role", "option");
        option.textContent = String(person.display_name).trim() +
          (person.bib_number ? " · BIB " + person.bib_number : "");
        option.addEventListener("click", () => chooseParticipant(person));
        results.append(option);
      }
      if (!validPeople.length) {
        results.hidden = false;
        const empty = document.createElement("p");
        empty.className = "participant-directory-empty";
        empty.textContent = "Nema javno prikazanih imena koja odgovaraju ovom unosu. Provjeri pravopis ili koristi e-mail adresu.";
        results.append(empty);
        say("Pretraga je završena. Nema podudaranja za uneseni pojam.");
      } else {
        results.hidden = false;
        say("Pronađeno učesnika: " + validPeople.length + ". Klikni na svoje ime da ga odabereš.");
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
    timer = setTimeout(() => fillDirectory(query, sequence), 350);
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
