/* Accessible, language-aware typewriter effect for the homepage introduction. */
(() => {
  "use strict";

  const paragraph = document.getElementById("hero-lead-typewriter");
  const output = paragraph?.querySelector(".hero-typewriter-text");
  if (!paragraph || !output) return;

  const languageSelect = document.getElementById("language-select");
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const isMobile = window.matchMedia("(max-width: 760px)");
  const copy = {
    bs: "Trči, hodaj ili plivaj. Ostvari 4\u00a0km, bilo gdje u svijetu. Svaki kilometar je korak bliže tvom cilju.",
    en: "Run, walk or swim. Complete 4\u00a0km, anywhere in the world. Every kilometre brings you closer to your goal.",
    de: "Laufe, gehe oder schwimme. Schaffe 4\u00a0km, egal wo auf der Welt. Jeder Kilometer bringt dich deinem Ziel näher."
  };

  let timer = 0;
  let runId = 0;

  function selectedLanguage() {
    const selected = languageSelect?.value || document.documentElement.lang || "bs";
    return Object.prototype.hasOwnProperty.call(copy, selected) ? selected : "bs";
  }

  function showStatic(phrase) {
    output.textContent = phrase;
    paragraph.classList.add("is-static");
    paragraph.setAttribute("aria-label", phrase);
  }

  function start() {
    window.clearTimeout(timer);
    const currentRun = ++runId;
    const phrase = copy[selectedLanguage()];
    const characters = Array.from(phrase);
    paragraph.setAttribute("aria-label", phrase);
    paragraph.classList.remove("is-static");

    if ((prefersReducedMotion.matches && !isMobile.matches) || document.visibilityState === "hidden") {
      showStatic(phrase);
      return;
    }

    let position = 0;
    let deleting = false;
    output.textContent = "";

    const tick = () => {
      if (currentRun !== runId) return;

      if (!deleting) {
        position = Math.min(position + 1, characters.length);
        output.textContent = characters.slice(0, position).join("");
        if (position === characters.length) {
          deleting = true;
          timer = window.setTimeout(tick, 2600);
        } else {
          timer = window.setTimeout(tick, 25);
        }
        return;
      }

      position = Math.max(0, position - 1);
      output.textContent = characters.slice(0, position).join("");
      if (position === 0) {
        timer = window.setTimeout(() => {
          if (currentRun === runId) start();
        }, 520);
      } else {
        timer = window.setTimeout(tick, 12);
      }
    };

    timer = window.setTimeout(tick, 350);
  }

  languageSelect?.addEventListener("change", () => {
    window.setTimeout(start, 0);
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") start();
    else {
      window.clearTimeout(timer);
      showStatic(copy[selectedLanguage()]);
    }
  });
  prefersReducedMotion.addEventListener?.("change", start);
  isMobile.addEventListener?.("change", start);
  window.addEventListener("pageshow", start);
  window.addEventListener("orientationchange", () => window.setTimeout(start, 120));

  window.requestAnimationFrame(start);
})();
