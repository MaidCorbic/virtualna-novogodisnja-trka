import { raceSupabase } from "./supabase-client.js";

const t = (value) => window.raceTranslate ? window.raceTranslate(value) : value;
const form = document.querySelector("#participant-email-login-form");
const legacyForm = document.querySelector("#participant-status-form");

if (form && legacyForm) {
  const search = form.elements.namedItem("participant_search");
  // Enforce readable input foreground/background even when later theme styles use !important.
  [search, form.elements.namedItem("participant_email"), form.elements.namedItem("verification_code")]
    .filter(Boolean)
    .forEach((input) => {
      input.style.setProperty("background-color", "#f8fbfd", "important");
      input.style.setProperty("color", "#15364d", "important");
      input.style.setProperty("-webkit-text-fill-color", "#15364d", "important");
      input.style.setProperty("color-scheme", "light", "important");
    });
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
  let activeOptionIndex = -1;
  const directoryCache = new Map();
  const directoryRequests = new Map();
  const DIRECTORY_CACHE_TTL = 60_000;
  const DIRECTORY_CACHE_LIMIT = 20;

  const getDirectoryPeople = async (query) => {
    const key = query.toLocaleLowerCase("bs-BA");
    const cached = directoryCache.get(key);
    if (cached && Date.now() - cached.at < DIRECTORY_CACHE_TTL) return cached.people;
    const pending = directoryRequests.get(key);
    if (pending) return pending;

    const request = (async () => {
      const { data, error } = await raceSupabase.functions.invoke("activity-email-auth", {
        body: { action: "directory", query }
      });
      if (error) throw error;
      const people = (Array.isArray(data?.participants) ? data.participants : [])
        .filter((person) => person?.participant_code && String(person.display_name || "").trim());
      directoryCache.set(key, { people, at: Date.now() });
      if (directoryCache.size > DIRECTORY_CACHE_LIMIT) {
        const oldestKey = directoryCache.keys().next().value;
        if (oldestKey !== undefined) directoryCache.delete(oldestKey);
      }
      return people;
    })();

    directoryRequests.set(key, request);
    try {
      return await request;
    } finally {
      if (directoryRequests.get(key) === request) directoryRequests.delete(key);
    }
  };

  const normalizeQuery = (value) => String(value || "").trim().replace(/\s+/g, " ");
  const formatVdotScore = (value) => {
    if (value === null || value === undefined || value === "") return null;
    const score = Number(value);
    return Number.isFinite(score) && score >= 10 && score <= 90 ? score.toFixed(1).replace(".", ",") : null;
  };
  const clearSelection = () => {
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
    if (!message) return;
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

    const makeChartShell = (titleText, descriptionText) => {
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
      return section;
    };
    const addChartEmptyState = (section, textContent) => {
      const empty = document.createElement("p");
      empty.className = "public-progress-card__chart-empty";
      empty.textContent = textContent;
      section.append(empty);
      return section;
    };
    const attachChartScroller = (section, svg, label) => {
      const viewport = document.createElement("div");
      viewport.className = "public-progress-card__chart-scroll";
      viewport.setAttribute("role", "region");
      viewport.setAttribute("aria-label", label + " — pomjerajte horizontalno za pregled svih podataka");
      viewport.tabIndex = 0;
      viewport.append(svg);

      const controls = document.createElement("div");
      controls.className = "public-progress-card__chart-nav";
      controls.hidden = true;
      const back = document.createElement("button");
      back.type = "button";
      back.className = "public-progress-card__chart-nav-button";
      back.textContent = "PRETHODNO";
      back.setAttribute("aria-label", "Pomjeri grafikon ulijevo");
      const forward = document.createElement("button");
      forward.type = "button";
      forward.className = "public-progress-card__chart-nav-button";
      forward.textContent = "SLJEDEĆE";
      forward.setAttribute("aria-label", "Pomjeri grafikon udesno");
      controls.append(back, forward);

      const updateControls = () => {
        const maxScroll = Math.max(0, viewport.scrollWidth - viewport.clientWidth);
        controls.hidden = maxScroll < 8;
        back.disabled = viewport.scrollLeft <= 3;
        forward.disabled = viewport.scrollLeft >= maxScroll - 3;
      };
      back.addEventListener("click", () => viewport.scrollBy({ left: -Math.max(220, viewport.clientWidth * .72), behavior: "smooth" }));
      forward.addEventListener("click", () => viewport.scrollBy({ left: Math.max(220, viewport.clientWidth * .72), behavior: "smooth" }));
      viewport.addEventListener("scroll", updateControls, { passive: true });
      viewport.addEventListener("wheel", event => {
        if (Math.abs(event.deltaY) > Math.abs(event.deltaX) && viewport.scrollWidth > viewport.clientWidth + 4) {
          viewport.scrollLeft += event.deltaY;
          event.preventDefault();
        }
      }, { passive: false });
      if (typeof ResizeObserver === "function") {
        const observer = new ResizeObserver(updateControls);
        observer.observe(viewport);
      }
      section.append(viewport, controls);
      requestAnimationFrame(updateControls);
      return viewport;
    };
    const moveChartFocus = (svg, selector, index, direction) => {
      const hits = [...svg.querySelectorAll(selector)];
      const next = Math.max(0, Math.min(hits.length - 1, index + direction));
      if (hits[next]) {
        hits[next].focus();
        hits[next].scrollIntoView({ block: "nearest", inline: "nearest" });
      }
    };

    const makeWeeklyVolumeChart = (entries) => {
      const section = makeChartShell("Sedmični obim", "Odaberite sedmicu za pregled kilometraže i odobrenih aktivnosti.");
      if (!entries.length) return addChartEmptyState(section, "Sedmični obim će se prikazati nakon prve odobrene aktivnosti.");
      const width = Math.max(500, 48 + 18 + Math.max(entries.length, 7) * 66), height = 238, left = 48, right = 18, top = 20, bottom = 48;
      const plotWidth = width - left - right, plotHeight = height - top - bottom;
      const maxValue = Math.max(0, ...entries.map(entry => entry.value));
      const tickStep = maxValue > 20 ? 10 : maxValue > 10 ? 5 : maxValue > 5 ? 2 : 1;
      const scaleMax = Math.max(tickStep, Math.ceil(maxValue / tickStep) * tickStep);
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.classList.add("public-progress-card__chart-svg");
      svg.setAttribute("viewBox", "0 0 " + width + " " + height);
      svg.style.setProperty("width", width + "px", "important");
      svg.style.setProperty("max-width", "none", "important");
      svg.setAttribute("role", "group");
      svg.setAttribute("aria-label", "Interaktivni sedmični obim. Odaberite stub za detalje.");
      appendSvg(svg, "title", {}, "Sedmični obim");
      appendSvg(svg, "desc", {}, "Interaktivni stubičasti grafikon odobrene kilometraže po kalendarskim sedmicama.");
      for (let tick = 0; tick <= 4; tick += 1) {
        const value = scaleMax * tick / 4;
        const y = top + plotHeight - plotHeight * tick / 4;
        appendSvg(svg, "line", { x1: left, y1: y, x2: width - right, y2: y, class: "race-chart-gridline" });
        appendSvg(svg, "text", { x: left - 9, y: y + 4, "text-anchor": "end", class: "race-chart-axis-label" }, formatDecimal(value, 0));
      }
      const slot = plotWidth / entries.length;
      const barWidth = Math.min(42, Math.max(13, slot * 0.46));
      const detail = document.createElement("div");
      detail.className = "public-progress-card__chart-detail";
      detail.setAttribute("aria-live", "polite");
      const selectWeek = (index) => {
        const entry = entries[index];
        svg.querySelectorAll(".race-chart-bar-hit").forEach((node, i) => {
          node.classList.toggle("is-selected", i === index);
          node.setAttribute("aria-pressed", String(i === index));
        });
        const rangeLabel = entry.start && entry.end ? formatWeekRange(entry.start, entry.end) : entry.label;
        const weekActivities = entry.activities || [];
        detail.replaceChildren();
        const strong = document.createElement("strong");
        strong.textContent = rangeLabel + " · " + formatKm(entry.value);
        const caption = document.createElement("span");
        caption.textContent = weekActivities.length
          ? weekActivities.length + (weekActivities.length === 1 ? " odobrena aktivnost" : " odobrenih aktivnosti")
          : "Bez odobrenih aktivnosti";
        detail.append(strong, caption);
      };
      entries.forEach((entry, index) => {
        const x = left + slot * index + (slot - barWidth) / 2;
        const barHeight = plotHeight * entry.value / scaleMax;
        const y = top + plotHeight - barHeight;
        if (entry.value > 0) {
          appendSvg(svg, "rect", { x, y, width: barWidth, height: Math.max(2, barHeight), rx: 5, class: "race-chart-column" });
          appendSvg(svg, "text", { x: x + barWidth / 2, y: Math.max(top + 10, y - 7), "text-anchor": "middle", class: "race-chart-value" }, formatDecimal(entry.value, 1));
        } else {
          appendSvg(svg, "circle", { cx: x + barWidth / 2, cy: top + plotHeight - 1, r: 2.5, class: "race-chart-zero" });
        }
        appendSvg(svg, "text", { x: x + barWidth / 2, y: height - 24, "text-anchor": "middle", class: "race-chart-category" }, entry.label);
        const hit = appendSvg(svg, "rect", {
          x: left + slot * index + 2, y: top, width: Math.max(12, slot - 4), height: plotHeight + 10,
          rx: 7, class: "race-chart-bar-hit", tabindex: 0, role: "button",
          "aria-label": entry.label + ": " + formatKm(entry.value) + ". Odaberi sedmicu.",
          "aria-pressed": "false"
        });
        hit.addEventListener("focus", () => selectWeek(index));
        hit.addEventListener("pointerenter", event => { if (event.pointerType === "mouse") selectWeek(index); });
        hit.addEventListener("click", () => selectWeek(index));
        hit.addEventListener("keydown", event => {
          if (event.key === "Enter" || event.key === " ") { event.preventDefault(); selectWeek(index); }
          else if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
            event.preventDefault();
            moveChartFocus(svg, ".race-chart-bar-hit", index, event.key === "ArrowRight" ? 1 : -1);
          }
        });
      });
      attachChartScroller(section, svg, "Sedmični obim");
      section.append(detail);
      const unit = document.createElement("span");
      unit.className = "public-progress-card__chart-unit";
      unit.textContent = "Kilometri sedmično (km) · dodirnite stub za detalje";
      section.append(unit);
      if (entries.length) selectWeek(entries.reduce((best, entry, index) => entry.value >= entries[best].value ? index : best, 0));
      return section;
    };
    const makePaceTrendChart = (entries) => {
      const section = makeChartShell("Tempo trčanja", "Prosječni pace po pojedinačnom odobrenom trčanju s evidentiranim trajanjem. Niža vrijednost znači brže trčanje.");
      if (!entries.length) return addChartEmptyState(section, "Pace grafikon čeka odobreno trčanje s unesenim trajanjem. Bez vremena ne procjenjujemo tempo.");
      const width = Math.max(500, 48 + 18 + Math.max(entries.length - 1, 6) * 74), height = 230, left = 48, right = 18, top = 20, bottom = 45;
      const plotWidth = width - left - right, plotHeight = height - top - bottom;
      const paces = entries.map(entry => entry.paceSeconds);
      const minPace = Math.min(...paces), maxPace = Math.max(...paces);
      const padding = Math.max(15, (maxPace - minPace) * 0.18);
      const scaleMin = Math.max(120, minPace - padding), scaleMax = maxPace + padding || scaleMin + 60;
      const range = Math.max(30, scaleMax - scaleMin);
      const yFor = pace => top + ((pace - scaleMin) / range) * plotHeight;
      const xFor = index => entries.length === 1 ? left + plotWidth / 2 : left + plotWidth * index / (entries.length - 1);
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.classList.add("public-progress-card__chart-svg");
      svg.setAttribute("viewBox", "0 0 " + width + " " + height);
      svg.style.setProperty("width", width + "px", "important");
      svg.style.setProperty("max-width", "none", "important");
      svg.setAttribute("role", "group");
      svg.setAttribute("aria-label", "Tempo trčanja: " + entries.map(entry => formatShortDate(entry.date) + " " + formatPace(entry.paceSeconds)).join("; "));
      appendSvg(svg, "title", {}, "Tempo trčanja");
      appendSvg(svg, "desc", {}, "Linijski grafikon pace-a po odobrenim trčanjima; brži tempo je više na grafikonu.");
      for (let tick = 0; tick <= 3; tick += 1) {
        const value = scaleMin + range * tick / 3;
        const y = top + plotHeight * tick / 3;
        appendSvg(svg, "line", { x1: left, y1: y, x2: width - right, y2: y, class: "race-chart-gridline" });
        appendSvg(svg, "text", { x: left - 8, y: y + 4, "text-anchor": "end", class: "race-chart-axis-label" }, formatPace(value).replace(" min/km", ""));
      }
      const points = entries.map((entry, index) => xFor(index) + "," + yFor(entry.paceSeconds)).join(" ");
      if (entries.length > 1) appendSvg(svg, "polyline", { points, class: "race-chart-line" });
      const paceDetail = document.createElement("div");
      paceDetail.className = "public-progress-card__chart-detail";
      paceDetail.setAttribute("aria-live", "polite");
      const selectPace = (index) => {
        const entry = entries[index];
        svg.querySelectorAll(".race-chart-point-hit").forEach((node, i) => {
          node.classList.toggle("is-selected", i === index);
          node.setAttribute("aria-pressed", String(i === index));
        });
        paceDetail.replaceChildren();
        const strong = document.createElement("strong");
        strong.textContent = formatShortDate(entry.date) + " · " + formatPace(entry.paceSeconds);
        const caption = document.createElement("span");
        caption.textContent = formatKm(entry.distance) + " · " + formatDuration(entry.paceSeconds * entry.distance);
        paceDetail.append(strong, caption);
      };
      entries.forEach((entry, index) => {
        const x = xFor(index), y = yFor(entry.paceSeconds);
        appendSvg(svg, "circle", { cx: x, cy: y, r: 5, class: "race-chart-point" });
        appendSvg(svg, "text", { x, y: height - 21, "text-anchor": "middle", class: "race-chart-category" }, formatShortDate(entry.date).slice(0, 6));
        const hit = appendSvg(svg, "circle", { cx: x, cy: y, r: 15, class: "race-chart-point-hit", tabindex: 0, role: "button",
          "aria-label": formatShortDate(entry.date) + ", " + formatPace(entry.paceSeconds) + ". Odaberi rezultat.",
          "aria-pressed": "false" });
        hit.addEventListener("focus", () => selectPace(index));
        hit.addEventListener("pointerenter", event => { if (event.pointerType === "mouse") selectPace(index); });
        hit.addEventListener("click", () => selectPace(index));
        hit.addEventListener("keydown", event => {
          if (event.key === "Enter" || event.key === " ") { event.preventDefault(); selectPace(index); }
          else if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
            event.preventDefault();
            moveChartFocus(svg, ".race-chart-point-hit", index, event.key === "ArrowRight" ? 1 : -1);
          }
        });
      });
      attachChartScroller(section, svg, "Tempo trčanja");
      section.append(paceDetail);
      selectPace(entries.length - 1);
      const unit = document.createElement("span");
      unit.className = "public-progress-card__chart-unit";
      unit.textContent = entries.length === 1 ? "Jedan evidentirani rezultat — trend se jasnije vidi nakon više trčanja." : "Tempo (min/km) · viša tačka = brže trčanje";
      section.append(unit);
      return section;
    };
    const makeActivityMixChart = (entries) => {
      const section = makeChartShell("Struktura aktivnosti", "Udio ukupne kilometraže po vrsti odobrene aktivnosti.");
      if (!entries.length) return addChartEmptyState(section, "Raspodjela će se prikazati nakon prve odobrene aktivnosti.");
      const palette = ["#36a7a5", "#d0a45e", "#6d9fcb", "#9a88c6", "#79ae8b", "#c98570", "#8998a5"];
      const total = entries.reduce((sum, entry) => sum + entry.value, 0);
      const radius = 62, circumference = 2 * Math.PI * radius;
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.classList.add("public-progress-card__donut");
      svg.setAttribute("viewBox", "0 0 220 190");
      svg.setAttribute("role", "img");
      svg.setAttribute("aria-label", "Struktura kilometraže: " + entries.map(entry => entry.label + " " + formatKm(entry.value)).join("; "));
      appendSvg(svg, "title", {}, "Struktura aktivnosti");
      appendSvg(svg, "desc", {}, "Kružni grafikon udjela kilometraže po vrsti aktivnosti.");
      appendSvg(svg, "circle", { cx: 110, cy: 93, r: radius, fill: "none", stroke: "rgba(157,183,199,.20)", "stroke-width": 22 });
      let offset = 0;
      entries.forEach((entry, index) => {
        const segment = total > 0 ? circumference * entry.value / total : 0;
        const arc = appendSvg(svg, "circle", {
          cx: 110, cy: 93, r: radius, fill: "none", stroke: palette[index % palette.length],
          "stroke-width": 22, "stroke-dasharray": segment + " " + (circumference - segment),
          "stroke-dashoffset": -offset, transform: "rotate(-90 110 93)", class: "race-chart-donut-segment",
          tabindex: 0, role: "button", "aria-pressed": "false",
          "aria-label": entry.label + ": " + formatKm(entry.value) + " kilometara. Odaberi vrstu aktivnosti."
        });
        arc.addEventListener("click", () => selectType(index));
        arc.addEventListener("focus", () => selectType(index));
        arc.addEventListener("keydown", event => {
          if (event.key === "Enter" || event.key === " ") { event.preventDefault(); selectType(index); }
          else if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
            event.preventDefault();
            moveChartFocus(svg, ".race-chart-donut-segment", index, event.key === "ArrowRight" ? 1 : -1);
          }
        });
        offset += segment;
      });
      appendSvg(svg, "text", { x: 110, y: 89, "text-anchor": "middle", class: "race-chart-donut-total" }, formatDecimal(total, 1));
      appendSvg(svg, "text", { x: 110, y: 108, "text-anchor": "middle", class: "race-chart-donut-label" }, "UKUPNO KM");
      section.append(svg);
      const legend = document.createElement("div");
      legend.className = "public-progress-card__chart-legend";
      const selectType = (index) => {
        svg.querySelectorAll(".race-chart-donut-segment").forEach((node, i) => {
          node.classList.toggle("is-muted", i !== index);
          node.setAttribute("aria-pressed", String(i === index));
        });
        legend.querySelectorAll(".public-progress-card__chart-legend-row").forEach((node, i) => {
          node.classList.toggle("is-selected", i === index);
          node.setAttribute("aria-pressed", String(i === index));
        });
      };
      entries.forEach((entry, index) => {
        const row = document.createElement("button");
        row.type = "button";
        row.className = "public-progress-card__chart-legend-row";
        row.setAttribute("aria-pressed", "false");
        const swatch = document.createElement("span");
        swatch.className = "public-progress-card__chart-legend-swatch";
        swatch.style.backgroundColor = palette[index % palette.length];
        const label = document.createElement("strong");
        label.textContent = entry.label;
        const value = document.createElement("span");
        value.textContent = formatKm(entry.value) + " · " + (total > 0 ? Math.round(entry.value / total * 100) : 0) + "%";
        row.append(swatch, label, value);
        row.addEventListener("click", () => {
          selectType(index);
          row.setAttribute("aria-pressed", "true");
        });
        legend.append(row);
      });
      legend.querySelectorAll(".public-progress-card__chart-legend-row").forEach((node, index) => {
        node.addEventListener("focus", () => selectType(index));
      });
      section.append(legend);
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
      const fitnessValue = document.createElement("strong");
      const vdot = numberValue(data.vdot_score ?? data.estimated_vo2max);
      fitnessNote.textContent = vdot !== null && vdot >= 10 && vdot <= 90
        ? "VDOT je izračunat Daniels–Gilbert formulom iz najboljeg odobrenog trčanja s evidentiranim vremenom (1,5–42,2 km; 2 min–10 h). To je procjena iz aktivnosti, ne laboratorijsko mjerenje VO₂max."
        : "VDOT nije dostupan jer još nema odobrenog trčanja s evidentiranim vremenom. Kada se vrijeme unese pri prijavi aktivnosti, procjena će se pojaviti automatski.";
      fitnessCopy.append(fitnessEyebrow, fitnessTitle, fitnessNote);
      fitnessValue.textContent = vdot !== null && vdot >= 10 && vdot <= 90 ? formatDecimal(vdot, 1) : "—";
      fitness.append(fitnessCopy, fitnessValue);

      const weekly = new Map();
      const timedRuns = [];
      activities.forEach((activity) => {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(activity.date)) return;
        const date = new Date(activity.date + "T12:00:00Z");
        if (Number.isNaN(date.getTime())) return;
        date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
        const weekKey = date.toISOString().slice(0, 10);
        weekly.set(weekKey, (weekly.get(weekKey) || 0) + activity.distance);
        const bucket = weekly.get(weekKey + "::activities") || [];
        bucket.push(activity);
        weekly.set(weekKey + "::activities", bucket);
        const duration = numberValue(activity.duration_seconds);
        if (activity.activity_type === "running" && duration > 0 && activity.distance > 0) {
          timedRuns.push({ date: activity.date, distance: activity.distance, paceSeconds: duration / activity.distance });
        }
      });

      const dateFromIso = (value) => /^\d{4}-\d{2}-\d{2}$/.test(String(value || ""))
        ? new Date(String(value) + "T12:00:00Z")
        : null;
      const eventStart = dateFromIso(data.event_start_date) ||
        dateFromIso(activities.length ? activities[activities.length - 1].date : "");
      const eventEnd = dateFromIso(data.event_end_date) ||
        dateFromIso(activities.length ? activities[0].date : "");
      const now = new Date();
      const todayUtc = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate(), 12));
      const chartThrough = eventEnd && eventEnd < todayUtc ? eventEnd : todayUtc;
      const weekStartFor = (value) => {
        const date = new Date(value);
        date.setUTCHours(12, 0, 0, 0);
        date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
        return date;
      };
      const weeklyEntries = [];
      if (eventStart && chartThrough >= eventStart) {
        let cursor = weekStartFor(eventStart);
        const lastWeek = weekStartFor(chartThrough);
        while (cursor <= lastWeek && weeklyEntries.length < 16) {
          const key = cursor.toISOString().slice(0, 10);
          const weekEnd = new Date(cursor);
          weekEnd.setUTCDate(weekEnd.getUTCDate() + 6);
          const boundedEnd = eventEnd && weekEnd > eventEnd ? eventEnd : weekEnd;
          weeklyEntries.push({
            label: formatShortDate(key).slice(0, 6),
            start: key,
            end: boundedEnd.toISOString().slice(0, 10),
            value: weekly.get(key) || 0,
            activities: weekly.get(key + "::activities") || []
          });
          cursor.setUTCDate(cursor.getUTCDate() + 7);
        }
      }
      const paceEntries = timedRuns.sort((a, b) => a.date.localeCompare(b.date));

      const charts = document.createElement("section");
      charts.className = "public-progress-card__charts";
      charts.setAttribute("aria-label", "Interaktivna analitika napretka");
      const chartToolbar = document.createElement("div");
      chartToolbar.className = "public-progress-card__chart-toolbar";
      const chartIntro = document.createElement("div");
      chartIntro.className = "public-progress-card__chart-toolbar-copy";
      const chartEyebrow = document.createElement("span");
      chartEyebrow.textContent = "ANALITIKA NAPRETKA";
      const chartTitle = document.createElement("strong");
      chartTitle.textContent = "Tvoji trendovi";
      const chartRange = document.createElement("span");
      chartRange.className = "public-progress-card__chart-range";
      chartRange.setAttribute("aria-live", "polite");
      chartRange.textContent = "Odaberi period analize";
      chartIntro.append(chartEyebrow, chartTitle, chartRange);

      const rangeControls = document.createElement("div");
      rangeControls.className = "public-progress-card__range-controls";
      rangeControls.setAttribute("role", "group");
      rangeControls.setAttribute("aria-label", "Period analize");
      const rangeOptions = [
        { key: "4", label: "4 SEDMICE", weeks: 4 },
        { key: "8", label: "8 SEDMICA", weeks: 8 },
        { key: "all", label: "SVE", weeks: null }
      ];
      const rangeButtons = new Map();
      rangeOptions.forEach(option => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "public-progress-card__range-button";
        button.textContent = option.label;
        button.dataset.range = option.key;
        button.setAttribute("aria-pressed", "false");
        button.addEventListener("click", () => renderAnalytics(option.key));
        rangeButtons.set(option.key, button);
        rangeControls.append(button);
      });
      chartToolbar.append(chartIntro, rangeControls);

      const insightGrid = document.createElement("div");
      insightGrid.className = "public-progress-card__insights";
      insightGrid.setAttribute("aria-label", "Sažetak odabranog perioda");
      insightGrid.setAttribute("aria-live", "polite");
      const chartGrid = document.createElement("div");
      chartGrid.className = "public-progress-card__chart-grid";
      charts.append(chartToolbar, insightGrid, chartGrid);

      const addInsight = (label, value, hint, modifier = "") => {
        const item = document.createElement("article");
        item.className = "public-progress-card__insight" + (modifier ? " " + modifier : "");
        const caption = document.createElement("span");
        caption.className = "public-progress-card__insight-label";
        caption.textContent = label;
        const strong = document.createElement("strong");
        strong.className = "public-progress-card__insight-value";
        strong.textContent = value;
        const note = document.createElement("small");
        note.className = "public-progress-card__insight-note";
        note.textContent = hint;
        item.append(caption, strong, note);
        insightGrid.append(item);
      };

      const renderAnalytics = (rangeKey) => {
        const selectedOption = rangeOptions.find(option => option.key === rangeKey) || rangeOptions[0];
        const selectedWeeks = selectedOption.weeks === null
          ? weeklyEntries
          : weeklyEntries.slice(-selectedOption.weeks);
        const firstDate = selectedWeeks[0]?.start || null;
        const lastDate = selectedWeeks[selectedWeeks.length - 1]?.end || chartThrough?.toISOString().slice(0, 10) || null;
        const selectedActivities = activities.filter(activity => {
          if (!/^\d{4}-\d{2}-\d{2}$/.test(activity.date)) return selectedOption.weeks === null;
          return (!firstDate || activity.date >= firstDate) && (!lastDate || activity.date <= lastDate);
        });
        const selectedPace = paceEntries.filter(entry =>
          (!firstDate || entry.date >= firstDate) && (!lastDate || entry.date <= lastDate)
        );
        const selectedTypes = new Map();
        selectedActivities.forEach(activity => {
          const label = labels[activity.activity_type] || "Ostalo";
          selectedTypes.set(label, (selectedTypes.get(label) || 0) + activity.distance);
        });
        const typeEntries = [...selectedTypes.entries()]
          .sort((a, b) => b[1] - a[1])
          .map(([label, value]) => ({ label, value }));

        const periodKm = selectedWeeks.length
          ? selectedWeeks.reduce((sum, entry) => sum + entry.value, 0)
          : selectedActivities.reduce((sum, activity) => sum + activity.distance, 0);
        const activeDateCount = new Set(selectedActivities.map(activity => activity.date).filter(Boolean)).size;
        const activeWeekCount = selectedWeeks.filter(entry => entry.value > 0).length;
        const bestWeek = selectedWeeks.reduce((best, entry) => !best || entry.value > best.value ? entry : best, null);
        const startIndex = weeklyEntries.length - selectedWeeks.length;
        const previousWeeks = selectedOption.weeks === null || !selectedWeeks.length
          ? []
          : weeklyEntries.slice(Math.max(0, startIndex - selectedWeeks.length), startIndex);
        const hasComparablePeriod = selectedWeeks.length > 0 && previousWeeks.length === selectedWeeks.length;
        const previousKm = previousWeeks.reduce((sum, entry) => sum + entry.value, 0);
        let changeValue = "—";
        let changeHint = "Nema dovoljno prethodnih sedmica za poređenje.";
        let changeModifier = "";
        if (hasComparablePeriod) {
          const deltaKm = periodKm - previousKm;
          if (previousKm > 0) {
            const percentage = Math.round((deltaKm / previousKm) * 100);
            changeValue = (deltaKm > 0 ? "+" : "") + formatKm(deltaKm);
            changeHint = (percentage > 0 ? "+" : "") + percentage + "% u odnosu na prethodni period";
            changeModifier = deltaKm > 0 ? "is-positive" : (deltaKm < 0 ? "is-caution" : "");
          } else if (periodKm > 0) {
            changeValue = "+" + formatKm(periodKm);
            changeHint = "Povratak aktivnosti nakon perioda bez kilometraže.";
            changeModifier = "is-positive";
          } else {
            changeValue = "0 km";
            changeHint = "Bez odobrene kilometraže u oba perioda.";
          }
        }
        insightGrid.replaceChildren();
        addInsight("UKUPNO U PERIODU", formatKm(periodKm), selectedWeeks.length
          ? "Odobrena kilometraža za " + selectedWeeks.length + (selectedWeeks.length === 1 ? " sedmicu." : " sedmica.")
          : "Nema datiranih sedmica za odabrani interval.", "is-primary");
        addInsight("PROMJENA OBIMA", changeValue, changeHint, changeModifier);
        addInsight("AKTIVNE SEDMICE", selectedWeeks.length ? activeWeekCount + " / " + selectedWeeks.length : "—",
          selectedWeeks.length ? "Sedmice s najmanje jednom odobrenom aktivnošću." : "Sedmični podaci nisu dostupni.");
        addInsight("PROSJEK PO AKTIVNOM DANU", activeDateCount ? formatKm(periodKm / activeDateCount) : "—",
          activeDateCount ? "Na osnovu " + activeDateCount + (activeDateCount === 1 ? " aktivnog dana." : " aktivnih dana.") : "Pojavit će se nakon prve aktivnosti s datumom.");
        if (bestWeek && bestWeek.value > 0) {
          const best = document.createElement("p");
          best.className = "public-progress-card__best-week";
          best.textContent = "NAJJAČA SEDMICA · " + formatWeekRange(bestWeek.start, bestWeek.end) + " · " + formatKm(bestWeek.value);
          insightGrid.append(best);
        }

        rangeButtons.forEach((button, key) => button.setAttribute("aria-pressed", String(key === selectedOption.key)));
        chartRange.textContent = selectedWeeks.length
          ? "PRIKAZ: " + (selectedOption.weeks === null
            ? "CIJELI PERIOD"
            : (selectedWeeks.length === 1
              ? "POSLJEDNJA SEDMICA"
              : (selectedWeeks.length < 5 ? "POSLJEDNJE " + selectedWeeks.length + " SEDMICE" : "POSLJEDNJIH " + selectedWeeks.length + " SEDMICA")))
          : "NEMA DATIRANIH AKTIVNOSTI";
        chartGrid.replaceChildren(
          makeWeeklyVolumeChart(selectedWeeks),
          makePaceTrendChart(selectedPace),
          makeActivityMixChart(typeEntries)
        );
      };
      renderAnalytics("4");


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

      card.dataset.state = "ready";
      card.replaceChildren(headingRow, goal, metrics, fitness, charts, history);
    } catch (error) {
      card.dataset.state = "error";
      const message = document.createElement("p");
      message.className = "public-progress-card__error";
      if (message) message.textContent = error?.message || "Trenutno nije moguće učitati trkački napredak.";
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
      const validPeople = await getDirectoryPeople(query);
      if (sequence !== searchSequence || normalizeQuery(search.value) !== query) return;
      clearResults();
      validPeople.forEach((person, index) => {
        const option = document.createElement("button");
        option.id = "participant-directory-option-" + index;
        option.dataset.optionIndex = String(index);
        option.setAttribute("aria-selected", "false");
        option.type = "button";
        option.className = "participant-directory-option";
        // Keep the option surface explicit in computed styles, independent of later theme overrides.
        option.style.setProperty("background-color", "#f8fbfd", "important");
        option.style.setProperty("color", "#17374d", "important");
        option.setAttribute("role", "option");
        const identity = document.createElement("span");
        identity.className = "participant-directory-option__identity";
        const name = document.createElement("strong");
        name.className = "participant-directory-option__name";
        name.textContent = String(person.display_name).trim();
        identity.append(name);
        const meta = document.createElement("span");
        meta.className = "participant-directory-option__meta";
        if (person.bib_number) {
          const bib = document.createElement("small");
          bib.className = "participant-directory-option__bib";
          bib.textContent = "STARTNI BROJ " + person.bib_number;
          meta.append(bib);
        }
        const score = formatVdotScore(person.vdot_score);
        const vdot = document.createElement("span");
        vdot.className = "participant-directory-option__vdot" + (score ? " has-score" : " is-unavailable");
        vdot.textContent = score ? "VDOT " + score : "VDOT —";
        vdot.setAttribute("aria-label", score ? "VDOT procjena " + score : "VDOT nije dostupan bez odobrenog trčanja s evidentiranim vremenom");
        meta.append(vdot);
        option.append(identity, meta);
        option.setAttribute("aria-label", String(person.display_name).trim() +
          (person.bib_number ? ", startni broj " + person.bib_number : "") +
          (score ? ", VDOT " + score : ", VDOT trenutno nije dostupan"));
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
    timer = setTimeout(() => fillDirectory(query, sequence), 650);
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
