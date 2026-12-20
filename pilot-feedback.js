import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from "./supabase-config.js";

(() => {
  "use strict";

  const trigger = document.getElementById("nav-pilot-feedback-open");
  const triggerLabel = document.getElementById("nav-pilot-feedback-label");
  const dialog = document.getElementById("pilot-feedback-dialog");
  const closeButton = document.getElementById("pilot-feedback-close");
  const form = document.getElementById("pilot-feedback-form");
  if (!trigger || !dialog || !closeButton || !form) return;

  const questionTitle = document.getElementById("pilot-feedback-question");
  const questionStep = document.getElementById("pilot-feedback-step");
  const progress = document.getElementById("pilot-feedback-progress");
  const starsWrap = document.getElementById("pilot-feedback-stars");
  const ratingStep = document.getElementById("pilot-feedback-rating-step");
  const commentStep = document.getElementById("pilot-feedback-comment-step");
  const comment = document.getElementById("pilot-feedback-comment");
  const counter = document.getElementById("pilot-feedback-counter");
  const ratingHint = document.getElementById("pilot-feedback-rating-hint");
  const status = document.getElementById("pilot-feedback-status");
  const backButton = document.getElementById("pilot-feedback-back");
  const nextButton = document.getElementById("pilot-feedback-next");
  const submitButton = document.getElementById("pilot-feedback-submit");
  const successPanel = document.getElementById("pilot-feedback-success");
  const previewHost = document.getElementById("pilot-feedback-preview");
  const contentPanel = document.getElementById("pilot-feedback-content");
  const intro = document.getElementById("pilot-feedback-intro");
  const title = document.getElementById("pilot-feedback-title");
  const stepTitle = document.getElementById("pilot-feedback-step-title");
  const commentLabel = document.getElementById("pilot-feedback-comment-label");
  const commentHint = document.getElementById("pilot-feedback-comment-hint");
  const apiUrl = SUPABASE_URL + "/functions/v1/submit-pilot-feedback";
    const respondentTokenKey = "pilot-feedback-respondent-v1";
  const completedKey = "pilot-feedback-completed-v1";
  let completedInMemory = false;
  let ephemeralRespondentToken = "";
  const languageKey = "pilot-feedback-language-v1";

  function createRespondentToken() {
    const bytes = new Uint8Array(32);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  }

  function getRespondentToken() {
    try {
      let token = localStorage.getItem(respondentTokenKey);
      if (!token) {
        token = createRespondentToken();
        try { localStorage.setItem(respondentTokenKey, token); }
        catch { ephemeralRespondentToken = token; }
      }
      return token;
    } catch {
      if (!ephemeralRespondentToken) ephemeralRespondentToken = createRespondentToken();
      return ephemeralRespondentToken;
    }
  }

  function hasCompletedSurvey() {
    if (completedInMemory) return true;
    try { return localStorage.getItem(completedKey) === "yes"; }
    catch { return false; }
  }

  function markSurveyCompleted() {
    completedInMemory = true;
    try { localStorage.setItem(completedKey, "yes"); } catch {}
    if (triggerLabel) triggerLabel.textContent = currentCopy().completedNavLabel;
  }

  function showAlreadySubmitted() {
    const t = currentCopy();
    contentPanel.hidden = true;
    successPanel.hidden = false;
    successPanel.querySelector("h3").textContent = t.alreadyTitle;
    successPanel.querySelector("p").textContent = t.alreadyText;
    successPanel.querySelector("button").textContent = t.close;
  }

  const copy = {
    bs: {
      navLabel:"Ocijeni pilot-projekat",
      completedNavLabel:"Već ocijenjeno",
      alreadyTitle:"Već si ocijenio/la pilot-projekat",
      alreadyText:"Hvala na povratnoj informaciji. Anketu nije potrebno ponovo popunjavati.",
      title:"Ocijeni pilot-projekat",
      intro:"Tvoje mišljenje pomaže da naredno izdanje bude jednostavnije i kvalitetnije.",
      step:"Korak",
      of:"od",
      questions:[
        "Koliko je prijava na trku bila jednostavna?",
        "Koliko su pravila i uputstva bila jasna?",
        "Koliko je jednostavno bilo poslati aktivnost?",
        "Kako ocjenjuješ cjelokupno iskustvo?"
      ],
      commentTitle:"Šta bismo trebali popraviti?",
      commentLabel:"Tvoj prijedlog (opcionalno)",
      placeholder:"Napiši ukratko šta ti je nedostajalo ili šta bismo mogli poboljšati…",
      commentHint:"Ne unositi ime ni e-mail. Mrežni identifikator se koristi samo u obliku sigurnosnog sažetka za zaštitu od ponovljenog slanja.",
      low:"Veoma loše",
      high:"Odlično",
      ratings:["Veoma loše","Loše","Dobro","Vrlo dobro","Odlično"],
      selectRating:"Odaberi ocjenu da nastaviš.",
      next:"Dalje",
      back:"Nazad",
      send:"Pošalji ocjenu",
      sending:"Slanje…",
      close:"Zatvori",
      successTitle:"Hvala na izdvojenom vremenu!",
      successText:"Tvoje ocjene su zabilježene. Pomoći će nam da unaprijedimo naredno izdanje trke.",
      counter:"znakova",
      error:"Odgovore trenutno nije moguće poslati. Pokušaj ponovo."
    },
    en: {
      navLabel:"Rate the pilot project",
      completedNavLabel:"Already rated",
      alreadyTitle:"You have already rated the pilot project",
      alreadyText:"Thank you for your feedback. You do not need to submit the survey again.",
      title:"Rate the pilot project",
      intro:"Your feedback helps make the next edition simpler and better.",
      step:"Step",
      of:"of",
      questions:[
        "How easy was it to register for the race?",
        "How clear were the rules and instructions?",
        "How easy was it to submit an activity?",
        "How would you rate the overall experience?"
      ],
      commentTitle:"What should we improve?",
      commentLabel:"Your suggestion (optional)",
      placeholder:"Briefly tell us what was missing or what could be improved…",
      commentHint:"Do not include your name or email. A network identifier is used only as a security hash to limit repeated submissions.",
      low:"Very poor",
      high:"Excellent",
      ratings:["Very poor","Poor","Good","Very good","Excellent"],
      selectRating:"Select a rating to continue.",
      next:"Next",
      back:"Back",
      send:"Submit feedback",
      sending:"Sending…",
      close:"Close",
      successTitle:"Thank you for your time!",
      successText:"Your ratings have been recorded and will help improve the next race edition.",
      counter:"characters",
      error:"Your feedback could not be sent. Please try again."
    },
    de: {
      navLabel:"Pilotprojekt bewerten",
      completedNavLabel:"Bereits bewertet",
      alreadyTitle:"Du hast das Pilotprojekt bereits bewertet",
      alreadyText:"Vielen Dank für dein Feedback. Du musst die Umfrage nicht erneut ausfüllen.",
      title:"Pilotprojekt bewerten",
      intro:"Deine Rückmeldung hilft uns, die nächste Ausgabe einfacher und besser zu gestalten.",
      step:"Schritt",
      of:"von",
      questions:[
        "Wie einfach war die Anmeldung zum Lauf?",
        "Wie verständlich waren die Regeln und Anweisungen?",
        "Wie einfach war das Einreichen einer Aktivität?",
        "Wie bewertest du das Gesamterlebnis?"
      ],
      commentTitle:"Was sollten wir verbessern?",
      commentLabel:"Dein Vorschlag (optional)",
      placeholder:"Schreibe kurz, was gefehlt hat oder verbessert werden könnte…",
      commentHint:"Bitte gib keinen Namen und keine E-Mail-Adresse an. Eine Netzwerkkennung wird nur als Sicherheitshash zur Begrenzung wiederholter Einsendungen verwendet.",
      low:"Sehr schlecht",
      high:"Ausgezeichnet",
      ratings:["Sehr schlecht","Schlecht","Gut","Sehr gut","Ausgezeichnet"],
      selectRating:"Wähle eine Bewertung, um fortzufahren.",
      next:"Weiter",
      back:"Zurück",
      send:"Bewertung senden",
      sending:"Wird gesendet…",
      close:"Schließen",
      successTitle:"Vielen Dank!",
      successText:"Deine Bewertungen wurden gespeichert und helfen uns, die nächste Ausgabe zu verbessern.",
      counter:"Zeichen",
      error:"Deine Rückmeldung konnte nicht gesendet werden. Bitte versuche es erneut."
    }
  };

  const ratingKeys = [
    "registration_ease",
    "instructions_clarity",
    "activity_submission_ease",
    "overall_experience"
  ];
  const ratings = {};
  let step = 0;
  let sending = false;

  function language() {
    const selected = document.getElementById("language-select")?.value || "";
    const page = (document.documentElement.lang || "").slice(0,2);
    const candidate = selected || page;
    return copy[candidate] ? candidate : "bs";
  }

  function currentCopy() { return copy[language()]; }

  function render() {
    const t = currentCopy();
    const ratingMode = step < ratingKeys.length;
    if (triggerLabel) triggerLabel.textContent = hasCompletedSurvey() ? t.completedNavLabel : t.navLabel;
    const selectedRating = ratingMode ? ratings[ratingKeys[step]] : null;
    title.textContent = t.title;
    intro.textContent = t.intro;
    stepTitle.textContent = t.step + " " + (step + 1) + " " + t.of + " 5";
    questionStep.textContent = (ratingMode ? (step + 1) + "/4" : "5/5");
    questionTitle.textContent = ratingMode ? t.questions[step] : t.commentTitle;
    progress.style.width = ((step + 1) / 5 * 100) + "%";
    ratingStep.hidden = !ratingMode;
    commentStep.hidden = ratingMode;
    backButton.disabled = step === 0 || sending;
    nextButton.hidden = !ratingMode || step === 4;
    submitButton.hidden = step !== 4;
    nextButton.textContent = t.next;
    backButton.textContent = t.back;
    submitButton.textContent = sending ? t.sending : t.send;
    closeButton.setAttribute("aria-label", t.close);
    commentLabel.textContent = t.commentLabel;
    comment.placeholder = t.placeholder;
    commentHint.textContent = t.commentHint;
    starsWrap.setAttribute("aria-label", ratingMode ? t.questions[step] : t.commentTitle);

    const stars = [...starsWrap.querySelectorAll(".pilot-feedback-star")];
    stars.forEach((star) => {
      const value = Number(star.dataset.rating);
      const active = selectedRating !== null && value <= selectedRating;
      star.classList.toggle("is-active", active);
      star.setAttribute("aria-checked", String(selectedRating === value));
      star.setAttribute("aria-label", value + "/5 · " + t.ratings[value - 1]);
      star.title = value + "/5 · " + t.ratings[value - 1];
      star.disabled = sending;
    });
    ratingHint.textContent = selectedRating
      ? t.ratings[selectedRating - 1]
      : t.low + "  ·  " + t.high;
    ratingHint.classList.toggle("is-selected", Boolean(selectedRating));
    counter.textContent = Array.from(comment.value).length + "/200 " + t.counter;
    status.textContent = "";
    status.className = "pilot-feedback-status";
    backButton.disabled = step === 0 || sending;
    nextButton.disabled = sending;
    submitButton.disabled = sending;
  }

  function resetSurvey() {
    Object.keys(ratings).forEach((key) => delete ratings[key]);
    step = 0;
    sending = false;
    comment.value = "";
    if (previewHost) { previewHost.replaceChildren(); previewHost.hidden = true; }
    status.textContent = "";
    contentPanel.hidden = false;
    successPanel.hidden = true;
    render();
  }

  trigger.addEventListener("click", (event) => {
    event.preventDefault();
    resetSurvey();
    if (hasCompletedSurvey()) {
      showAlreadySubmitted();
      try {
        const savedPreview = JSON.parse(localStorage.getItem("pilot-feedback-submitted-preview-v1") || "null");
        if (savedPreview && previewHost) renderSubmittedPreview(savedPreview);
      } catch {}
    }
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
    if (!hasCompletedSurvey()) starsWrap.querySelector(".pilot-feedback-star")?.focus();
  });

  closeButton.addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener("close", resetSurvey);

  starsWrap.addEventListener("click", (event) => {
    const star = event.target.closest(".pilot-feedback-star");
    if (!star || sending || step >= ratingKeys.length) return;
    const value = Number(star.dataset.rating);
    ratings[ratingKeys[step]] = value;
    const stars = [...starsWrap.querySelectorAll(".pilot-feedback-star")];
    stars.forEach((item, index) => {
      item.classList.toggle("is-active", index < value);
      item.classList.toggle("is-animating", index < value);
      item.setAttribute("aria-checked", String(index + 1 === value));
      window.setTimeout(() => item.classList.remove("is-animating"), 650 + index * 35);
    });
    render();
  });

  starsWrap.addEventListener("keydown", (event) => {
    const star = event.target.closest(".pilot-feedback-star");
    if (!star || !["ArrowLeft","ArrowRight","Home","End"].includes(event.key)) return;
    event.preventDefault();
    const current = Number(star.dataset.rating);
    const next = event.key === "Home" ? 1 : event.key === "End" ? 5 :
      Math.max(1, Math.min(5, current + (event.key === "ArrowRight" ? 1 : -1)));
    const target = starsWrap.querySelector('[data-rating="' + next + '"]');
    target?.click();
    target?.focus();
  });

  nextButton.addEventListener("click", () => {
    if (sending) return;
    if (!ratings[ratingKeys[step]]) {
      status.textContent = currentCopy().selectRating;
      status.classList.add("is-error");
      starsWrap.querySelector(".pilot-feedback-star")?.focus();
      return;
    }
    step = Math.min(4, step + 1);
    render();
    if (step === 4) comment.focus();
    else starsWrap.querySelector(".pilot-feedback-star")?.focus();
  });

  backButton.addEventListener("click", () => {
    if (sending || step === 0) return;
    step--;
    render();
    starsWrap.querySelector(".pilot-feedback-star")?.focus();
  });

  comment.addEventListener("input", () => {
    counter.textContent = Array.from(comment.value).length + "/200 " + currentCopy().counter;
  });

  function renderSubmittedPreview(payload) {
    if (!previewHost) return;
    const t = currentCopy();
    previewHost.replaceChildren();
    const heading = document.createElement("h4");
    heading.textContent = "Pregled poslane ocjene";
    previewHost.append(heading);
    const values = [payload.registration_ease,payload.instructions_clarity,payload.activity_submission_ease,payload.overall_experience];
    t.questions.forEach((question,index) => {
      const row = document.createElement("div");
      row.className = "pilot-feedback-preview-row";
      const label = document.createElement("span");
      label.textContent = question;
      const score = document.createElement("strong");
      score.textContent = values[index] + "/5 · " + t.ratings[values[index]-1];
      row.append(label,score);
      previewHost.append(row);
    });
    const noteLabel = document.createElement("strong");
    noteLabel.textContent = t.commentLabel;
    const note = document.createElement("p");
    note.className = "pilot-feedback-preview-note";
    note.textContent = payload.improvement_note || "Nije ostavljen komentar.";
    previewHost.append(noteLabel,note);
    previewHost.hidden = false;
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (sending) return;
    if (ratingKeys.some((key) => !ratings[key])) {
      status.textContent = currentCopy().selectRating;
      status.classList.add("is-error");
      return;
    }
    const improvementNote = comment.value.trim();
    if (Array.from(improvementNote).length > 200) {
      status.textContent = "Komentar može imati najviše 200 znakova.";
      status.classList.add("is-error");
      return;
    }
    sending = true;
    render();
    status.textContent = currentCopy().sending;
    try {
      const payload = {
        ...ratings,
        improvement_note: improvementNote,
        respondent_token: getRespondentToken(),
        language: language(),
        website: form.querySelector('[name="website"]')?.value || ""
      };
      const response = await fetch(apiUrl, {
        method: "POST",
        headers: {
          "apikey": SUPABASE_PUBLISHABLE_KEY,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });
      const result = await response.json().catch(() => ({}));
      if (response.status === 409 && result.already_submitted === true) {
        markSurveyCompleted();
        showAlreadySubmitted();
        successPanel.querySelector("button").focus();
        return;
      }
      if (!response.ok || result.ok !== true) {
        throw new Error(result.error || currentCopy().error);
      }
      markSurveyCompleted();
      try { localStorage.setItem("pilot-feedback-submitted-preview-v1", JSON.stringify({ registration_ease: payload.registration_ease, instructions_clarity: payload.instructions_clarity, activity_submission_ease: payload.activity_submission_ease, overall_experience: payload.overall_experience, improvement_note: payload.improvement_note })); } catch {}
      contentPanel.hidden = true;
      successPanel.hidden = false;
      renderSubmittedPreview(payload);
      successPanel.querySelector("h3").textContent = currentCopy().successTitle;
      successPanel.querySelector("p").textContent = currentCopy().successText;
      successPanel.querySelector("button").textContent = currentCopy().close;
      successPanel.querySelector("button").focus();
    } catch (error) {
      sending = false;
      render();
      status.textContent = error?.message || currentCopy().error;
      status.classList.add("is-error");
    }
  });

  successPanel.querySelector("button").addEventListener("click", () => dialog.close());
  window.addEventListener("race-language-change", () => {
    render();
    if (hasCompletedSurvey() && !successPanel.hidden) showAlreadySubmitted();
  });
  render();
})();