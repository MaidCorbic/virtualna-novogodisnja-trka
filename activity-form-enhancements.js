// Activity form wizard, review gate, local draft recovery and accessible upload drop zone.
(() => {
  "use strict";
  const form = document.querySelector("#activity-submit-form");
  if (!form) return;

  const field = (name) => form.elements.namedItem(name);
  const fieldset = form.querySelector("fieldset");
  const proofInput = field("proof");
  const methodSelect = field("submission_method");
  const noteInput = field("participant_note");
  const proofField = document.querySelector("#activity-proof-field");
  const progress = document.querySelector("#activity-form-progress");
  const draftKey = "vnt27-activity-draft-v2";
  const submitButton = form.querySelector('button[type="submit"]');
  let activeStep = 0;
  let previewConfirmed = false;

  const findLabel = (control) => control?.closest("label.registration-field");
  const codeLabel = findLabel(field("participant_code"));
  const tokenLabel = findLabel(field("access_token"));
  const emailAuth = document.querySelector("#activity-email-auth");
  const legacyAccess = document.querySelector("#activity-legacy-access");
  const activityFields = form.querySelector(".activity-submit-fields");
  const quickEntry = document.querySelector("#activity-quick-entry");
  const methodLabel = findLabel(methodSelect);
  const photoLabel = document.querySelector("#activity-participant-photo-field");
  const proofGuide = document.querySelector(".activity-proof-guide");
  const noteLabel = findLabel(noteInput);
  const declarationLabel = field("activity_declaration")?.closest("label.registration-check");
  if (!fieldset || !submitButton || !codeLabel || !tokenLabel || !legacyAccess || !activityFields || !methodLabel || !proofField || !photoLabel || !noteLabel || !declarationLabel) return;

  // Normalize the public participant code while keeping the private token unchanged.
  const codeInput = field("participant_code");
  if (codeInput) {
    codeInput.autocapitalize = "characters";
    codeInput.spellcheck = false;
    codeInput.addEventListener("blur", () => {
      codeInput.value = codeInput.value.toUpperCase().replace(/\s+/g, "");
    });
  }
  const tokenInput = field("access_token");
  const legacyMode = () => legacyAccess.open;
  const syncLegacyAccess = () => {
    const enabled = legacyMode();
    if (codeInput) { codeInput.disabled = !enabled; codeInput.required = enabled; }
    if (tokenInput) { tokenInput.disabled = !enabled; tokenInput.required = enabled; }
  };
  legacyAccess.addEventListener("toggle", syncLegacyAccess);
  syncLegacyAccess();
  const addFieldHint = (label, message, className) => {
    if (!label || label.querySelector("." + className)) return;
    const hint = document.createElement("small");
    hint.className = className;
    hint.textContent = message;
    label.append(hint);
  };
  addFieldHint(codeLabel, "Format koda: VNT27-000001. Slova se automatski pretvaraju u velika.", "activity-credential-hint");
  addFieldHint(tokenLabel, "Token je privatan i služi za potvrdu da si vlasnik prijave.", "activity-credential-hint");
  const noteCounter = document.createElement("span");
  noteCounter.className = "activity-note-counter";
  const updateNoteCounter = () => {
    if (!noteInput) return;
    noteCounter.textContent = noteInput.value.length + "/500 znakova";
    noteCounter.dataset.nearLimit = String(noteInput.value.length >= 450);
  };
  if (noteInput && noteLabel) {
    noteInput.insertAdjacentElement("afterend", noteCounter);
    noteInput.addEventListener("input", updateNoteCounter);
    updateNoteCounter();
  }

  const wizard = document.createElement("div");
  wizard.className = "activity-form-wizard";
  wizard.id = "activity-form-wizard";
  wizard.setAttribute("aria-label", "Obrazac za prijavu aktivnosti u tri koraka");
  wizard.hidden = true;

  const steps = [
    { title: "Podaci o aktivnosti", hint: "Za slanje uz dokaz unesi kod i token. Za ručni ili brzi unos odaberi učesnika sa liste." },
    { title: "Dokaz i dodatne informacije", hint: "Priloži dokaz ili izaberi ručni unos. Fotografija je opcionalna." },
    { title: "Pregled i potvrda", hint: "Provjeri sažetak i potvrdi slanje aktivnosti." }
  ];
  const panels = steps.map((step, index) => {
    const panel = document.createElement("section");
    panel.className = "activity-wizard-panel";
    panel.dataset.step = String(index + 1);
    panel.setAttribute("aria-labelledby", "activity-wizard-title-" + (index + 1));
    const heading = document.createElement("div");
    heading.className = "activity-wizard-panel__heading";
    const eyebrow = document.createElement("span");
    eyebrow.textContent = "KORAK 0" + (index + 1);
    const title = document.createElement("h3");
    title.id = "activity-wizard-title-" + (index + 1);
    title.textContent = step.title;
    const hint = document.createElement("p");
    hint.textContent = step.hint;
    heading.append(eyebrow, title, hint);
    panel.append(heading);
    return panel;
  });

  panels[0].append(legacyAccess, methodLabel, quickEntry, activityFields);
  if (proofGuide) panels[1].append(proofGuide);
  panels[1].append(proofField, photoLabel, noteLabel);
  panels[2].append(declarationLabel, submitButton);

  const nav = document.createElement("nav");
  nav.className = "activity-wizard-nav";
  nav.setAttribute("aria-label", "Kretanje kroz prijavu");
  nav.setAttribute("role", "group");
  const back = document.createElement("button");
  back.type = "button";
  back.className = "activity-wizard-nav__back";
  back.textContent = "Nazad";
  back.setAttribute("aria-label", "Vrati se na prethodni korak");
  const next = document.createElement("button");
  next.type = "button";
  next.className = "activity-wizard-nav__next";
  next.textContent = "Nastavi na dokaz";
  next.setAttribute("aria-label", "Nastavi na sljedeći korak");
  nav.append(back, next);
  panels.forEach((panel) => wizard.append(panel));
  wizard.append(nav);
  fieldset.insertBefore(wizard, fieldset.firstChild);
  if (progress) fieldset.insertBefore(progress, wizard);

  const progressCount = document.querySelector("#activity-form-progress-count");
  const progressBar = document.querySelector("#activity-form-progress-bar");
  const progressHint = document.querySelector("#activity-form-progress-hint");
  const progressSteps = [1,2,3].map((n) => document.querySelector("#activity-form-step-" + n));

  const updateWizardState = () => {
    form.dataset.wizardStep = String(activeStep + 1);
    panels.forEach((panel, index) => {
      panel.hidden = index !== activeStep;
    });
    // Keep navigation inside the visible step, directly after its fields.
    // This prevents the controls from appearing detached or below the form card.
    panels[activeStep].append(nav);
    nav.dataset.activeStep = String(activeStep + 1);
    const quick = methodSelect.value === "quick";
    const manual = methodSelect.value === "manual";
    back.hidden = activeStep === 0;
    next.hidden = activeStep === 2;
    next.textContent = quick ? "Nastavi na potvrdu" : activeStep === 0 ? (manual ? "Nastavi na napomenu" : "Nastavi na dokaz") : "Nastavi na potvrdu";
    if (progressCount) progressCount.textContent = quick ? (activeStep === 0 ? "1/2" : "2/2") : (activeStep + 1) + "/3";
    if (progressBar) progressBar.style.width = quick ? (activeStep === 0 ? "0%" : "100%") : (activeStep / 2 * 100) + "%";
    progressSteps.forEach((item, index) => {
      if (!item) return;
      item.hidden = quick && index === 1;
      if (item.hidden) return;
      const logicalIndex = quick ? (index === 0 ? 0 : 1) : index;
      const currentStep = quick ? (activeStep === 0 ? 0 : 1) : activeStep;
      item.dataset.state = logicalIndex < currentStep ? "complete" : logicalIndex === currentStep ? "current" : "pending";
      if (logicalIndex === currentStep) item.setAttribute("aria-current", "step");
      else item.removeAttribute("aria-current");
    });
    if (progressHint) progressHint.textContent = quick && activeStep === 0
      ? "Unesi ime i broj kilometara. Organizator će provjeriti prijavu."
      : manual && activeStep === 0
        ? "Unesi ime učesnika i podatke aktivnosti. E-mail potvrda nije potrebna."
        : manual && activeStep === 1
          ? "Dodaj napomenu od najmanje 10 znakova. Organizator odobrava ručni unos."
          : steps[activeStep].hint;
  };
  methodSelect.addEventListener("change", updateWizardState);
  // Keep the submission-method selector in step 1 for every method.
  // Participants must choose manual/quick before the credential fields are validated.
  panels[0].insertBefore(methodLabel, panels[0].firstChild.nextSibling);
  const syncMethodPlacement = () => {
    if (activeStep !== 0) showStep(0);
    updateWizardState();
  };
  methodSelect.addEventListener("change", syncMethodPlacement);


  const validateActiveStep = () => {
    const controls = [...panels[activeStep].querySelectorAll("input,select,textarea")].filter((control) => !control.disabled);
    const invalid = controls.find((control) => !control.checkValidity());
    if (invalid) {
      invalid.reportValidity();
      invalid.focus();
      return false;
    }
    if (activeStep === 1 && methodSelect.value !== "manual" && methodSelect.value !== "quick") {
      const review = document.querySelector("#activity-evidence-review");
      if (review?.dataset.checksComplete !== "true") {
        const message = document.querySelector("#activity-submit-message");
        if (message) message.textContent = "Prije nastavka potvrdi da se datum, vrsta aktivnosti i udaljenost jasno vide na dokazu.";
        document.querySelector("#activity-evidence-review")?.scrollIntoView({ behavior: "smooth", block: "center" });
        document.querySelector("#activity-evidence-check-date")?.focus();
        return false;
      }
    }
    return true;
  };

  const showStep = (index) => {
    activeStep = Math.max(0, Math.min(2, index));
    updateWizardState();
    const heading = panels[activeStep].querySelector("h3");
    heading?.setAttribute("tabindex", "-1");
    heading?.focus({ preventScroll: true });
    panels[activeStep].scrollIntoView({ behavior: "smooth", block: "start" });
  };

  back.addEventListener("click", () => showStep(methodSelect.value === "quick" ? 0 : activeStep - 1));
  next.addEventListener("click", () => {
    if (!validateActiveStep()) return;
    if (methodSelect.value === "quick" && activeStep === 0) showStep(2);
    else showStep(activeStep + 1);
  });

  form.addEventListener("activity-window-state", (event) => {
    const open = event.detail?.open === true;
    wizard.hidden = !open;
    if (progress) progress.hidden = !open;
    if (open) showStep(0);
  });
  // The activity controller dispatches this after central event settings resolve.
  wizard.hidden = true;
  if (progress) progress.hidden = true;
  updateWizardState();

  // Safe draft: only activity text fields; never participant credentials, evidence or photos.
  const draftFields = ["activity_type","distance_km","activity_date","submission_method","participant_note"];
  const draftBanner = document.createElement("aside");
  draftBanner.className = "activity-draft-banner";
  draftBanner.hidden = true;
  draftBanner.setAttribute("aria-live", "polite");
  draftBanner.innerHTML = '<div><strong>Pronađen je nedovršen unos</strong><p>Možeš nastaviti gdje si stao/la. Kod, token, dokaz i fotografiju potrebno je ponovo unijeti ili priložiti.</p></div><div class="activity-draft-actions"><button type="button" data-draft-restore>Nastavi unos</button><button type="button" data-draft-discard>Odbaci</button></div>';
  form.parentNode.insertBefore(draftBanner, form);

  const clearDraft = () => {
    try { sessionStorage.removeItem(draftKey); } catch {}
    draftBanner.hidden = true;
  };
  const readDraft = () => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(draftKey) || "null");
      if (!saved || typeof saved !== "object" || Date.now() - Number(saved.savedAt || 0) > 12 * 60 * 60 * 1000) {
        sessionStorage.removeItem(draftKey);
        return null;
      }
      return saved;
    } catch { return null; }
  };
  const saveDraft = () => {
    const values = {};
    draftFields.forEach((name) => {
      const control = field(name);
      if (control) values[name] = String(control.value || "");
    });
    if (!values.activity_type && !values.distance_km && !values.activity_date && !values.participant_note) {
      clearDraft();
      return;
    }
    try { sessionStorage.setItem(draftKey, JSON.stringify({ savedAt: Date.now(), values })); } catch {}
  };
  const savedDraft = readDraft();
  const hasSavedDraft = Boolean(savedDraft?.values && typeof savedDraft.values === "object");
  draftBanner.hidden = true;
  form.addEventListener("activity-window-state", (event) => {
    draftBanner.hidden = !(event.detail?.open === true && hasSavedDraft);
  });
  draftBanner.querySelector("[data-draft-restore]").addEventListener("click", () => {
    draftFields.forEach((name) => {
      const control = field(name);
      if (control && Object.prototype.hasOwnProperty.call(savedDraft.values, name)) control.value = savedDraft.values[name];
    });
    methodSelect.dispatchEvent(new Event("change", { bubbles: true }));
    draftFields.forEach((name) => field(name)?.dispatchEvent(new Event("input", { bubbles: true })));
    draftBanner.hidden = true;
    showStep(0);
    const hint = document.querySelector("#activity-form-progress-hint");
    if (hint) hint.textContent = "Sačuvani podaci su vraćeni. Ponovo priloži dokaz ako je odabran taj način prijave.";
  });
  draftBanner.querySelector("[data-draft-discard]").addEventListener("click", clearDraft);
  form.addEventListener("input", saveDraft);
  form.addEventListener("change", saveDraft);
  document.addEventListener("activity-submission-success", clearDraft);

  // Accessible drag-and-drop; the existing file controller remains responsible for validation and preview.
  if (proofField && proofInput) {
    proofField.classList.add("activity-proof-dropzone");
    const hint = document.createElement("p");
    hint.className = "activity-proof-dropzone-hint";
    hint.textContent = "Odaberi fajl ili ga prevuci u ovo polje.";
    proofField.append(hint);
    proofField.addEventListener("dragover", (event) => {
      event.preventDefault();
      proofField.classList.add("is-dragging");
    });
    ["dragleave","dragend"].forEach((name) => proofField.addEventListener(name, () => proofField.classList.remove("is-dragging")));
    proofField.addEventListener("drop", (event) => {
      event.preventDefault();
      proofField.classList.remove("is-dragging");
      const file = event.dataTransfer?.files?.[0];
      if (!file) return;
      const transfer = new DataTransfer();
      transfer.items.add(file);
      proofInput.files = transfer.files;
      proofInput.dispatchEvent(new Event("change", { bubbles: true }));
      proofInput.focus();
    });
  }

  // Final review is registered before the submission controller, so the first submit cannot reach the backend.
  const review = document.createElement("section");
  review.className = "activity-final-review";
  review.hidden = true;
  review.setAttribute("aria-labelledby", "activity-final-review-title");
  review.innerHTML = '<div class="activity-final-review__top"><div><span class="activity-final-review__eyebrow">POSLJEDNJA PROVJERA</span><h3 id="activity-final-review-title">Pregled tvoje prijave</h3><p>Provjeri podatke prije slanja aktivnosti.</p></div><span class="activity-final-review__badge">Pregled</span></div><dl class="activity-final-review__details"></dl><p class="activity-final-review__notice">Nakon slanja aktivnost ide na pregled organizatora. Kilometri se dodaju rezultatima tek nakon odobrenja.</p><button class="activity-final-review__edit" type="button">Vrati se na izmjene</button>';
  panels[2].insertBefore(review, submitButton);
  const details = review.querySelector("dl");
  const addDetail = (label, value) => {
    const wrapper = document.createElement("div");
    const term = document.createElement("dt");
    const description = document.createElement("dd");
    term.textContent = label;
    description.textContent = value || "—";
    wrapper.append(term, description);
    details.append(wrapper);
  };
  const hideReview = () => {
    previewConfirmed = false;
    review.hidden = true;
    if (submitButton) submitButton.textContent = "POŠALJI AKTIVNOST";
  };
  review.querySelector("button").addEventListener("click", () => {
    hideReview();
    showStep(0);
    field("activity_type")?.focus();
  });
  form.addEventListener("input", () => { if (previewConfirmed) hideReview(); });
  form.addEventListener("change", () => { if (previewConfirmed) hideReview(); });

  form.addEventListener("submit", (event) => {
    if (previewConfirmed) return;
    if (activeStep < 2) {
      event.preventDefault();
      if (validateActiveStep()) showStep(activeStep + 1);
      return;
    }
    if (!validateActiveStep() || !form.reportValidity()) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    details.replaceChildren();
    const activity = field("activity_type");
    const dateValue = field("activity_date")?.value || "";
    let dateLabel = dateValue;
    if (dateValue) dateLabel = new Intl.DateTimeFormat("bs-BA", { dateStyle: "long" }).format(new Date(dateValue + "T12:00:00"));
    addDetail("Vrsta aktivnosti", activity?.selectedOptions?.[0]?.textContent?.trim() || "Aktivnost");
    addDetail("Datum", dateLabel);
    addDetail("Udaljenost", String(field("distance_km")?.value || "—") + " km");
    const manual = methodSelect.value === "manual";
    const quick = methodSelect.value === "quick";
    const file = proofInput.files?.[0];
    if (manual || quick) addDetail("Učesnik", String(field("participant_name")?.value || "").trim());
    addDetail("Način prijave", quick ? "Brzi unos — čeka provjeru organizatora" : manual ? "Ručni unos — čeka provjeru organizatora" : "Dokaz: " + (file?.name || "Priloženi dokaz"));
    if (manual && noteInput.value.trim()) addDetail("Napomena", noteInput.value.trim());
    if (!manual && !quick) addDetail("Kontrola dokaza", "Datum, vrsta aktivnosti i udaljenost potvrđeni");
    const reviewNotice = review.querySelector(".activity-final-review__notice");
    if (reviewNotice) reviewNotice.textContent = quick
      ? "Brzi unos će provjeriti organizator. Kilometri se dodaju rezultatima tek nakon odobrenja."
      : "Aktivnost ide na pregled organizatora. Kilometri se dodaju rezultatima tek nakon odobrenja.";
    previewConfirmed = true;
    review.hidden = false;
    submitButton.textContent = "POTVRDI I POŠALJI";
    review.scrollIntoView({ behavior: "smooth", block: "center" });
  });

  form.addEventListener("reset", () => window.setTimeout(() => {
    hideReview();
    clearDraft();
    showStep(0);
  }, 0));
})();
