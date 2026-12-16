import { raceSupabase } from "./supabase-client.js";

const t = (value) => window.raceTranslate ? window.raceTranslate(value) : value;
const form = document.querySelector("#participant-email-login-form");
const legacyForm = document.querySelector("#participant-status-form");

if (form && legacyForm) {
  const search = form.elements.namedItem("participant_search");
  const results = form.querySelector("[data-directory-results]");
  const selectedView = form.querySelector("[data-selected-participant]");
  const email = form.elements.namedItem("participant_email");
  const emailToggle = form.querySelector("[data-email-fallback]");
  const emailWrap = form.querySelector("[data-email-wrap]");
  const requestButton = form.querySelector("[data-request-code]");
  const codeStep = form.querySelector("[data-code-step]");
  const code = form.elements.namedItem("verification_code");
  const verifyButton = form.querySelector("[data-verify-code]");
  const message = form.querySelector("[data-login-message]");

  let challengeId = "";
  let timer = 0;
  let searchSequence = 0;
  let requestSequence = 0;
  let selectedParticipantCode = "";
  let progressRefreshTimer = 0;
  let activeOptionIndex = -1;

  const normalizeQuery = (value) => String(value || "").trim().replace(/\s+/g, " ");
  const clearSelection = () => {
    if (progressRefreshTimer) window.clearInterval(progressRefreshTimer);
    progressRefreshTimer = 0;
    selectedParticipantCode = "";
    selectedView.hidden = true;
    selectedView.textContent = "";
    form.querySelector("[data-public-progress-card]")?.remove();
  };
  const clearResults = () => {
    results.replaceChildren();
    results.hidden = true;
    activeOptionIndex = -1;
    search?.setAttribute("aria-expanded", "false");
    search?.removeAttribute("aria-activedescendant");
  };
  const resetChallenge = () => {
    challengeId = "";
    codeStep.hidden = true;
    code.value = "";
    verifyButton.disabled = true;
  };
  const say = (value, error = false) => {
    message.textContent = t(value);
    message.dataset.state = error ? "error" : "info";
  };
  const ensurePublicCard = () => {
    let card = form.querySelector("[data-public-progress-card]");
    if (!card) {
      card = document.createElement("section");
      card.className = "public-progress-card";
      card.dataset.publicProgressCard = "true";
      card.setAttribute("aria-live", "polite");
      selectedView.insertAdjacentElement("afterend", card);
    }
    return card;
  };
  const formatDuration = (seconds) => {
    if (!Number.isFinite(Number(seconds)) || Number(seconds) <= 0) return "—";
    const n = Math.round(Number(seconds)), h = Math.floor(n / 3600), m = Math.floor((n % 3600) / 60), s = n % 60;
    return h ? h + ":" + String(m).padStart(2,"0") + ":" + String(s).padStart(2,"0") : m + ":" + String(s).padStart(2,"0");
  };
  const formatPace = (seconds) => {
    if (!Number.isFinite(Number(seconds)) || Number(seconds) <= 0) return "—";
    const n = Math.round(Number(seconds));
    return Math.floor(n / 60) + ":" + String(n % 60).padStart(2,"0") + " min/km";
  };
  const loadPublicProgress = async (person) => {
    const card = ensurePublicCard();
    card.replaceChildren();
    card.dataset.state = "loading";
    const loading = document.createElement("div");
    loading.className = "public-progress-card__loading";
    loading.setAttribute("role", "status");
    loading.innerHTML = '<span class="public-progress-card__spinner" aria-hidden="true"></span><span>Učitavamo odobrene aktivnosti i trkačku statistiku…</span>';
    card.append(loading);

    const participantCode = String(person.participant_code || "").trim();
    if (!/^VNT27-[0-9]{6}$/.test(participantCode)) {
      card.dataset.state = "error";
      const error = document.createElement("p");
      error.className = "public-progress-card__error";
      error.textContent = "Javna kartica napretka trenutno nije dostupna za ovaj profil.";
      card.replaceChildren(error);
      return;
    }

    const numberValue = (value) => {
      const number = Number(value);
      return Number.isFinite(number) ? number : null;
    };
    // Force Bosnian decimal/date formatting even on browsers without bs-BA locale data.
    const formatDecimal = (value, maximumFractionDigits = 2) => {
      const number = Number(value);
      if (!Number.isFinite(number)) return "—";
      const rounded = number.toFixed(maximumFractionDigits);
      return rounded.replace(/\.?0+$/, "").replace(".", ",");
    };
    const formatKm = (value) => formatDecimal(value, 2) + " km";
    const formatShortDate = (value) => {
      const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ""));
      if (!match) return "Datum nije dostupan";
      return match[3] + "." + match[2] + "." + match[1] + ".";
    };
    const formatWeekRange = (start, end) => {
      const first = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(start || ""));
      const last = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(end || ""));
      if (!first || !last) return "Sedmica";
      if (first[1] === last[1] && first[2] === last[2]) return first[3] + "–" + last[3] + "." + first[2] + ".";
      return first[3] + "." + first[2] + ".–" + last[3] + "." + last[2] + ".";
    };
    const appendSvg = (parent, name, attributes = {}, textContent = "") => {
      const node = document.createElementNS("http://www.w3.org/2000/svg", name);
      Object.entries(attributes).forEach(([key, value]) => node.setAttribute(key, String(value)));
      if (textContent) node.textContent = textContent;
      parent.append(node);
      return node;
    };

    const makeBarChart = (titleText, descriptionText, entries, accent = false) => {
      const section = document.createElement("section");
      section.className = "public-progress-card__chart-panel";
      const heading = document.createElement("div");
      heading.className = "public-progress-card__chart-heading";
      const title = document.createElement("h4");
      title.textContent = titleText;
      const description = document.createElement("p");
      description.textContent = descriptionText;
      heading.append(title, description);
      section.append(heading);

      if (!entries.length) {
        const empty = document.createElement("p");
        empty.className = "public-progress-card__chart-empty";
        empty.textContent = "Grafikon će se prikazati nakon prve odobrene aktivnosti.";
        section.append(empty);
        return section;
      }

      const width = 400;
      const left = 126;
      const right = 38;
      const top = 16;
      const rowHeight = 38;
      const height = top + entries.length * rowHeight + 18;
      const plotWidth = width - left - right;
      const maxValue = Math.max(...entries.map((entry) => entry.value), 0.1);
      const scaleMax = maxValue <= 2 ? Math.ceil(maxValue * 2) / 2 : Math.ceil(maxValue / 2) * 2;
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.classList.add("public-progress-card__chart-svg");
      svg.setAttribute("viewBox", "0 0 " + width + " " + height);
      svg.setAttribute("role", "img");
      svg.setAttribute("aria-label", titleText + ". " + entries.map((entry) => entry.label + ": " + formatKm(entry.value)).join("; "));
      appendSvg(svg, "title", {}, titleText);
      appendSvg(svg, "desc", {}, descriptionText + ". Vrijednosti su iz odobrenih aktivnosti učesnika.");
      [0, 0.5, 1].forEach((fraction) => {
        const x = left + plotWidth * fraction;
        appendSvg(svg, "line", { x1: x, y1: top - 4, x2: x, y2: height - 14, class: "race-chart-gridline" });
        appendSvg(svg, "text", { x, y: height - 1, "text-anchor": "middle", class: "race-chart-axis-label" },
          formatDecimal(scaleMax * fraction, 1));
      });
      entries.forEach((entry, index) => {
        const y = top + index * rowHeight;
        const barWidth = Math.max(2, plotWidth * (entry.value / scaleMax));
        appendSvg(svg, "text", { x: left - 12, y: y + 17, "text-anchor": "end", class: "race-chart-category" }, entry.label);
        appendSvg(svg, "rect", {
          x: left, y: y + 4, width: barWidth, height: 17, rx: 6,
          class: accent ? "race-chart-bar race-chart-bar--gold" : "race-chart-bar"
        });
        appendSvg(svg, "text", { x: Math.min(width - 4, left + barWidth + 9), y: y + 17, class: "race-chart-value" },
          formatDecimal(entry.value, 2));
      });
      section.append(svg);
      const unit = document.createElement("span");
      unit.className = "public-progress-card__chart-unit";
      unit.textContent = "Kilometri (km)";
      section.append(unit);
      return section;
    };

    try {
      const { data, error } = await raceSupabase.rpc("get_public_participant_activity_card", { p_participant_code: participantCode });
      if (error) throw error;
      if (!data || typeof data !== "object" || Array.isArray(data)) {
        throw new Error("Javna kartica nije dostupna. Ime možda nije odobreno za javni prikaz.");
      }

      const labels = {
        running: "Trčanje",
        walking: "Hodanje",
        hiking: "Planinarenje",
        cycling: "Biciklizam",
        swimming: "Plivanje",
        ferata: "Ferata",
        other: "Ostalo"
      };
      const activities = (Array.isArray(data.activities) ? data.activities : [])
        .map((activity) => ({
          ...activity,
          distance: numberValue(activity.distance_km),
          date: String(activity.activity_date || "")
        }))
        .filter((activity) => activity.distance > 0)
        .sort((a, b) => b.date.localeCompare(a.date));
      const serverTotal = numberValue(data.total_km);
      const calculatedTotal = activities.reduce((sum, activity) => sum + activity.distance, 0);
      const totalKm = Math.max(0, serverTotal === null ? calculatedTotal : serverTotal);
      const activityCount = activities.length;
      const activeDays = new Set(activities.map((activity) => activity.date).filter((date) => /^\d{4}-\d{2}-\d{2}$/.test(date))).size;
      const longestActivity = activities.reduce((longest, activity) => Math.max(longest, activity.distance), 0);
      const targetKm = 4;
      const targetPercent = Math.min(100, Math.round((totalKm / targetKm) * 100));

      const headingRow = document.createElement("div");
      headingRow.className = "public-progress-card__heading";
      const headingGroup = document.createElement("div");
      const eyebrow = document.createElement("span");
      eyebrow.className = "public-progress-card__eyebrow";
      eyebrow.textContent = "VNT27 · RACE PERFORMANCE";
      const heading = document.createElement("h3");
      heading.textContent = String(data.display_name || person.display_name || "Trkački napredak");
      const intro = document.createElement("p");
      intro.className = "public-progress-card__meta";
      intro.textContent = "STARTNI BROJ " + String(data.bib_number || person.bib_number || "—") +
        (data.club_name ? "  ·  " + String(data.club_name) : "");
      headingGroup.append(eyebrow, heading, intro);
      const status = document.createElement("span");
      status.className = "public-progress-card__status" + (totalKm >= targetKm ? " is-complete" : "");
      status.textContent = totalKm >= targetKm ? "CILJ OSTVAREN" : "TRKA U TOKU";
      headingRow.append(headingGroup, status);

      const goal = document.createElement("section");
      goal.className = "public-progress-card__goal";
      const goalTop = document.createElement("div");
      goalTop.className = "public-progress-card__goal-top";
      const goalLabel = document.createElement("strong");
      goalLabel.textContent = "NAPREDAK PREMA CILJU · 4 KM";
      const goalValue = document.createElement("span");
      goalValue.textContent = formatDecimal(totalKm, 2) + " / 4 km";
      goalTop.append(goalLabel, goalValue);
      const track = document.createElement("div");
      track.className = "public-progress-card__goal-track";
      track.setAttribute("role", "progressbar");
      track.setAttribute("aria-label", "Napredak prema cilju od 4 kilometra");
      track.setAttribute("aria-valuemin", "0");
      track.setAttribute("aria-valuemax", "4");
      track.setAttribute("aria-valuenow", String(Math.min(4, totalKm)));
      const fill = document.createElement("span");
      fill.style.width = targetPercent + "%";
      track.append(fill);
      const goalNote = document.createElement("p");
      goalNote.textContent = totalKm >= targetKm
        ? "Minimalni cilj trke je ostvaren na osnovu odobrenih aktivnosti."
        : "Do minimalnog cilja preostaje " + formatDecimal(targetKm - totalKm, 2) + " km.";
      goal.append(goalTop, track, goalNote);

      const metrics = document.createElement("div");
      metrics.className = "public-progress-card__metrics";
      const addMetric = (label, value, hint, modifier) => {
        const item = document.createElement("article");
        item.className = "public-progress-card__metric" + (modifier ? " " + modifier : "");
        const caption = document.createElement("span");
        caption.textContent = label;
        const strong = document.createElement("strong");
        strong.textContent = value;
        item.append(caption, strong);
        if (hint) {
          const small = document.createElement("small");
          small.textContent = hint;
          item.append(small);
        }
        metrics.append(item);
      };

      const paceValue = numberValue(data.average_pace_seconds_per_km);
      const speedValue = numberValue(data.average_speed_kmh);
      addMetric("UKUPNA KILOMETRAŽA", formatKm(totalKm), "Zbir odobrenih aktivnosti", "is-distance");
      addMetric("ODOBRENE AKTIVNOSTI", String(activityCount), "Potvrđene od organizatora");
      addMetric("AKTIVNI DANI", String(activeDays), "Različiti datumi aktivnosti");
      addMetric("PROSJEČNI PACE", paceValue && paceValue > 0 ? formatPace(paceValue) : "—", "Samo trčanja s evidentiranim vremenom");
      addMetric("PROSJEČNA BRZINA", speedValue && speedValue > 0
        ? formatDecimal(speedValue, 2) + " km/h" : "—",
        "Iz ukupnog vremena i kilometraže trčanja");
      addMetric("NAJDUŽA AKTIVNOST", activities.length ? formatKm(longestActivity) : "—", "Najduža pojedinačna odobrena aktivnost");

      const fitness = document.createElement("section");
      fitness.className = "public-progress-card__fitness";
      const fitnessCopy = document.createElement("div");
      const fitnessEyebrow = document.createElement("span");
      fitnessEyebrow.textContent = "TRKAČKA FORMA · INDEKS";
      const fitnessTitle = document.createElement("h4");
      fitnessTitle.textContent = "VDOT procjena";
      const fitnessNote = document.createElement("p");
      fitnessNote.textContent = "Daniels–Gilbert indeks izveden iz najboljeg evidentiranog trčanja s vremenom. Nije laboratorijsko mjerenje VO₂max.";
      fitnessCopy.append(fitnessEyebrow, fitnessTitle, fitnessNote);
      const fitnessValue = document.createElement("strong");
      const vdot = numberValue(data.estimated_vo2max);
      fitnessValue.textContent = vdot !== null && vdot >= 10 && vdot <= 90 ? formatDecimal(vdot, 1) : "—";
      fitness.append(fitnessCopy, fitnessValue);

      const weekly = new Map();
      const typeTotals = new Map();
      activities.forEach((activity) => {
        const label = labels[activity.activity_type] || "Ostalo";
        typeTotals.set(label, (typeTotals.get(label) || 0) + activity.distance);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(activity.date)) return;
        const date = new Date(activity.date + "T12:00:00Z");
        if (Number.isNaN(date.getTime())) return;
        const mondayOffset = (date.getUTCDay() + 6) % 7;
        date.setUTCDate(date.getUTCDate() - mondayOffset);
        const key = date.toISOString().slice(0, 10);
        weekly.set(key, (weekly.get(key) || 0) + activity.distance);
      });
      const weeklyEntries = [...weekly.entries()].sort(([a], [b]) => a.localeCompare(b)).slice(-8).map(([week, value]) => {
        const startDate = new Date(week + "T12:00:00Z");
        const endDate = new Date(startDate);
        endDate.setUTCDate(endDate.getUTCDate() + 6);
        const label = formatWeekRange(week, endDate.toISOString().slice(0, 10));
        return { label, value };
      });
      const typeEntries = [...typeTotals.entries()].sort((a, b) => b[1] - a[1]).map(([label, value]) => ({ label, value }));

      const charts = document.createElement("div");
      charts.className = "public-progress-card__charts";
      charts.append(
        makeBarChart("Sedmični obim", "Zbir odobrenih kilometara po kalendarskoj sedmici.", weeklyEntries, true),
        makeBarChart("Kilometraža po vrsti", "Raspodjela kilometara prema vrsti odobrene aktivnosti.", typeEntries, false)
      );

      const history = document.createElement("section");
      history.className = "public-progress-card__history-section";
      const historyHeading = document.createElement("div");
      historyHeading.className = "public-progress-card__history-heading";
      const historyTitle = document.createElement("h4");
      historyTitle.textContent = "Historija aktivnosti";
      const historyCount = document.createElement("span");
      historyCount.textContent = activityCount + (activityCount === 1 ? " odobrena aktivnost" : " odobrenih aktivnosti");
      historyHeading.append(historyTitle, historyCount);
      const list = document.createElement("div");
      list.className = "public-progress-card__history";
      if (!activities.length) {
        const empty = document.createElement("p");
        empty.className = "public-progress-card__history-empty";
        empty.textContent = "Još nema odobrenih aktivnosti. Kada organizator potvrdi prvu aktivnost, statistika i grafikoni će se automatski popuniti.";
        list.append(empty);
      } else {
        activities.forEach((activity) => {
          const row = document.createElement("article");
          const detail = document.createElement("div");
          detail.className = "public-progress-card__activity-detail";
          const name = document.createElement("strong");
          name.textContent = labels[activity.activity_type] || "Aktivnost";
          const date = document.createElement("span");
          date.textContent = formatShortDate(activity.date);
          detail.append(name, date);
          const distance = document.createElement("strong");
          distance.className = "public-progress-card__activity-distance";
          distance.textContent = formatKm(activity.distance);
          const duration = activity.duration_seconds ? document.createElement("small") : null;
          if (duration) duration.textContent = formatDuration(activity.duration_seconds);
          const result = document.createElement("div");
          result.className = "public-progress-card__activity-result";
          result.append(distance);
          if (duration) result.append(duration);
          row.append(detail, result);
          list.append(row);
        });
      }
      history.append(historyHeading, list);

      const footer = document.createElement("p");
      footer.className = "public-progress-card__privacy";
      footer.textContent = "Prikazane su isključivo odobrene aktivnosti iz perioda trke. Podaci se osvježavaju automatski svakih 60 sekundi dok je profil otvoren.";
      card.dataset.state = "ready";
      card.replaceChildren(headingRow, goal, metrics, fitness, charts, history, footer);
    } catch (error) {
      card.dataset.state = "error";
      const message = document.createElement("p");
      message.className = "public-progress-card__error";
      message.textContent = error?.message || "Trenutno nije moguće učitati trkački napredak.";
      card.replaceChildren(message);
    }
  };

  const chooseParticipant = (person) => {
    activeOptionIndex = -1;
    search?.setAttribute("aria-expanded", "false");
    search?.removeAttribute("aria-activedescendant");
    selectedParticipantCode = String(person.participant_code || ""); clearResults();
    selectedView.textContent = "Odabran učesnik: " + String(person.display_name || ""); selectedView.hidden = false;
    search.value = String(person.display_name || ""); resetChallenge(); requestButton.hidden = false;
    say("Javni trkački napredak je učitan. E-mail prijava je odvojena opcija za privatni profil.");
    void loadPublicProgress(person);
    if (progressRefreshTimer) window.clearInterval(progressRefreshTimer);
    progressRefreshTimer = window.setInterval(() => {
      if (!document.hidden && selectedParticipantCode === String(person.participant_code || "")) void loadPublicProgress(person);
    }, 60000);
  };

  const fillDirectory = async (query, sequence) => {
    if (sequence !== searchSequence) return;
    if (query.length < 2) {
      clearResults();
      say("Unesi najmanje dva slova imena ili prezimena za pretragu.");
      return;
    }
    say("Pretražujemo listu prijavljenih učesnika…");
    try {
      const { data, error } = await raceSupabase.functions.invoke("activity-email-auth", {
        body: { action: "directory", query }
      });
      if (error) throw error;
      if (sequence !== searchSequence || normalizeQuery(search.value) !== query) return;
      const people = Array.isArray(data?.participants) ? data.participants : [];
      const validPeople = people.filter((person) => person?.participant_code && String(person.display_name || "").trim());
      clearResults();
      validPeople.forEach((person, index) => {
        const option = document.createElement("button");
        option.id = "participant-directory-option-" + index;
        option.dataset.optionIndex = String(index);
        option.setAttribute("aria-selected", "false");
        option.type = "button";
        option.className = "participant-directory-option";
        option.setAttribute("role", "option");
        const name = document.createElement("span");
        name.textContent = String(person.display_name).trim();
        option.append(name);
        if (person.bib_number) {
          const bib = document.createElement("small");
          bib.textContent = "BIB " + person.bib_number;
          bib.style.cssText = "flex:none;color:#6b8293;font-size:11px;font-weight:700";
          option.append(bib);
        }
        option.addEventListener("click", () => chooseParticipant(person));
        results.append(option);
      });
      if (!validPeople.length) {
        const empty = document.createElement("p");
        empty.className = "participant-directory-empty";
        empty.textContent = "Nema javno prikazanih imena koja odgovaraju ovom unosu. Provjeri pravopis ili koristi e-mail adresu.";
        results.append(empty);
        results.hidden = false;
        search?.setAttribute("aria-expanded", "true");
        say("Pretraga je završena. Nema podudaranja za uneseni pojam.");
      } else {
        results.hidden = false;
        search?.setAttribute("aria-expanded", "true");
        say("Pronađeno: " + validPeople.length + ". Odaberi svoje ime sa liste.");
      }
    } catch (error) {
      if (sequence !== searchSequence) return;
      clearResults();
      const status = error?.context?.status;
      say(status === 429
        ? "Previše pretraga u kratkom periodu. Sačekaj malo pa pokušaj ponovo."
        : (error?.message || "Pretraga trenutno nije dostupna. Pokušaj ponovo."), true);
    }
  };

  const setActiveOption = (index) => {
    const options = [...results.querySelectorAll(".participant-directory-option")];
    if (!options.length) return;
    activeOptionIndex = (index + options.length) % options.length;
    options.forEach((option, i) => {
      const active = i === activeOptionIndex;
      option.setAttribute("aria-selected", String(active));
      option.classList.toggle("is-keyboard-active", active);
    });
    const active = options[activeOptionIndex];
    search?.setAttribute("aria-activedescendant", active.id);
    active.scrollIntoView({ block: "nearest" });
  };

  search?.addEventListener("keydown", (event) => {
    if (results.hidden) return;
    const options = [...results.querySelectorAll(".participant-directory-option")];
    if (!options.length) {
      if (event.key === "Escape") clearResults();
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveOption(activeOptionIndex + 1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveOption(activeOptionIndex < 0 ? options.length - 1 : activeOptionIndex - 1);
    } else if (event.key === "Enter" && activeOptionIndex >= 0) {
      event.preventDefault();
      options[activeOptionIndex].click();
    } else if (event.key === "Escape") {
      event.preventDefault();
      clearResults();
    }
  });

  search?.addEventListener("input", () => {
    clearTimeout(timer);
    searchSequence += 1;
    requestSequence += 1;
    requestButton.disabled = false;
    clearSelection();
    clearResults();
    resetChallenge();
    const sequence = searchSequence;
    const query = normalizeQuery(search.value);
    if (query.length < 2) {
      say("Unesi najmanje dva slova imena ili prezimena za pretragu.");
      return;
    }
    say("Pretraga će se pokrenuti nakon kratke pauze…");
    timer = setTimeout(() => fillDirectory(query, sequence), 220);
  });

  emailToggle?.addEventListener("click", () => {
    const show = emailWrap.hidden;
    if (show) {
      searchSequence += 1;
      requestSequence += 1;
      requestButton.disabled = false;
      clearTimeout(timer);
      search.value = "";
      clearSelection();
      clearResults();
      resetChallenge();
    }
    emailWrap.hidden = !show;
    email.required = show;
    emailToggle.setAttribute("aria-expanded", String(show));
    emailToggle.textContent = t(show ? "Sakrij e-mail opciju" : "Ne vidim svoje ime — koristi e-mail");
    if (show) email.focus();
  });

  requestButton?.addEventListener("click", async () => {
    const participantCode = selectedParticipantCode;
    const suppliedEmail = emailWrap.hidden ? "" : String(email.value || "").trim().toLowerCase();
    if (!participantCode && !suppliedEmail) {
      say("Prvo pronađi i odaberi svoje ime ili otvori e-mail opciju.", true);
      search.focus();
      return;
    }
    if (suppliedEmail && !email.checkValidity()) {
      email.reportValidity();
      return;
    }
    requestButton.disabled = true;
    const currentRequest = ++requestSequence;
    say("Šaljemo jednokratni kod na e-mail adresu iz registracije…");
    try {
      const { data, error } = await raceSupabase.functions.invoke("activity-email-auth", {
        body: { action: "request_dashboard", participant_code: participantCode || undefined, email: suppliedEmail || undefined }
      });
      if (error) throw error;
      if (currentRequest !== requestSequence) return;
      if (!data?.success || !data?.challenge_id) throw new Error(data?.error || "Kod trenutno nije moguće poslati.");
      challengeId = data.challenge_id;
      codeStep.hidden = false;
      code.required = true;
      code.disabled = false;
      verifyButton.disabled = false;
      code.focus();
      say(data.message || "Ako podaci odgovaraju prijavi, kod je poslan. Provjeri i neželjenu poštu.");
    } catch (error) {
      if (currentRequest !== requestSequence) return;
      let detail = error?.message || "Kod trenutno nije moguće poslati.";
      try { const payload = await error?.context?.json?.(); if (payload?.error) detail = payload.error; } catch {}
      say(detail, true);
    } finally {
      if (currentRequest === requestSequence) requestButton.disabled = false;
    }
  });

  document.addEventListener("race-participant-dashboard-logout", () => {
    form.hidden = false;
    code.value = "";
    codeStep.hidden = true;
    clearSelection();
    clearResults();
  });

  verifyButton?.addEventListener("click", async () => {
    const enteredCode = String(code.value || "").trim();
    if (!challengeId || !/^\d{6}$/.test(enteredCode)) {
      say("Unesi šestocifreni kod iz e-maila.", true);
      code.focus();
      return;
    }
    verifyButton.disabled = true;
    const currentVerification = ++requestSequence;
    say("Provjeravamo kod i otvaramo tvoj profil…");
    try {
      const { data, error } = await raceSupabase.functions.invoke("activity-email-auth", {
        body: { action: "verify", challenge_id: challengeId, code: enteredCode }
      });
      if (error) throw error;
      if (currentVerification !== requestSequence) return;
      if (!data?.success || !data?.session_token) throw new Error(data?.error || "Kod nije moguće potvrditi.");
      const { data: identity, error: identityError } = await raceSupabase.functions.invoke("activity-email-auth", {
        body: { action: "dashboard_identity", session_token: data.session_token }
      });
      if (currentVerification !== requestSequence) return;
      if (identityError || !identity?.participant_code) throw identityError || new Error("Nije moguće učitati prijavu.");
      legacyForm.elements.namedItem("participant_code").value = identity.participant_code;
      legacyForm.elements.namedItem("access_token").value = data.session_token;
      const remember = legacyForm.elements.namedItem("remember_participant_session");
      if (remember) remember.checked = false;
      challengeId = "";
      say("E-mail je potvrđen. Učitavamo tvoj lični trkački napredak.");
      document.addEventListener("race-participant-progress-updated", () => { form.hidden = true; }, { once: true });
      legacyForm.requestSubmit();
    } catch (error) {
      if (currentVerification !== requestSequence) return;
      let detail = error?.message || "Kod nije moguće potvrditi.";
      try { const payload = await error?.context?.json?.(); if (payload?.error) detail = payload.error; } catch {}
      say(detail, true);
      verifyButton.disabled = false;
    }
  });
}
