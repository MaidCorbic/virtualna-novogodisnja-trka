(() => {
  "use strict";

  const button = document.getElementById("music-toggle");
  const label = document.getElementById("music-toggle-label");
  if (!button || !label) return;

  // Public-domain instrumental recording of Jingle Bells.
  const audio = new Audio("https://upload.wikimedia.org/wikipedia/commons/4/4e/JingleBells-Instrumental-.ogg");
  audio.preload = "none";
  audio.loop = true;
  let playing = false;

  function language() {
    return document.getElementById("language-select")?.value || "bs";
  }

  function copy() {
    const lang = language();
    const words = lang === "en"
      ? (playing ? ["Jingle Bells: on", "Turn Jingle Bells off"] : ["Jingle Bells: off", "Play Jingle Bells"])
      : lang === "de"
        ? (playing ? ["Jingle Bells: an", "Jingle Bells ausschalten"] : ["Jingle Bells: aus", "Jingle Bells abspielen"])
        : (playing ? ["Jingle Bells: uključena", "Isključi Jingle Bells"] : ["Jingle Bells: isključena", "Pusti Jingle Bells"]);
    label.textContent = words[0];
    button.setAttribute("aria-label", words[1]);
    button.setAttribute("aria-pressed", String(playing));
    button.title = "Jingle Bells";
  }

  async function start() {
    try {
      await audio.play();
      playing = true;
      copy();
    } catch (error) {
      playing = false;
      copy();
      label.textContent = language() === "en" ? "Audio unavailable" : language() === "de" ? "Audio nicht verfügbar" : "Zvuk nije dostupan";
    }
  }

  function stop() {
    audio.pause();
    audio.currentTime = 0;
    playing = false;
    copy();
  }

  button.addEventListener("click", () => {
    if (playing) stop();
    else start();
  });
  audio.addEventListener("ended", () => {
    playing = false;
    copy();
  });
  audio.addEventListener("pause", () => {
    if (playing) {
      playing = false;
      copy();
    }
  });
  window.addEventListener("race-language-change", copy);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && playing) stop();
  });

  copy();
})();