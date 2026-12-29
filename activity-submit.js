// Sequential activity submissions plus a private, local evidence preflight preview.
import { raceSupabase } from "./supabase-client.js";
import { getSarajevoDateKey, isDateWithinRange, loadEventSettings } from "./event-config.js";
import { savePendingActivity, syncPendingActivities } from "./activity-offline-queue.js";

const t = (value) => window.raceTranslate ? window.raceTranslate(value) : value;

// Only quick/manual entries sync automatically; evidence entries need fresh participant credentials.
const syncOfflineActivityQueue = async ({ withCurrentCredentials = false } = {}) => {
  try {
    const form = document.querySelector("#activity-submit-form");
    const credentials = withCurrentCredentials && form ? {
      participant_code: String(form.elements.namedItem("participant_code")?.value || "").trim().toUpperCase(),
      access_token: String(form.elements.namedItem("access_token")?.value || "").trim(),
      email_session_token: String(form.elements.namedItem("email_session_token")?.value || "").trim()
    } : {};
    const result = await syncPendingActivities(raceSupabase, credentials);
    if (result.sent || result.remaining || result.rejected) window.dispatchEvent(new CustomEvent("activity-offline-queue-synced", { detail: result }));
    const status = document.querySelector("#activity-offline-queue-status");
    if (status) {
      status.closest(".activity-offline-queue")?.classList.remove("has-error");
      const hasPending = Number(result.remaining) > 0;
      status.closest(".activity-offline-queue")?.classList.toggle("has-pending", hasPending);
      status.closest(".activity-offline-queue")?.classList.toggle("is-empty", !hasPending);
      const syncButton = document.querySelector("#activity-offline-sync");
      if (syncButton) syncButton.hidden = !hasPending;
      if (hasPending) {
        const authHint = result.needsAuth ? "; za prijavu s dokazom potvrdi identitet u obrascu." : "";
        const failureHint = result.failure ? " Razlog: " + result.failure : "";
        const rejectedHint = result.rejected ? " " + result.rejected + " odbijenih prijava izdvojeno je iz reda; detalji su sačuvani na ovom uređaju." : "";
        status.textContent = result.remaining + " sačuvanih prijava čeka slanje" + authHint + failureHint + rejectedHint;
      } else {
        const sentHint = result.sent ? "Uspješno poslano: " + result.sent + ". " : "";
        const rejectedHint = result.rejectedTotal ? result.rejectedTotal + " odbijenih prijava sačuvano je odvojeno na ovom uređaju; nisu ponovo slane." : "";
        status.textContent = sentHint + (rejectedHint || "Nema prijava koje čekaju slanje.");
      }
    }
    return result;
  } catch (error) {
    console.warn("Offline activity queue could not be checked.", error);
    const status = document.querySelector("#activity-offline-queue-status");
    if (status) {
      status.textContent = "Ne možemo provjeriti sačuvane prijave: " + (error?.message || "privremena greška.");
      status.closest(".activity-offline-queue")?.classList.remove("is-empty");
      status.closest(".activity-offline-queue")?.classList.add("has-error");
    }
    return { sent: 0, remaining: 0, needsAuth: 0, failure: error?.message || "Privremena greška." };
  }
};
window.addEventListener("online", syncOfflineActivityQueue);
if (navigator.onLine) void syncOfflineActivityQueue();
// Keep the actual submission form before the long proof examples so participants see the action first.
const submissionCard = document.querySelector("#dostava-aktivnosti");
const proofGuide = document.querySelector(".activity-proof-guide");
if (submissionCard && proofGuide && submissionCard.parentElement === proofGuide.parentElement) {
  proofGuide.parentElement.insertBefore(submissionCard, proofGuide);
}

const form = document.querySelector("#activity-submit-form");

