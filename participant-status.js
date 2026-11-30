// Private participant status lookup. Credentials are used only for this RPC call.
import { raceSupabase } from "./supabase-client.js";

const t = (value) => window.raceTranslate ? window.raceTranslate(value) : value;
const form = document.querySelector("#participant-status-form");
if (form) {
  const message = document.querySelector("#participant-status-message");
  const result = document.querySelector("#participant-status-result");
  const button = form.querySelector('button[type="submit"]');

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

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;

    const values = new FormData(form);
    const code = String(values.get("participant_code") || "").trim().toUpperCase();
    const token = String(values.get("access_token") || "").trim();
    if (!code || !token) return;

    button.disabled = true;
    message.classList.remove("participant-status-error");
    message.textContent = t("Provjeravamo podatke…");
    result.hidden = true;
    result.replaceChildren();

    try {
      const { data, error } = await raceSupabase.rpc("get_participant_status", {
        p_participant_code: code,
        p_access_token: token
      });
      if (error) throw error;

      const record = Array.isArray(data) ? data[0] : data;
      if (!record || !record.participant_code) {
        throw new Error(t("Podaci nisu pronađeni. Provjeri kod i token."));
      }

      const heading = document.createElement("h3");
      heading.textContent = t("Status učesnika: ") + record.participant_code;
      const grid = document.createElement("div");
      grid.className = "participant-status-grid";
      addMetric(grid, t("STATUS PRIJAVE"), statusLabel(record.registration_status));
      addMetric(grid, t("ODOBRENE AKTIVNOSTI"), String(Number(record.approved_activities) || 0));
      addMetric(grid, t("AKTIVNOSTI NA ČEKANJU"), String(Number(record.pending_activities) || 0));
      addMetric(grid, t("ODOBRENI KILOMETRI"), new Intl.NumberFormat("bs-BA", { maximumFractionDigits: 2 }).format(Number(record.approved_kilometres) || 0) + " km");
      if (record.club_name) addMetric(grid, t("KLUB"), record.club_name);
      addMetric(grid, t("DIPLOMA"), record.achievement_approved === true ? t("Odobrena od administratora") : (Number(record.approved_kilometres) >= 4 ? t("Čeka završnu potvrdu administratora") : t("Uslov: najmanje 4 odobrena km")));
      const note = document.createElement("p");
      note.className = "participant-status-note";
      note.textContent = t("Prikazani su samo podaci povezani s unesenim kodom i tokenom. Ako status nije ispravan ili imaš pitanje, kontaktiraj organizatora.");
      result.append(heading, grid);
      if (record.achievement_approved === true) {
        const diplomaLink = document.createElement("a");
        diplomaLink.className = "participant-diploma-link";
        diplomaLink.href = "./medal.html";
        diplomaLink.textContent = t("Preuzmi svoju digitalnu diplomu");
        result.append(diplomaLink);
      }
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
