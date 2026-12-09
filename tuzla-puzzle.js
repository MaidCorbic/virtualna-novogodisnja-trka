import { getPublicEventStats, refreshPublicEventStats } from "./public-event-stats.js";

(() => {
  "use strict";

  const root = document.querySelector("#tuzla-puzzle[data-tuzla-puzzle]");
  if (!root) return;

  const grid = root.querySelector("[data-puzzle-grid]");
  const participantNode = root.querySelector("[data-puzzle-participants]");
  const countNode = root.querySelector("[data-puzzle-count]");
  const imageCountNode = root.querySelector("[data-puzzle-image-progress]");
  const progressTrack = root.querySelector("[data-puzzle-progress-track]");
  const progressBar = root.querySelector("[data-puzzle-progress-bar]");
  const statusNode = root.querySelector("[data-puzzle-status]");
  const milestoneNodes = [...root.querySelectorAll("[data-puzzle-milestone]")];
  const totalPieces = 60;
  const columns = 10;
  const rows = 6;

  if (!grid || !participantNode || !countNode || !imageCountNode ||
      !progressTrack || !progressBar || !statusNode) return;

  const copy = {
    bs: {
      loading: "Učitavamo broj potvrđenih prijava…",
      unavailable: "Broj potvrđenih prijava trenutno nije dostupan. Panorama ostaje prikazana.",
      start: "Prvi učesnici počinju otkrivati Tuzlu. Svaka potvrđena prijava otvara jedan dio panorame.",
      first: "Prva etapa je otkrivena. Tuzla se polako sklapa pred nama.",
      half: "Polovina panorame je otkrivena. Zajedno smo sve bliže cijeloj slici!",
      almost: "Već se vidi gotovo cijela Tuzla. Još malo do završetka!",
      complete: "Cijela panorama je otkrivena! Hvala svima koji su dio zajedničke priče.",
      progress: "Otkriveni dijelovi panorame Tuzle"
    },
    en: {
      loading: "Loading the number of confirmed registrations…",
      unavailable: "The number of confirmed registrations is currently unavailable. The panorama remains visible.",
      start: "The first participants are beginning to reveal Tuzla. Every confirmed registration opens one piece of the panorama.",
      first: "The first milestone is complete. Tuzla is slowly coming together.",
      half: "Half of the panorama is revealed. Together, we are getting closer to the full picture!",
      almost: "Almost all of Tuzla is visible. Just a little more to go!",
      complete: "The full panorama is revealed! Thank you for being part of this shared story.",
      progress: "Revealed pieces of the Tuzla panorama"
    },
    de: {
      loading: "Die Zahl der bestätigten Anmeldungen wird geladen…",
      unavailable: "Die Zahl der bestätigten Anmeldungen ist derzeit nicht verfügbar. Das Panorama bleibt sichtbar.",
      start: "Die ersten Teilnehmenden enthüllen Tuzla. Jede bestätigte Anmeldung öffnet ein Stück des Panoramas.",
      first: "Der erste Meilenstein ist erreicht. Tuzla setzt sich langsam zusammen.",
      half: "Die Hälfte des Panoramas ist sichtbar. Gemeinsam kommen wir dem Gesamtbild näher!",
      almost: "Fast ganz Tuzla ist zu sehen. Nur noch ein kleines Stück!",
      complete: "Das gesamte Panorama ist sichtbar! Danke, dass du Teil dieser gemeinsamen Geschichte bist.",
      progress: "Aufgedeckte Teile des Tuzla-Panoramas"
    }
  };

  let stats = null;
  let unavailable = false;
  let isNearViewport = false;
  let pollTimer = 0;
  let tiles = [];

  function language() {
    const selected = (document.documentElement.lang || "bs").toLowerCase().slice(0, 2);
    return copy[selected] ? selected : "bs";
  }

  function number(value) {
    const locale = language() === "de" ? "de-DE" : language() === "en" ? "en-GB" : "bs-BA";
    return new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(value);
  }

  function makeTiles() {
    const cells = [];
    const centerX = (columns - 1) / 2;
    const centerY = (rows - 1) / 2;

    for (let row = 0; row < rows; row += 1) {
      for (let column = 0; column < columns; column += 1) {
        const dx = column - centerX;
        const dy = row - centerY;
        cells.push({ row, column, distance: (dx * dx) + (dy * dy) });
      }
    }

    cells.sort((a, b) => a.distance - b.distance || a.row - b.row || a.column - b.column);
    const fragment = document.createDocumentFragment();
    tiles = cells.map((cell, order) => {
      const piece = document.createElement("span");
      piece.className = "tuzla-puzzle-piece";
      piece.style.gridColumn = String(cell.column + 1);
      piece.style.gridRow = String(cell.row + 1);
      piece.style.setProperty("--puzzle-delay", Math.min(order * 11, 360) + "ms");
      piece.dataset.revealOrder = String(order);
      piece.setAttribute("aria-hidden", "true");
      fragment.append(piece);
      return piece;
    });

    grid.replaceChildren(fragment);
  }

  function statusFor(participants) {
    const text = copy[language()];
    if (unavailable || !stats) return text.unavailable;
    if (participants >= totalPieces) return text.complete;
    if (participants >= 45) return text.almost;
    if (participants >= 30) return text.half;
    if (participants >= 15) return text.first;
    return text.start;
  }

  function render() {
    const text = copy[language()];
    progressTrack.setAttribute("aria-label", text.progress);

    if (!stats) {
      participantNode.textContent = "—";
      countNode.textContent = "— / " + totalPieces;
      imageCountNode.textContent = "— / " + totalPieces;
      progressBar.style.width = "0%";
      progressTrack.setAttribute("aria-valuenow", "0");
      milestoneNodes.forEach((node) => node.classList.remove("is-reached"));
      grid.hidden = true;
      statusNode.textContent = statusFor(0);
      return;
    }

    const participants = Math.max(0, Math.floor(stats.participants));
    const revealed = Math.min(totalPieces, participants);
    const percentage = Math.round((revealed / totalPieces) * 100);

    participantNode.textContent = number(participants);
    countNode.textContent = number(revealed) + " / " + totalPieces;
    imageCountNode.textContent = number(revealed) + " / " + totalPieces;
    progressBar.style.width = percentage + "%";
    progressTrack.setAttribute("aria-valuenow", String(percentage));
    progressTrack.setAttribute("aria-valuetext", percentage + "%");

    tiles.forEach((tile, index) => {
      tile.classList.toggle("is-revealed", index < revealed);
      if (index >= revealed) tile.style.setProperty("--puzzle-delay", "0ms");
    });

    milestoneNodes.forEach((node) => {
      const threshold = Number(node.dataset.puzzleMilestone);
      node.classList.toggle("is-reached", Number.isFinite(threshold) && participants >= threshold);
    });

    grid.hidden = false;
    root.dataset.state = "ready";
    statusNode.textContent = statusFor(participants);
  }

  async function loadStats() {
    if (stats || unavailable) return;
    try {
      stats = await getPublicEventStats();
      unavailable = false;
      render();
    } catch (error) {
      unavailable = true;
      root.dataset.state = "unavailable";
      console.warn("Tuzla panorama aggregate statistics are unavailable.", error);
      render();
    }
  }

  async function refreshStats() {
    if (!stats || document.hidden || !isNearViewport) return;
    try {
      const nextStats = await refreshPublicEventStats();
      if (nextStats.participants !== stats.participants) {
        stats = nextStats;
        render();
      }
    } catch (error) {
      console.warn("Tuzla panorama refresh is temporarily unavailable.", error);
    }
  }

  function startPolling() {
    if (pollTimer || document.hidden || !isNearViewport) return;
    pollTimer = window.setInterval(refreshStats, 90000);
  }

  function stopPolling() {
    if (!pollTimer) return;
    window.clearInterval(pollTimer);
    pollTimer = 0;
  }

  function setViewportState(inView) {
    isNearViewport = inView;
    root.classList.toggle("is-in-view", inView);
    if (inView) {
      loadStats();
      startPolling();
    } else {
      stopPolling();
    }
  }

  makeTiles();

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => setViewportState(entry.isIntersecting));
    }, { rootMargin: "180px 0px", threshold: 0.04 });
    observer.observe(root);
  } else {
    setViewportState(true);
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopPolling();
    else if (isNearViewport) {
      refreshStats();
      startPolling();
    }
  });

  window.addEventListener("race-language-change", render);
  render();
})();