// Sequential activity submissions: each successful upload is saved separately and can be repeated with the same participant code and token.
import { raceSupabase } from "./supabase-client.js";

const ACTIVITY_SUBMISSIONS_ENABLED = true;

function isActivitySubmissionWindowOpen() {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Sarajevo", year: "numeric", month: "2-digit", day: "2-digit" })
    .formatToParts(new Date()).reduce((values, part) => ({ ...values, [part.type]: part.value }), {});
  const today = `${parts.year}-${parts.month}-${parts.day}`;
  return today >= "2026-12-15" && today <= "2027-01-15";
}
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
  const participantPhotoField = document.querySelector("#activity-participant-photo-field");
  const participantPhotoInput = form.elements.namedItem("participant_photo");
  const activityFields = form.querySelector(".activity-submit-fields");
  const stravaField = document.querySelector("#activity-strava-field");
  const stravaSelect = form.elements.namedItem("strava_activity_id");
  const stravaConnectButton = document.querySelector("#activity-strava-connect");
  const stravaLoadButton = document.querySelector("#activity-strava-load");
  const stravaDisconnectButton = document.querySelector("#activity-strava-disconnect");
  const stravaMessage = document.querySelector("#activity-strava-message");
  const stravaActivityType = form.elements.namedItem("activity_type");
  const stravaDistance = form.elements.namedItem("distance_km");
  const stravaDate = form.elements.namedItem("activity_date");

  const syncSubmissionMethod = () => {
    const manual = methodSelect?.value === "manual";
    const strava = methodSelect?.value === "strava";
    if (proofInput) proofInput.required = !manual && !strava;
    if (proofField) proofField.hidden = manual || strava;
    if (activityFields) activityFields.hidden = strava;
    [stravaActivityType, stravaDistance, stravaDate].forEach(input => { if (input) input.required = !strava; });
    if (stravaField) stravaField.hidden = !strava;
    if (participantPhotoField) participantPhotoField.hidden = strava;
    if (participantPhotoInput) participantPhotoInput.disabled = strava;
    if (stravaSelect) stravaSelect.required = strava;
    if (noteInput) {
      noteInput.required = manual;
      noteInput.minLength = manual ? 10 : 0;
    }
    if (noteLabel) noteLabel.textContent = manual ? "NAPOMENA ZA ORGANIZATORA *" : "NAPOMENA (OPCIONALNO)";
    if (manualNoteHelp) manualNoteHelp.hidden = !manual;
  };

  const stravaRequest = async (payload) => {
    const { data, error } = await raceSupabase.functions.invoke("strava-integration", { body: payload });
    if (error) throw new Error(error?.context?.error || error.message || "Strava zahtjev nije uspio.");
    if (!data?.success) throw new Error(data?.error || "Strava zahtjev nije uspio.");
    return data;
  };
  const participantCredentials = () => ({
    participant_code: String(form.elements.namedItem("participant_code")?.value || "").trim().toUpperCase(),
    access_token: String(form.elements.namedItem("access_token")?.value || "").trim()
  });
  stravaConnectButton?.addEventListener("click", async () => {
    const credentials = participantCredentials();
    if (!/^VNT27-[0-9]{6}$/.test(credentials.participant_code) || credentials.access_token.length < 32) {
      stravaMessage.textContent = "Prvo unesi ispravan učesnički kod i pristupni token.";
      return;
    }
    stravaConnectButton.disabled = true;
    stravaMessage.textContent = "Pripremamo sigurnu vezu sa Stravom…";
    try {
      const data = await stravaRequest({ action: "connect", ...credentials });
      window.location.assign(data.authorization_url);
    } catch (error) {
      stravaMessage.textContent = error.message || "Povezivanje sa Stravom nije uspjelo.";
      stravaConnectButton.disabled = false;
    }
  });
  stravaLoadButton?.addEventListener("click", async () => {
    const credentials = participantCredentials();
    if (!/^VNT27-[0-9]{6}$/.test(credentials.participant_code) || credentials.access_token.length < 32) {
      stravaMessage.textContent = "Prvo unesi ispravan učesnički kod i pristupni token.";
      return;
    }
    stravaLoadButton.disabled = true;
    stravaMessage.textContent = "Učitavamo aktivnosti sa Strave…";
    stravaSelect.replaceChildren(new Option("Odaberi Strava aktivnost", ""));
    try {
      const data = await stravaRequest({ action: "list", ...credentials });
      for (const activity of data.activities || []) {
        const option = new Option(
          activity.name + " · " + activity.distance_km.toLocaleString("bs-BA", { maximumFractionDigits: 2 }) + " km · " + activity.date,
          activity.id
        );
        option.dataset.activity = JSON.stringify(activity);
        stravaSelect.add(option);
      }
      stravaMessage.textContent = data.activities?.length
        ? "Učitano aktivnosti: " + data.activities.length + ". Odaberi onu koju prijavljuješ."
        : "Nema podržanih Strava aktivnosti u periodu tvoje trke. Provjeri da li su aktivnosti vidljive aplikaciji.";
    } catch (error) {
      stravaMessage.textContent = error.message || "Aktivnosti nije moguće učitati.";
    } finally {
      stravaLoadButton.disabled = false;
    }
  });
  stravaDisconnectButton?.addEventListener("click", async () => {
    const credentials = participantCredentials();
    if (!/^VNT27-[0-9]{6}$/.test(credentials.participant_code) || credentials.access_token.length < 32) {
      stravaMessage.textContent = "Prvo unesi ispravan učesnički kod i pristupni token.";
      return;
    }
    stravaDisconnectButton.disabled = true;
    stravaMessage.textContent = "Odspajamo Strava račun i uklanjamo sačuvanu vezu…";
    try {
      const data = await stravaRequest({ action: "disconnect", ...credentials });
      stravaMessage.textContent = data.message || "Strava račun je odspojen.";
      stravaSelect.replaceChildren(new Option("Prvo učitaj aktivnosti", ""));
    } catch (error) {
      stravaMessage.textContent = error.message || "Strava račun nije moguće odspojiti.";
    } finally {
      stravaDisconnectButton.disabled = false;
    }
  });
  stravaSelect?.addEventListener("change", () => {
    const option = stravaSelect.selectedOptions[0];
    if (!option?.dataset.activity) return;
    try {
      const activity = JSON.parse(option.dataset.activity);
      stravaActivityType.value = activity.type;
      stravaDistance.value = String(activity.distance_km);
      stravaDate.value = activity.date;
    } catch {
      stravaMessage.textContent = "Podaci odabrane aktivnosti nisu ispravni. Učitaj listu ponovo.";
    }
  });

  const callbackUrl = new URL(window.location.href);
  if (callbackUrl.searchParams.has("strava_connected")) {
    methodSelect.value = "strava";
    syncSubmissionMethod();
    stravaMessage.textContent = "Strava račun je uspješno povezan. Ponovo unesi kod i token, zatim učitaj aktivnosti.";
    callbackUrl.searchParams.delete("strava_connected");
    window.history.replaceState({}, "", callbackUrl.pathname + callbackUrl.search + callbackUrl.hash);
  } else if (callbackUrl.searchParams.has("strava_denied")) {
    methodSelect.value = "strava";
    syncSubmissionMethod();
    stravaMessage.textContent = "Povezivanje sa Stravom je otkazano. Možeš pokušati ponovo.";
    callbackUrl.searchParams.delete("strava_denied");
    window.history.replaceState({}, "", callbackUrl.pathname + callbackUrl.search + callbackUrl.hash);
  } else if (callbackUrl.searchParams.has("strava_error")) {
    methodSelect.value = "strava";
    syncSubmissionMethod();
    stravaMessage.textContent = "Strava povezivanje nije završeno. Provjeri postavke aplikacije ili pokušaj ponovo.";
    callbackUrl.searchParams.delete("strava_error");
    window.history.replaceState({}, "", callbackUrl.pathname + callbackUrl.search + callbackUrl.hash);
  }
  methodSelect?.addEventListener("change", syncSubmissionMethod);
  syncSubmissionMethod();

  const activityWindowOpen = ACTIVITY_SUBMISSIONS_ENABLED && isActivitySubmissionWindowOpen();
  fieldset.disabled = !activityWindowOpen;
  if (activityWindowOpen) {
    document.querySelector("#activity-submit-closed")?.setAttribute("hidden", "");
    message.textContent = t("Obrazac podržava više uzastopnih prijava. Nakon svake uspješne dostave možeš poslati sljedeću aktivnost.");
  } else {
    message.textContent = "";
  }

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
    message.textContent = submissionMethod === "manual" ? t("Sigurno šaljemo ručni unos na dodatnu provjeru…") : submissionMethod === "strava" ? t("Provjeravamo odabranu Strava aktivnost…") : t("Sigurno šaljemo aktivnost i dokaz…");
    result.hidden = true;
    result.textContent = "";

    try {
      let response;
      if (submissionMethod === "strava") {
        const credentials = participantCredentials();
        response = await stravaRequest({
          action: "submit", ...credentials,
          strava_activity_id: String(data.get("strava_activity_id") || ""),
          participant_note: String(data.get("participant_note") || "").trim()
        });
      } else {
        const { data: submitted, error } = await raceSupabase.functions.invoke("submit-activity", { body: data });
        if (error) throw error;
        response = submitted;
        if (!response?.success) throw new Error(response?.error || t("Aktivnost nije poslata."));
      }
      result.textContent = response.message || t("Aktivnost je dostavljena na pregled.");
      result.hidden = false;
      message.textContent = t("Uspješno poslano.");
      const participantCode = String(data.get("participant_code") || "");
      const accessToken = String(data.get("access_token") || "");
      form.reset();
      form.elements.namedItem("participant_code").value = participantCode;
      form.elements.namedItem("access_token").value = accessToken;
      syncSubmissionMethod();
      if (stravaSelect) stravaSelect.replaceChildren(new Option("Odaberi Strava aktivnost", ""));
    } catch (error) {
      message.classList.add("activity-submit-error");
      message.textContent = error?.context?.error || error?.message || t("Slanje nije uspjelo. Pokušaj ponovo.");
    } finally {
      button.disabled = false;
    }
  });
}
