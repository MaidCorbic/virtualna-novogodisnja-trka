import { getPublicEventStats } from "./public-event-stats.js";

(() => {
  "use strict";

  const root = document.querySelector("#fontana-zelja[data-wish-fountain]");
  if (!root) return;

  const kilometreNode = root.querySelector("[data-wish-kilometres]");
  const participantNode = root.querySelector("[data-wish-participants]");
  const targetNode = root.querySelector("[data-wish-target-kilometres]");
  const progressNode = root.querySelector("[data-wish-progress-value]");
  const progressTrack = root.querySelector("[data-wish-progress-track]");
  const progressBar = root.querySelector("[data-wish-progress-bar]");
  const statusNode = root.querySelector("[data-wish-status]");
  const waterFill = root.querySelector("#wish-fountain-water-fill");
  const milestones = [...root.querySelectorAll("[data-wish-milestone]")];

  if (!kilometreNode || !participantNode || !progressNode || !progressTrack ||
      !progressBar || !statusNode || !waterFill) return;

  const copy = {
    bs: {
      loading: "Učitavamo zbirne rezultate zajednice…",
      unavailable: "Zbirna statistika trenutno nije dostupna. Ilustracija Fontane želja ostaje prikazana.",
      waiting: "Fontana čeka prve potvrđene kilometre. Svaka odobrena aktivnost donosi novu kap svjetlosti.",
      early: "Prvi kilometri pokreću zajednički tok. Fontana polako dobija svoj sjaj.",
      building: "Naša fontana se puni. Svaki potvrđeni kilometar dio je zajedničke priče.",
      close: "Sve smo bliže zajedničkom minimumu. Nastavimo zajedno!",
      complete: "Zajednički minimum je dostignut. Nastavljamo graditi našu priču!",
      progressLabel: "Napredak prema zajedničkom cilju"
    },
    en: {
      loading: "Loading the community totals…",
      unavailable: "Community totals are temporarily unavailable. The Wish Fountain illustration remains visible.",
      waiting: "The fountain is waiting for the first verified kilometres. Every approved activity adds a new light.",
      early: "The first kilometres start the shared flow. The fountain is beginning to glow.",
      building: "Our fountain is filling up. Every verified kilometre becomes part of the shared story.",
      close: "We are getting closer to the shared minimum. Let’s keep going together!",
      complete: "The shared minimum has been reached. Our story continues!",
      progressLabel: "Progress toward the community goal"
    },
    de: {
      loading: "Die Gemeinschaftsergebnisse werden geladen…",
      unavailable: "Die Gesamtstatistik ist vorübergehend nicht verfügbar. Die Illustration des Wunschbrunnens bleibt sichtbar.",
      waiting: "Der Brunnen wartet auf die ersten bestätigten Kilometer. Jede genehmigte Aktivität bringt ein neues Licht.",
      early: "Die ersten Kilometer setzen den gemeinsamen Wasserlauf in Bewegung.",
      building: "Unser Brunnen füllt sich. Jeder bestätigte Kilometer wird Teil der gemeinsamen Geschichte.",
      close: "Wir kommen dem gemeinsamen Mindestziel näher. Weiter geht’s zusammen!",
      complete: "Das gemeinsame Mindestziel ist erreicht. Unsere Geschichte geht weiter!",
      progressLabel: "Fortschritt zum gemeinsamen Ziel"
    }
  };

  let stats = null;
  let unavailable = false;
  let requestStarted = false;

  function language() {
    const selected = (document.documentElement.lang || "bs").toLowerCase().slice(0, 2);
    return copy[selected] ? selected : "bs";
  }

  function number(value, digits) {
    const locale = language() === "de" ? "de-DE" : language() === "en" ? "en-GB" : "bs-BA";
    return new Intl.NumberFormat(locale, {
      minimumFractionDigits: 0,
      maximumFractionDigits: digits
    }).format(value);
  }

  function statusFor(progress) {
    const text = copy[language()];
    if (!stats) return unavailable ? text.unavailable : text.loading;
    if (stats.kilometres <= 0) return text.waiting;
    if (progress < 25) return text.early;
    if (progress < 60) return text.building;
    if (progress < 100) return text.close;
    return text.complete;
  }

  function render() {
    const text = copy[language()];
    progressTrack.setAttribute("aria-label", text.progressLabel);

    if (!stats) {
      if (unavailable) {
        kilometreNode.textContent = "—";
        participantNode.textContent = "—";
        if (targetNode) targetNode.textContent = "—";
        progressNode.textContent = "—";
      }
      statusNode.textContent = statusFor(0);
      return;
    }

    const target = stats.participants * 4;
    const progress = target > 0 ? Math.max(0, Math.min(100, (stats.kilometres / target) * 100)) : 0;
    const roundedProgress = Math.round(progress);

    kilometreNode.textContent = number(stats.kilometres, 1);
    participantNode.textContent = number(stats.participants, 0);
    if (targetNode) targetNode.textContent = number(target, 0) + " km";
    progressNode.textContent = roundedProgress + "%";
    progressTrack.setAttribute("aria-valuenow", String(roundedProgress));
    progressTrack.setAttribute("aria-valuetext", roundedProgress + "%");
    progressBar.style.width = progress.toFixed(2) + "%";
    waterFill.setAttribute("y", (498 - (progress * 0.56)).toFixed(1));
    waterFill.setAttribute("height", "160");
    root.style.setProperty("--wish-progress", String(progress / 100));
    root.dataset.state = "ready";

    milestones.forEach((milestone) => {
      const threshold = Number(milestone.dataset.wishMilestone);
      milestone.classList.toggle("is-reached", Number.isFinite(threshold) && progress >= threshold);
    });

    statusNode.textContent = statusFor(progress);
  }

  async function loadStats() {
    if (requestStarted) return;
    requestStarted = true;
    try {
      stats = await getPublicEventStats();
      unavailable = false;
      render();
    } catch (error) {
      unavailable = true;
      root.dataset.state = "unavailable";
      console.warn("Wish Fountain aggregate statistics are unavailable.", error);
      render();
    }
  }

  function setPaused() {
    root.classList.toggle("is-paused", document.hidden);
  }

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        root.classList.add("is-in-view");
        observer.unobserve(root);
        loadStats();
      });
    }, { rootMargin: "160px 0px", threshold: 0.05 });
    observer.observe(root);
  } else {
    root.classList.add("is-in-view");
    loadStats();
  }

  window.addEventListener("race-language-change", render);
  document.addEventListener("visibilitychange", setPaused);
  setPaused();
  render();
})();
