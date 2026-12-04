(() => {
  "use strict";
  const root = document.getElementById("race-radio");
  if (!root) return;
  const audio = root.querySelector("#race-radio-audio");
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
  if (!audio || !playButton || !expandButton || !minimizeButton || !restoreButton || !details || !status || !volume || !volumeLabel || !eyebrow || !externalLink) return;

  // Official COOL FM MP3 stream. Requested only after an explicit user action.
  const STREAM_URL = "https://live.coolradio.rs/cool128";
  audio.preload = "none";
  audio.volume = Number(volume.value || 0.65);

  const words = {
    bs: { title:"COOL FM · RADIO UŽIVO", idle:"Spremno za slušanje", connecting:"Povezivanje sa stanicom…", live:"Emitovanje uživo", paused:"Reprodukcija pauzirana", error:"Radio trenutno nije dostupan", play:"Pokreni radio", pause:"Pauziraj radio", expand:"Otvori kontrole radija", collapse:"Sakrij kontrole radija", minimize:"Minimiziraj radio", restore:"Vrati radio player", volume:"Jačina zvuka", open:"Otvori Cool FM player" },
    en: { title:"COOL FM · LIVE RADIO", idle:"Ready to listen", connecting:"Connecting to station…", live:"Live broadcast", paused:"Playback paused", error:"Radio is currently unavailable", play:"Play radio", pause:"Pause radio", expand:"Open radio controls", collapse:"Hide radio controls", minimize:"Minimize radio", restore:"Restore radio player", volume:"Volume", open:"Open Cool FM player" },
    de: { title:"COOL FM · LIVE-RADIO", idle:"Bereit zum Anhören", connecting:"Verbindung wird hergestellt…", live:"Live-Übertragung", paused:"Wiedergabe pausiert", error:"Radio ist derzeit nicht verfügbar", play:"Radio abspielen", pause:"Radio pausieren", expand:"Radiosteuerung öffnen", collapse:"Radiosteuerung schließen", minimize:"Radio minimieren", restore:"Radio-Player wiederherstellen", volume:"Lautstärke", open:"Cool-FM-Player öffnen" }
  };
  let state = "idle";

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
    externalLink.textContent = copy.open;
  }
  async function startPlayback() {
    if (!audio.src) {
      audio.src = STREAM_URL;
      audio.load();
    }
    state = "connecting";
    render();
    try {
      await audio.play();
      state = "live";
    } catch (error) {
      state = "error";
    }
    render();
  }
  function pausePlayback() {
    audio.pause();
    state = "paused";
    render();
  }

  playButton.addEventListener("click", () => {
    if (!audio.paused) pausePlayback();
    else startPlayback();
  });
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
    render();
  });
  volume.addEventListener("input", () => {
    audio.volume = Number(volume.value);
  });
  audio.addEventListener("playing", () => { state = "live"; render(); });
  audio.addEventListener("waiting", () => {
    if (!audio.paused) { state = "connecting"; render(); }
  });
  audio.addEventListener("pause", () => {
    if (state === "live" || state === "connecting") { state = "paused"; render(); }
  });
  audio.addEventListener("error", () => { state = "error"; render(); });
  window.addEventListener("race-language-change", render);

  // Deliberately no autoplay: playback starts only after the visitor presses Play.
  render();
})();