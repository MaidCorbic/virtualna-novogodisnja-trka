(() => {
  "use strict";

  const carousel = document.getElementById("novagodina");
  if (!carousel) return;

  const viewport = carousel.querySelector("[data-countdown-viewport]");
  const slides = [...carousel.querySelectorAll("[data-countdown-slide]")];
  const previousButton = carousel.querySelector("[data-countdown-prev]");
  const nextButton = carousel.querySelector("[data-countdown-next]");
  const position = carousel.querySelector("[data-countdown-position]");
  if (!viewport || slides.length !== 3 || !previousButton || !nextButton || !position) return;

  const unitNames = ["days", "hours", "minutes", "seconds"];
  const translations = {
    bs: {
      label: "Odbrojavanja za Novu godinu i Božić",
      previous: "Prethodno odbrojavanje",
      next: "Sljedeće odbrojavanje",
      units: ["DANA", "SATI", "MINUTA", "SEKUNDI"],
      events: {
        "new-year": {
          eyebrow: "NOVA GODINA · 2027",
          title: "Odbrojavamo do <em>ponoći.</em>",
          copy: "Još malo do novog početka. Dočekajmo 2027. zajedno iz Tuzle!",
          final: "SRETNA NOVA 2027. GODINA!",
          aria: "Odbrojavanje do Nove godine"
        },
        christmas: {
          eyebrow: "KATOLIČKI BOŽIĆ · 25. DECEMBAR",
          title: "Odbrojavamo do <em>Božića.</em>",
          copy: "Još malo do Božića. Želimo ti mirne i radosne praznike.",
          final: "SRETAN BOŽIĆ!",
          aria: "Odbrojavanje do Katoličkog Božića"
        },
        orthodox: {
          eyebrow: "PRAVOSLAVNI BOŽIĆ · 7. JANUAR",
          title: "Odbrojavamo do <em>Božića.</em>",
          copy: "Odbrojavanje do Božića po julijanskom kalendaru.",
          final: "SRETAN PRAVOSLAVNI BOŽIĆ!",
          aria: "Odbrojavanje do Pravoslavnog Božića"
        }
      }
    },
    en: {
      label: "New Year and Christmas countdowns",
      previous: "Previous countdown",
      next: "Next countdown",
      units: ["DAYS", "HOURS", "MINUTES", "SECONDS"],
      events: {
        "new-year": {
          eyebrow: "NEW YEAR · 2027",
          title: "Counting down to <em>midnight.</em>",
          copy: "A new beginning is almost here. Welcome 2027 with us from Tuzla!",
          final: "HAPPY NEW YEAR 2027!",
          aria: "Countdown to the New Year"
        },
        christmas: {
          eyebrow: "CATHOLIC CHRISTMAS · 25 DECEMBER",
          title: "Counting down to <em>Christmas.</em>",
          copy: "Christmas is almost here. Wishing you a peaceful and joyful holiday.",
          final: "MERRY CHRISTMAS!",
          aria: "Countdown to Catholic Christmas"
        },
        orthodox: {
          eyebrow: "ORTHODOX CHRISTMAS · 7 JANUARY",
          title: "Counting down to <em>Christmas.</em>",
          copy: "Counting down to Christmas on the Julian calendar.",
          final: "MERRY ORTHODOX CHRISTMAS!",
          aria: "Countdown to Orthodox Christmas"
        }
      }
    },
    de: {
      label: "Countdowns für Neujahr und Weihnachten",
      previous: "Vorheriger Countdown",
      next: "Nächster Countdown",
      units: ["TAGE", "STUNDEN", "MINUTEN", "SEKUNDEN"],
      events: {
        "new-year": {
          eyebrow: "NEUJAHR · 2027",
          title: "Countdown bis <em>Mitternacht.</em>",
          copy: "Ein neuer Anfang ist nah. Begrüße 2027 mit uns aus Tuzla!",
          final: "FROHES NEUES JAHR 2027!",
          aria: "Countdown bis Neujahr"
        },
        christmas: {
          eyebrow: "KATHOLISCHE WEIHNACHTEN · 25. DEZEMBER",
          title: "Countdown bis <em>Weihnachten.</em>",
          copy: "Weihnachten ist nah. Wir wünschen dir ein friedliches und frohes Fest.",
          final: "FROHE WEIHNACHTEN!",
          aria: "Countdown bis katholische Weihnachten"
        },
        orthodox: {
          eyebrow: "ORTHODOXE WEIHNACHTEN · 7. JANUAR",
          title: "Countdown bis <em>Weihnachten.</em>",
          copy: "Countdown bis Weihnachten nach dem Julianischen Kalender.",
          final: "FROHE ORTHODOXE WEIHNACHTEN!",
          aria: "Countdown bis orthodoxe Weihnachten"
        }
      }
    }
  };

  const locale = () => {
    const key = (document.documentElement.lang || "bs").toLowerCase().slice(0, 2);
    return translations[key] || translations.bs;
  };

  const events = slides.map(slide => ({
    slide,
    kind: slide.dataset.countdownKind,
    target: new Date(slide.dataset.countdownTarget || "").getTime(),
    timer: slide.querySelector("[data-countdown-timer]"),
    copy: slide.querySelector("[data-countdown-copy]"),
    final: slide.querySelector("[data-countdown-final]"),
    canvas: slide.querySelector(".new-year-countdown__fireworks")
  }));

  if (events.some(event => !Number.isFinite(event.target) || !event.timer || !event.copy || !event.final)) return;

  let activeIndex = 0;
  let swipeStart = null;
  let canvas = null;
  let ctx = null;
  let width = 0;
  let height = 0;
  let raf = 0;
  let lastBurst = 0;
  let lastFrameAt = 0;
  const frameInterval = 1000 / 24;
  let bursts = [];
  let running = false;
  let visible = false;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const mobile = window.matchMedia("(max-width: 760px)");

  function applyLanguage() {
    const t = locale();
    viewport.setAttribute("aria-label", t.label);
    previousButton.setAttribute("aria-label", t.previous);
    nextButton.setAttribute("aria-label", t.next);

    events.forEach(event => {
      const copy = t.events[event.kind];
      if (!copy) return;
      const eyebrow = event.slide.querySelector("[data-countdown-eyebrow]");
      const title = event.slide.querySelector("[data-countdown-title]");
      const description = event.copy;
      if (eyebrow) eyebrow.textContent = copy.eyebrow;
      if (title) title.innerHTML = copy.title;
      if (description) description.textContent = copy.copy;
      event.final.textContent = copy.final;
      event.timer.setAttribute("aria-label", copy.aria);
      unitNames.forEach((unit, index) => {
        const value = event.timer.querySelector("[data-countdown-" + unit + "]");
        const label = value?.nextElementSibling;
        if (label) label.textContent = t.units[index];
      });
    });
  }

  function updatePosition() {
    position.textContent = String(activeIndex + 1).padStart(2, "0") + " / " + String(events.length).padStart(2, "0");
  }

  function stopFireworks() {
    running = false;
    if (raf) window.cancelAnimationFrame(raf);
    raf = 0;
    if (ctx) ctx.clearRect(0, 0, width, height);
    bursts = [];
  }

  function resizeCanvas() {
    if (!canvas || !ctx) return;
    const activePanel = events[activeIndex].slide;
    const rect = activePanel.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 1.25);
    width = Math.max(1, rect.width);
    height = Math.max(1, rect.height);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  function createBurst() {
    const x = width * (.12 + Math.random() * .76);
    const y = height * (.12 + Math.random() * .46);
    const colors = ["#a8fff0", "#42e6ce", "#d7fff8", "#e9d49a", "#ffffff"];
    const particles = [];
    const count = mobile.matches ? 14 : 20;
    const phase = Math.random() * Math.PI * 2;
    for (let i = 0; i < count; i++) {
      const angle = phase + (Math.PI * 2 * i) / count + (Math.random() - .5) * .16;
      const speed = .75 + Math.random() * (mobile.matches ? 2.1 : 2.7);
      particles.push({
        x, y, px: x, py: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 36 + Math.random() * 18,
        maxLife: 54,
        size: .65 + Math.random() * 1.35,
        color: colors[(Math.random() * colors.length) | 0]
      });
    }
    bursts.push(...particles);
    const limit = mobile.matches ? 32 : 48;
    if (bursts.length > limit) bursts = bursts.slice(-limit);
  }

  function draw(now) {
    if (!running || !ctx) return;
    if (now - lastFrameAt < frameInterval) {
      raf = window.requestAnimationFrame(draw);
      return;
    }
    lastFrameAt = now;
    // A light destination-out pass leaves short, natural-looking spark trails.
    ctx.globalCompositeOperation = "destination-out";
    ctx.globalAlpha = .19;
    ctx.fillRect(0, 0, width, height);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "lighter";

    if (now - lastBurst > (mobile.matches ? 6000 : 4800)) {
      createBurst();
      lastBurst = now;
    }

    for (let i = bursts.length - 1; i >= 0; i--) {
      const particle = bursts[i];
      particle.px = particle.x;
      particle.py = particle.y;
      particle.x += particle.vx;
      particle.y += particle.vy;
      particle.vy += .026; // gravity
      particle.vx *= .986; // air resistance
      particle.vy *= .986;
      particle.life--;
      if (particle.life <= 0) {
        bursts.splice(i, 1);
        continue;
      }

      const fade = Math.min(1, particle.life / 16) * Math.min(1, (particle.maxLife - particle.life + 5) / 10);
      ctx.globalAlpha = fade * .7;
      ctx.strokeStyle = particle.color;
      ctx.lineWidth = particle.size * .8;
      ctx.beginPath();
      ctx.moveTo(particle.px, particle.py);
      ctx.lineTo(particle.x, particle.y);
      ctx.stroke();

      ctx.globalAlpha = fade;
      ctx.shadowBlur = 0;
      ctx.shadowColor = particle.color;
      ctx.fillStyle = particle.color;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    raf = window.requestAnimationFrame(draw);
  }

  function startFireworks() {
    if (!canvas || !ctx || running || !visible || document.hidden || reducedMotion.matches) return;
    running = true;
    resizeCanvas();
    lastBurst = 0;
    lastFrameAt = 0;
    raf = window.requestAnimationFrame(draw);
  }

  function syncFireworks() {
    const active = events[activeIndex];
    // The New Year panel should celebrate during the countdown, not only after midnight.
    const shouldCelebrate = active.kind === "new-year";
    if (!shouldCelebrate || !visible || document.hidden || reducedMotion.matches) {
      stopFireworks();
      return;
    }
    if (canvas !== active.canvas) {
      stopFireworks();
      canvas = active.canvas;
      ctx = canvas && canvas.getContext ? canvas.getContext("2d", { alpha: true }) : null;
    }
    startFireworks();
  }

  function showSlide(nextIndex) {
    activeIndex = (nextIndex + events.length) % events.length;
    events.forEach((event, index) => {
      const active = index === activeIndex;
      event.slide.classList.toggle("is-active", active);
      event.slide.setAttribute("aria-hidden", String(!active));
      event.slide.inert = !active;
    });
    updatePosition();
    syncFireworks();
  }


  // A subtle clock-second tick. Browsers may block audible autoplay;
  // attempt immediately, then resume automatically after the first page interaction.
  let soundContext = null;
  let audioReady = false;
  let lastTickSecond = null;

  function prepareClockAudio() {
    if (!window.AudioContext) return;
    try {
      soundContext ||= new AudioContext();
      if (soundContext.state === "running") audioReady = true;
      else soundContext.resume().then(() => { audioReady = soundContext?.state === "running"; }).catch(() => {});
    } catch (_) {
      audioReady = false;
    }
  }

  function playClockTick(second) {
    if (lastTickSecond === second || document.hidden || !visible || activeIndex !== 0) return;
    lastTickSecond = second;
    if (!soundContext || soundContext.state !== "running") {
      prepareClockAudio();
      return;
    }
    try {
      const now = soundContext.currentTime;
      // Short filtered mechanical spring/gear click with a soft resonant body.
      const sampleRate = soundContext.sampleRate;
      const length = Math.max(1, Math.floor(sampleRate * 0.018));
      const buffer = soundContext.createBuffer(1, length, sampleRate);
      const samples = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        const fade = Math.pow(1 - i / length, 3);
        samples[i] = (Math.random() * 2 - 1) * fade;
      }
      const noise = soundContext.createBufferSource();
      noise.buffer = buffer;
      const filter = soundContext.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(2850, now);
      filter.Q.setValueAtTime(0.85, now);
      const noiseGain = soundContext.createGain();
      noiseGain.gain.setValueAtTime(0.0001, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.13, now + 0.001);
      noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.018);
      noise.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(soundContext.destination);
      noise.start(now);
      noise.stop(now + 0.019);

      const body = soundContext.createOscillator();
      const bodyGain = soundContext.createGain();
      body.type = "sine";
      body.frequency.setValueAtTime(1750, now);
      bodyGain.gain.setValueAtTime(0.0001, now);
      bodyGain.gain.exponentialRampToValueAtTime(0.026, now + 0.001);
      bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.012);
      body.connect(bodyGain);
      bodyGain.connect(soundContext.destination);
      body.start(now);
      body.stop(now + 0.013);
    } catch (_) {
      // Keep the visual countdown working if audio is unavailable.
    }
  }

  // Try autoplay on load. If the browser suspends audio, the first ordinary
  // interaction anywhere on the page unlocks it without showing a sound button.
  prepareClockAudio();
  const unlockClockAudio = () => {
    if (!audioReady) prepareClockAudio();
    if (audioReady) {
      window.removeEventListener("pointerdown", unlockClockAudio, true);
      window.removeEventListener("keydown", unlockClockAudio, true);
      window.removeEventListener("touchstart", unlockClockAudio, true);
    }
  };
  window.addEventListener("pointerdown", unlockClockAudio, true);
  window.addEventListener("keydown", unlockClockAudio, true);
  window.addEventListener("touchstart", unlockClockAudio, true);

  function updateTimers() {
    const now = Date.now();
    events.forEach(event => {
      const remaining = Math.max(0, Math.floor((event.target - now) / 1000));
      const values = {
        days: Math.floor(remaining / 86400),
        hours: Math.floor((remaining % 86400) / 3600),
        minutes: Math.floor((remaining % 3600) / 60),
        seconds: remaining % 60
      };
      unitNames.forEach(unit => {
        const field = event.timer.querySelector("[data-countdown-" + unit + "]");
        if (field) field.textContent = String(values[unit]).padStart(2, "0");
      });
      event.copy.hidden = remaining <= 0;
      event.final.hidden = remaining > 0;
      if (event.kind === "new-year" && activeIndex === 0 && remaining > 0) {
        playClockTick(values.seconds);
      }
    });
    syncFireworks();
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

  // Horizontal touch swipe changes the full-size countdown panel. Vertical page scrolling remains enabled.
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
  window.addEventListener("resize", () => { if (running) resizeCanvas(); }, { passive: true });
  window.addEventListener("race-language-change", applyLanguage);
  if (typeof mobile.addEventListener === "function") {
    mobile.addEventListener("change", applyLanguage);
  } else if (typeof mobile.addListener === "function") {
    mobile.addListener(applyLanguage);
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopFireworks();
    else syncFireworks();
  });

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(entries => {
      visible = entries.some(entry => entry.isIntersecting && entry.intersectionRatio >= .12);
      if (visible && activeIndex === 0) prepareClockAudio();
      syncFireworks();
    }, { threshold: [.05, .12] });
    observer.observe(carousel);
  }

  applyLanguage();
  showSlide(0);
  updateTimers();
  window.setInterval(updateTimers, 1000);
  window.addEventListener("pageshow", updateTimers);
})();