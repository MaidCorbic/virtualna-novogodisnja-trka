(() => {
  "use strict";

  const button = document.getElementById("music-toggle");
  const label = document.getElementById("music-toggle-label");
  if (!button || !label) return;

  // Public-domain instrumental recording of Jingle Bells, with restrained volume.
  const audio = new Audio("https://upload.wikimedia.org/wikipedia/commons/4/4e/JingleBells-Instrumental-.ogg");
  audio.preload = "none";
  audio.loop = true;
  audio.volume = 0.42;
  let playing = false;

  function language() {
    return document.getElementById("language-select")?.value || "bs";
  }

  function copy() {
    const lang = language();
    const words = lang === "en"
      ? (playing ? ["Christmas music: on", "Turn Christmas music off"] : ["Christmas music: off", "Play Christmas music"])
      : lang === "de"
        ? (playing ? ["Weihnachtsmusik: an", "Weihnachtsmusik ausschalten"] : ["Weihnachtsmusik: aus", "Weihnachtsmusik abspielen"])
        : (playing ? ["Božićna muzika: uključena", "Isključi božićnu muziku"] : ["Božićna muzika: isključena", "Pokreni božićnu muziku"]);
    label.textContent = words[0];
    button.setAttribute("aria-label", words[1]);
    button.setAttribute("aria-pressed", String(playing));
    button.title = words[0];
  }

  async function start() {
    try {
      await audio.play();
      playing = true;
      copy();
    } catch (error) {
      playing = false;
      copy();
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

  // Best-effort autoplay on entry. If the browser blocks it, the existing
  // music control remains available for an explicit tap/click.
  start();
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && playing) stop();
  });
  copy();
})();
