(() => {
  "use strict";
  const tool = document.getElementById("tuzla-archive-tool");
  const result = document.getElementById("participant-status-result");
  const input = document.getElementById("archive-approved-km");
  const button = document.getElementById("archive-sync-approved");
  const note = document.getElementById("archive-sync-status");
  if (!tool || !result || !input || !button || !note) return;

  const readApprovedKm = () => {
    const metric = [...result.querySelectorAll(".participant-status-metric")].find((item) =>
      /ODOBRENI\s+KILOMETRI/i.test(item.querySelector("span")?.textContent || "")
    );
    if (!metric) return null;
    const raw = metric.querySelector("strong")?.textContent || "";
    const match = raw.replace(/\s/g, "").match(/[0-9]+(?:[,.][0-9]+)?/);
    if (!match) return null;
    const value = Number(match[0].replace(",", "."));
    return Number.isFinite(value) && value >= 0 ? value : null;
  };

  const refreshAvailability = () => {
    const available = !result.hidden && readApprovedKm() !== null;
    button.disabled = !available;
    if (available) {
      note.textContent = "Pronađeni su tvoji odobreni kilometri. Jednim klikom ih prenesi u kalkulator.";
    } else if (!result.hidden) {
      note.textContent = "U rezultatu još nema prikazanog zbira odobrenih kilometara.";
    } else {
      note.textContent = "Prvo provjeri svoj status u odjeljku iznad.";
    }
  };

  button.addEventListener("click", () => {
    const km = readApprovedKm();
    if (km === null) {
      refreshAvailability();
      return;
    }
    input.value = String(km);
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
    note.textContent = "Preuzeto: " + km.toLocaleString("bs-BA", { maximumFractionDigits: 2 }) + " odobrenih km.";
    tool.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });

  const observer = new MutationObserver(refreshAvailability);
  observer.observe(result, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden"] });
  refreshAvailability();
})();