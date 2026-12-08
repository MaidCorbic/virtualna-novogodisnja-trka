/* Stable, language-aware hero introduction. No typing/deleting animation, so the layout never shifts. */
(() => {
  "use strict";

  const paragraph = document.getElementById("hero-lead-typewriter");
  const output = paragraph?.querySelector(".hero-typewriter-text");
  if (!paragraph || !output) return;

  const copy = {
    bs: "Iz Tuzle kreće poziv na novogodišnji izazov koji povezuje ljude širom svijeta. Odaberi aktivnost koja ti najviše odgovara, ostvari najmanje 4 km i svaki kilometar pretvori u korak prema svom cilju.",
    en: "A New Year challenge starts in Tuzla, bringing people together from around the world. Choose the activity that suits you best, complete at least 4 km and turn every kilometre into a step towards your goal.",
    de: "Von Tuzla aus startet eine Neujahrsherausforderung, die Menschen weltweit verbindet. Wähle die Aktivität, die am besten zu dir passt, absolviere mindestens 4 km und mach jeden Kilometer zu einem Schritt auf dein Ziel hin."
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
