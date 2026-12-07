(() => {
  "use strict";
  const root = document.getElementById("race-radio");
  if (!root) return;
  const audio = root.querySelector("#race-radio-audio");
  const stationSelect = root.querySelector("#race-radio-station");
  const previousStationButton = root.querySelector("#race-radio-previous");
  const nextStationButton = root.querySelector("#race-radio-next");
  const dragHandle = root.querySelector(".race-radio__drag-handle");
  const playButton = root.querySelector("#race-radio-play");
  const expandButton = root.querySelector("#race-radio-expand");
  const minimizeButton = root.querySelector("#race-radio-minimize");
  const restoreButton = root.querySelector("#race-radio-restore");
  const details = root.querySelector("#race-radio-details");
  const status = root.querySelector("#race-radio-status");
  const volume = root.querySelector("#race-radio-volume");
  const volumeLabel = root.querySelector("#race-radio-volume-label");
  const eyebrow = root.querySelector(".race-radio__eyebrow");
  const externalLink = root.querySelector(".race-radio__external-link");
  if (!audio || !dragHandle || !playButton || !expandButton || !minimizeButton || !restoreButton || !details || !status || !volume || !volumeLabel || !eyebrow || !externalLink || !stationSelect || !previousStationButton || !nextStationButton) return;

  // Public station streams. Audio is requested only after an explicit user action.
  const STATIONS = [
    { name: "COOL FM", url: "https://live.coolradio.rs/cool128", website: "https://coolradio.rs/player/" },
    { name: "Radio Sarajevo", url: "https://443-1.autopo.st/45?type=http", website: "https://radiosarajevo.ba/" },
    { name: "Antena Sarajevo", url: "https://stream.rsgmedia.ba/listen/antena_sarajevo/radio.mp3", website: "https://radio.antena.ba/" },
    { name: "Radio MIX", url: "https://stream.rsgmedia.ba/listen/radio_mix/radio.mp3", website: "https://rsgmedia.ba/" },
    { name: "Radio Džungla Doboj", url: "https://cast2.name.ba/proxy/dzungla/stream", website: "https://dzungla.net/radio-live/" },
    { name: "Radio MIR Međugorje", url: "https://mirm.live/mir.mp3", website: "https://radio-medjugorje.com/" },
    { name: "Radio Kameleon Tuzla", url: "https://radiokameleon.radioca.st/", website: "https://radiokameleon.ba/live/" },
    { name: "BN Radio", url: "https://stream.radiobn.net/", website: "https://radiobn.net/live/" }
  ];
  audio.preload = "none";
  audio.volume = Number(volume.value || 0.65);

  const words = {
    bs: { title:"COOL FM · RADIO UŽIVO", idle:"Spremno za slušanje", connecting:"Povezivanje sa stanicom…", live:"Emitovanje uživo", paused:"Reprodukcija pauzirana", error:"Radio trenutno nije dostupan", play:"Pokreni radio", pause:"Pauziraj radio", expand:"Otvori kontrole radija", collapse:"Sakrij kontrole radija", minimize:"Minimiziraj radio", restore:"Vrati radio player", volume:"Jačina zvuka", open:"Otvori web stranicu stanice" },
    en: { title:"COOL FM · LIVE RADIO", idle:"Ready to listen", connecting:"Connecting to station…", live:"Live broadcast", paused:"Playback paused", error:"Radio is currently unavailable", play:"Play radio", pause:"Pause radio", expand:"Open radio controls", collapse:"Hide radio controls", minimize:"Minimize radio", restore:"Restore radio player", volume:"Volume", open:"Open station website" },
    de: { title:"COOL FM · LIVE-RADIO", idle:"Bereit zum Anhören", connecting:"Verbindung wird hergestellt…", live:"Live-Übertragung", paused:"Wiedergabe pausiert", error:"Radio ist derzeit nicht verfügbar", play:"Radio abspielen", pause:"Radio pausieren", expand:"Radiosteuerung öffnen", collapse:"Radiosteuerung schließen", minimize:"Radio minimieren", restore:"Radio-Player wiederherstellen", volume:"Lautstärke", open:"Sender-Website öffnen" }
  };
  let state = "idle";
  let currentStationIndex = 0;
  let switchingStation = false;

  function language() {
    const selected = document.getElementById("language-select")?.value || "";
    const pageLanguage = (document.documentElement.lang || "").slice(0, 2);
    const candidate = selected || pageLanguage;
    return words[candidate] ? candidate : "bs";
  }
  function render() {
    const copy = words[language()];
    root.dataset.state = state;
    root.dataset.playing = String(state === "live");
    minimizeButton.setAttribute("aria-label", copy.minimize);
    minimizeButton.setAttribute("title", copy.minimize);
    restoreButton.setAttribute("aria-label", copy.restore);
    restoreButton.setAttribute("title", copy.restore);
    status.textContent = copy[state] || copy.idle;
    playButton.setAttribute("aria-label", state === "live" ? copy.pause : copy.play);
    playButton.setAttribute("aria-pressed", String(state === "live" || state === "connecting"));
    expandButton.setAttribute("aria-expanded", String(!details.hidden));
    expandButton.setAttribute("aria-label", details.hidden ? copy.expand : copy.collapse);
    expandButton.setAttribute("title", details.hidden ? copy.expand : copy.collapse);
    volumeLabel.textContent = copy.volume;
    eyebrow.textContent = copy.title;
    const station = STATIONS[currentStationIndex];
    eyebrow.textContent = station.name + (language() === "en" ? " · LIVE RADIO" : language() === "de" ? " · LIVE-RADIO" : " · RADIO UŽIVO");
    stationSelect.value = String(currentStationIndex);
    externalLink.textContent = copy.open;
    externalLink.href = station.website;
    previousStationButton.setAttribute("aria-label", language() === "en" ? "Previous station" : language() === "de" ? "Vorheriger Sender" : "Prethodna stanica");
    nextStationButton.setAttribute("aria-label", language() === "en" ? "Next station" : language() === "de" ? "Nächster Sender" : "Sljedeća stanica");
  }
  async function startPlayback() {
    const streamUrl = STATIONS[currentStationIndex].url;
    if (audio.src !== streamUrl) {
      audio.src = streamUrl;
      audio.load();
    }
    state = "connecting";
    render();
    try {
      await audio.play();
      state = "live";
    } catch (error) {
      switchingStation = false;
      state = "error";
    }
    render();
  }
  function pausePlayback() {
    audio.pause();
    state = "paused";
    render();
  }

  function selectStation(index) {
    const nextIndex = (index + STATIONS.length) % STATIONS.length;
    if (nextIndex === currentStationIndex) return;
    const shouldResume = state === "live" || state === "connecting";
    switchingStation = shouldResume;
    audio.pause();
    currentStationIndex = nextIndex;
    audio.src = STATIONS[currentStationIndex].url;
    audio.load();
    state = "idle";
    render();
    if (shouldResume) startPlayback();
    else switchingStation = false;
  }

  playButton.addEventListener("click", () => {
    if (!audio.paused) pausePlayback();
    else startPlayback();
  });
  stationSelect.addEventListener("change", () => selectStation(Number(stationSelect.value)));
  previousStationButton.addEventListener("click", () => selectStation(currentStationIndex - 1));
  nextStationButton.addEventListener("click", () => selectStation(currentStationIndex + 1));
  expandButton.addEventListener("click", () => {
    details.hidden = !details.hidden;
    render();
  });
  minimizeButton.addEventListener("click", () => {
    root.dataset.minimized = "true";
    details.hidden = true;
    render();
  });
  restoreButton.addEventListener("click", () => {
    root.dataset.minimized = "false";
    details.hidden = false;
    render();
    window.requestAnimationFrame(correctPositionAfterLayout);
  });
  volume.addEventListener("input", () => {
    audio.volume = Number(volume.value);
  });
  audio.addEventListener("playing", () => { switchingStation = false; state = "live"; render(); });
  audio.addEventListener("waiting", () => {
    if (!audio.paused) { state = "connecting"; render(); }
  });
  audio.addEventListener("pause", () => {
    if (!switchingStation && (state === "live" || state === "connecting")) { state = "paused"; render(); }
  });
  audio.addEventListener("error", () => { switchingStation = false; state = "error"; render(); });
  window.addEventListener("race-language-change", render);

  // Mobile visitors can reposition the player with its radio-icon handle.
  // The minimized pill remains draggable as well, without breaking its restore click.
  const mobileLayout = window.matchMedia("(max-width: 760px)");
  const positionStorageKey = "vnt-radio-position-v1";

  // Start as a compact radio pill on phones; expand only after an explicit tap.
  if (mobileLayout.matches) {
    root.dataset.minimized = "true";
    details.hidden = true;
  }
  let normalizedPosition = null;
  let activeDrag = null;
  let suppressNextClick = false;

  function positionBounds() {
    const rect = root.getBoundingClientRect();
    return {
      rect,
      maxLeft: Math.max(8, window.innerWidth - rect.width - 8),
      maxTop: Math.max(8, window.innerHeight - rect.height - 8)
    };
  }

  function applyPosition(left, top, persist = false) {
    if (!mobileLayout.matches) return;
    const { maxLeft, maxTop } = positionBounds();
    const x = Math.min(Math.max(8, left), maxLeft);
    const y = Math.min(Math.max(8, top), maxTop);
    root.classList.add("is-user-positioned");
    root.style.setProperty("--race-radio-left", x + "px");
    root.style.setProperty("--race-radio-top", y + "px");
    normalizedPosition = {
      x: maxLeft > 8 ? (x - 8) / (maxLeft - 8) : 0,
      y: maxTop > 8 ? (y - 8) / (maxTop - 8) : 0
    };
    if (persist) {
      try {
        localStorage.setItem(positionStorageKey, JSON.stringify(normalizedPosition));
      } catch (_) {}
    }
  }

  function restoreNormalizedPosition() {
    if (!mobileLayout.matches || !normalizedPosition) return;
    const { maxLeft, maxTop } = positionBounds();
    applyPosition(
      8 + normalizedPosition.x * Math.max(0, maxLeft - 8),
      8 + normalizedPosition.y * Math.max(0, maxTop - 8),
      false
    );
  }

  function loadSavedPosition() {
    if (!mobileLayout.matches) return;
    try {
      const saved = JSON.parse(localStorage.getItem(positionStorageKey) || "null");
      if (saved && Number.isFinite(saved.x) && Number.isFinite(saved.y)) {
        normalizedPosition = {
          x: Math.min(1, Math.max(0, saved.x)),
          y: Math.min(1, Math.max(0, saved.y))
        };
        window.requestAnimationFrame(restoreNormalizedPosition);
      }
    } catch (_) {}
  }

  function beginDrag(event) {
    if (!mobileLayout.matches || !event.isPrimary || (event.pointerType === "mouse" && event.button !== 0)) return;
    const rect = root.getBoundingClientRect();
    activeDrag = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startLeft: rect.left,
      startTop: rect.top,
      moved: false
    };
    try { event.currentTarget.setPointerCapture(event.pointerId); } catch (_) {}
  }

  function finishDrag(event) {
    if (!activeDrag || (event && event.pointerId !== activeDrag.pointerId)) return;
    const completed = activeDrag;
    activeDrag = null;
    if (!completed.moved) return;
    applyPosition(root.getBoundingClientRect().left, root.getBoundingClientRect().top, true);
    suppressNextClick = true;
    window.setTimeout(() => { suppressNextClick = false; }, 650);
  }

  dragHandle.addEventListener("pointerdown", beginDrag);
  restoreButton.addEventListener("pointerdown", beginDrag);
  window.addEventListener("pointermove", event => {
    if (!activeDrag || event.pointerId !== activeDrag.pointerId) return;
    const dx = event.clientX - activeDrag.startX;
    const dy = event.clientY - activeDrag.startY;
    if (!activeDrag.moved && Math.hypot(dx, dy) < 6) return;
    activeDrag.moved = true;
    if (event.cancelable) event.preventDefault();
    applyPosition(activeDrag.startLeft + dx, activeDrag.startTop + dy, false);
  }, { passive: false });
  window.addEventListener("pointerup", finishDrag);
  window.addEventListener("pointercancel", finishDrag);

  root.addEventListener("click", event => {
    if (!suppressNextClick) return;
    if (!event.target.closest(".race-radio__drag-handle, #race-radio-restore")) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    suppressNextClick = false;
  }, true);

  const handleKeyboardDrag = event => {
    if (!mobileLayout.matches) return;
    const step = event.shiftKey ? 32 : 12;
    const moves = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step]
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    const rect = root.getBoundingClientRect();
    applyPosition(rect.left + move[0], rect.top + move[1], true);
  };
  dragHandle.addEventListener("keydown", handleKeyboardDrag);
  restoreButton.addEventListener("keydown", handleKeyboardDrag);

  const correctPositionAfterLayout = () => {
    if (mobileLayout.matches && normalizedPosition) {
      window.requestAnimationFrame(restoreNormalizedPosition);
    }
  };
  minimizeButton.addEventListener("click", correctPositionAfterLayout);
  restoreButton.addEventListener("click", correctPositionAfterLayout);
  expandButton.addEventListener("click", correctPositionAfterLayout);
  window.addEventListener("resize", correctPositionAfterLayout, { passive: true });
  window.addEventListener("orientationchange", correctPositionAfterLayout, { passive: true });
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", correctPositionAfterLayout, { passive: true });
  }
  const handleMobileBreakpoint = event => {
    if (!event.matches) {
      root.classList.remove("is-user-positioned");
      root.style.removeProperty("--race-radio-left");
      root.style.removeProperty("--race-radio-top");
      activeDrag = null;
    } else {
      root.dataset.minimized = "true";
      details.hidden = true;
      loadSavedPosition();
    }
  };
  if (mobileLayout.addEventListener) mobileLayout.addEventListener("change", handleMobileBreakpoint);
  else mobileLayout.addListener(handleMobileBreakpoint);
  loadSavedPosition();

  // Deliberately no autoplay: playback starts only after the visitor presses Play.
  render();
})();