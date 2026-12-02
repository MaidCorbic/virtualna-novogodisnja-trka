// Private participant dashboard. The access token is sent only to the authenticated status RPC.
import { raceSupabase } from "./supabase-client.js";

const t = (value) => window.raceTranslate ? window.raceTranslate(value) : value;
const form = document.querySelector("#participant-status-form");
if (form) {
  const message = document.querySelector("#participant-status-message");
  const result = document.querySelector("#participant-status-result");
  const button = form.querySelector('button[type="submit"]');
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

      result.append(heading, progress, grid, renderActivityHistory(record.activity_history, code, token));
      if (record.achievement_approved === true && record.verification_id) {
        const diplomaLink = document.createElement("a");
        diplomaLink.className = "participant-diploma-link";
        diplomaLink.href = "./medal.html?code=" + encodeURIComponent(record.participant_code);
        diplomaLink.textContent = t("Otvori digitalnu finisher karticu i diplomu");
        result.append(diplomaLink);
      }
      const note = document.createElement("p");
      note.className = "participant-status-note";
      note.textContent = t("Kilometri se računaju tek nakon odobrenja administratora. Pristupni token se ne čuva u pregledniku i ne dijeli se s drugima.");
      result.append(note);
      result.hidden = false;
      message.textContent = t("Podaci su uspješno učitani.");
      form.elements.namedItem("access_token").value = "";
    } catch (error) {
      message.classList.add("participant-status-error");
      message.textContent = error?.message || t("Provjera trenutno nije moguća. Pokušaj ponovo.");
    } finally {
      button.disabled = false;
    }
  });
}
