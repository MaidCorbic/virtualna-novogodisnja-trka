// Sequential activity submissions: each successful upload is saved separately and can be repeated with the same participant code and token.
import { raceSupabase } from "./supabase-client.js";
import { getSarajevoDateKey, isDateWithinRange, loadEventSettings } from "./event-config.js";
const t = (value) => window.raceTranslate ? window.raceTranslate(value) : value;
const form = document.querySelector("#activity-submit-form");
if (form) {
  const fieldset = form.querySelector("fieldset");
  const message = document.querySelector("#activity-submit-message");
  const result = document.querySelector("#activity-submit-result");
  const button = form.querySelector('button[type="submit"]');
  const methodSelect = form.elements.namedItem("submission_method");
  const proofField = document.querySelector("#activity-proof-field");
  const proofInput = form.elements.namedItem("proof");
  const noteInput = form.elements.namedItem("participant_note");
  const noteLabel = document.querySelector("#activity-note-label");
  const manualNoteHelp = document.querySelector("#activity-manual-note-help");

  const syncSubmissionMethod = () => {
    const manual = methodSelect?.value === "manual";
    if (proofInput) {
      proofInput.required = !manual;
      if (manual) proofInput.value = "";
    }
    if (proofField) proofField.hidden = manual;
    if (noteInput) {
      noteInput.required = manual;
      noteInput.minLength = manual ? 10 : 0;
    }
    if (noteLabel) noteLabel.textContent = manual ? "NAPOMENA ZA ORGANIZATORA *" : "NAPOMENA (OPCIONALNO)";
    if (manualNoteHelp) manualNoteHelp.hidden = !manual;
  };

  methodSelect?.addEventListener("change", syncSubmissionMethod);
  syncSubmissionMethod();

  let activityWindowOpen = false;
  const closedNotice = document.querySelector("#activity-submit-closed");
  fieldset.disabled = true;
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
    fieldset.disabled = !activityWindowOpen;
    form.dataset.eventSettingsLoaded = "true";
    form.dataset.activityWindowOpen = String(activityWindowOpen);
    if (closedNotice) closedNotice.hidden = activityWindowOpen;
    if (activityWindowOpen) {
      message.classList.remove("activity-submit-error");
      message.textContent = t("Obrazac podržava više uzastopnih prijava. Nakon svake uspješne dostave možeš poslati sljedeću aktivnost.");
    } else {
      message.textContent = settings.maintenance_mode
        ? settings.maintenance_message
        : t("Slanje aktivnosti trenutno nije otvoreno prema rokovima događaja.");
    }
  }).catch((error) => {
    fieldset.disabled = true;
    form.dataset.eventSettingsLoaded = "true";
    form.dataset.activityWindowOpen = "false";
    if (closedNotice) closedNotice.hidden = false;
    message.classList.add("activity-submit-error");
    message.textContent = t("Centralne postavke događaja trenutno nisu dostupne. Pokušaj kasnije.");
    console.warn("Activity form remains closed because event settings could not be loaded.", error);
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!activityWindowOpen || !form.reportValidity()) return;
    const data = new FormData(form);
    const submissionMethod = String(data.get("submission_method") || "evidence");
    const file = data.get("proof");
    if (submissionMethod === "evidence" && (!(file instanceof File) || file.size < 1 || file.size > 10 * 1024 * 1024)) {
      message.textContent = t("Odaberi fajl veličine do 10 MB.");
      message.classList.add("activity-submit-error");
      return;
    }
    const photo = data.get("participant_photo");
    if (submissionMethod === "manual" && String(data.get("participant_note") || "").trim().length < 10) {
      message.textContent = t("Za ručni unos napiši napomenu od najmanje 10 znakova kako bi organizator imao dodatni kontekst.");
      message.classList.add("activity-submit-error");
      return;
    }
    if (photo instanceof File && photo.size > 0 && (photo.size > 5 * 1024 * 1024 || !["image/jpeg", "image/png", "image/webp"].includes(photo.type))) {
      message.textContent = t("Fotografija mora biti JPG, PNG ili WEBP i ne smije biti veća od 5 MB.");
      message.classList.add("activity-submit-error");
      return;
    }
    if (!data.get("activity_declaration")) return;

    data.delete("activity_declaration");
    button.disabled = true;
    message.classList.remove("activity-submit-error");
    message.textContent = submissionMethod === "manual" ? t("Sigurno šaljemo ručni unos na dodatnu provjeru…") : t("Sigurno šaljemo aktivnost i dokaz…");
    result.hidden = true;
    result.textContent = "";

    try {
      const { data: response, error } = await raceSupabase.functions.invoke("submit-activity", { body: data });
      if (error) throw error;
      if (!response?.success) throw new Error(response?.error || t("Aktivnost nije poslata."));
      result.textContent = response.message || t("Aktivnost je dostavljena na pregled.");
      result.hidden = false;
      message.textContent = t("Uspješno poslano.");
      const participantCode = String(data.get("participant_code") || "");
      const accessToken = String(data.get("access_token") || "");
      form.reset();
      form.elements.namedItem("participant_code").value = participantCode;
      form.elements.namedItem("access_token").value = accessToken;
      syncSubmissionMethod();
    } catch (error) {
      message.classList.add("activity-submit-error");
      message.textContent = error?.context?.error || error?.message || t("Slanje nije uspjelo. Pokušaj ponovo.");
    } finally {
      button.disabled = false;
    }
  });
}
