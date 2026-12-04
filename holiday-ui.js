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
  // Optional night sky: aurora and stars are purely decorative and respect reduced-motion preferences.
  const skyButton = document.getElementById("sky-toggle");
  const skyLabel = document.getElementById("sky-toggle-label");
  const skyLayer = document.getElementById("aurora-sky-layer");
  const starfield = document.getElementById("starfield-layer");
  if (skyButton && skyLabel && skyLayer && starfield) {
    let skyEnabled = false;
    try { skyEnabled = localStorage.getItem("race-sky") === "on"; } catch {}
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const compactScreen = window.matchMedia("(max-width: 760px)");
    const words = {
      bs: { on: "Aurora: uključena", off: "Aurora: isključena", enable: "Uključi auroru i zvijezde", disable: "Isključi auroru i zvijezde" },
      en: { on: "Aurora: on", off: "Aurora: off", enable: "Enable aurora and stars", disable: "Disable aurora and stars" },
      de: { on: "Aurora: an", off: "Aurora: aus", enable: "Polarlicht und Sterne einschalten", disable: "Polarlicht und Sterne ausschalten" }
    };
    const language = () => document.documentElement.lang || "bs";
    const updateSkyControl = () => {
      const copy = words[language()] || words.bs;
      skyLabel.textContent = skyEnabled ? copy.on : copy.off;
      skyButton.setAttribute("aria-label", skyEnabled ? copy.disable : copy.enable);
      skyButton.setAttribute("aria-pressed", String(skyEnabled));
      skyButton.classList.toggle("is-active", skyEnabled);
      document.documentElement.classList.toggle("sky-effects-enabled", skyEnabled);
    };
    const seedStars = () => {
      if (starfield.childElementCount) return;
      const count = compactScreen.matches ? (reduceMotion ? 16 : 30) : (reduceMotion ? 28 : 52);
      const fragment = document.createDocumentFragment();
      for (let i = 0; i < count; i += 1) {
        const star = document.createElement("span");
        star.className = "aurora-star" + (i % 13 === 0 ? " star-large" : "");
        const x = (i * 37.17 + (i % 7) * 11.3) % 100;
        const y = (i * 19.73 + (i % 9) * 7.1) % 100;
        star.style.left = x.toFixed(2) + "%";
        star.style.top = y.toFixed(2) + "%";
        star.style.setProperty("--twinkle-duration", (5.2 + (i % 9) * .62) + "s");
        star.style.setProperty("--twinkle-delay", ((i % 11) * -.41) + "s");
        fragment.append(star);
      }
      starfield.append(fragment);
    };
    skyButton.addEventListener("click", () => {
      skyEnabled = !skyEnabled;
      if (skyEnabled) seedStars();
      try { localStorage.setItem("race-sky", skyEnabled ? "on" : "off"); } catch {}
      updateSkyControl();
    });
    if (skyEnabled) seedStars();
    updateSkyControl();
    window.addEventListener("race-language-change", updateSkyControl);
    const rebuildForViewport = () => { if (skyEnabled) { starfield.replaceChildren(); seedStars(); } };
    compactScreen.addEventListener?.("change", rebuildForViewport);
  }

})();