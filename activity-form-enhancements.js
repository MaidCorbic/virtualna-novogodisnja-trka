// Activity submission experience: review-before-send, safe session draft and upload drop zone.
(() => {
  "use strict";

  const form = document.querySelector("#activity-submit-form");
  if (!form) return;

  const field = (name) => form.elements.namedItem(name);
  const submitButton = form.querySelector('button[type="submit"]');
  const proofInput = field("proof");
  const methodSelect = field("submission_method");
  const noteInput = field("participant_note");
  const proofField = document.querySelector("#activity-proof-field");
  const draftKey = "vnt27-activity-draft-v1";
  let previewConfirmed = false;

  // A draft contains only non-secret text fields. Never persist access tokens, codes, files or photos.
  const draftFields = ["activity_type", "distance_km", "activity_date", "submission_method", "participant_note"];
  const draftBanner = document.createElement("aside");
  draftBanner.className = "activity-draft-banner";
  draftBanner.hidden = true;
  draftBanner.setAttribute("aria-live", "polite");
  draftBanner.innerHTML = '<div><strong>Pronađen je nedovršen unos</strong><p>Možeš nastaviti gdje si stao/la. Dokaz i fotografiju potrebno je ponovo priložiti.</p></div><div class="activity-draft-actions"><button type="button" data-draft-restore>Nastavi unos</button><button type="button" data-draft-discard>Odbaci</button></div>';
  form.parentNode.insertBefore(draftBanner, form);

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

  const draft = readDraft();
  if (draft && draft.values && typeof draft.values === "object") draftBanner.hidden = false;

  const saveDraft = () => {
    const values = {};
    draftFields.forEach((name) => {
      const control = field(name);
      if (control) values[name] = String(control.value || "");
    });
    if (!values.activity_type && !values.distance_km && !values.activity_date && !values.participant_note) { clearDraft(); return; }
    try { sessionStorage.setItem(draftKey, JSON.stringify({ savedAt: Date.now(), values })); } catch {}
  };

  const clearDraft = () => {
    try { sessionStorage.removeItem(draftKey); } catch {}
    draftBanner.hidden = true;
  };

  draftBanner.querySelector("[data-draft-restore]").addEventListener("click", () => {
    draftFields.forEach((name) => {
      const control = field(name);
      if (control && Object.prototype.hasOwnProperty.call(draft.values, name)) control.value = draft.values[name];
    });
    methodSelect?.dispatchEvent(new Event("change", { bubbles: true }));
    draftFields.forEach((name) => field(name)?.dispatchEvent(new Event("input", { bubbles: true })));
    draftBanner.hidden = true;
    const hint = document.querySelector("#activity-form-progress-hint");
    if (hint) hint.textContent = "Sačuvani podaci su vraćeni. Ponovo priloži dokaz ako je odabran taj način prijave.";
    form.scrollIntoView({ behavior: "smooth", block: "start" });
  });
  draftBanner.querySelector("[data-draft-discard]").addEventListener("click", clearDraft);

  form.addEventListener("input", saveDraft);
  form.addEventListener("change", saveDraft);
  document.addEventListener("activity-submission-success", clearDraft);

  // Add an accessible drag-and-drop target while keeping the native file input as the source of truth.
  if (proofField && proofInput) {
    proofField.classList.add("activity-proof-dropzone");
    const dropHint = document.createElement("p");
    dropHint.className = "activity-proof-dropzone-hint";
    dropHint.textContent = "Odaberi fajl ili ga prevuci u ovo polje.";
    proofField.append(dropHint);
    proofField.addEventListener("dragover", (event) => {
      event.preventDefault();
      proofField.classList.add("is-dragging");
    });
    ["dragleave", "dragend"].forEach((name) => proofField.addEventListener(name, () => proofField.classList.remove("is-dragging")));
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

  // Build the review card with DOM text nodes (no participant-entered HTML is interpreted).
  const review = document.createElement("section");
  review.className = "activity-final-review";
  review.hidden = true;
  review.setAttribute("aria-labelledby", "activity-final-review-title");
  review.innerHTML = '<div class="activity-final-review__top"><div><span class="activity-final-review__eyebrow">POSLJEDNJA PROVJERA</span><h3 id="activity-final-review-title">Pregled tvoje prijave</h3><p>Provjeri podatke prije nego što ih pošalješ organizatoru.</p></div><span class="activity-final-review__badge">Pregled</span></div><dl class="activity-final-review__details"></dl><p class="activity-final-review__notice">Slanje ne znači automatsko odobrenje. Kilometri se računaju tek nakon pregleda organizatora.</p><button class="activity-final-review__edit" type="button">Vrati se na izmjene</button>';
  const submitParent = submitButton?.parentNode;
  if (submitParent && submitButton) submitParent.insertBefore(review, submitButton);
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
    form.dataset.previewConfirmed = "false";
    review.hidden = true;
    if (submitButton) submitButton.textContent = "POŠALJI AKTIVNOST NA PROVJERU";
  };
  review.querySelector("button").addEventListener("click", () => {
    hideReview();
    field("activity_type")?.focus();
  });

  form.addEventListener("input", () => {
    if (previewConfirmed) hideReview();
  });
  form.addEventListener("change", () => {
    if (previewConfirmed) hideReview();
  });

  form.addEventListener("submit", (event) => {
    if (previewConfirmed) return;

    // Let the existing submission controller display its detailed validation errors.
    const manual = methodSelect?.value === "manual";
    const file = proofInput?.files?.[0];
    const checksComplete = document.querySelector("#activity-evidence-review")?.dataset.checksComplete === "true";
    const proofReady = manual
      ? String(noteInput?.value || "").trim().length >= 10
      : Boolean(file && file.size > 0 && file.size <= 10 * 1024 * 1024 && checksComplete);
    if (!form.reportValidity() || !proofReady) return;

    event.preventDefault();
    event.stopImmediatePropagation();
    details.replaceChildren();
    const activity = field("activity_type");
    const activityLabel = activity?.selectedOptions?.[0]?.textContent?.trim() || "Aktivnost";
    const dateValue = field("activity_date")?.value || "";
    let dateLabel = dateValue;
    if (dateValue) {
      const date = new Date(dateValue + "T12:00:00");
      dateLabel = new Intl.DateTimeFormat("bs-BA", { dateStyle: "long" }).format(date);
    }
    addDetail("Vrsta aktivnosti", activityLabel);
    addDetail("Datum", dateLabel);
    addDetail("Udaljenost", String(field("distance_km")?.value || "—") + " km");
    addDetail("Način prijave", manual ? "Ručni unos – dodatna provjera" : "Dokaz: " + file.name);
    if (manual && noteInput?.value.trim()) addDetail("Napomena", noteInput.value.trim());
    if (!manual) addDetail("Kontrola dokaza", "Datum, vrsta aktivnosti i udaljenost potvrđeni");

    previewConfirmed = true;
    form.dataset.previewConfirmed = "true";
    review.hidden = false;
    if (submitButton) submitButton.textContent = "POTVRDI I POŠALJI NA PREGLED";
    review.scrollIntoView({ behavior: "smooth", block: "center" });
  });

  // Restore the normal state after the form's successful reset.
  form.addEventListener("reset", () => window.setTimeout(hideReview, 0));
})();
