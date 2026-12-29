// Private participant dashboard. The access token is sent only to the authenticated status RPC.
import { raceSupabase } from "./supabase-client.js";
import { createParticipantPerformanceCenter } from "./participant-performance-center.mjs?v=20261216-02";

const t = (value) => window.raceTranslate ? window.raceTranslate(value) : value;
const form = document.querySelector("#participant-status-form");
if (form) {
  const message = document.querySelector("#participant-status-message");
  const result = document.querySelector("#participant-status-result");
  const button = form.querySelector('button[type="submit"]');
  const remember = form.elements.namedItem("remember_participant_session");
  const tokenInput = form.elements.namedItem("access_token");
  const tokenToggle = form.querySelector(".participant-token-toggle");
  tokenToggle?.addEventListener("click", () => {
    if (!tokenInput) return;
    const reveal = tokenInput.type === "password";
    tokenInput.type = reveal ? "text" : "password";
    tokenToggle.textContent = t(reveal ? "Sakrij" : "Prikaži");
    tokenToggle.setAttribute("aria-pressed", String(reveal));
    tokenToggle.setAttribute("aria-label", t(reveal ? "Sakrij pristupni token" : "Prikaži pristupni token"));
  });
  const sessionKey = "vnt27-participant-session";
  try {
    const saved = JSON.parse(sessionStorage.getItem(sessionKey) || "null");
    if (saved && typeof saved.code === "string" && typeof saved.token === "string") {
      form.elements.namedItem("participant_code").value = saved.code;
      form.elements.namedItem("access_token").value = saved.token;
      if (remember) remember.checked = true;
    }
  } catch {}
  const formatKm = (value) => new Intl.NumberFormat("bs-BA", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(value) || 0);
  const statusLabel = (value) => ({
    pending: t("Na čekanju"),
    approved: t("Odobrena"),
    rejected: t("Odbijena"),
    active: t("Aktivna"),
    completed: t("Završena")
  }[String(value || "").toLowerCase()] || String(value || t("Nije dostupno")));

  const addMetric = (container, label, value) => {
    const metric = document.createElement("div");
    metric.className = "participant-status-metric";
    const title = document.createElement("span");
    title.textContent = label;
    const number = document.createElement("strong");
    number.textContent = value;
    metric.append(title, number);
    container.append(metric);
  };

  const renderActivityHistory = (items, participantCode, accessToken) => {
    const section = document.createElement("section");
    section.className = "participant-activity-history";
    const title = document.createElement("h4");
    title.textContent = t("Evidencija poslanih aktivnosti");
    section.append(title);
    if (!Array.isArray(items) || !items.length) {
      const empty = document.createElement("p");
      empty.className = "participant-status-note";
      empty.textContent = t("Još nema poslanih aktivnosti. Kada pošalješ prvu aktivnost, ovdje će se prikazati njen status.");
      section.append(empty);
      return section;
    }
    const list = document.createElement("div");
    list.className = "participant-activity-list";
    items.forEach((item) => {
      const row = document.createElement("article");
      row.className = "participant-activity-item";
      const top = document.createElement("div");
      top.className = "participant-activity-top";
      const activity = document.createElement("strong");
      activity.textContent = String(item.activity_type || t("Aktivnost"));
      const status = document.createElement("span");
      status.className = "participant-activity-status is-" + String(item.review_status || "pending").toLowerCase();
      status.textContent = statusLabel(item.review_status);
      top.append(activity, status);
      const meta = document.createElement("p");
      const date = item.activity_date ? new Intl.DateTimeFormat("bs-BA", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(String(item.activity_date) + "T12:00:00Z")) : "—";
      meta.textContent = date + " · " + formatKm(item.distance_km) + " km";
      row.append(top, meta);
      if (item.review_status === "rejected" && item.review_note) {
        const reason = document.createElement("p");
        reason.className = "participant-status-note participant-rejection-reason";
        reason.textContent = t("Razlog odbijanja: ") + String(item.review_note);
        row.append(reason);
      }
      if (item.appeal_status) {
        const appealStatus = document.createElement("p");
        appealStatus.className = "participant-appeal-status";
        const appealLabels = { pending: t("Žalba je zaprimljena i čeka pregled."), in_review: t("Žalba je u razmatranju."), accepted: t("Žalba je prihvaćena."), rejected: t("Žalba je razmotrena i odbijena.") };
        appealStatus.textContent = appealLabels[item.appeal_status] || t("Status žalbe: ") + item.appeal_status;
        row.append(appealStatus);
      }
      if (item.review_status === "rejected" && !["pending","in_review","accepted"].includes(item.appeal_status)) {
        const appealForm = document.createElement("form");
        appealForm.className = "participant-appeal-form";
        const appealTitle = document.createElement("strong");
        appealTitle.textContent = t("Zatraži ponovno razmatranje");
        const appealText = document.createElement("textarea");
        appealText.required = true;
        appealText.minLength = 10;
        appealText.maxLength = 1500;
        appealText.rows = 3;
        appealText.placeholder = t("Objasni zašto smatraš da aktivnost treba ponovo pregledati (10–1.500 znakova).");
        const appealHint = document.createElement("small");
        appealHint.textContent = t("Ako imaš novi fajl kao dokaz, pošalji ga kroz „Prijavi problem“ i navedi datum aktivnosti i učesnički kod.");
        const appealButton = document.createElement("button");
        appealButton.type = "submit";
        appealButton.className = "participant-appeal-submit";
        appealButton.textContent = t("Pošalji žalbu");
        const appealFeedback = document.createElement("p");
        appealFeedback.className = "participant-status-note";
        appealFeedback.setAttribute("aria-live","polite");
        appealForm.append(appealTitle,appealText,appealHint,appealButton,appealFeedback);
        appealForm.addEventListener("submit",async(event)=>{
          event.preventDefault();
          if(!appealForm.reportValidity())return;
          appealButton.disabled=true;
          appealFeedback.textContent=t("Sigurno šaljemo žalbu…");
          try{
            const {data,error}=await raceSupabase.rpc("submit_activity_appeal",{
              p_participant_code:participantCode,
              p_access_token:accessToken,
              p_activity_id:item.id,
              p_appeal_message:appealText.value.trim()
            });
            if(error)throw error;
            item.appeal_status="pending";
            appealFeedback.textContent=t("Žalba je zaprimljena. Organizator će je ponovo razmotriti.");
            const appealStatus=document.createElement("p");
            appealStatus.className="participant-appeal-status";
            appealStatus.textContent=t("Žalba je zaprimljena i čeka pregled.");
            appealForm.replaceWith(appealStatus);
          }catch(error){
            appealFeedback.textContent=error?.message||t("Žalbu trenutno nije moguće poslati. Pokušaj ponovo.");
            appealButton.disabled=false;
          }
        });
        row.append(appealForm);
      }
      list.append(row);
    });
    section.append(list);
    return section;
  };

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    document.dispatchEvent(new CustomEvent("race-participant-session-ended"));
    const values = new FormData(form);
    const code = String(values.get("participant_code") || "").trim().toUpperCase();
    const token = String(values.get("access_token") || "").trim();
    if (!code || !token) return;

    button.disabled = true;
    message.classList.remove("participant-status-error");
    message.textContent = t("Provjeravamo tvoje podatke…");
    result.hidden = true;
    result.replaceChildren();

    try {
      const { data, error } = await raceSupabase.rpc("get_participant_status", {
        p_participant_code: code,
        p_access_token: token
      });
      if (error) throw error;
      const record = Array.isArray(data) ? data[0] : data;
      if (!record || !record.participant_code) throw new Error(t("Podaci nisu pronađeni. Provjeri kod i token."));
      const resolvedCode = String(record.participant_code).trim().toUpperCase();
      if (record.registration_status === "approved") {
        window.raceParticipantChatSession = { code: resolvedCode, token };
        window.dispatchEvent(new CustomEvent("race-participant-authenticated", {
          detail: { participantCode: resolvedCode, accessToken: token }
        }));
      }
      if (remember?.checked) {
        try { sessionStorage.setItem(sessionKey, JSON.stringify({ code: resolvedCode, token })); }
        catch { message.textContent = t("Preglednik ne dozvoljava čuvanje sesije. Nastavi bez pamćenja pristupa."); }
      } else {
        try { sessionStorage.removeItem(sessionKey); } catch {}
      }
      const profileResponse = await raceSupabase.rpc("get_participant_profile", {
        p_participant_code: resolvedCode, p_access_token: token
      });
      if (profileResponse.error) throw profileResponse.error;
      const profile = profileResponse.data;
      let badgeRows = [];
      let performanceData = null;
      let performanceLoadFailed = false;
      if (record.registration_status === "approved") {
        const badgeResponse = await raceSupabase.rpc("get_participant_badges", {
          p_participant_code: resolvedCode, p_access_token: token
        });
        if (badgeResponse.error) throw badgeResponse.error;
        badgeRows = Array.isArray(badgeResponse.data) ? badgeResponse.data : [];

        // Performance metrics are a separate token-gated RPC so they remain available
        // even when a participant has not consented to public name display.
        try {
          const performanceResponse = await raceSupabase.rpc("get_participant_performance_card", {
            p_participant_code: resolvedCode,
            p_access_token: token
          });
          if (performanceResponse.error) throw performanceResponse.error;
          if (performanceResponse.data && typeof performanceResponse.data === "object" && !Array.isArray(performanceResponse.data)) {
            performanceData = performanceResponse.data;
          } else {
            performanceLoadFailed = true;
          }
        } catch (performanceError) {
          performanceLoadFailed = true;
          console.warn("Race Performance Center trenutno nije dostupan.", performanceError);
        }
      }

      const heading = document.createElement("h3");
      heading.textContent = t("Moj napredak · ") + record.participant_code;
      const approvedKm = Number(record.approved_kilometres) || 0;
      const remainingKm = Math.max(0, Number(record.remaining_kilometres ?? (4 - approvedKm)) || 0);
      const progress = document.createElement("section");
      progress.className = "participant-progress";
      const progressCopy = document.createElement("div");
      progressCopy.className = "participant-progress-copy";
      const progressLabel = document.createElement("strong");
      progressLabel.textContent = t("Cilj od 4 km");
      const progressValue = document.createElement("span");
      progressValue.textContent = formatKm(approvedKm) + " / 4,00 km";
      progressCopy.append(progressLabel, progressValue);
      const track = document.createElement("div");
      track.className = "participant-progress-track";
      track.setAttribute("role", "progressbar");
      track.setAttribute("aria-label", t("Napredak prema cilju od 4 kilometra"));
      track.setAttribute("aria-valuemin", "0");
      track.setAttribute("aria-valuemax", "4");
      track.setAttribute("aria-valuenow", String(Math.min(4, approvedKm)));
      track.setAttribute("aria-valuetext", formatKm(Math.min(4, approvedKm)) + " od 4,00 km");
      track.dataset.progressKm = formatKm(Math.min(4, approvedKm));
      const fill = document.createElement("span");
      fill.style.width = Math.min(100, Math.max(0, approvedKm / 4 * 100)) + "%";
      track.append(fill);
      const remaining = document.createElement("p");
      remaining.textContent = remainingKm > 0
        ? t("Preostalo do cilja: ") + formatKm(remainingKm) + " km"
        : t("Minimum od 4 km je ostvaren.");
      progress.append(progressCopy, track, remaining);

      const grid = document.createElement("div");
      grid.className = "participant-status-grid";
      addMetric(grid, t("STATUS PRIJAVE"), statusLabel(record.registration_status));
      addMetric(grid, t("ODOBRENE AKTIVNOSTI"), String(Number(record.approved_activities) || 0));
      addMetric(grid, t("AKTIVNOSTI NA ČEKANJU"), String(Number(record.pending_activities) || 0));
      addMetric(grid, t("ODOBRENI KILOMETRI"), formatKm(approvedKm) + " km");
      if (record.club_name) addMetric(grid, t("KLUB"), record.club_name);
      addMetric(grid, t("STATUS PRIZNANJA"), record.achievement_approved === true
        ? t("Završetak potvrđen · kartica dostupna")
        : (approvedKm >= 4 ? t("Čeka potvrdu administratora") : t("Potrebno najmanje 4 odobrena km")));


      const badgeSection = document.createElement("section");
      badgeSection.className = "participant-badges";
      const badgeHeading = document.createElement("h4");
      badgeHeading.textContent = t("Moje digitalne značke");
      const badgeIntro = document.createElement("p");
      badgeIntro.textContent = t("Značke se dodjeljuju automatski prema odobrenim aktivnostima. Ne utiču na osnovni uslov od 4 km.");
      const badgeGrid = document.createElement("div");
      badgeGrid.className = "participant-badge-grid";
      const badgeDefinitions = badgeRows.map((item) => ({
        title: t(item.title),
        detail: t(item.description),
        earned: item.earned === true,
        icon: String(item.icon || "★"),
        progress: Number(item.progress) || 0,
        target: Number(item.target) || 1,
        rarity: String(item.rarity || "").toLowerCase()
      }));
      for (const badge of badgeDefinitions) {
        const card = document.createElement("article");
        const rarityClass = ["uncommon", "rare", "epic", "legendary"].includes(badge.rarity) ? " is-" + badge.rarity : "";
        card.className = "participant-badge" + (badge.earned ? " is-earned" : " is-locked") + rarityClass;
        const icon = document.createElement("span"); icon.className = "participant-badge-icon"; icon.textContent = badge.icon;
        const name = document.createElement("strong"); name.textContent = badge.title;
        const detail = document.createElement("small"); detail.textContent = badge.detail;
        const state = document.createElement("em"); state.textContent = badge.earned ? t("Osvojeno") : t("Još nije osvojeno");
        card.append(icon,name,detail);
        if (!badge.earned && badge.target > 1) {
          const progress = document.createElement("div"); progress.className = "participant-badge-progress";
          const progressFill = document.createElement("span");
          progressFill.style.width = Math.min(100, Math.max(0, badge.progress / badge.target * 100)) + "%";
          progress.append(progressFill); card.append(progress);
        }
        card.append(state); badgeGrid.append(card);
      }
      badgeSection.append(badgeHeading,badgeIntro,badgeGrid);

      let performanceSection = null;
      if (record.registration_status === "approved") {
        if (performanceData) {
          try {
            performanceSection = createParticipantPerformanceCenter(performanceData);
          } catch (renderError) {
            console.warn("Race Performance Center nije moguće prikazati.", renderError);
            performanceLoadFailed = true;
          }
        }
        if (!performanceSection && performanceLoadFailed) {
          performanceSection = document.createElement("section");
          performanceSection.className = "participant-performance-center vnt-perf-unavailable";
          const unavailableTitle = document.createElement("h4");
          unavailableTitle.textContent = t("Trkačka analitika");
          const unavailableText = document.createElement("p");
          unavailableText.textContent = t("Analitika trenutno nije dostupna. Osnovni pregled i evidencija aktivnosti ostaju dostupni.");
          performanceSection.append(unavailableTitle, unavailableText);
        }
      }
      result.append(heading, progress, grid);
      if (performanceSection) result.append(performanceSection);
      result.append(badgeSection, renderActivityHistory(record.activity_history, resolvedCode, token));

      const profileSection = document.createElement("section");
      profileSection.className = "participant-profile-editor";
      const profileTitle = document.createElement("h4");
      profileTitle.textContent = t("Moj profil i podaci");
      const profileHint = document.createElement("p");
      profileHint.className = "participant-status-note";
      profileHint.textContent = t("Ovdje možeš ažurirati grad, državu, klub i dobrovoljnu saglasnost za javni prikaz imena. Ime, e-mail i godine mijenja organizator radi zaštite evidencije.");
      const profileForm = document.createElement("form");
      profileForm.className = "participant-profile-form";
      const profileFields = [
        ["city", t("Grad / mjesto"), profile.city || ""],
        ["country", t("Država"), profile.country || ""],
        ["club_name", t("Sportski klub"), profile.club_name || ""]
      ];
      for (const [name,label,value] of profileFields) {
        const fieldLabel = document.createElement("label");
        fieldLabel.className = "registration-field";
        const caption = document.createElement("span");
        caption.textContent = label;
        const input = document.createElement("input");
        input.name = name; input.type = "text"; input.maxLength = 120; input.value = String(value);
        fieldLabel.append(caption,input); profileForm.append(fieldLabel);
      }
      const consentLabel = document.createElement("label");
      consentLabel.className = "registration-check";
      const consent = document.createElement("input");
      consent.type = "checkbox"; consent.name = "public_name_consent"; consent.checked = profile.public_name_consent === true;
      const consentText = document.createElement("span");
      consentText.textContent = t("Dozvoljavam javni prikaz imena i podataka u tabeli učesnika.");
      consentLabel.append(consent,consentText); profileForm.append(consentLabel);
      const saveProfile = document.createElement("button");
      saveProfile.type = "submit"; saveProfile.className = "registration-submit"; saveProfile.textContent = t("Sačuvaj izmjene profila");
      const profileFeedback = document.createElement("p");
      profileFeedback.className = "registration-form-status"; profileFeedback.setAttribute("aria-live","polite");
      profileForm.append(saveProfile,profileFeedback);
      profileForm.addEventListener("submit", async (profileEvent) => {
        profileEvent.preventDefault();
        saveProfile.disabled = true; profileFeedback.textContent = t("Čuvamo izmjene…");
        try {
          const { data: updated, error: updateError } = await raceSupabase.rpc("update_participant_profile", {
            p_participant_code: resolvedCode,
            p_access_token: token,
            p_city: profileForm.elements.namedItem("city").value.trim(),
            p_country: profileForm.elements.namedItem("country").value.trim(),
            p_club_name: profileForm.elements.namedItem("club_name").value.trim(),
            p_public_name_consent: consent.checked
          });
          if (updateError) throw updateError;
          profileFeedback.textContent = t("Podaci profila su uspješno ažurirani.");
          profile.public_name_consent = updated.public_name_consent;
        } catch (updateError) {
          profileFeedback.textContent = updateError?.message || t("Izmjene trenutno nije moguće sačuvati.");
        } finally { saveProfile.disabled = false; }
      });
      const photoConsentFeedback = document.createElement("p");
      photoConsentFeedback.className = "participant-status-note";
      photoConsentFeedback.setAttribute("aria-live", "polite");
      if (profile.public_photo_consent === true) {
        const withdrawPhotoConsent = document.createElement("button");
        withdrawPhotoConsent.type = "button";
        withdrawPhotoConsent.className = "participant-session-end";
        withdrawPhotoConsent.textContent = t("Povuci saglasnost za javni prikaz fotografije");
        withdrawPhotoConsent.addEventListener("click", async () => {
          if (!window.confirm(t("Da li želiš povući saglasnost za javni prikaz fotografije? Fotografije i ostali podaci neće biti obrisani."))) return;
          withdrawPhotoConsent.disabled = true;
          photoConsentFeedback.textContent = t("Obrađujemo zahtjev…");
          try {
            const { data: withdrawal, error: withdrawalError } = await raceSupabase.functions.invoke("withdraw-photo-consent", {
              body: { participant_code: resolvedCode, access_token: token }
            });
            if (withdrawalError) throw withdrawalError;
            if (!withdrawal?.success) throw new Error(withdrawal?.error || t("Saglasnost trenutno nije moguće povući."));
            profile.public_photo_consent = false;
            profile.public_photo_consent_withdrawn_at = withdrawal.withdrawn_at || null;
            photoConsentFeedback.textContent = withdrawal.message || t("Saglasnost je povučena. Fotografije nisu obrisane.");
            withdrawPhotoConsent.remove();
          } catch (withdrawalError) {
            photoConsentFeedback.textContent = withdrawalError?.message || t("Zahtjev trenutno nije moguće obraditi. Pokušaj ponovo.");
            withdrawPhotoConsent.disabled = false;
          }
        });
        profileSection.append(withdrawPhotoConsent);
      } else {
        photoConsentFeedback.textContent = t("Nema aktivne saglasnosti za javni prikaz fotografije.");
      }
      profileSection.append(profileTitle,profileHint,profileForm,photoConsentFeedback);
      result.append(profileSection);
      if (record.registration_status === "approved" && Number(record.approved_kilometres) > 0) {
        document.dispatchEvent(new CustomEvent("race-participant-achievements", {
          detail: { result, record, profile, badges: badgeRows }
        }));
      }

      if (approvedKm >= 4) {
        const diplomaLink = document.createElement("a");
        diplomaLink.className = "participant-diploma-link";
        diplomaLink.href = "./medal.html?code=" + encodeURIComponent(record.participant_code);
        diplomaLink.textContent = t("Preuzmi personalizovanu diplomu i finisher karticu");
        result.append(diplomaLink);

        // Startni broj se prikazuje samo ako je serverski izdata potvrda.
        if (record.achievement_approved === true && record.verification_id) {
          const awardCard = document.getElementById("finisher-start-number-award");
          if (awardCard) awardCard.hidden = false;
        }
      }
      const note = document.createElement("p");
      note.className = "participant-status-note";
      note.textContent = remember?.checked
        ? t("Kilometri se računaju tek nakon odobrenja administratora. Pristupni token je zapamćen samo u sesiji ove kartice i uklanja se zatvaranjem kartice.")
        : t("Kilometri se računaju tek nakon odobrenja administratora. Pristupni token nije sačuvan u sesiji preglednika.");
      result.append(note);

      const endSession = document.createElement("button");
      endSession.type = "button";
      endSession.className = "participant-session-end";
      endSession.textContent = t("Završi sesiju");
      endSession.setAttribute("aria-label", t("Završi sesiju i ukloni zapamćeni pristup sa ovog uređaja"));
      endSession.addEventListener("click", () => {
        const activeToken = String(form.elements.namedItem("access_token")?.value || "");
        if (/^[0-9a-f]{64}$/.test(activeToken)) {
          void raceSupabase.functions.invoke("activity-email-auth", { body: { action: "revoke", session_token: activeToken } });
        }
        try { sessionStorage.removeItem(sessionKey); } catch {}
        form.elements.namedItem("participant_code").value = "";
        form.elements.namedItem("access_token").value = "";
        if (remember) remember.checked = false;
        result.hidden = true;
        result.replaceChildren();
        message.classList.remove("participant-status-error");
        message.textContent = t("Sesija je završena. Tvoji podaci nisu obrisani; za ponovni pristup unesi kod i token.");
        window.raceParticipantChatSession = null;
        document.dispatchEvent(new CustomEvent("race-participant-session-ended"));
        document.dispatchEvent(new CustomEvent("race-participant-dashboard-logout"));
        form.elements.namedItem("participant_code")?.focus();
      });
      result.append(endSession);
      result.hidden = false;

      document.dispatchEvent(new CustomEvent("race-participant-progress-updated", { detail: { record: { participant_code: record.participant_code, registration_status: record.registration_status, approved_kilometres: record.approved_kilometres, remaining_kilometres: record.remaining_kilometres, approved_activities: record.approved_activities, pending_activities: record.pending_activities } } }));
      message.textContent = t("Podaci su uspješno učitani.");
      if (!remember?.checked) form.elements.namedItem("access_token").value = "";
    } catch (error) {
      message.classList.add("participant-status-error");
      message.textContent = error?.message || t("Provjera trenutno nije moguća. Pokušaj ponovo.");
    } finally {
      button.disabled = false;
    }
  });
  document.addEventListener("activity-submission-success", (event) => {
    const detail = event.detail || {};
    if (!detail.refreshStatus || !detail.participantCode || !detail.accessToken) return;
    const codeField = form.elements.namedItem("participant_code");
    const tokenField = form.elements.namedItem("access_token");
    if (!codeField || !tokenField) return;
    codeField.value = String(detail.participantCode);
    tokenField.value = String(detail.accessToken);
    form.requestSubmit();
  });

}
