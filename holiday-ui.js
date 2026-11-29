(() => {
  "use strict";
  const button = document.getElementById("music-toggle");
  const label = document.getElementById("music-toggle-label");
  if (!button || !label) return;

  let audio = null;
  let timer = null;
  let playing = false;
  let noteIndex = 0;

  // Original, royalty-free New Year bell motif composed for this site.
  const melody = [659.25, 783.99, 880, 783.99, 587.33, 659.25, 523.25, 587.33,
                  698.46, 880, 783.99, 659.25, 587.33, 523.25, 587.33, 659.25];
  const beatMs = 330;

  function language() {
    return document.getElementById("language-select")?.value || "bs";
  }
  function copy() {
    const lang = language();
    const words = lang === "en"
      ? (playing ? ["New Year music: on", "Turn New Year music off"] : ["New Year music: off", "Play original New Year music"])
      : lang === "de"
        ? (playing ? ["Neujahrsmusik: an", "Neujahrsmusik ausschalten"] : ["Neujahrsmusik: aus", "Originale Neujahrsmusik abspielen"])
        : (playing ? ["Muzika: uključena", "Isključi novogodišnju muziku"] : ["Muzika: isključena", "Pusti originalnu novogodišnju muziku"]);
    label.textContent = words[0];
    button.setAttribute("aria-label", words[1]);
    button.setAttribute("aria-pressed", String(playing));
  }
  function chime(frequency, start, duration, volume, type) {
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = type || "sine";
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain);
    gain.connect(audio.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.03);
  }
  function phrase() {
    if (!playing || !audio) return;
    const now = audio.currentTime + 0.06;
    for (let i = 0; i < melody.length; i++) {
      const at = now + i * 0.29;
      const f = melody[(noteIndex + i) % melody.length];
      chime(f, at, 0.42, 0.045, "sine");
      if (i % 4 === 0) chime(f / 2, at, 0.68, 0.018, "triangle");
    }
    noteIndex = (noteIndex + 5) % melody.length;
    timer = window.setTimeout(phrase, melody.length * 290);
  }
  async function start() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
      label.textContent = language() === "en" ? "Audio unavailable" : language() === "de" ? "Audio nicht verfügbar" : "Zvuk nije podržan";
      return;
    }
    try {
      audio = new AudioContextClass();
      if (audio.state === "suspended") await audio.resume();
      playing = true;
      copy();
      phrase();
    } catch (error) {
      playing = false;
      copy();
      if (audio) { await audio.close().catch(() => {}); audio = null; }
    }
  }
  async function stop() {
    playing = false;
    window.clearTimeout(timer);
    timer = null;
    if (audio) { const old = audio; audio = null; await old.close().catch(() => {}); }
    copy();
  }
  button.addEventListener("click", () => {
    if (playing) stop();
    else start();
  });
  window.addEventListener("race-language-change", copy);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && playing) stop();
  });
  copy();
})();