(() => {
  const root = document.getElementById("hero-challenge-carousel");
  const track = document.getElementById("hero-challenge-track");
  if (!root || !track) return;

  const slides = [...track.children];
  const dots = [...root.querySelectorAll(".hero-challenge-dot")];
  const previous = root.querySelector("#hero-challenge-prev");
  const next = root.querySelector("#hero-challenge-next");
  if (slides.length < 2 || !previous || !next) return;

  let active = 0;
  let scrollFrame = 0;

  let tearTimer = 0;
  let swipeStart = null;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function show(index, behavior = "smooth") {\n    if (window.matchMedia("(max-width: 760px)").matches) return;
    const nextIndex = (index + slides.length) % slides.length;
    if (nextIndex === active) return;
    const outgoing = slides[active];
    const incoming = slides[nextIndex];
    window.clearTimeout(tearTimer);
    slides.forEach((slide) => slide.classList.remove("is-tearing-out", "is-tearing-in"));
    if (!reducedMotion) outgoing.classList.add("is-tearing-out");
    active = nextIndex;
    updateControls();
    tearTimer = window.setTimeout(() => {
      track.scrollTo({ left: incoming.offsetLeft, behavior: reducedMotion ? "auto" : behavior });
      if (!reducedMotion) incoming.classList.add("is-tearing-in");
      tearTimer = window.setTimeout(() => {
        slides.forEach((slide) => slide.classList.remove("is-tearing-out", "is-tearing-in"));
      }, reducedMotion ? 0 : 680);
    }, reducedMotion ? 0 : 190);
  }

  function updateLanguageLabels() {
    const lang = document.documentElement.lang || "bs";
    const labels = lang === "en"
      ? { carousel: "Challenge information", card: "Ways to take part and challenge rules", activities: "Accepted activities", previous: "Previous card", next: "Next card", first: "Show first card", second: "Show second card" }
      : lang === "de"
        ? { carousel: "Informationen zur Herausforderung", card: "Teilnahmemöglichkeiten und Regeln", activities: "Zugelassene Aktivitäten", previous: "Vorherige Karte", next: "Nächste Karte", first: "Erste Karte anzeigen", second: "Zweite Karte anzeigen" }
        : { carousel: "Informacije o izazovu", card: "Načini učešća i pravila izazova", activities: "Prihvaćene aktivnosti", previous: "Prethodna kartica", next: "Sljedeća kartica", first: "Prikaži prvu karticu", second: "Prikaži drugu karticu" };
    root.setAttribute("aria-label", labels.carousel);
    slides[1]?.setAttribute("aria-label", labels.card);
    root.querySelector(".challenge-info-options")?.setAttribute("aria-label", labels.activities);
    previous.setAttribute("aria-label", labels.previous);
    next.setAttribute("aria-label", labels.next);
    dots[0]?.setAttribute("aria-label", labels.first);
    dots[1]?.setAttribute("aria-label", labels.second);
  }

  function updateControls() {
    dots.forEach((dot, index) => {
      const selected = index === active;
      dot.classList.toggle("is-active", selected);
      dot.setAttribute("aria-current", selected ? "true" : "false");
    });
    previous.disabled = active === 0;
    next.disabled = active === slides.length - 1;
  }

  previous.addEventListener("click", () => show(active - 1));
  next.addEventListener("click", () => show(active + 1));
  dots.forEach((dot, index) => dot.addEventListener("click", () => show(index)));

  // Explicit touch gesture handling keeps the two-card carousel reliable on phones.
  // A left swipe advances; a right swipe returns to the previous card.
  track.addEventListener("pointerdown", (event) => {
    if (window.matchMedia("(max-width: 760px)").matches || event.pointerType !== "touch" || event.target.closest("button,a,input,select,textarea")) return;
    swipeStart = { x: event.clientX, y: event.clientY };
  }, { passive: true });
  track.addEventListener("pointerup", (event) => {
    if (!swipeStart || event.pointerType !== "touch") return;
    const dx = event.clientX - swipeStart.x;
    const dy = event.clientY - swipeStart.y;
    swipeStart = null;
    if (Math.abs(dx) < 44 || Math.abs(dx) < Math.abs(dy) * 1.15) return;
    const target = Math.max(0, Math.min(slides.length - 1, active + (dx < 0 ? 1 : -1)));
    show(target);
  }, { passive: true });
  track.addEventListener("pointercancel", () => { swipeStart = null; }, { passive: true });

  track.addEventListener("scroll", () => {
    if (scrollFrame) cancelAnimationFrame(scrollFrame);
    scrollFrame = requestAnimationFrame(() => {
      const width = track.clientWidth || 1;
      const index = Math.round(track.scrollLeft / width);
      if (index !== active && index >= 0 && index < slides.length) {
        const outgoing = slides[active];
        const incoming = slides[index];
        active = index;
        if (!reducedMotion) {
          slides.forEach((slide) => slide.classList.remove("is-tearing-out", "is-tearing-in"));
          incoming.classList.add("is-tearing-in");
          tearTimer = window.setTimeout(() => incoming.classList.remove("is-tearing-in"), 680);
        }
        updateControls();
      }
    });
  }, { passive: true });

  root.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      show(active - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      show(active + 1);
    }
  });

  updateControls();
  updateLanguageLabels();
  window.addEventListener("race-language-change", updateLanguageLabels);
  const openInfo = root.querySelector("#hero-challenge-open-info");
  const openDates = root.querySelector("#hero-challenge-open-dates");
  const openDatesBack = root.querySelector("#hero-challenge-open-dates-back");
  const infoCard = root.querySelector(".challenge-info-card");
  const flipTrigger = root.querySelector("#challenge-flip-trigger");
  const flipBackTrigger = root.querySelector(".challenge-flip-back-trigger");
  const setFlipped = (flipped) => {
    if (!infoCard) return;
    infoCard.classList.toggle("is-flipped", flipped);
    flipTrigger?.setAttribute("aria-expanded", String(flipped));
  };
  openInfo?.addEventListener("click", () => show(1));
  openDates?.addEventListener("click", () => show(0));
  openDatesBack?.addEventListener("click", () => show(0));
  flipTrigger?.addEventListener("click", () => setFlipped(true));
  flipBackTrigger?.addEventListener("click", () => setFlipped(false));
  window.addEventListener("race-language-change", () => setFlipped(false));

})();
