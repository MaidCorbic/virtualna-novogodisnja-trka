// Registration workflow for the Tuzla Virtual New Year Race.
import { raceSupabase } from "./supabase-client.js";

// The browser mirrors the announced opening time; the server remains authoritative.
const REGISTRATION_ENABLED = true;
const REGISTRATION_OPENS_AT = Date.parse("2026-12-01T00:00:00+01:00");

const t = (value) => window.raceTranslate ? window.raceTranslate(value) : value;
const form = document.querySelector("#registration-form");
if (form) {
  const fieldset = form.querySelector("fieldset");
  const status = document.querySelector("#registration-form-status");
  const result = document.querySelector("#registration-result");
  let registrationOpen = false;
  let openingTimer = null;

  const refreshRegistrationGate = () => {
    registrationOpen = REGISTRATION_ENABLED && Date.now() >= REGISTRATION_OPENS_AT;
    fieldset.disabled = !registrationOpen;
    status.textContent = registrationOpen
      ? t("Prijave su otvorene. Popuni sva obavezna polja.")
      : t("Prijave se otvaraju 1. decembra 2026. u 00:00. Podaci se do tada ne prikupljaju.");
    if (openingTimer) window.clearTimeout(openingTimer);
    if (!registrationOpen && REGISTRATION_ENABLED) {
      openingTimer = window.setTimeout(refreshRegistrationGate, Math.max(0, REGISTRATION_OPENS_AT - Date.now()) + 100);
    }
  };

  refreshRegistrationGate();
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) refreshRegistrationGate();
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    refreshRegistrationGate();
    if (!registrationOpen || !form.reportValidity()) return;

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
      result.replaceChildren();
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
        try {
          await navigator.clipboard.writeText(
            "Kod: " + registration.participant_code + "\nToken: " + registration.access_token
          );
          copy.textContent = t("Kopirano");
        } catch {
          copy.textContent = t("Kopiranje nije dostupno. Sačuvaj podatke ručno.");
        }
      });
      result.append(heading, code, token, warning, copy);
    } catch (error) {
      status.textContent = error?.message || t("Prijavu trenutno nije moguće obraditi. Pokušaj ponovo.");
      button.disabled = false;
    }
  });
}
