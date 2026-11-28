// Registration workflow for the Tuzla Virtual New Year Race.
import { raceSupabase } from "./supabase-client.js";

// Keep false until the privacy notice, legal basis, contact and retention details
// have been reviewed and the organiser explicitly authorises collection.
const REGISTRATION_ENABLED = false;

const t = (value) => window.raceTranslate ? window.raceTranslate(value) : value;
const form = document.querySelector("#registration-form");
if (form) {
  const fieldset = form.querySelector("fieldset");
  const status = document.querySelector("#registration-form-status");
  const minorToggle = form.elements.namedItem("is_minor");
  const guardianFields = form.querySelector(".guardian-fields");
  const result = document.querySelector("#registration-result");

  const updateGuardianFields = () => {
    const isMinor = Boolean(minorToggle?.checked);
    guardianFields.hidden = !isMinor;
    for (const input of guardianFields.querySelectorAll("input")) {
      input.disabled = !isMinor || !REGISTRATION_ENABLED;
      input.required = isMinor && input.name !== "guardian_consent";
    }
    const consent = form.elements.namedItem("guardian_consent");
    if (consent) consent.required = isMinor;
  };

  if (minorToggle) minorToggle.addEventListener("change", updateGuardianFields);
  updateGuardianFields();

  if (REGISTRATION_ENABLED) {
    fieldset.disabled = false;
    status.textContent = t("Prijave su otvorene. Popuni sva obavezna polja.");
  } else {
    fieldset.disabled = true;
    status.textContent = t("Prijave još nisu aktivirane. Podaci se ne prikupljaju.");
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!REGISTRATION_ENABLED || !form.reportValidity()) return;

    const values = new FormData(form);
    const isMinor = values.get("is_minor") === "on";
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
          is_minor: isMinor,
          guardian_name: isMinor ? String(values.get("guardian_name") || "").trim() : null,
          guardian_email: isMinor ? String(values.get("guardian_email") || "").trim() : null,
          guardian_consent: isMinor && values.get("guardian_consent") === "on",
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
      result.innerHTML = "";
      const heading = document.createElement("h3");
      heading.textContent = t("Prijava je zaprimljena");
      const code = document.createElement("p");
      code.textContent = t("Tvoj jedinstveni kod: ") + registration.participant_code;
      const token = document.createElement("p");
      token.textContent = t("Pristupni token: ") + registration.access_token;
      const warning = document.createElement("p");
      warning.textContent = t("Sačuvaj kod i token na sigurnom mjestu. Token se prikazuje samo jednom i organizator ga ne može ponovo prikazati.");
      const copy = document.createElement("button");
      copy.type = "button";
      copy.textContent = t("Kopiraj kod i token");
      copy.addEventListener("click", async () => {
        await navigator.clipboard.writeText(
          "Kod: " + registration.participant_code + "\nToken: " + registration.access_token
        );
        copy.textContent = t("Kopirano");
      });
      result.append(heading, code, token, warning, copy);
    } catch (error) {
      status.textContent = error?.message || t("Prijavu trenutno nije moguće obraditi. Pokušaj ponovo.");
      button.disabled = false;
    }
  });
}
