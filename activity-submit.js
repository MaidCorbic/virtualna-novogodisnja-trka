// Sequential activity submissions: each successful upload is saved separately and can be repeated with the same participant code and token.
import { raceSupabase } from "./supabase-client.js";

const ACTIVITY_SUBMISSIONS_ENABLED = true;
const t = (value) => window.raceTranslate ? window.raceTranslate(value) : value;
const form = document.querySelector("#activity-submit-form");
if (form) {
  const fieldset = form.querySelector("fieldset");
  const message = document.querySelector("#activity-submit-message");
  const result = document.querySelector("#activity-submit-result");
  const button = form.querySelector('button[type="submit"]');

  if (ACTIVITY_SUBMISSIONS_ENABLED) {
    fieldset.disabled = false;
    document.querySelector("#activity-submit-closed")?.setAttribute("hidden", "");
    message.textContent = t("Unesi podatke aktivnosti i priloži dokaz. Prijava mora biti prethodno odobrena.");
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!ACTIVITY_SUBMISSIONS_ENABLED || !form.reportValidity()) return;
    const data = new FormData(form);
    const file = data.get("proof");
    if (!(file instanceof File) || file.size < 1 || file.size > 10 * 1024 * 1024) {
      message.textContent = t("Odaberi fajl veličine do 10 MB.");
      message.classList.add("activity-submit-error");
      return;
    }
    const photo = data.get("participant_photo");
    if (photo instanceof File && photo.size > 0 && (photo.size > 5 * 1024 * 1024 || !["image/jpeg", "image/png", "image/webp"].includes(photo.type))) {
      message.textContent = t("Fotografija mora biti JPG, PNG ili WEBP i ne smije biti veća od 5 MB.");
      message.classList.add("activity-submit-error");
      return;
    }
    if (!data.get("activity_declaration")) return;

    data.delete("activity_declaration");
    button.disabled = true;
    message.classList.remove("activity-submit-error");
    message.textContent = t("Sigurno šaljemo aktivnost i dokaz…");
    result.hidden = true;
    result.textContent = "";

    try {
      const { data: response, error } = await raceSupabase.functions.invoke("submit-activity", { body: data });
      if (error) throw error;
      if (!response?.success) throw new Error(response?.error || t("Aktivnost nije poslata."));
      result.textContent = response.message || t("Aktivnost je dostavljena na pregled.");
      result.hidden = false;
      message.textContent = t("Uspješno poslano.");
      form.reset();
    } catch (error) {
      message.classList.add("activity-submit-error");
      message.textContent = error?.context?.error || error?.message || t("Slanje nije uspjelo. Pokušaj ponovo.");
    } finally {
      button.disabled = false;
    }
  });
}
