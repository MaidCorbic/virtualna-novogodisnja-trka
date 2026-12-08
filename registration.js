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
  loadEventSettings().then((settings) => {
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
    fieldset.disabled = true;
    form.dataset.eventSettingsLoaded = "true";
    form.dataset.registrationOpen = "false";
    status.textContent = t("Rokove registracije trenutno nije moguće provjeriti. Pokušaj kasnije.");
    console.warn("Registration form remains closed because event settings could not be loaded.", error);
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (fieldset.disabled || !form.reportValidity()) return;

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
          public_name_consent: values.get("public_name_consent") === "on"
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
      warning.textContent = t("Sačuvaj kod i token na sigurnom mjestu. Token se prikazuje samo jednom i organizator ga ne može ponovo prikazati.");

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
          "Čuvaj ove podatke privatno. Token se prikazuje samo jednom i potreban je za provjeru statusa i slanje aktivnosti."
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
      const dicePalette = [
        { face: "#ef476f", top: "#ff8aa3", side: "#bd294e" },
        { face: "#06a6a6", top: "#5bd1c8", side: "#087b83" },
        { face: "#4f7cff", top: "#91aaff", side: "#3154bd" },
        { face: "#f4a62a", top: "#ffd078", side: "#bd7414" },
        { face: "#8b5cf6", top: "#b89aff", side: "#6037bd" },
        { face: "#20a464", top: "#73d69b", side: "#147346" },
        { face: "#e45bba", top: "#f39bd8", side: "#a93787" },
        { face: "#d15b36", top: "#f49a70", side: "#963b25" },
        { face: "#3989a8", top: "#82c5dc", side: "#236078" },
        { face: "#a1a92c", top: "#d0d66a", side: "#6c7418" },
        { face: "#cf477d", top: "#f28fb2", side: "#96305a" },
        { face: "#64748b", top: "#a5b4c6", side: "#3d4c61" }
      ];
      const participantNumber = Number(String(registration.participant_code).match(/(\\d+)$/)?.[1] || 0);
      const diceColor = dicePalette[participantNumber % dicePalette.length];
      const participantDice = document.createElement("div");
      participantDice.className = "participant-color-dice";
      participantDice.style.setProperty("--dice-face", diceColor.face);
      participantDice.style.setProperty("--dice-top", diceColor.top);
      participantDice.style.setProperty("--dice-side", diceColor.side);
      participantDice.setAttribute("role", "img");
      participantDice.setAttribute("aria-label", t("Tvoja jedinstvena boja učesnika"));
      const diceTop = document.createElement("span");
      diceTop.className = "participant-color-dice__top";
      const diceFront = document.createElement("span");
      diceFront.className = "participant-color-dice__front";
      const diceSide = document.createElement("span");
      diceSide.className = "participant-color-dice__side";
      participantDice.append(diceTop, diceFront, diceSide);
      const diceLabel = document.createElement("p");
      diceLabel.className = "participant-color-dice-label";
      diceLabel.textContent = t("Tvoja boja učesnika");
      result.append(heading, participantDice, diceLabel, code, token, warning, copy, save, giftOpen);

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
