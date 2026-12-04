/* Stable, language-aware hero introduction. No typing/deleting animation, so the layout never shifts. */
(() => {
  "use strict";

  const paragraph = document.getElementById("hero-lead-typewriter");
  const output = paragraph?.querySelector(".hero-typewriter-text");
  if (!paragraph || !output) return;

  const copy = {
    bs: "Trči, hodaj ili plivaj. Ostvari 4 km, bilo gdje u svijetu. Svaki kilometar je korak bliže tvom cilju.",
    en: "Run, walk or swim. Complete 4 km, anywhere in the world. Every kilometre brings you closer to your goal.",
    de: "Laufe, gehe oder schwimme. Schaffe 4 km, egal wo auf der Welt. Jeder Kilometer bringt dich deinem Ziel näher."
  };

  function render() {
    const language = document.documentElement.lang || "bs";
    const phrase = copy[language] || copy.bs;
    output.textContent = phrase;
    paragraph.setAttribute("aria-label", phrase);
    paragraph.classList.add("is-static");
  }

  window.addEventListener("race-language-change", render);
  render();
})();
