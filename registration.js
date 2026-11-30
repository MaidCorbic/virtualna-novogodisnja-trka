// Registration workflow for the Tuzla Virtual New Year Race.
import { raceSupabase } from "./supabase-client.js";

// Registration is open immediately; the server enforces the final registration deadline.

const t = (value) => window.raceTranslate ? window.raceTranslate(value) : value;
const form = document.querySelector("#registration-form");
if (form) {
  const fieldset = form.querySelector("fieldset");
  const status = document.querySelector("#registration-form-status");
  const result = document.querySelector("#registration-result");
  fieldset.disabled = false;
  status.textContent = t("Prijave su otvorene. Popuni sva obavezna polja.");

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;

    const values = new FormData(form);
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    status.textContent = t("Obrađujemo prijavu…");

    try {
      const { data, error } = await raceSupabase.functions.invoke("register-participant", {
        body: {
          full_name: String(values.get("full_name") || "").trim(),
          email: String(values.get("email") || "").trim(),
          city: String(values.get("city") || "").trim(),
          country: String(values.get("country") || "").trim(),
          club_name: String(values.get("club_name") || "").trim(),
          age: Number(values.get("age")),
          is_minor: false,
          adult_confirmation: values.get("adult_confirmation") === "on",
          guardian_name: null,
          guardian_email: null,
          guardian_consent: false,
          privacy_consent: values.get("privacy_consent") === "on",
          rules_consent: values.get("rules_consent") === "on"
        }
      });
      if (error) throw error;

      const registration = Array.isArray(data) ? data[0] : data;
      if (!registration?.participant_code || !registration?.access_token) {
        throw new Error(t("Sistem nije vratio potvrdu prijave. Obrati se organizatoru."));
      }

      form.hidden = true;
      result.hidden = false;
      result.classList.add("registration-result--success");
      result.replaceChildren();

      const heading = document.createElement("h3");
      heading.className = "registration-result-heading";
      heading.textContent = t("Prijava je zaprimljena");

      const makeCredential = (label, value) => {
        const line = document.createElement("p");
        line.className = "registration-result-credential";
        const caption = document.createElement("strong");
        caption.textContent = label;
        const credential = document.createElement("code");
        credential.textContent = value;
        line.append(caption, credential);
        return line;
      };
      const code = makeCredential(t("Tvoj jedinstveni kod"), registration.participant_code);
      const token = makeCredential(t("Pristupni token · 32 znaka"), registration.access_token);

      const warning = document.createElement("p");
      warning.className = "registration-result-warning";
      warning.textContent = t("Sačuvaj kod i token na sigurnom mjestu. Token se prikazuje samo jednom i organizator ga ne može ponovo prikazati.");

      const copy = document.createElement("button");
      copy.type = "button";
      copy.className = "registration-result-copy";
      copy.textContent = t("Kopiraj kod i token");
      copy.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(
            "Kod: " + registration.participant_code + "\\nToken: " + registration.access_token
          );
          copy.textContent = t("Podaci su kopirani");
          copy.classList.add("is-copied");
        } catch {
          copy.textContent = t("Kopiranje nije dostupno — sačuvaj podatke ručno");
        }
      });
      result.append(heading, code, token, warning, copy);
    } catch (error) {
      status.textContent = error?.message || t("Prijavu trenutno nije moguće obraditi. Pokušaj ponovo.");
      button.disabled = false;
    }
  });
}
