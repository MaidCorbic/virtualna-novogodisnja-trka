(() => {
  "use strict";
  const button = document.getElementById("music-toggle");
  const label = document.getElementById("music-toggle-label");
  if (!button || !label) return;

  let audio = null;
  let timer = null;
  let playing = false;
  let phraseIndex = 0;

  // Original eight-bar New Year instrumental written for this event.
  // It uses synthesized tones only: no samples, recordings or third-party song.
  const bpm = 108;
  const beat = 60 / bpm;
  const melodyBars = [
    [72, 76, 79, 84, 83, 79, 76, 79],
    [74, 77, 81, 86, 84, 81, 77, 81],
    [76, 79, 84, 88, 86, 84, 79, 76],
    [74, 77, 81, 86, 81, 77, 74, 77],
    [72, 76, 79, 84, 88, 86, 84, 79],
    [71, 74, 79, 83, 86, 83, 79, 74],
    [69, 72, 76, 81, 84, 81, 76, 72],
    [71, 74, 77, 83, 79, 77, 74, 71]
  ];
  const chords = [
    [48, 55, 60, 64],
    [43, 50, 55, 59],
    [45, 52, 57, 60],
    [41, 48, 53, 57],
    [48, 55, 60, 64],
    [43, 50, 55, 59],
    [41, 48, 53, 57],
    [43, 50, 55, 59]
  ];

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
  function hz(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }
  function tone(frequency, start, duration, volume, type, attack = 0.025) {
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + attack);
    gain.gain.setValueAtTime(volume * 0.72, start + Math.max(attack + 0.01, duration * 0.55));
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain);
    gain.connect(audio.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.035);
  }
  function bell(midi, start, duration, volume = 0.045) {
    const fundamental = hz(midi);
    tone(fundamental, start, duration, volume, "sine", 0.008);
    tone(fundamental * 2.756, start, duration * 0.48, volume * 0.22, "sine", 0.006);
  }
  function schedulePhrase() {
    if (!playing || !audio) return;
    const start = audio.currentTime + 0.08;
    const barDuration = beat * 4;
    const bars = 8;

    for (let bar = 0; bar < bars; bar++) {
      const barStart = start + bar * barDuration;
      const chord = chords[bar];

      // Warm sustained harmony and a gentle bass pulse.
      chord.forEach((note, index) => {
        tone(hz(note), barStart, barDuration * 0.92, 0.010, "triangle", 0.16);
        if (index > 0) {
          tone(hz(note + 12), barStart + beat * 2, barDuration * 0.42, 0.0045, "sine", 0.12);
        }
      });
      tone(hz(chord[0] - 12), barStart, beat * 1.65, 0.025, "triangle", 0.06);
      tone(hz(chord[0] - 12), barStart + beat * 2, beat * 1.4, 0.018, "triangle", 0.06);

      // Bright, bell-like melody with a light answering note on alternating beats.
      melodyBars[bar].forEach((note, step) => {
        const at = barStart + step * (beat / 2);
        bell(note, at, beat * 0.72, step % 2 === 0 ? 0.043 : 0.032);
        if (step === 0 || step === 4) {
          tone(hz(chord[0] + 24), at, beat * 0.55, 0.008, "sine", 0.018);
        }
      });
    }
    phraseIndex = (phraseIndex + 1) % 2;
    timer = window.setTimeout(schedulePhrase, bars * barDuration * 1000 - 80);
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
      schedulePhrase();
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