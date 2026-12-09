(() => {
  "use strict";

  const root = document.getElementById("holiday-countdowns");
  if (!root) return;

  const viewport = root.querySelector("[data-holiday-viewport]");
  const slides = [...root.querySelectorAll("[data-holiday-slide]")];
  const previousButton = root.querySelector("[data-holiday-prev]");
  const nextButton = root.querySelector("[data-holiday-next]");
  const position = root.querySelector("[data-holiday-position]");
  if (!viewport || slides.length < 2 || !previousButton || !nextButton || !position) return;

  const translations = {
    bs: {
      section: "SLJEDEĆI PRAZNICI",
      western: { eyebrow: "BOŽIĆ · 25. DECEMBAR", title: "Katolički Božić", caption: "Božić po gregorijanskom kalendaru" },
      orthodox: { eyebrow: "BOŽIĆ · 7. JANUAR", title: "Pravoslavni Božić", caption: "Po julijanskom kalendaru · 25. decembar" },
      units: ["DANA", "SATI", "MINUTA", "SEKUNDI"],
      finished: "Sretan Božić!",
      previous: "Prethodni praznik",
      next: "Sljedeći praznik",
      swipe: "Listaj strelicama ili prevuci prstom."
    },
    en: {
      section: "UPCOMING HOLIDAYS",
      western: { eyebrow: "CHRISTMAS · 25 DECEMBER", title: "Catholic Christmas", caption: "Christmas on the Gregorian calendar" },
      orthodox: { eyebrow: "CHRISTMAS · 7 JANUARY", title: "Orthodox Christmas", caption: "Julian calendar · 25 December" },
      units: ["DAYS", "HOURS", "MINUTES", "SECONDS"],
      finished: "Merry Christmas!",
      previous: "Previous holiday",
      next: "Next holiday",
      swipe: "Use the arrows or swipe to browse."
    },
    de: {
      section: "KOMMENDE FEIERTAGE",
      western: { eyebrow: "WEIHNACHTEN · 25. DEZEMBER", title: "Katholische Weihnachten", caption: "Weihnachten nach dem gregorianischen Kalender" },
      orthodox: { eyebrow: "WEIHNACHTEN · 7. JANUAR", title: "Orthodoxe Weihnachten", caption: "Julianischer Kalender · 25. Dezember" },
      units: ["TAGE", "STUNDEN", "MINUTEN", "SEKUNDEN"],
      finished: "Frohe Weihnachten!",
      previous: "Vorheriger Feiertag",
      next: "Nächster Feiertag",
      swipe: "Mit Pfeilen blättern oder wischen."
    }
  };

  const locale = () => {
    const language = (document.documentElement.lang || "bs").toLowerCase().slice(0, 2);
    return translations[language] || translations.bs;
  };

  let activeIndex = 0;
  let swipeStart = null;
  const targets = slides.map(slide => {
    const timestamp = new Date(slide.dataset.holidayTarget || "").getTime();
    return Number.isFinite(timestamp) ? timestamp : 0;
  });

  function applyLanguage() {
    const t = locale();
    const sectionLabel = root.querySelector(".holiday-countdowns__section-label");
    const swipeHint = root.querySelector(".holiday-countdowns__swipe-hint");
    if (sectionLabel) sectionLabel.textContent = t.section;
    if (swipeHint) swipeHint.textContent = t.swipe;
    previousButton.setAttribute("aria-label", t.previous);
    nextButton.setAttribute("aria-label", t.next);

    slides.forEach(slide => {
      const labels = t[slide.dataset.holidayKind] || t.western;
      const eyebrow = slide.querySelector("[data-holiday-eyebrow]");
      const title = slide.querySelector("[data-holiday-title]");
      const caption = slide.querySelector("[data-holiday-caption]");
      const finished = slide.querySelector("[data-holiday-finished]");
      const timer = slide.querySelector(".holiday-countdowns__timer");
      if (eyebrow) eyebrow.textContent = labels.eyebrow;
      if (title) title.textContent = labels.title;
      if (caption) caption.textContent = labels.caption;
      if (finished) finished.textContent = t.finished;
      if (timer) {
        timer.setAttribute("aria-label", labels.title);
        ["days", "hours", "minutes", "seconds"].forEach((unit, index) => {
          const label = timer.querySelector("[data-holiday-" + unit + "-label]");
          if (label) label.textContent = t.units[index];
        });
      }
    });
  }

  function showSlide(nextIndex) {
    activeIndex = (nextIndex + slides.length) % slides.length;
    slides.forEach((slide, index) => {
      const active = index === activeIndex;
      slide.classList.toggle("is-active", active);
      slide.setAttribute("aria-hidden", String(!active));
      slide.inert = !active;
      slide.setAttribute("aria-label", String(index + 1) + " od " + String(slides.length));
    });
    position.textContent = String(activeIndex + 1).padStart(2, "0") + " / " + String(slides.length).padStart(2, "0");
  }

  function updateTimers() {
    const now = Date.now();
    slides.forEach((slide, index) => {
      const remaining = Math.max(0, Math.floor((targets[index] - now) / 1000));
      const values = {
        days: Math.floor(remaining / 86400),
        hours: Math.floor((remaining % 86400) / 3600),
        minutes: Math.floor((remaining % 3600) / 60),
        seconds: remaining % 60
      };
      Object.entries(values).forEach(([key, value]) => {
        const field = slide.querySelector("[data-holiday-" + key + "]");
        if (field) field.textContent = String(value).padStart(2, "0");
      });
      const finished = slide.querySelector("[data-holiday-finished]");
      const timer = slide.querySelector(".holiday-countdowns__timer");
      if (finished) finished.hidden = remaining > 0;
      if (timer) timer.hidden = remaining <= 0;
    });
  }

  previousButton.addEventListener("click", () => showSlide(activeIndex - 1));
  nextButton.addEventListener("click", () => showSlide(activeIndex + 1));

  viewport.addEventListener("keydown", event => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      showSlide(activeIndex - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      showSlide(activeIndex + 1);
    }
  });

  // Horizontal touch swipe; touch-action:pan-y preserves vertical page scrolling.
  viewport.addEventListener("pointerdown", event => {
    if (event.pointerType !== "touch") return;
    swipeStart = { x: event.clientX, y: event.clientY };
  }, { passive: true });

  viewport.addEventListener("pointerup", event => {
    if (!swipeStart || event.pointerType !== "touch") {
      swipeStart = null;
      return;
    }
    const deltaX = event.clientX - swipeStart.x;
    const deltaY = event.clientY - swipeStart.y;
    swipeStart = null;
    if (Math.abs(deltaX) >= 46 && Math.abs(deltaX) > Math.abs(deltaY) * 1.25) {
      showSlide(activeIndex + (deltaX < 0 ? 1 : -1));
    }
  }, { passive: true });

  viewport.addEventListener("pointercancel", () => { swipeStart = null; }, { passive: true });
  window.addEventListener("race-language-change", applyLanguage);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) updateTimers();
  });

  applyLanguage();
  showSlide(0);
  updateTimers();
  window.setInterval(updateTimers, 1000);
})();