(() => {
  "use strict";

  const button = document.getElementById("music-toggle");
  const label = document.getElementById("music-toggle-label");
  if (!button || !label) return;

  // Real, pre-recorded instrumental performance; no Web Audio synthesis.
  // Recording: Kevin MacLeod, "Jingle Bells", CC BY 3.0.
  const audio = new Audio("https://upload.wikimedia.org/wikipedia/commons/4/4d/Jingle_Bells_%28ISRC_USUAN1100187%29.mp3");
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
    button.title = "Jingle Bells — Kevin MacLeod (CC BY 3.0)";
  }

  function ensureCredit() {
    if (document.getElementById("music-credit")) return;
    const credit = document.createElement("a");
    credit.id = "music-credit";
    credit.href = "https://commons.wikimedia.org/wiki/File:Jingle_Bells_(ISRC_USUAN1100187).mp3";
    credit.target = "_blank";
    credit.rel = "noopener noreferrer";
    credit.textContent = "Jingle Bells: Kevin MacLeod · CC BY 3.0";
    credit.style.cssText = "display:block;margin-top:5px;font-size:10px;line-height:1.4;color:inherit;opacity:.8;text-decoration:underline";
    button.insertAdjacentElement("afterend", credit);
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

  ensureCredit();
  copy();
})();