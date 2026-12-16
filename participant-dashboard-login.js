import { raceSupabase } from "./supabase-client.js";

const t = (value) => window.raceTranslate ? window.raceTranslate(value) : value;
const form = document.querySelector("#participant-email-login-form");
const legacyForm = document.querySelector("#participant-status-form");
if (form && legacyForm) {
  const search = form.elements.namedItem("participant_search");
  const select = form.elements.namedItem("participant_code");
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

  const say = (text, error = false) => {
    message.textContent = t(text);
    message.dataset.state = error ? "error" : "info";
  };
  const fillDirectory = async (query) => {
    select.replaceChildren(new Option(t("Odaberi svoje ime i prezime"), ""));
    if (query.trim().length < 2) return;
    try {
      const { data, error } = await raceSupabase.functions.invoke("activity-email-auth", { body: { action: "directory", query: query.trim() } });
      if (error) throw error;
      for (const person of (Array.isArray(data?.participants) ? data.participants : [])) {
        const option = new Option(person.display_name + " · BIB " + person.bib_number, person.participant_code);
        select.add(option);
      }
      if (select.options.length === 1) say("Nema javno prikazanih imena koja odgovaraju pretrazi. Možeš nastaviti putem e-mail adrese.");
    } catch (error) {
      say(error?.message || "Pretraga trenutno nije dostupna. Pokušaj ponovo.", true);
    }
  };
  search?.addEventListener("input", () => {
    clearTimeout(timer);
    timer = setTimeout(() => fillDirectory(search.value), 220);
  });
  emailToggle?.addEventListener("click", () => {
    const show = emailWrap.hidden;
    if (show) select.value = "";
    emailWrap.hidden = !show;
    email.required = show;
    emailToggle.setAttribute("aria-expanded", String(show));
    emailToggle.textContent = t(show ? "Sakrij e-mail opciju" : "Ne vidim svoje ime — koristi e-mail");
    if (show) email.focus();
  });
  requestButton?.addEventListener("click", async () => {
    const participantCode = select.value;
    const suppliedEmail = emailWrap.hidden ? "" : String(email.value || "").trim().toLowerCase();
    if (!participantCode && !suppliedEmail) {
      say("Odaberi svoje ime ili otvori e-mail opciju i unesi adresu korištenu pri registraciji.", true);
      return;
    }
    if (suppliedEmail && !email.checkValidity()) {
      email.reportValidity();
      return;
    }
    requestButton.disabled = true;
    say("Šaljemo jednokratni kod na e-mail adresu iz registracije…");
    try {
      const { data, error } = await raceSupabase.functions.invoke("activity-email-auth", {
        body: { action: "request_dashboard", participant_code: participantCode || undefined, email: suppliedEmail || undefined }
      });
      if (error) throw error;
      if (!data?.success || !data?.challenge_id) throw new Error(data?.error || "Kod trenutno nije moguće poslati.");
      challengeId = data.challenge_id;
      codeStep.hidden = false;
      code.required = true;
      code.disabled = false;
      verifyButton.disabled = false;
      code.focus();
      say(data.message || "Ako podaci odgovaraju prijavi, kod je poslan. Provjeri i neželjenu poštu.");
    } catch (error) {
      let detail = error?.message || "Kod trenutno nije moguće poslati.";
      try { const payload = await error?.context?.json?.(); if (payload?.error) detail = payload.error; } catch {}
      say(detail, true);
    } finally {
      requestButton.disabled = false;
    }
  });
  document.addEventListener("race-participant-dashboard-logout", () => { form.hidden = false; code.value = ""; codeStep.hidden = true; });
  verifyButton?.addEventListener("click", async () => {
    const enteredCode = String(code.value || "").trim();
    if (!challengeId || !/^\d{6}$/.test(enteredCode)) {
      say("Unesi šestocifreni kod iz e-maila.", true);
      code.focus();
      return;
    }
    verifyButton.disabled = true;
    say("Provjeravamo kod i otvaramo tvoj profil…");
    try {
      const { data, error } = await raceSupabase.functions.invoke("activity-email-auth", {
        body: { action: "verify", challenge_id: challengeId, code: enteredCode }
      });
      if (error) throw error;
      if (!data?.success || !data?.session_token) throw new Error(data?.error || "Kod nije moguće potvrditi.");
      const participantCode = select.value || "";
      // Email fallback returns the participant's code only inside the verified session.
      const { data: identity, error: identityError } = await raceSupabase.functions.invoke("activity-email-auth", {
        body: { action: "dashboard_identity", session_token: data.session_token }
      });
      if (identityError || !identity?.participant_code) throw identityError || new Error("Nije moguće učitati prijavu.");
      legacyForm.elements.namedItem("participant_code").value = identity.participant_code || participantCode;
      legacyForm.elements.namedItem("access_token").value = data.session_token;
      const remember = legacyForm.elements.namedItem("remember_participant_session");
      if (remember) remember.checked = false;
      challengeId = "";
      say("E-mail je potvrđen. Učitavamo tvoj lični trkački napredak.");
      document.addEventListener("race-participant-progress-updated", () => { form.hidden = true; }, { once: true });
      legacyForm.requestSubmit();
    } catch (error) {
      let detail = error?.message || "Kod nije moguće potvrditi.";
      try { const payload = await error?.context?.json?.(); if (payload?.error) detail = payload.error; } catch {}
      say(detail, true);
      verifyButton.disabled = false;
    }
  });
}
