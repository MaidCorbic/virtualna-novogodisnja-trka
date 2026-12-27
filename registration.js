// Registration workflow for the Tuzla Virtual New Year Race.
import { raceSupabase } from "./supabase-client.js";
import { getSarajevoDateKey, isDateWithinRange, loadEventSettings } from "./event-config.js";

const t = (value) => window.raceTranslate ? window.raceTranslate(value) : value;
const form = document.querySelector("#registration-form");
if (form) {
  const fieldset = form.querySelector("fieldset");
  const status = document.querySelector("#registration-form-status");
  const result = document.querySelector("#registration-result");
  fieldset.disabled = true;
  status.textContent = t("Učitavamo rokove za registraciju…");
  let settingsTimeoutId;
  const settingsRequest = Promise.race([
    loadEventSettings(),
    new Promise((_, reject) => {
      settingsTimeoutId = window.setTimeout(() => reject(new Error("timeout")), 8000);
    })
  ]);
  settingsRequest.then((settings) => {
    const today = getSarajevoDateKey();
    const registrationOpen = !settings.maintenance_mode &&
      isDateWithinRange(today, settings.registration_start_date, settings.registration_end_date);
    fieldset.disabled = !registrationOpen;
    form.dataset.eventSettingsLoaded = "true";
    form.dataset.registrationOpen = String(registrationOpen);
    status.textContent = registrationOpen
      ? ""
      : settings.maintenance_mode
        ? settings.maintenance_message
        : t("Registracija trenutno nije otvorena prema objavljenim rokovima.");
  }).catch((error) => {
    // Do not trap visitors behind a disabled form when the settings request stalls.
    // Inputs remain editable; submission stays blocked until the schedule is verified.
    fieldset.disabled = false;
    form.dataset.eventSettingsLoaded = "true";
    form.dataset.registrationOpen = "false";
    status.textContent = t("Podatke možeš unijeti, ali trenutno ne možemo potvrditi rokove. Slanje će biti dostupno čim provjera uspije; pokušaj osvježiti stranicu.");
    console.warn("Registration schedule could not be verified; form inputs remain editable.", error);
  }).finally(() => {
    if (settingsTimeoutId) window.clearTimeout(settingsTimeoutId);
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (fieldset.disabled) return;
    if (form.dataset.registrationOpen !== "true") {
      status.textContent = t("Ne možemo trenutno potvrditi da je registracija otvorena. Podaci su sačuvani u obrascu; osvježi stranicu i pokušaj ponovo.");
      return;
    }
    if (!form.reportValidity()) return;

    const values = new FormData(form);
    const email = String(values.get("email") || "").trim().toLowerCase();
    const emailConfirmation = email; // The simplified form uses one email field; the server contract remains backward-compatible.
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    status.textContent = t("Obrađujemo prijavu…");

    try {
      const { data, error } = await raceSupabase.functions.invoke("register-participant", {
        body: {
          full_name: String(values.get("full_name") || "").trim(),
          email,
          email_confirmation: emailConfirmation,
          city: String(values.get("city") || "").trim(),
          country: String(values.get("country") || "").trim(),
          club_name: String(values.get("club_name") || "").trim(),
          age: Number(values.get("age")),
          gender: String(values.get("gender") || ""),
          is_minor: false,
          adult_confirmation: values.get("adult_confirmation") === "on",
          guardian_name: null,
          guardian_email: null,
          guardian_consent: false,
          privacy_consent: values.get("privacy_consent") === "on",
          rules_consent: values.get("rules_consent") === "on",
          public_name_consent: values.get("public_name_consent") === "on",
          public_photo_consent: values.get("public_photo_consent") === "on"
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
      heading.textContent = t("Prijava je odobrena");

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
      warning.textContent = t("Sačuvaj kod i token na sigurnom mjestu. Token se prikazuje samo jednom i organizator ga ne može ponovo prikazati. Potreban je za provjeru statusa; aktivnosti možeš prijavljivati i jednokratnom potvrdom e-maila.");

      const save = document.createElement("button");
      save.type = "button";
      save.className = "registration-result-copy";
      save.textContent = t("Sačuvaj potvrdu prijave");
      save.addEventListener("click", () => {
        const content = [
          "VIRTUALNA NOVOGODIŠNJA TRKA TUZLA 2026/2027",
          "",
          "Učesnički kod: " + registration.participant_code,
          "Pristupni token: " + registration.access_token,
          "",
          "Čuvaj ove podatke privatno. Token se prikazuje samo jednom i potreban je za provjeru statusa. Aktivnosti možeš prijavljivati i jednokratnom potvrdom e-maila."
        ].join("\n");
        const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = "VNT27-potvrda-prijave.txt";
        document.body.append(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
      });

      const copy = document.createElement("button");
      copy.type = "button";
      copy.className = "registration-result-copy";
      copy.textContent = t("Kopiraj kod i token");
      copy.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(
            "Kod: " + registration.participant_code + "\nToken: " + registration.access_token
          );
          copy.textContent = t("Podaci su kopirani");
          copy.classList.add("is-copied");
        } catch {
          copy.textContent = t("Kopiranje nije dostupno — sačuvaj podatke ručno");
        }
      });
      const giftOpen = document.createElement("button");
      giftOpen.type = "button";
      giftOpen.className = "registration-result-gift";
      giftOpen.textContent = t("Otvori svoj trkački poklon");
      giftOpen.addEventListener("click", () => giftDialog.showModal());
      const chatInvite = document.createElement("p");
      chatInvite.className = "registration-result-chat-invite";
      chatInvite.textContent = t("Želiš razgovarati s ostalim učesnicima? Otvori plutajući Chat trkača na stranici i potvrdi e-mail adresu korištenu za registraciju putem sigurnosnog linka.");
      result.append(heading, code, token, warning, copy, save, giftOpen, chatInvite);

      const giftDialog = document.createElement("dialog");
      giftDialog.className = "runner-gift-dialog";
      giftDialog.setAttribute("aria-labelledby", "runner-gift-title");
      const giftPanel = document.createElement("div");
      giftPanel.className = "runner-gift-panel";

      const giftClose = document.createElement("button");
      giftClose.type = "button";
      giftClose.className = "runner-gift-close";
      giftClose.setAttribute("aria-label", t("Zatvori poklon"));
      giftClose.textContent = "×";
      giftClose.addEventListener("click", () => giftDialog.close());

      const giftKicker = document.createElement("span");
      giftKicker.className = "runner-gift-kicker";
      giftKicker.textContent = t("MALI POKLON ZA TVOJ PRVI KORAK");
      const giftTitle = document.createElement("h2");
      giftTitle.className = "runner-gift-title";
      giftTitle.id = "runner-gift-title";
      giftTitle.textContent = t("Dobro došao/la u trkačku priču!");
      const giftHint = document.createElement("p");
      giftHint.className = "runner-gift-hint";
      giftHint.textContent = t("Svaka prijava zaslužuje mali znak pažnje. Otvori kutiju i pronađi svoju poruku.");

      const giftBox = document.createElement("button");
      giftBox.type = "button";
      giftBox.className = "runner-gift-box";
      giftBox.setAttribute("aria-label", t("Otvori poklon"));
      giftBox.setAttribute("aria-expanded", "false");
      const giftBase = document.createElement("span");
      giftBase.className = "runner-gift-base";
      const giftLid = document.createElement("span");
      giftLid.className = "runner-gift-lid";
      const giftBow = document.createElement("span");
      giftBow.className = "runner-gift-bow";
      giftBox.append(giftBase, giftLid, giftBow);

      const giftMessage = document.createElement("section");
      giftMessage.className = "runner-gift-message";
      giftMessage.hidden = true;
      const giftMessageLabel = document.createElement("span");
      giftMessageLabel.className = "runner-gift-message-label";
      giftMessageLabel.textContent = t("TVOJA JEDINSTVENA MOTIVACIONA PORUKA");
      const giftQuote = document.createElement("blockquote");
      giftQuote.tabIndex = -1;
      giftQuote.textContent = registration.motivation_message || t("Svaki kilometar počinje jednim hrabrim korakom. Nastavi svojim tempom!");
      const giftSignature = document.createElement("small");
      giftSignature.textContent = t("VIRTUALNA NOVOGODIŠNJA TRKA · 2026/2027");
      giftMessage.append(giftMessageLabel, giftQuote, giftSignature);

      giftBox.addEventListener("click", () => {
        giftBox.classList.add("is-open");
        giftBox.setAttribute("aria-expanded", "true");
        giftBox.disabled = true;
        giftHint.hidden = true;
        giftMessage.hidden = false;
        giftQuote.focus?.();
      });

      giftPanel.append(giftClose, giftKicker, giftTitle, giftHint, giftBox, giftMessage);
      giftDialog.append(giftPanel);
      document.body.append(giftDialog);
      giftDialog.addEventListener("click", (event) => {
        if (event.target === giftDialog) giftDialog.close();
      });
    } catch (error) {
      let message = error?.message || t("Prijavu trenutno nije moguće obraditi. Pokušaj ponovo.");
      try {
        const payload = await error?.context?.json?.();
        if (payload?.error) message = payload.error;
      } catch { /* Keep the original function error. */ }
      if (/već postoji|already exists|duplicate/i.test(message)) {
        message = t("Prijava s ovom e-mail adresom već postoji. Ako si se ranije registrovao/la, koristi provjeru statusa ili kontaktiraj organizatora.");
      }
      status.textContent = message;
      button.disabled = false;
    }
  });
}
