(() => {
  const form = document.querySelector("#participant-status-form");
  if (!form) return;
  const codeInput = form.elements.namedItem("participant_code");
  const tokenInput = form.elements.namedItem("access_token");
  if (!codeInput || !tokenInput) return;

  const codeHint = document.createElement("small");
  codeHint.className = "participant-live-hint";
  codeHint.setAttribute("aria-live", "polite");
  codeInput.closest(".registration-field")?.append(codeHint);

  const tokenField = tokenInput.closest(".registration-field");
  const tokenHint = document.createElement("small");
  tokenHint.className = "participant-live-hint";
  tokenHint.setAttribute("aria-live", "polite");
  tokenField?.append(tokenHint);

  let tokenToggle = tokenField?.querySelector(".participant-token-toggle");
  if (!tokenToggle) {
    tokenToggle = document.createElement("button");
    tokenToggle.type = "button";
    tokenToggle.className = "participant-token-toggle";
    tokenField?.append(tokenToggle);
  }
  tokenToggle.type = "button";
  tokenToggle.textContent = "Prikaži token";
  tokenToggle.setAttribute("aria-pressed", "false");
  tokenToggle.setAttribute("aria-label", "Prikaži ili sakrij pristupni token");

  const updateCode = () => {
    let value = String(codeInput.value || "").toUpperCase().replace(/\s+/g, "");
    if (/^\d{1,6}$/.test(value)) value = "VNT27-" + value;
    if (codeInput.value !== value) codeInput.value = value;
    const valid = /^VNT27-\d{6}$/.test(value);
    codeHint.textContent = valid
      ? "Format koda je ispravan."
      : "Format: VNT27-000001. Razmaci se automatski uklanjaju.";
    codeInput.setAttribute("aria-invalid", String(value.length > 0 && !valid));
    codeInput.closest(".registration-field")?.classList.toggle("is-valid", valid);
    codeInput.closest(".registration-field")?.classList.toggle("is-invalid", value.length > 0 && !valid);
  };
  const updateToken = () => {
    const length = String(tokenInput.value || "").length;
    tokenHint.textContent = length >= 32
      ? "Dužina tokena je dovoljna. Token ostaje privatan."
      : length + " / 32 znakova minimum";
    tokenInput.setAttribute("aria-invalid", String(length > 0 && length < 32));
  };
  codeInput.addEventListener("input", updateCode);
  codeInput.addEventListener("change", updateCode);
  tokenInput.addEventListener("input", updateToken);
  tokenToggle.addEventListener("click", () => {
    const visible = tokenInput.type === "password";
    tokenInput.type = visible ? "text" : "password";
    tokenToggle.textContent = visible ? "Sakrij token" : "Prikaži token";
    tokenToggle.setAttribute("aria-pressed", String(visible));
  });
  updateCode();
  updateToken();

  const result = document.querySelector("#participant-status-result");
  if (!result) return;
  const copyText = async (value, button, successText) => {
    try {
      await navigator.clipboard.writeText(value);
      const original = button.textContent;
      button.textContent = successText;
      window.setTimeout(() => { button.textContent = original; }, 1800);
    } catch {
      button.textContent = "Kopiranje nije dostupno";
      window.setTimeout(() => { button.textContent = "Kopiraj moj kod"; }, 1800);
    }
  };

  const observer = new MutationObserver(() => {
    const heading = result.querySelector("h3");
    if (heading && !heading.querySelector(".participant-copy-code")) {
      const code = heading.textContent.split("·").pop()?.trim() || "";
      const copyButton = document.createElement("button");
      copyButton.type = "button";
      copyButton.className = "participant-copy-code";
      copyButton.textContent = "Kopiraj moj kod";
      copyButton.addEventListener("click", () => copyText(code, copyButton, "Kod kopiran"));
      heading.append(copyButton);
    }

    result.querySelectorAll(".participant-activity-history").forEach((history) => {
      if (history.dataset.enhanced === "true") return;
      history.dataset.enhanced = "true";
      const rows = [...history.querySelectorAll(".participant-activity-item")];
      rows.forEach((row) => {
        const statusNode = row.querySelector(".participant-activity-status");
        row.dataset.reviewStatus = [...(statusNode?.classList || [])]
          .find((name) => name.startsWith("is-") && name !== "is-")?.slice(3) || "pending";
        row.dataset.searchText = row.textContent || "";
        const dateText = row.querySelector("p")?.textContent?.split("·")[0]?.trim() || "";
        row.dataset.activityDate = dateText;
      });

      const summary = document.createElement("div");
      summary.className = "participant-activity-summary";
      const counts = {
        approved: rows.filter((row) => row.dataset.reviewStatus === "approved").length,
        pending: rows.filter((row) => row.dataset.reviewStatus === "pending").length,
        rejected: rows.filter((row) => row.dataset.reviewStatus === "rejected").length
      };
      [
        ["Odobrene", counts.approved, "approved"],
        ["Na čekanju", counts.pending, "pending"],
        ["Odbijene", counts.rejected, "rejected"]
      ].forEach(([label, count, state]) => {
        const card = document.createElement("div");
        card.className = "participant-activity-summary__item is-" + state;
        const value = document.createElement("strong");
        value.textContent = String(count);
        const caption = document.createElement("span");
        caption.textContent = label;
        card.append(value, caption);
        summary.append(card);
      });

      const toolbar = document.createElement("div");
      toolbar.className = "participant-activity-tools";
      const search = document.createElement("input");
      search.type = "search";
      search.placeholder = "Pretraži tip aktivnosti ili datum…";
      search.setAttribute("aria-label", "Pretraži evidenciju aktivnosti");
      const filter = document.createElement("select");
      filter.setAttribute("aria-label", "Filtriraj aktivnosti po statusu");
      [
        ["all", "Svi statusi"], ["approved", "Odobrene"],
        ["pending", "Na čekanju"], ["rejected", "Odbijene"]
      ].forEach(([value, label]) => {
        const option = document.createElement("option");
        option.value = value;
        option.textContent = label;
        filter.append(option);
      });
      const sort = document.createElement("select");
      sort.setAttribute("aria-label", "Redoslijed aktivnosti");
      [["newest", "Najnovije prvo"], ["oldest", "Najstarije prvo"]].forEach(([value, label]) => {
        const option = document.createElement("option");
        option.value = value;
        option.textContent = label;
        sort.append(option);
      });
      toolbar.append(search, filter, sort);

      const countLine = document.createElement("p");
      countLine.className = "participant-activity-filter-count";
      countLine.setAttribute("role", "status");
      countLine.setAttribute("aria-live", "polite");

      const normalize = (value) => String(value || "")
        .normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("bs-BA");
      const historyList = history.querySelector(".participant-activity-list");
      if (!historyList) return;

      const applyFilters = () => {
        const q = normalize(search.value.trim());
        const selectedStatus = filter.value;
        const visible = rows.filter((row) => {
          const matchesText = !q || normalize(row.dataset.searchText).includes(q);
          const matchesStatus = selectedStatus === "all" || row.dataset.reviewStatus === selectedStatus;
          row.hidden = !(matchesText && matchesStatus);
          return !row.hidden;
        });
        const sorted = sort.value === "oldest" ? [...rows].reverse() : rows;
        sorted.forEach((row) => historyList.append(row));
        countLine.textContent = "Prikazano " + visible.length + " od " + rows.length + " aktivnosti.";
      };

      const insight = document.createElement("section");
      insight.className = "participant-mural-insights";
      insight.setAttribute("aria-label", "Dodatni uvid u evidenciju aktivnosti");
      const distances = rows.map(row => {
        const match = (row.textContent || "").match(/(\\d+(?:[.,]\\d+)?)\\s*km\\b/i);
        return match ? Number(match[1].replace(",", ".")) : 0;
      }).filter(value => Number.isFinite(value) && value > 0);
      const activityDays = new Set(rows.map(row =>
        (row.querySelector("p")?.textContent || "").split("·")[0].trim()
      ).filter(Boolean));
      const insightItems = [
        ["NAJDUŽA EVIDENTIRANA AKTIVNOST", distances.length
          ? Math.max(...distances).toLocaleString("bs-BA", { maximumFractionDigits: 2 }) + " km"
          : "—"],
        ["DANI S EVIDENTIRANOM AKTIVNOŠĆU", String(activityDays.size)],
        ["UKUPNO EVIDENCIJA", String(rows.length)]
      ];
      const insightHeading = document.createElement("h4");
      insightHeading.textContent = "MURALNI UVIDI";
      const insightGrid = document.createElement("div");
      insightGrid.className = "participant-mural-insights__grid";
      insightItems.forEach(([label, value]) => {
        const item = document.createElement("article");
        item.className = "participant-mural-insights__item";
        const metric = document.createElement("strong");
        metric.textContent = value;
        const caption = document.createElement("span");
        caption.textContent = label;
        item.append(metric, caption);
        insightGrid.append(item);
      });
      insight.append(insightHeading, insightGrid);

      history.insertBefore(insight, historyList);
      history.insertBefore(toolbar, historyList);
      historyList.insertAdjacentElement("afterend", countLine);
      search.addEventListener("input", applyFilters);
      filter.addEventListener("change", applyFilters);
      sort.addEventListener("change", applyFilters);
      applyFilters();
    });

    const progress = result.querySelector(".participant-progress");
    if (progress && !progress.querySelector(".participant-progress-next")) {
      const next = document.createElement("p");
      next.className = "participant-progress-next";
      const approvedMetric = [...result.querySelectorAll(".participant-status-metric")]
        .find((metric) => metric.querySelector("span")?.textContent?.includes("ODOBRENI KILOMETRI"));
      const raw = approvedMetric?.querySelector("strong")?.textContent || "0";
      const value = Number(raw.replace(",", ".").replace(/[^0-9.]/g, "")) || 0;
      const left = Math.max(0, 4 - value);
      next.textContent = left > 0
        ? "Sljedeća prekretnica: ukupno 4,00 odobrena kilometra. Preostalo: " +
          left.toLocaleString("bs-BA", { maximumFractionDigits: 2 }) + " km."
        : "Minimalni cilj je dostignut. Nastavi pratiti nove odobrene aktivnosti.";
      progress.append(next);
    }

    if (progress && !progress.dataset.visualEnhanced) {
      progress.dataset.visualEnhanced = "true";
      const rawKm = [...result.querySelectorAll(".participant-status-metric")]
        .find(metric => /ODOBRENI KILOMETRI/i.test(metric.querySelector("span")?.textContent || ""))
        ?.querySelector("strong")?.textContent || "0";
      const approvedKm = Math.max(0, Number(rawKm.replace(",", ".").replace(/[^0-9.]/g, "")) || 0);
      const percentage = Math.min(100, Math.max(0, approvedKm / 4 * 100));
      progress.dataset.progressLevel = approvedKm >= 4 ? "complete" : approvedKm >= 2 ? "halfway" : "building";
      const copy = progress.querySelector(".participant-progress-copy");
      if (copy) {
        const percent = document.createElement("span");
        percent.className = "participant-progress-percent";
        percent.textContent = Math.round(percentage) + "% ostvareno";
        copy.append(percent);
      }
      const track = progress.querySelector(".participant-progress-track");
      if (track) {
        track.setAttribute("aria-valuenow", String(Math.min(4, approvedKm)));
        track.setAttribute("aria-valuetext", approvedKm.toLocaleString("bs-BA", { maximumFractionDigits: 2 }) + " od 4 kilometra");
      }
      const milestones = document.createElement("div");
      milestones.className = "participant-progress-milestones";
      milestones.setAttribute("aria-label", "Prekretnice cilja od četiri kilometra");
      [1, 2, 3, 4].forEach(km => {
        const point = document.createElement("span");
        point.textContent = km + " km";
        if (approvedKm >= km) point.classList.add("is-reached");
        milestones.append(point);
      });
      track?.insertAdjacentElement("afterend", milestones);
      const state = document.createElement("span");
      state.className = "participant-progress-state";
      state.textContent = approvedKm >= 4 ? "CILJ OSTVAREN" : approvedKm >= 2 ? "NA DOBROM PUTU" : "NAPREDAK KA CILJU";
      progress.append(state);
    }

    result.classList.add("is-loaded");
    result.querySelectorAll(".participant-status-metric").forEach((metric, index) => {
      metric.style.setProperty("--metric-order", String(index));
    });
  });
  observer.observe(result, { childList: true, subtree: true });
})();