if (form) {
  const fieldset = form.querySelector("fieldset");
  const message = document.querySelector("#activity-submit-message");
  const result = document.querySelector("#activity-submit-result");
  const button = form.querySelector('button[type="submit"]');
  const buttonOriginalLabel = button?.textContent?.trim() || "POŠALJI AKTIVNOST";

  // Mobile-friendly validation: bring the first invalid field into view and focus it.
  let firstInvalidField = null;
  form.addEventListener("invalid", (event) => {
    if (!firstInvalidField) firstInvalidField = event.target;
    window.requestAnimationFrame(() => {
      firstInvalidField?.scrollIntoView?.({ behavior: "smooth", block: "center" });
      firstInvalidField?.focus?.({ preventScroll: true });
    });
  }, true);

  // The current Supabase Functions upload API does not expose byte-level upload
  // progress. Show an honest indeterminate transfer state rather than inventing %.
  const uploadProgress = document.createElement("div");
  uploadProgress.className = "activity-upload-progress";
  uploadProgress.hidden = true;
  uploadProgress.setAttribute("role", "status");
  uploadProgress.setAttribute("aria-live", "polite");
  const uploadProgressLabel = document.createElement("p");
  uploadProgressLabel.className = "activity-upload-progress__label";
  const uploadProgressTrack = document.createElement("div");
  uploadProgressTrack.className = "activity-upload-progress__track";
  uploadProgressTrack.setAttribute("role", "progressbar");
  uploadProgressTrack.setAttribute("aria-label", t("Slanje fotografije"));
  uploadProgressTrack.setAttribute("aria-valuetext", t("Slanje je u toku"));
  const uploadProgressBar = document.createElement("span");
  uploadProgressBar.className = "activity-upload-progress__bar";
  uploadProgressTrack.append(uploadProgressBar);
  uploadProgress.append(uploadProgressLabel, uploadProgressTrack);
  button?.insertAdjacentElement("afterend", uploadProgress);
  const setUploadProgress = (text, visible = true) => {
    uploadProgressLabel.textContent = t(text);
    uploadProgress.hidden = !visible;
  };

  // Keep the screen awake only while a participant-initiated submission is in progress.
  // Screen Wake Lock is optional and may be unavailable or denied by the browser.
  let submissionWakeLock = null;
  let submissionInProgress = false;
  const acquireSubmissionWakeLock = async () => {
    if (!("wakeLock" in navigator) || document.visibilityState !== "visible" || !submissionInProgress) return;
    try {
      const lock = await navigator.wakeLock.request("screen");
      if (!submissionInProgress) {
        await lock.release();
        return;
      }
      submissionWakeLock = lock;
      lock.addEventListener("release", () => {
        if (submissionWakeLock === lock) submissionWakeLock = null;
      }, { once: true });
    } catch (_) {
      // Unsupported or denied: submission continues normally.
    }
  };
  const releaseSubmissionWakeLock = () => {
    const lock = submissionWakeLock;
    submissionWakeLock = null;
    if (lock) void lock.release().catch(() => {});
  };
  document.addEventListener("visibilitychange", () => {
    if (submissionInProgress && document.visibilityState === "visible" && !submissionWakeLock) {
      void acquireSubmissionWakeLock();
    }
  });
  // The offline outbox is a separate status strip below the submission card,
  // not another element inside the activity form.
  const offlineQueuePanel = document.createElement("section");
  offlineQueuePanel.className = "activity-offline-queue";
  offlineQueuePanel.setAttribute("aria-label", "Status sačuvanih prijava");
  const offlineQueueStatus = document.createElement("p");
  offlineQueueStatus.id = "activity-offline-queue-status";
  offlineQueueStatus.setAttribute("role", "status");
  offlineQueueStatus.setAttribute("aria-live", "polite");
  offlineQueueStatus.textContent = "Provjeravamo sačuvane prijave…";
  const offlineSyncButton = document.createElement("button");
  offlineSyncButton.type = "button";
  offlineSyncButton.id = "activity-offline-sync";
  offlineSyncButton.className = "activity-submit-button";
  offlineSyncButton.textContent = "POŠALJI SAČUVANE PRIJAVE";
  offlineSyncButton.hidden = true;
  offlineQueuePanel.append(offlineQueueStatus, offlineSyncButton);
  const submissionCard = document.querySelector("#dostava-aktivnosti");
  if (submissionCard?.parentElement) submissionCard.insertAdjacentElement("afterend", offlineQueuePanel);
  else form.insertAdjacentElement("afterend", offlineQueuePanel);
  offlineSyncButton.addEventListener("click", async () => {
    if (!navigator.onLine) { offlineQueueStatus.textContent = "Nema internet veze. Prijave ostaju sačuvane na ovom uređaju."; return; }
    offlineSyncButton.disabled = true;
    offlineQueueStatus.textContent = "Provjeravamo identitet i šaljemo sačuvane prijave…";
    await syncOfflineActivityQueue({ withCurrentCredentials: true });
    offlineSyncButton.disabled = false;
  });
  void syncOfflineActivityQueue();
  const methodSelect = form.elements.namedItem("submission_method");
  const proofField = document.querySelector("#activity-proof-field");
  const proofInput = form.elements.namedItem("proof");
  const noteInput = form.elements.namedItem("participant_note");
  const noteLabel = document.querySelector("#activity-note-label");
  const manualNoteHelp = document.querySelector("#activity-manual-note-help");
  const emailAuth = document.querySelector("#activity-email-auth");
  const legacyAccess = document.querySelector("#activity-legacy-access");
  const activityEmail = form.elements.namedItem("activity_email");
  const emailCode = form.elements.namedItem("activity_email_code");
  const emailSessionToken = form.elements.namedItem("email_session_token");
  const emailSendButton = document.querySelector("#activity-email-send");
  const emailVerifyButton = document.querySelector("#activity-email-verify");
  const emailRevokeButton = document.querySelector("#activity-email-revoke");
  const emailCodeStep = document.querySelector("#activity-email-code-step");
  const emailStatus = document.querySelector("#activity-email-status");
  let emailChallengeId = "";
  let pendingRequestSignature = "";
  let pendingRequestId = "";
  const setEmailStatus = (text, error = false) => {
    if (!emailStatus) return;
    emailStatus.textContent = t(text);
    emailStatus.dataset.state = error ? "error" : "info";
  };
  const revokeEmailSession = async (sessionToken, silent = false) => {
    if (!sessionToken) return true;
    try {
      const { data, error } = await raceSupabase.functions.invoke("activity-email-auth", {
        body: { action: "revoke", session_token: sessionToken }
      });
      if (error) throw error;
      if (!data?.success) throw new Error(data?.error || "Sesiju trenutno nije moguće završiti.");
      if (emailSessionToken?.value === sessionToken) emailSessionToken.value = "";
      if (emailRevokeButton) emailRevokeButton.hidden = true;
      if (activityEmail) activityEmail.readOnly = false;
      return true;
    } catch (error) {
      if (!silent) setEmailStatus(error?.message || "Sesiju trenutno nije moguće završiti. Pokušaj ponovo.", true);
      return false;
    }
  };
  const resetEmailVerification = () => {
    const previousSessionToken = String(emailSessionToken?.value || "");
    if (previousSessionToken) void revokeEmailSession(previousSessionToken, true);
    emailChallengeId = "";
    if (emailSessionToken) emailSessionToken.value = "";
    if (emailCode) { emailCode.value = ""; emailCode.disabled = true; emailCode.required = false; }
    if (emailCodeStep) emailCodeStep.hidden = true;
    if (emailVerifyButton) emailVerifyButton.disabled = true;
    if (emailRevokeButton) emailRevokeButton.hidden = true;
    if (activityEmail) {
      activityEmail.readOnly = false;
      activityEmail.setCustomValidity(legacyAccess?.open ? "" : t("Potvrdi e-mail adresu ili otvori opciju za kod i token."));
    }
  };
  legacyAccess?.addEventListener("toggle", () => {
    resetEmailVerification();
    if (activityEmail) {
      activityEmail.disabled = legacyAccess.open;
      activityEmail.required = !legacyAccess.open;
      activityEmail.setCustomValidity(legacyAccess.open ? "" : t("Potvrdi e-mail adresu ili otvori opciju za kod i token."));
    }
    if (legacyAccess.open) setEmailStatus("Koristiš postojeći kod i token. E-mail potvrda nije potrebna.");
    else setEmailStatus("Unesi registrovani e-mail i zatraži jednokratni kod.");
  });
  activityEmail?.addEventListener("input", () => {
    if (emailSessionToken?.value || emailChallengeId) {
      resetEmailVerification();
      setEmailStatus("E-mail adresa je promijenjena. Zatraži novi kod.");
    }
    if (!legacyAccess?.open) activityEmail.setCustomValidity(t("Potvrdi e-mail adresu ili otvori opciju za kod i token."));
  });
  emailSendButton?.addEventListener("click", async () => {
    const email = String(activityEmail?.value || "").trim().toLowerCase();
    activityEmail?.setCustomValidity("");
    if (!activityEmail?.checkValidity()) { activityEmail?.reportValidity(); activityEmail?.focus(); return; }
    activityEmail?.setCustomValidity(t("Potvrdi e-mail adresu ili otvori opciju za kod i token."));
    emailSendButton.disabled = true;
    setEmailStatus("Šaljemo kod na registrovanu e-mail adresu…");
    try {
      const { data, error } = await raceSupabase.functions.invoke("activity-email-auth", { body: { action: "request", email } });
      if (error) throw error;
      if (!data?.success) throw new Error(data?.error || t("Kod trenutno nije moguće poslati."));
      emailChallengeId = data.challenge_id || "";
      if (emailChallengeId) {
        if (emailCodeStep) emailCodeStep.hidden = false;
        if (emailCode) { emailCode.disabled = false; emailCode.required = true; emailCode.focus(); }
        if (emailVerifyButton) emailVerifyButton.disabled = false;
        setEmailStatus(data.message || "Ako postoji odobrena prijava s ovom adresom, kod je poslan. Provjeri i neželjenu poštu.");
      } else {
        setEmailStatus(data.message || "Ako postoji odobrena prijava s ovom adresom, kod je poslan. Provjeri i neželjenu poštu.");
      }
    } catch (error) {
      let messageText = error?.message || "Kod trenutno nije moguće poslati.";
      try { const payload = await error?.context?.json?.(); if (payload?.error) messageText = payload.error; } catch {}
      setEmailStatus(messageText, true);
    } finally {
      emailSendButton.disabled = false;
    }
  });
  emailVerifyButton?.addEventListener("click", async () => {
    const code = String(emailCode?.value || "").trim();
    if (!emailChallengeId || !/^[0-9]{6}$/.test(code)) { emailCode?.setCustomValidity(t("Unesi šestocifreni kod iz e-maila.")); emailCode?.reportValidity(); return; }
    emailCode?.setCustomValidity("");
    emailVerifyButton.disabled = true;
    setEmailStatus("Provjeravamo kod…");
    try {
      const { data, error } = await raceSupabase.functions.invoke("activity-email-auth", { body: { action: "verify", challenge_id: emailChallengeId, code } });
      if (error) throw error;
      if (!data?.success || !data?.session_token) throw new Error(data?.error || t("Kod nije moguće potvrditi."));
      emailSessionToken.value = data.session_token;
      emailChallengeId = "";
      if (emailRevokeButton) emailRevokeButton.hidden = false;
      emailCode.disabled = true;
      emailCode.required = false;
      activityEmail.readOnly = true;
      activityEmail.setCustomValidity("");
      setEmailStatus("E-mail je potvrđen. Sada možeš nastaviti s prijavom aktivnosti.");
      form.dispatchEvent(new Event("change", { bubbles: true }));
    } catch (error) {
      let messageText = error?.message || "Kod nije moguće potvrditi.";
      try { const payload = await error?.context?.json?.(); if (payload?.error) messageText = payload.error; } catch {}
      setEmailStatus(messageText, true);
      emailVerifyButton.disabled = false;
    }
  });
  emailRevokeButton?.addEventListener("click", async () => {
    const sessionToken = String(emailSessionToken?.value || "");
    if (!sessionToken) {
      if (emailRevokeButton) emailRevokeButton.hidden = true;
      return;
    }
    emailRevokeButton.disabled = true;
    setEmailStatus("Završavamo potvrđenu e-mail sesiju…");
    const revoked = await revokeEmailSession(sessionToken, false);
    emailRevokeButton.disabled = false;
    if (revoked) {
      if (emailCode) { emailCode.value = ""; emailCode.disabled = true; emailCode.required = false; }
      if (emailCodeStep) emailCodeStep.hidden = true;
      if (emailVerifyButton) emailVerifyButton.disabled = true;
      if (activityEmail) activityEmail.setCustomValidity(t("Potvrdi e-mail adresu ili otvori opciju za kod i token."));
      setEmailStatus("E-mail sesija je završena. Za novu prijavu aktivnosti ponovo potvrdi e-mail.");
    }
  });
  if (activityEmail && !legacyAccess?.open) activityEmail.setCustomValidity(t("Potvrdi e-mail adresu ili otvori opciju za kod i token."));


  const evidenceReview = document.querySelector("#activity-evidence-review");
  const evidenceStatus = document.querySelector("#activity-evidence-review-status");
  const evidenceFileName = document.querySelector("#activity-evidence-file-name");
  const evidenceFileMeta = document.querySelector("#activity-evidence-file-meta");
  const evidencePreview = document.querySelector("#activity-evidence-preview-content");
  const evidencePlaceholder = document.querySelector("#activity-evidence-preview-placeholder");
  const evidenceOpen = document.querySelector("#activity-evidence-open");
  const evidenceRemove = document.querySelector("#activity-evidence-remove");
  const evidenceCount = document.querySelector("#activity-evidence-review-count");
  const evidenceProgress = document.querySelector("#activity-evidence-review-progress");
  const evidenceProgressText = document.querySelector("#activity-evidence-review-progress-text");
  const evidenceChecks = [
    document.querySelector("#activity-evidence-check-date"),
    document.querySelector("#activity-evidence-check-type"),
    document.querySelector("#activity-evidence-check-distance")
  ].filter(Boolean);

  const MAX_PROOF_BYTES = 10 * 1024 * 1024;
  const MIME_BY_EXTENSION = {
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    png: "image/png",
    webp: "image/webp",
    pdf: "application/pdf"
  };
  let evidenceObjectUrl = null;
  let validEvidence = false;
  let evidenceStatusKey = "";
  let evidenceKindKey = "";
  let evidenceFileBytes = 0;

  const formatFileSize = (bytes) => {
    const value = new Intl.NumberFormat(document.documentElement.lang || "bs", {
      maximumFractionDigits: 1
    }).format(bytes / (1024 * 1024));
    return value + " MB";
  };

  const refreshEvidenceFileMeta = () => {
    if (!evidenceFileMeta || !evidenceKindKey) return;
    evidenceFileMeta.textContent = t(evidenceKindKey) + " · " + formatFileSize(evidenceFileBytes);
  };

  const revokeEvidenceUrl = () => {
    if (!evidenceObjectUrl) return;
    URL.revokeObjectURL(evidenceObjectUrl);
    evidenceObjectUrl = null;
  };

  const setEvidenceStatus = (key, state) => {
    evidenceStatusKey = key;
    if (evidenceStatus) {
      evidenceStatus.textContent = t(key);
      evidenceStatus.dataset.state = state || "ready";
    }
  };

  const updateEvidenceChecklist = () => {
    const checkedCount = evidenceChecks.filter((checkbox) => checkbox.checked).length;
    const totalChecks = evidenceChecks.length || 3;
    const allChecked = totalChecks === 3 && checkedCount === 3 && validEvidence;
    const percent = Math.round((checkedCount / totalChecks) * 100);
    const checklist = evidenceReview?.querySelector(".activity-evidence-checklist");
    const progressTrack = evidenceProgress?.parentElement;
    const checklistHeading = checklist?.querySelector(".activity-evidence-checklist__heading strong");

    // Mirror the real checkbox state onto each visible card for reliable CSS styling.
    evidenceChecks.forEach((checkbox, index) => {
      const card = checkbox.closest(".activity-evidence-check");
      if (!card) return;
      card.dataset.checked = String(checkbox.checked);
      card.dataset.step = String(index + 1);
      card.setAttribute("aria-label", checkbox.closest("label")?.innerText?.replace(/\\s+/g, " ").trim() || "");
    });

    if (checklist) {
      checklist.dataset.state = allChecked ? "complete" : checkedCount ? "progress" : "idle";
      checklist.setAttribute("role", "group");
      if (checklistHeading) checklist.setAttribute("aria-label", checklistHeading.textContent.trim());
    }
    if (evidenceCount) {
      evidenceCount.textContent = checkedCount + "/" + totalChecks;
      evidenceCount.setAttribute("role", "status");
      evidenceCount.setAttribute("aria-live", "polite");
      evidenceCount.setAttribute("aria-label", checkedCount + " od " + totalChecks + " stavki potvrđeno");
    }
    if (evidenceProgress) evidenceProgress.style.width = percent + "%";
    if (progressTrack) {
      progressTrack.removeAttribute("aria-hidden");
      progressTrack.setAttribute("role", "progressbar");
      progressTrack.setAttribute("aria-label", "Napredak kontrolne liste");
      progressTrack.setAttribute("aria-valuemin", "0");
      progressTrack.setAttribute("aria-valuemax", String(totalChecks));
      progressTrack.setAttribute("aria-valuenow", String(checkedCount));
      progressTrack.setAttribute("aria-valuetext", checkedCount + " od " + totalChecks + " potvrđeno");
    }
    if (evidenceProgressText) {
      evidenceProgressText.textContent = allChecked
        ? t("Sve tri stavke su potvrđene. Dokaz je spreman za slanje.")
        : checkedCount
          ? t("Potvrđeno: ") + checkedCount + "/" + totalChecks + ". " + t("Nastavi provjeru preostalih stavki.")
          : t("Potvrdi svaku stavku tek nakon što je provjeriš na originalnom dokazu.");
      evidenceProgressText.setAttribute("role", "status");
      evidenceProgressText.setAttribute("aria-live", "polite");
      evidenceProgressText.setAttribute("aria-atomic", "true");
    }
    if (evidenceReview && validEvidence) {
      evidenceReview.dataset.state = allChecked ? "complete" : "review";
      evidenceReview.dataset.checksComplete = String(allChecked);
    }
    if (evidenceStatus && validEvidence) {
      evidenceStatusKey = allChecked ? "Pregled završen" : "Fajl je spreman. Pregledaj dokaz.";
      evidenceStatus.textContent = t(evidenceStatusKey);
      evidenceStatus.dataset.state = allChecked ? "complete" : "ready";
    }
    return allChecked;
  };

  const clearEvidencePreview = () => {
    revokeEvidenceUrl();
    if (evidencePreview) {
      evidencePreview.replaceChildren();
      evidencePreview.hidden = true;
    }
    if (evidencePlaceholder) evidencePlaceholder.hidden = false;
    if (evidenceOpen) {
      evidenceOpen.removeAttribute("href");
      evidenceOpen.hidden = true;
    }
    if (evidenceRemove) evidenceRemove.hidden = true;
  };

  const resetEvidenceReview = () => {
    validEvidence = false;
    evidenceStatusKey = "";
    evidenceKindKey = "";
    evidenceFileBytes = 0;
    proofInput?.setCustomValidity("");
    clearEvidencePreview();
    if (evidenceReview) {
      evidenceReview.hidden = true;
      evidenceReview.dataset.state = "empty";
      evidenceReview.dataset.checksComplete = "false";
    }
    evidenceChecks.forEach((checkbox) => {
      checkbox.checked = false;
      checkbox.disabled = true;
    });
    if (evidenceFileName) evidenceFileName.textContent = t("Nije odabran fajl");
    if (evidenceFileMeta) evidenceFileMeta.textContent = t("JPG, PNG, WEBP ili PDF · do 10 MB");
    if (evidenceCount) evidenceCount.textContent = "0/3";
    if (evidenceProgress) evidenceProgress.style.width = "0%";
    if (evidenceProgressText) evidenceProgressText.textContent = t("Potvrdi svaku stavku tek nakon što je provjeriš na originalnom dokazu.");
  };

  const showEvidenceError = (key) => {
    validEvidence = false;
    clearEvidencePreview();
    if (evidenceReview) {
      evidenceReview.hidden = false;
      evidenceReview.dataset.state = "invalid";
      evidenceReview.dataset.checksComplete = "false";
    }
    evidenceChecks.forEach((checkbox) => {
      checkbox.checked = false;
      checkbox.disabled = true;
    });
    setEvidenceStatus(key, "invalid");
    if (evidenceProgressText) evidenceProgressText.textContent = t("Odaberi ispravan fajl da bi nastavili pregled.");
    proofInput?.setCustomValidity(t(key));
  };

  const handleEvidenceSelection = () => {
    const file = proofInput?.files?.[0];
    if (!file) {
      resetEvidenceReview();
      return;
    }

    if (evidenceReview) evidenceReview.hidden = false;
    if (evidenceFileName) evidenceFileName.textContent = file.name;
    evidenceFileBytes = file.size;
    evidenceFileMeta && (evidenceFileMeta.textContent = formatFileSize(file.size));
    if (evidenceCount) evidenceCount.textContent = "0/3";
    if (evidenceProgress) evidenceProgress.style.width = "0%";
    proofInput?.setCustomValidity("");
    evidenceChecks.forEach((checkbox) => {
      checkbox.checked = false;
      checkbox.disabled = true;
    });

    const extension = file.name.split(".").pop()?.toLowerCase() || "";
    const extensionType = MIME_BY_EXTENSION[extension] || "";
    const mimeType = ["image/jpeg", "image/png", "image/webp", "application/pdf"].includes(file.type)
      ? file.type
      : extensionType;
    evidenceKindKey = "";

    if (!mimeType) {
      showEvidenceError("Format fajla nije podržan. Koristi JPG, PNG, WEBP ili PDF.");
      return;
    }
    if (file.size < 1) {
      showEvidenceError("Odabrani fajl je prazan. Izaberi drugi dokaz.");
      return;
    }
    if (file.size > MAX_PROOF_BYTES) {
      showEvidenceError("Fajl je prevelik. Maksimalna veličina je 10 MB.");
      return;
    }

    clearEvidencePreview();
    validEvidence = true;
    evidenceObjectUrl = URL.createObjectURL(file);
    evidenceKindKey = mimeType === "application/pdf" ? "PDF dokument" : "Slika";
    refreshEvidenceFileMeta();

    if (evidenceOpen) {
      evidenceOpen.href = evidenceObjectUrl;
      evidenceOpen.hidden = false;
    }
    if (evidenceRemove) evidenceRemove.hidden = false;
    if (evidencePreview) evidencePreview.hidden = false;
    if (evidencePlaceholder) evidencePlaceholder.hidden = true;

    if (mimeType === "application/pdf") {
      if (evidencePreview) {
        const frame = document.createElement("iframe");
        frame.className = "activity-evidence-preview__pdf";
        frame.title = t("Pregled PDF dokumenta");
        frame.loading = "lazy";
        frame.src = evidenceObjectUrl;
        evidencePreview.append(frame);
      }
    } else {
      const image = document.createElement("img");
      image.className = "activity-evidence-preview__image";
      image.alt = t("Pregled odabranog dokaza aktivnosti");
      image.decoding = "async";
      image.addEventListener("load", () => {
        if (evidenceFileMeta) {
          evidenceFileMeta.textContent = t("Slika") + " · " + formatFileSize(file.size) +
            " · " + image.naturalWidth + " × " + image.naturalHeight + " px";
        }
      }, { once: true });
      image.addEventListener("error", () => {
        if (evidencePreview) evidencePreview.hidden = true;
        if (evidencePlaceholder) evidencePlaceholder.hidden = false;
        setEvidenceStatus("Pregled slike nije dostupan. Otvori originalni fajl i provjeri podatke.", "ready");
        if (evidenceProgressText) evidenceProgressText.textContent = t("Pregled slike nije dostupan. Otvori originalni fajl i provjeri podatke.");
      }, { once: true });
      image.src = evidenceObjectUrl;
      evidencePreview?.append(image);
    }

    evidenceChecks.forEach((checkbox) => { checkbox.disabled = false; });
    setEvidenceStatus("Fajl je spreman. Pregledaj dokaz.", "ready");
    updateEvidenceChecklist();
  };

  proofInput?.addEventListener("change", handleEvidenceSelection);
  evidenceChecks.forEach((checkbox) => checkbox.addEventListener("change", updateEvidenceChecklist));
  evidenceRemove?.addEventListener("click", () => {
    if (proofInput) proofInput.value = "";
    resetEvidenceReview();
    proofInput?.focus();
  });

  window.addEventListener("race-language-change", () => {
    if (evidenceReview?.hidden) return;
    if (evidenceStatusKey && evidenceStatus) evidenceStatus.textContent = t(evidenceStatusKey);
    refreshEvidenceFileMeta();
    updateEvidenceChecklist();
  });

  // Live progress reflects actual completion of the three submission stages.
  const progressCount = document.querySelector("#activity-form-progress-count");
  const progressBar = document.querySelector("#activity-form-progress-bar");
  const progressHint = document.querySelector("#activity-form-progress-hint");
  const progressSteps = [1, 2, 3].map((n) => document.querySelector("#activity-form-step-" + n));
  const activityField = form.elements.namedItem("activity_type");
  const distanceField = form.elements.namedItem("distance_km");
  const dateField = form.elements.namedItem("activity_date");
  const activityFields = form.querySelector(".activity-submit-fields");
  const distanceLabel = distanceField?.closest("label.registration-field");
  const dateLabel = dateField?.closest("label.registration-field");
  const codeField = form.elements.namedItem("participant_code");
  const tokenField = form.elements.namedItem("access_token");
  const declarationField = form.elements.namedItem("activity_declaration");
  const quickEntry = document.querySelector("#activity-quick-entry");
  const quickName = document.querySelector("#activity-quick-name");
  const participantListStatus = document.querySelector("#activity-participant-list-status");
  let approvedParticipantNames = [];
  let participantNamesLoaded = false;
  let participantRetryButton = null;
  const PARTICIPANT_CACHE_KEY = "vnt_activity_participants_v1";
  const PARTICIPANT_CACHE_TTL = 6 * 60 * 60 * 1000;
  const normalizeParticipantName = (value) => String(value || "").trim().toLocaleLowerCase("bs");
  const renderParticipantNames = (names) => {
    approvedParticipantNames = [...new Set(names.map((name) => String(name || "").trim()).filter(Boolean))];
    quickName.replaceChildren(
      new Option("Odaberi ime i prezime", ""),
      ...approvedParticipantNames.map((name) => new Option(name, name))
    );
    participantNamesLoaded = approvedParticipantNames.length > 0;
    quickName.disabled = false;
    if (participantListStatus) participantListStatus.textContent = approvedParticipantNames.length
      ? "Odaberi svoje ime sa liste odobrenih učesnika."
      : "Trenutno nema učesnika dostupnih za odabir.";
    quickName.dispatchEvent(new Event("input", { bubbles: true }));
  };
  const readParticipantCache = () => {
    try {
      const cached = JSON.parse(localStorage.getItem(PARTICIPANT_CACHE_KEY) || "null");
      if (!cached || !Array.isArray(cached.names) || !Number.isFinite(cached.savedAt)) return null;
      if (Date.now() - cached.savedAt > PARTICIPANT_CACHE_TTL) return null;
      return cached.names;
    } catch { return null; }
  };
  const loadApprovedParticipantNames = async () => {
    if (!quickName) return;
    const cachedNames = readParticipantCache();
    if (cachedNames?.length) {
      renderParticipantNames(cachedNames);
      if (participantListStatus) participantListStatus.textContent = "Lista učesnika je prikazana. Provjeravamo ima li izmjena…";
    } else if (participantListStatus) {
      participantListStatus.textContent = "Učitavamo listu odobrenih učesnika…";
    }
    // Do not leave the form in a permanent loading state on a slow mobile connection.
    let timeoutId;
    try {
      const timeout = new Promise((_, reject) => {
        timeoutId = window.setTimeout(() => reject(new Error("timeout")), 8000);
      });
      const request = raceSupabase.rpc("list_activity_participants");
      const { data, error } = await Promise.race([request, timeout]);
      if (error || !Array.isArray(data)) throw error || new Error("Invalid participant response");
      const names = data.map((row) => String(row.full_name || "").trim()).filter(Boolean);
      renderParticipantNames(names);
      participantRetryButton?.remove();
      participantRetryButton = null;
      try { localStorage.setItem(PARTICIPANT_CACHE_KEY, JSON.stringify({ names, savedAt: Date.now() })); } catch {}
    } catch (error) {
      console.warn("Could not refresh approved activity participants:", error?.message || "Invalid response");
      if (cachedNames?.length) {
        if (participantListStatus) participantListStatus.textContent = "Prikazana je posljednja sačuvana lista učesnika.";
      } else {
        quickName.replaceChildren(new Option("Lista trenutno nije dostupna", ""));
        quickName.disabled = true;
        if (participantListStatus) participantListStatus.textContent = "Lista učesnika nije učitana. Pokušaj ponovo bez osvježavanja stranice.";
        if (!participantRetryButton && quickEntry) {
          participantRetryButton = document.createElement("button");
          participantRetryButton.type = "button";
          participantRetryButton.className = "activity-participant-retry";
          participantRetryButton.textContent = "Pokušaj ponovo učitati listu";
          participantRetryButton.addEventListener("click", async () => {
            participantRetryButton.disabled = true;
            participantRetryButton.textContent = "Učitavanje liste…";
            await loadApprovedParticipantNames();
            if (participantRetryButton?.isConnected) {
              participantRetryButton.disabled = false;
              participantRetryButton.textContent = "Pokušaj ponovo učitati listu";
            }
          });
          quickEntry.append(participantRetryButton);
        }
      }
    } finally {
      if (timeoutId) window.clearTimeout(timeoutId);
    }
  };
  const quickActive = () => methodSelect?.value === "quick";
  const manualActive = () => methodSelect?.value === "manual";
  const nameBasedActive = () => quickActive() || manualActive();
  const syncQuickEntry = () => {
    // Unified submission: participant selection is always available.
    const active = false;
    const manual = true;
    const nameBased = true;
    if (quickEntry) quickEntry.hidden = false;
    if (quickName) { quickName.disabled = false; quickName.required = true; }
    const quickTitle = document.querySelector("#activity-quick-title");
    const quickDescription = quickEntry?.querySelector("p");
    if (quickTitle) quickTitle.textContent = manual ? "Ko šalje aktivnost?" : "Prijavi kilometre bez dokaza";
    if (quickDescription) quickDescription.textContent = manual
      ? "Odaberi svoje ime sa liste, unesi vrstu aktivnosti, datum i udaljenost. Dokaz možeš priložiti, ali nije obavezan. Organizator pregleda prijavu prije priznavanja kilometara."
      : "Unesi ime i prezime tačno kako je navedeno pri registraciji i broj kilometara. Datum se automatski postavlja na danas, a vrsta aktivnosti na „Ostale aktivnosti“. Organizator provjerava unos prije dodavanja kilometara u rezultate.";
    if (quickName) {
      quickName.placeholder = manual ? "Pretraži i odaberi učesnika" : "Unesi ime i prezime";
    }
    if (participantListStatus) participantListStatus.hidden = !manual;
    if (activityFields) activityFields.hidden = false;
    if (distanceLabel && quickEntry && activityFields) {
      if (active && distanceLabel.parentElement !== quickEntry) quickEntry.append(distanceLabel);
      else if (!active && distanceLabel.parentElement !== activityFields) activityFields.insertBefore(distanceLabel, dateLabel || null);
    }
    if (activityField) {
      activityField.disabled = active;
      activityField.required = !active;
      if (active) activityField.value = "other";
    }
    if (dateField) {
      dateField.disabled = active;
      dateField.required = !active;
      if (active) dateField.value = getSarajevoDateKey();
    }
    if (emailAuth) {
      emailAuth.hidden = nameBased;
      emailAuth.querySelectorAll("input,button").forEach((control) => { control.disabled = nameBased || (control.id === "activity-email-code" && !emailChallengeId); });
    }
    if (legacyAccess) {
      legacyAccess.hidden = nameBased;
      legacyAccess.querySelectorAll("input").forEach((control) => { control.disabled = nameBased || !legacyAccess.open; });
    }
    // A quick name-and-distance submission must not be blocked by stale or
    // incomplete credentials hidden from the participant in this mode.
    if (activityEmail) {
      activityEmail.disabled = nameBased || Boolean(legacyAccess?.open);
      activityEmail.required = !nameBased && !legacyAccess?.open && !emailSessionToken?.value;
      activityEmail.setCustomValidity(nameBased || legacyAccess?.open || emailSessionToken?.value ? "" : t("Potvrdi e-mail adresu ili otvori opciju za kod i token."));
    }
    if (emailCode) {
      emailCode.disabled = nameBased || !emailChallengeId;
      emailCode.required = !nameBased && Boolean(emailChallengeId);
    }
    if (emailVerifyButton) emailVerifyButton.disabled = nameBased || !emailChallengeId;
    if (codeField) {
      codeField.disabled = nameBased || !legacyAccess?.open;
      codeField.required = !nameBased && Boolean(legacyAccess?.open);
    }
    if (tokenField) {
      tokenField.disabled = nameBased || !legacyAccess?.open;
      tokenField.required = !nameBased && Boolean(legacyAccess?.open);
    }
    const quick = active;
    if (proofInput) {
      proofInput.required = !manual && !quick;
      if (manual || quick) { proofInput.value = ""; resetEvidenceReview(); }
    }
    if (proofField) proofField.hidden = quick;
    if (noteInput) {
      noteInput.required = false;
      noteInput.minLength = 0;
      if (quick) noteInput.value = "";
    }
    if (noteLabel) noteLabel.textContent = "NAPOMENA (OPCIONALNO)";
    if (manualNoteHelp) manualNoteHelp.hidden = !manual;
    const progressHint = document.querySelector("#activity-form-progress-hint");
    if (progressHint && manual) progressHint.textContent = t("Odaberi učesnika, unesi podatke aktivnosti i potvrdi tačnost. Napomena i dokaz nisu obavezni; organizator pregleda prijavu.");
    else if (quickActive() && progressHint) progressHint.textContent = t("Unesi ime i broj kilometara. Organizator će provjeriti prijavu.");
    updateFormProgress();
  };
  methodSelect?.addEventListener("change", syncQuickEntry);
  loadApprovedParticipantNames();

  const updateFormProgress = () => {
    // The wizard controller owns progress while the multi-step form is active.
    // Do not overwrite its 2-step quick-entry counter with a hard-coded 3-step value.
    if (form.dataset.wizardStep) return;
    const hasEmailAccess = Boolean(emailSessionToken?.value);
    const hasLegacyAccess = Boolean(codeField?.value.trim() && tokenField?.value.trim());
    const manual = manualActive();
    const typedParticipantName = String(quickName?.value || "").trim();
    const manualNameSelected = participantNamesLoaded && approvedParticipantNames.some((name) => normalizeParticipantName(name) === normalizeParticipantName(typedParticipantName));
    const nameAccess = Boolean(nameBasedActive() && typedParticipantName.length >= 2 && (!manualActive() || manualNameSelected));
    const basicsReady = quickActive()
      ? Boolean(nameAccess && Number(distanceField?.value) > 0)
      : manual
        ? Boolean(nameAccess && activityField?.value && Number(distanceField?.value) > 0 && dateField?.value)
        : Boolean((hasEmailAccess || hasLegacyAccess) && activityField?.value && Number(distanceField?.value) > 0 && dateField?.value);
    const proofReady = quickActive() ? nameAccess : manual ? true : Boolean(validEvidence && evidenceChecks.length === 3 && evidenceChecks.every((item) => item.checked));
    const states = [basicsReady, basicsReady && proofReady, basicsReady && proofReady && Boolean(declarationField?.checked)];
    const completed = states.filter(Boolean).length;
    if (progressCount) progressCount.textContent = completed + "/3";
    if (progressBar) progressBar.style.width = (completed / 3 * 100) + "%";
    progressSteps.forEach((step, i) => { if (step) step.dataset.state = states[i] ? "complete" : (i === 0 || states[i - 1]) ? "current" : "pending"; });
    if (progressHint) progressHint.textContent = !basicsReady
      ? (quickActive() ? t("Korak 1: unesi ime i broj kilometara.") : manual ? t("Korak 1: unesi ime, vrstu aktivnosti, udaljenost i datum.") : t("Korak 1: odaberi način prijave. Uz dokaz koristi kod i token; za ručni ili brzi unos odaberi učesnika sa liste."))
      : !proofReady
        ? (quickActive() ? t("Korak 2: potvrdi da su ime i kilometraža tačni.") : manual ? t("Korak 2: potvrdi tačnost podataka. Napomena i dokaz su opcionalni.") : t("Korak 2: priloži dokaz i potvrdi da su datum, vrsta aktivnosti i kilometraža čitljivi."))
        : !declarationField?.checked
          ? t("Korak 3: potvrdi tačnost podataka i pošalji aktivnost.")
          : t("Sve je popunjeno. Prijava je spremna za slanje.");
  };
  form.addEventListener("input", updateFormProgress);
  form.addEventListener("change", updateFormProgress);
  evidenceChecks.forEach((checkbox) => checkbox.addEventListener("change", updateFormProgress));
  quickName?.addEventListener("input", updateFormProgress);
  syncQuickEntry();

  let activityWindowOpen = false;
  const closedNotice = document.querySelector("#activity-submit-closed");
  fieldset.disabled = false;
  message.textContent = t("Učitavamo centralne postavke događaja…");

  loadEventSettings().then((settings) => {
    const today = getSarajevoDateKey();
    const dateInput = form.elements.namedItem("activity_date");
    const eventStartDate = String(settings.event_start_date || "");
    const eventEndDate = String(settings.event_end_date || "");
    if (dateInput && /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(eventStartDate) &&
        /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(eventEndDate) && eventStartDate <= eventEndDate) {
      dateInput.min = eventStartDate;
      dateInput.max = isDateWithinRange(today, eventStartDate, eventEndDate) ? today : eventEndDate;
    }
    activityWindowOpen = !settings.maintenance_mode &&
      isDateWithinRange(today, eventStartDate, eventEndDate);
    fieldset.disabled = false;
    form.dataset.eventSettingsLoaded = "true";
    form.dataset.activityWindowOpen = String(activityWindowOpen);
    form.dispatchEvent(new CustomEvent("activity-window-state", { detail: { open: activityWindowOpen } }));
    const wizard = document.querySelector("#activity-form-wizard");
    const progress = document.querySelector("#activity-form-progress");
    if (wizard) wizard.hidden = !activityWindowOpen;
    if (progress) progress.hidden = !activityWindowOpen;
    if (closedNotice) closedNotice.hidden = true;
    if (activityWindowOpen) {
      message.classList.remove("activity-submit-error");
      message.textContent = settings.offline_snapshot
        ? t("Koristimo lokalno sačuvane postavke događaja. Prijava će biti konačno provjerena na serveru kada veza bude dostupna.")
        : t("Obrazac podržava više uzastopnih prijava. Nakon svake uspješne dostave možeš poslati sljedeću aktivnost.");
    } else {
      message.textContent = settings.maintenance_mode
        ? settings.maintenance_message
        : t("Slanje aktivnosti trenutno nije otvoreno prema rokovima događaja.");
    }
  }).catch((error) => {
    // Keep the form usable; the Edge Function remains authoritative for event-window checks.
    activityWindowOpen = true;
    fieldset.disabled = false;
    form.dataset.eventSettingsLoaded = "true";
    form.dataset.activityWindowOpen = "true";
    form.dispatchEvent(new CustomEvent("activity-window-state", { detail: { open: true } }));
    const wizard = document.querySelector("#activity-form-wizard");
    const progress = document.querySelector("#activity-form-progress");
    if (wizard) wizard.hidden = true;
    if (progress) progress.hidden = true;
    if (closedNotice) closedNotice.hidden = true;
    message.classList.add("activity-submit-error");
    message.textContent = t("Centralne postavke događaja trenutno nisu dostupne. Pokušaj kasnije.");
    console.warn("Activity form remains closed because central event settings could not be loaded.", error);
  });


  // Reduce large screenshot uploads without touching PDFs or small images.
  // Keep the original selected file for the participant's preview and checks;
  // only the upload payload is optimized. A high-quality WebP keeps text legible.
  const compressActivityEvidence = async (file) => {
    if (!(file instanceof File) || !/^image\/(jpeg|png|webp)$/i.test(file.type)) return file;
    if (file.size <= 1536 * 1024) return file;
    let bitmap;
    try {
      bitmap = await createImageBitmap(file);
      const maxDimension = 2560;
      const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
      const width = Math.max(1, Math.round(bitmap.width * scale));
      const height = Math.max(1, Math.round(bitmap.height * scale));
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d", { alpha: false });
      if (!context) return file;
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, width, height);
      context.drawImage(bitmap, 0, 0, width, height);
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/webp", 0.92));
      if (!(blob instanceof Blob) || blob.size < 1 || blob.size >= file.size) return file;
      const baseName = file.name.replace(/\.[^.]+$/, "") || "activity-proof";
      return new File([blob], baseName + ".webp", { type: "image/webp", lastModified: Date.now() });
    } catch (error) {
      console.warn("Activity evidence compression skipped; original proof will be used.", error);
      return file;
    } finally {
      bitmap?.close?.();
    }
  };

  // Compress optional participant portraits and generate their private thumbnail.
  const createParticipantPhotoThumbnail = async (file) => {
    if (!(file instanceof File) || !/^image\/(jpeg|png|webp)$/i.test(file.type)) return null;
    let bitmap;
    try {
      bitmap = await createImageBitmap(file);
      const maxDimension = 480;
      const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
      const width = Math.max(1, Math.round(bitmap.width * scale));
      const height = Math.max(1, Math.round(bitmap.height * scale));
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d", { alpha: false });
      if (!context) return null;
      context.drawImage(bitmap, 0, 0, width, height);
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.68));
      if (!(blob instanceof Blob) || blob.size < 1 || blob.size > 120 * 1024) return null;
      return new File([blob], "participant-photo-thumbnail.jpg", {
        type: "image/jpeg", lastModified: Date.now()
      });
    } catch (error) {
      console.warn("Participant photo thumbnail skipped; original photo remains available.", error);
      return null;
    } finally {
      bitmap?.close?.();
    }
  };

  const compressParticipantPhoto = async (file) => {
    if (!(file instanceof File) || !/^image\/(jpeg|png|webp)$/i.test(file.type)) return file;
    try {
      const bitmap = await createImageBitmap(file);
      const maxDimension = 1600;
      const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
      const width = Math.max(1, Math.round(bitmap.width * scale));
      const height = Math.max(1, Math.round(bitmap.height * scale));
      if (file.size <= 900 * 1024 && scale === 1) {
        bitmap.close();
        return file;
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d", { alpha: false });
      if (!context) { bitmap.close(); return file; }
      context.drawImage(bitmap, 0, 0, width, height);
      bitmap.close();
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.82));
      if (!(blob instanceof Blob) || blob.size === 0 || blob.size >= file.size) return file;
      const baseName = file.name.replace(/\.[^.]+$/, "") || "participant-photo";
      return new File([blob], baseName + ".jpg", { type: "image/jpeg", lastModified: Date.now() });
    } catch (error) {
      console.warn("Participant photo compression skipped; original file will be used.", error);
      return file;
    }
  };

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!activityWindowOpen || button.disabled) return;
    firstInvalidField = null;
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const submissionMethod = String(data.get("submission_method") || "evidence");
    const file = data.get("proof");
    if (["running", "walking"].includes(String(data.get("activity_type") || "")) && !String(data.get("duration") || "").trim()) {
      message.textContent = t("Za trčanje i hodanje potrebno je unijeti ukupno trajanje aktivnosti kako bi se izračunao pravilan tempo po kilometru.");
      message.classList.add("activity-submit-error");
      form.querySelector('[name="duration"]')?.focus();
      return;
    }

    if (String(data.get("participant_name") || "").trim().length < 2) {
      message.textContent = t("Odaberi ime i prezime učesnika.");
      message.classList.add("activity-submit-error");
      quickName?.focus();
      return;
    }
    if (submissionMethod === "manual") {
      const selectedName = approvedParticipantNames.find((name) => normalizeParticipantName(name) === normalizeParticipantName(data.get("participant_name")));
      if (!participantNamesLoaded || !selectedName) {
        message.textContent = t("Odaberi učesnika sa ponuđene liste. Ručni unos imena nije dostupan.");
        message.classList.add("activity-submit-error");
        quickName?.focus();
        return;
      }
      data.set("participant_name", selectedName);
    }
    if (file instanceof File && file.size > 0) {
      if (file.size > MAX_PROOF_BYTES || !validEvidence) {
        message.textContent = t("Dokaz mora biti JPG, PNG, WEBP ili PDF i ne smije biti veći od 10 MB.");
        message.classList.add("activity-submit-error");
        proofInput?.focus();
        return;
      }
      if (!updateEvidenceChecklist()) {
        message.textContent = t("Ako prilažeš dokaz, potvrdi da se datum, vrsta aktivnosti i udaljenost jasno vide.");
        message.classList.add("activity-submit-error");
        evidenceChecks.find((checkbox) => !checkbox.checked)?.focus();
        evidenceReview?.scrollIntoView({ behavior: "smooth", block: "center" });
        return;
      }
    }

    let photo = data.get("participant_photo");
    let proofCompressionSummary = "";
    if (file instanceof File && file.size > 0 && /^image\/(jpeg|png|webp)$/i.test(file.type)) {
      const optimizedProof = await compressActivityEvidence(file);
      if (optimizedProof !== file) {
        data.set("proof", optimizedProof);
        const savedPercent = Math.max(0, Math.round((1 - optimizedProof.size / file.size) * 100));
        proofCompressionSummary = formatFileSize(file.size) + " → " + formatFileSize(optimizedProof.size) + " (" + savedPercent + "% manje)";
      }
    }
    data.delete("participant_code");
    data.delete("access_token");
    data.delete("email_session_token");
    data.delete("activity_email");
    data.delete("activity_email_code");
    if (quickActive()) {
      data.delete("proof"); data.delete("participant_note");
      data.set("submission_method", "quick");
      data.set("activity_type", "other");
      data.set("activity_date", getSarajevoDateKey());
    }
    if (String(data.get("participant_note") || "").trim().length > 500) {
      message.textContent = t("Napomena može sadržavati najviše 500 znakova.");
      message.classList.add("activity-submit-error");
      return;
    }
    if (photo instanceof File && photo.size > 0) {
      photo = await compressParticipantPhoto(photo);
      data.set("participant_photo", photo);
      const thumbnail = await createParticipantPhotoThumbnail(photo);
      if (thumbnail) data.set("participant_photo_thumbnail", thumbnail);
      else data.delete("participant_photo_thumbnail");
    }
    if (photo instanceof File && photo.size > 0 && (photo.size > 5 * 1024 * 1024 || !["image/jpeg", "image/png", "image/webp"].includes(photo.type))) {
      message.textContent = t("Fotografija mora biti JPG, PNG ili WEBP i ne smije biti veća od 5 MB.");
      message.classList.add("activity-submit-error");
      return;
    }
    if (!data.get("activity_declaration")) return;

    data.delete("activity_declaration");
    button.disabled = true;
    submissionInProgress = true;
    void acquireSubmissionWakeLock();
    button.setAttribute("aria-busy", "true");
    button.textContent = t("ŠALJEMO AKTIVNOST…");
    setUploadProgress((photo instanceof File && photo.size > 0) || (file instanceof File && file.size > 0) ? "Pripremamo fotografiju i šaljemo aktivnost…" : "Šaljemo aktivnost…");
    message.classList.remove("activity-submit-error");
    message.textContent = t("Sigurno šaljemo aktivnost organizatoru na provjeru…") + (proofCompressionSummary ? " · " + t("Dokaz optimizovan: ") + proofCompressionSummary : "");
    result.hidden = true;
    result.textContent = "";

    try {
      const fileFingerprint = async (item) => {
        if (!(item instanceof File) || item.size < 1) return "";
        const digest = await crypto.subtle.digest("SHA-256", await item.arrayBuffer());
        const hash = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
        return [item.type || "application/octet-stream", item.size, hash].join(":");
      };
      const [proofFingerprint, photoFingerprint] = await Promise.all([
        fileFingerprint(file), fileFingerprint(photo)
      ]);
      const requestSignature = JSON.stringify([
        data.get("participant_name"), data.get("participant_code"), data.get("access_token"), data.get("email_session_token"),
        data.get("activity_type"), data.get("distance_km"), data.get("activity_date"), data.get("duration"),
        data.get("submission_method"), data.get("participant_note"),
        proofFingerprint, photoFingerprint
      ]);
      if (requestSignature !== pendingRequestSignature) {
        pendingRequestSignature = requestSignature;
        pendingRequestId = crypto.randomUUID();
      }
      data.set("submission_request_id", pendingRequestId);
      let invocation;
      const maxAttempts = 2;
      for (let attempt = 0; attempt < maxAttempts; attempt++) {
        invocation = await raceSupabase.functions.invoke("submit-activity", { body: data });
        if (!invocation.error) break;
        const status = Number(invocation.error?.context?.status || invocation.error?.status || 0);
        let errorPayload = null;
        try {
          const context = invocation.error?.context;
          if (context?.clone) errorPayload = await context.clone().json();
          else if (context?.json) errorPayload = await context.json();
        } catch {}
        const processingConflict = status === 409 &&
          /već obrađuje/i.test(String(errorPayload?.error || invocation.error?.message || ""));
        const retryable = !status || [500, 502, 503, 504].includes(status) || processingConflict;
        if (!retryable || attempt === maxAttempts - 1) throw invocation.error;
        const waitMs = processingConflict ? 1200 + attempt * 900 : 900 + attempt * 1100;
        message.textContent = processingConflict
          ? t("Zahtjev se još obrađuje. Provjeravamo da li je aktivnost već sačuvana…") + " (" + (attempt + 2) + "/" + maxAttempts + ")"
          : t("Veza je privremeno prekinuta. Sigurno ponavljamo isti zahtjev…") + " (" + (attempt + 2) + "/" + maxAttempts + ")";
        await new Promise((resolve) => setTimeout(resolve, waitMs));
      }
      const { data: response, error } = invocation || {};
      if (error) throw error;
      if (!response?.success) throw new Error(response?.error || t("Aktivnost nije poslata."));
      const rawReviewStatus = String(response.review_status || "pending").toLowerCase();
      const reviewStatus = ["pending", "approved", "rejected"].includes(rawReviewStatus) ? rawReviewStatus : "pending";
      const reviewStatusLabels = {
        pending: "Zaprimljeno · čeka pregled organizatora",
        approved: "Aktivnost odobrena",
        rejected: "Aktivnost nije odobrena"
      };
      const confirmationTitles = {
        pending: "Prijava aktivnosti je potvrđena!",
        approved: "Aktivnost je odobrena!",
        rejected: "Aktivnost nije odobrena"
      };
      const confirmationMessages = {
        pending: "Uspješno smo zaprimili tvoju aktivnost. Organizator će pregledati prijavu. Kilometri će biti uračunati u tvoj rezultat nakon odobrenja.",
        approved: "Organizator je pregledao aktivnost i odobrio je. Odobreni kilometri ulaze u tvoj napredak.",
        rejected: "Organizator nije odobrio ovu aktivnost. Otvori svoj trkački napredak za detalje ili se obrati organizatoru."
      };

      result.replaceChildren();
      result.dataset.reviewStatus = reviewStatus;
      result.classList.toggle("is-pending", reviewStatus === "pending");
      result.classList.toggle("is-approved", reviewStatus === "approved");
      result.classList.toggle("is-rejected", reviewStatus === "rejected");

      const confirmationHeader = document.createElement("div");
      confirmationHeader.className = "activity-submit-result__header";
      const confirmationIcon = document.createElement("span");
      confirmationIcon.className = "activity-submit-result__icon";
      confirmationIcon.setAttribute("aria-hidden", "true");
      confirmationIcon.textContent = reviewStatus === "rejected" ? "!" : "✓";
      const confirmationTitle = document.createElement("h3");
      confirmationTitle.className = "activity-submit-result__title";
      confirmationTitle.textContent = t(confirmationTitles[reviewStatus]);
      confirmationHeader.append(confirmationIcon, confirmationTitle);

      const confirmationCopy = document.createElement("p");
      confirmationCopy.className = "activity-submit-result__copy";
      confirmationCopy.textContent = response.message || t(confirmationMessages[reviewStatus]);

      const statusBadge = document.createElement("span");
      statusBadge.className = "activity-submit-status-pill";
      statusBadge.dataset.status = reviewStatus;
      statusBadge.textContent = t(reviewStatusLabels[reviewStatus]);

      result.append(confirmationHeader, confirmationCopy, statusBadge);
      result.hidden = false;
      setUploadProgress("Slanje je završeno.", false);
      if (typeof navigator.vibrate === "function") navigator.vibrate([45, 35, 70]);
      message.textContent = "";
      result.focus({ preventScroll: true });
      window.requestAnimationFrame(() => result.scrollIntoView({ behavior: "smooth", block: "center" }));
      const participantCode = String(data.get("participant_code") || "");
      const accessToken = String(data.get("access_token") || "");
      const confirmedEmail = String(activityEmail?.value || "");
      const confirmedEmailSession = String(emailSessionToken?.value || "");
      form.reset();
      const participantCodeField = form.elements.namedItem("participant_code");
      const accessTokenField = form.elements.namedItem("access_token");
      if (participantCodeField) participantCodeField.value = participantCode;
      if (accessTokenField) accessTokenField.value = accessToken;
      syncQuickEntry();
      if (emailSessionToken) emailSessionToken.value = confirmedEmailSession;
      if (activityEmail) {
        activityEmail.value = confirmedEmail;
        activityEmail.readOnly = Boolean(confirmedEmailSession);
        activityEmail.disabled = Boolean(legacyAccess?.open);
        activityEmail.required = !legacyAccess?.open;
        activityEmail.setCustomValidity(legacyAccess?.open ? "" : confirmedEmailSession
          ? "" : t("Potvrdi e-mail adresu ili otvori opciju za kod i token."));
      }
      if (emailCode) { emailCode.value = ""; emailCode.disabled = true; emailCode.required = false; }
      if (emailCodeStep) emailCodeStep.hidden = true;
      if (emailVerifyButton) emailVerifyButton.disabled = true;
      emailChallengeId = "";
      if (confirmedEmailSession) setEmailStatus("E-mail je potvrđen. Možeš poslati sljedeću aktivnost.");
      pendingRequestSignature = "";
      pendingRequestId = "";
      // Reset the selected mode and notify both mode controllers.
      // The previous syncSubmissionMethod() call referenced no defined function.
      methodSelect?.dispatchEvent(new Event("change", { bubbles: true }));
      resetEvidenceReview();
      document.dispatchEvent(new CustomEvent("activity-submission-success", {
        detail: { participantCode, accessToken, emailSessionToken: String(emailSessionToken?.value || "") }
      }));
      try {
        await import("./participant-status.js?v=20261214-04");
        document.dispatchEvent(new CustomEvent("activity-submission-success", {
          detail: { participantCode, accessToken, emailSessionToken: String(emailSessionToken?.value || ""), refreshStatus: true }
        }));
      } catch (statusError) {
        console.warn("Participant progress could not be refreshed automatically.", statusError);
      }
    } catch (error) {
      message.classList.add("activity-submit-error");
      let messageText = error?.message || t("Slanje nije uspjelo. Pokušaj ponovo.");
      try {
        const payload = await error?.context?.clone?.().json?.();
        if (payload?.error) messageText = payload.error;
      } catch {}
      const failureStatus = Number(error?.context?.status || error?.status || 0);
      const retryableFailure = !failureStatus || [408, 425, 429, 500, 502, 503, 504].includes(failureStatus);
      if (retryableFailure && data.get("submission_request_id")) {
        try {
          await savePendingActivity(data);
          messageText = t("Veza sa serverom trenutno nije dostupna. Aktivnost je sačuvana na ovom uređaju. Kada se veza vrati, pošalji je iz odjeljka sa sačuvanim prijavama; za prijavu s dokazom ponovo potvrdi identitet. Nemoj slati istu aktivnost drugi put.");
        } catch (queueError) {
          messageText += " " + t("Lokalno čuvanje nije uspjelo: ") + (queueError?.message || "nepoznata greška");
        }
      }
      message.textContent = messageText;
    } finally {
      uploadProgress.hidden = true;
      submissionInProgress = false;
      releaseSubmissionWakeLock();
      button.textContent = buttonOriginalLabel;
      button.disabled = false;
      button.removeAttribute("aria-busy");
    }
  });
  form.dataset.activitySubmitReady = "true";
}
