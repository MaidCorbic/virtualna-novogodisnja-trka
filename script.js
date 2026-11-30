(() => {
  "use strict";

  // Remove any legacy festive cursor nodes and restore the browser's native cursor.
  const restoreNativeCursor = () => {
    document.querySelectorAll(".holiday-cursor, #holiday-cursor, .snowflake-cursor, [data-holiday-cursor]")
      .forEach((node) => node.remove());
    document.documentElement.style.removeProperty("cursor");
    if (document.body) document.body.style.removeProperty("cursor");
  };
  restoreNativeCursor();
  window.addEventListener("pageshow", restoreNativeCursor);

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Preserve native browser scroll restoration when navigating back or forward.
  if ("scrollRestoration" in window.history) window.history.scrollRestoration = "auto";
  window.addEventListener("pageshow", (event) => {
    const navigationEntry = performance.getEntriesByType("navigation")[0];
    const returnedThroughHistory = event.persisted || navigationEntry?.type === "back_forward";
    if (prefersReducedMotion || !returnedThroughHistory || !document.body) return;
    document.body.classList.add("history-returning");
    window.setTimeout(() => document.body.classList.remove("history-returning"), 700);
  });

  // Panonika hero carousel: autoplay, manual navigation, pause, keyboard and swipe.
  const carousel = document.querySelector("#hero-carousel");
  if (carousel) {
    const slides = Array.from(carousel.querySelectorAll(".hero-carousel-slide"));
    const dots = Array.from(document.querySelectorAll("[data-carousel-dot]"));
    const previousButton = carousel.parentElement.querySelector("[data-carousel-prev]");
    const nextButton = carousel.parentElement.querySelector("[data-carousel-next]");
    const toggleButton = carousel.parentElement.querySelector("[data-carousel-toggle]");
    const controls = carousel.parentElement.querySelector(".hero-carousel-controls");
    const title = document.querySelector("#hero-slide-title");
    const credit = document.querySelector("#hero-photo-credit");
    let activeIndex = 0;
    let userPaused = prefersReducedMotion;
    let interactionPaused = false;
    let autoplayTimer = null;
    let touchStartX = null;

    const updatePauseButton = () => {
      if (!toggleButton) return;
      const paused = userPaused;
      toggleButton.setAttribute("aria-pressed", String(paused));
      const lang = document.documentElement.lang || "bs";
      const labels = lang === "en" ? ["Resume automatic slideshow", "Pause automatic slideshow"] : lang === "de" ? ["Automatischen Wechsel fortsetzen", "Automatischen Wechsel pausieren"] : ["Nastavi automatsku promjenu", "Pauziraj automatsku promjenu"];
      toggleButton.setAttribute("aria-label", paused ? labels[0] : labels[1]);
      const symbol = toggleButton.querySelector("span");
      if (symbol) symbol.textContent = paused ? "▶" : "Ⅱ";
    };

    const stopAutoplay = () => {
      if (autoplayTimer) window.clearTimeout(autoplayTimer);
      autoplayTimer = null;
    };

    const scheduleAutoplay = () => {
      stopAutoplay();
      if (userPaused || interactionPaused || document.hidden || slides.length < 2) return;
      autoplayTimer = window.setTimeout(() => {
        showSlide(activeIndex + 1);
        scheduleAutoplay();
      }, 7200);
    };

    const showSlide = (requestedIndex) => {
      if (!slides.length) return;
      activeIndex = (requestedIndex + slides.length) % slides.length;

      slides.forEach((slide, index) => {
        const active = index === activeIndex;
        slide.classList.toggle("is-active", active);
        slide.setAttribute("aria-hidden", String(!active));
      });

      dots.forEach((dot, index) => {
        const active = index === activeIndex;
        dot.classList.toggle("is-active", active);
        dot.setAttribute("aria-current", String(active));
      });

      const activeSlide = slides[activeIndex];
      const language = document.documentElement.lang || "bs";
      const titleKey = language === "en" ? "titleEn" : language === "de" ? "titleDe" : "title";
      const creditKey = language === "en" ? "creditEn" : language === "de" ? "creditDe" : "credit";
      if (title) title.textContent = activeSlide.dataset[titleKey] || activeSlide.dataset.title || "Zimska Tuzla";
      const activeImage = activeSlide.querySelector("img");
      if (activeImage) {
        const altKey = language === "en" ? "altEn" : language === "de" ? "altDe" : "alt";
        activeImage.alt = activeImage.dataset[altKey] || activeImage.alt;
      }
      if (credit) {
        let creditText = activeSlide.dataset[creditKey] || activeSlide.dataset.credit || "";
        if (language === "en") creditText = creditText.replaceAll("Fotografija:", "Photo:");
        if (language === "de") creditText = creditText.replaceAll("Fotografija:", "Foto:");
        credit.innerHTML = creditText;
      }
    };

    const goTo = (index) => {
      showSlide(index);
      scheduleAutoplay();
    };

    if (previousButton) previousButton.addEventListener("click", () => goTo(activeIndex - 1));
    if (nextButton) nextButton.addEventListener("click", () => goTo(activeIndex + 1));
    dots.forEach((dot) => {
      dot.addEventListener("click", () => {
        const nextIndex = Number(dot.dataset.carouselDot);
        if (Number.isInteger(nextIndex)) goTo(nextIndex);
      });
    });

    if (toggleButton) {
      toggleButton.addEventListener("click", () => {
        userPaused = !userPaused;
        updatePauseButton();
        scheduleAutoplay();
      });
    }

    carousel.addEventListener("mouseenter", () => {
      interactionPaused = true;
      stopAutoplay();
    });
    carousel.addEventListener("mouseleave", () => {
      interactionPaused = false;
      scheduleAutoplay();
    });
    const pauseForInteraction = () => {
      interactionPaused = true;
      stopAutoplay();
    };
    const resumeAfterInteraction = () => {
      interactionPaused = false;
      scheduleAutoplay();
    };

    carousel.addEventListener("focusin", pauseForInteraction);
    carousel.addEventListener("focusout", (event) => {
      if (!carousel.contains(event.relatedTarget)) resumeAfterInteraction();
    });
    if (controls) {
      controls.addEventListener("mouseenter", pauseForInteraction);
      controls.addEventListener("mouseleave", resumeAfterInteraction);
      controls.addEventListener("focusin", pauseForInteraction);
      controls.addEventListener("focusout", (event) => {
        if (!controls.contains(event.relatedTarget)) resumeAfterInteraction();
      });
    }
    carousel.addEventListener("touchstart", (event) => {
      touchStartX = event.changedTouches[0].clientX;
    }, { passive: true });
    carousel.addEventListener("touchend", (event) => {
      if (touchStartX === null) return;
      const delta = event.changedTouches[0].clientX - touchStartX;
      touchStartX = null;
      if (Math.abs(delta) > 45) goTo(activeIndex + (delta < 0 ? 1 : -1));
    }, { passive: true });

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stopAutoplay();
      else scheduleAutoplay();
    });

    window.addEventListener("race-language-change", () => showSlide(activeIndex));
    updatePauseButton();
    showSlide(0);
    scheduleAutoplay();
  }

  // Registration countdown: live to the published Tuzla-local opening time.
  const countdown = document.querySelector("#registration-countdown");
  if (countdown) {
    const target = new Date(countdown.dataset.target).getTime();
    const days = countdown.querySelector("[data-countdown-days]");
    const hours = countdown.querySelector("[data-countdown-hours]");
    const minutes = countdown.querySelector("[data-countdown-minutes]");
    const seconds = countdown.querySelector("[data-countdown-seconds]");
    const secondUnit = seconds ? seconds.closest(".countdown-unit") : null;
    let previousSecond = null;
    const label = countdown.parentElement.querySelector(".countdown-label");
    let countdownTimer = null;
    let countdownEnded = false;
    const openLabels = {
      bs: "PLANIRANI POČETAK: 1. DECEMBAR 2026.",
      en: "PLANNED START: 1 DECEMBER 2026",
      de: "GEPLANTER START: 1. DEZEMBER 2026"
    };
    const refreshOpenLabel = () => {
      if (countdownEnded && label) {
        label.textContent = openLabels[document.documentElement.lang] || openLabels.bs;
      }
    };
    const updateCountdown = () => {
      if (!Number.isFinite(target)) return;
      const remaining = Math.max(0, target - Date.now());
      const totalSeconds = Math.floor(remaining / 1000);
      const d = Math.floor(totalSeconds / 86400);
      const h = Math.floor((totalSeconds % 86400) / 3600);
      const m = Math.floor((totalSeconds % 3600) / 60);
      const s = totalSeconds % 60;
      if (days) days.textContent = String(d).padStart(2, "0");
      if (hours) hours.textContent = String(h).padStart(2, "0");
      if (minutes) minutes.textContent = String(m).padStart(2, "0");
      const secondText = String(s).padStart(2, "0");
      if (seconds && seconds.textContent !== secondText) {
        seconds.textContent = secondText;
        if (previousSecond !== null && secondUnit) {
          secondUnit.classList.remove("is-ticking");
          void secondUnit.offsetWidth;
          secondUnit.classList.add("is-ticking");
        }
        previousSecond = secondText;
      }
      if (remaining <= 0) {
        countdownEnded = true;
        if (countdown.parentElement) countdown.parentElement.classList.add("is-open");
        refreshOpenLabel();
        window.clearInterval(countdownTimer);
      }
    };
    updateCountdown();
    if (!countdownEnded) countdownTimer = window.setInterval(updateCountdown, 1000);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) updateCountdown(); });
    window.addEventListener("pageshow", updateCountdown);
    window.addEventListener("race-language-change", refreshOpenLabel);
    window.addEventListener("beforeunload", () => {
      window.clearInterval(countdownTimer);
      window.removeEventListener("race-language-change", refreshOpenLabel);
    }, { once: true });
  }

  // Countdown to the final deadline of the extended activity period (15 January 2027).
  const extendedCountdown = document.querySelector("#extended-period-countdown");
  if (extendedCountdown) {
    const target = new Date(extendedCountdown.dataset.target).getTime();
    const days = extendedCountdown.querySelector("[data-extended-days]");
    const hours = extendedCountdown.querySelector("[data-extended-hours]");
    const minutes = extendedCountdown.querySelector("[data-extended-minutes]");
    const seconds = extendedCountdown.querySelector("[data-extended-seconds]");
    const label = extendedCountdown.parentElement.querySelector(".countdown-label");
    const shell = extendedCountdown.closest(".countdown-shell");
    const endedLabels = {
      bs: "PRODUŽENI PERIOD JE ZAVRŠEN",
      en: "THE EXTENDED PERIOD HAS ENDED",
      de: "DER VERLÄNGERTE ZEITRAUM IST BEENDET"
    };
    let timer = null;
    const refreshLabel = () => {
      if (Date.now() >= target && label) {
        label.textContent = endedLabels[document.documentElement.lang] || endedLabels.bs;
      }
    };
    const update = () => {
      if (!Number.isFinite(target)) return;
      const remaining = Math.max(0, target - Date.now());
      const total = Math.floor(remaining / 1000);
      if (days) days.textContent = String(Math.floor(total / 86400)).padStart(2, "0");
      if (hours) hours.textContent = String(Math.floor((total % 86400) / 3600)).padStart(2, "0");
      if (minutes) minutes.textContent = String(Math.floor((total % 3600) / 60)).padStart(2, "0");
      if (seconds) seconds.textContent = String(total % 60).padStart(2, "0");
      if (remaining <= 0) {
        if (shell) shell.classList.add("is-open");
        refreshLabel();
        window.clearInterval(timer);
      }
    };
    update();
    if (Date.now() < target) timer = window.setInterval(update, 1000);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) update(); });
    window.addEventListener("pageshow", update);
    window.addEventListener("race-language-change", refreshLabel);
    window.addEventListener("beforeunload", () => {
      window.clearInterval(timer);
      window.removeEventListener("race-language-change", refreshLabel);
    }, { once: true });
  }

  // Radio Kameleon: native HLS where available, hls.js elsewhere, MP3 fallback.
  const radioToggle = document.querySelector("#nav-radio-toggle");
  const radioPanel = document.querySelector("#nav-radio-panel");
  const radioPlayer = document.querySelector("#kameleon-radio-player");
  const radioStatus = document.querySelector("#kameleon-radio-status");
  const radioHlsUrl = "https://webtvstream.bhtelecom.ba/radio_kameleon.m3u8";
  const radioMp3Url = "https://radiokameleon.radioca.st/";
  let radioHls = null;
  let radioFallbackUsed = false;

  const setRadioStatus = (message) => {
    if (radioStatus) radioStatus.textContent = message;
  };
  const playRadioFallback = () => {
    radioFallbackUsed = true;
    if (radioHls) {
      radioHls.destroy();
      radioHls = null;
    }
    radioPlayer.pause();
    radioPlayer.removeAttribute("src");
    radioPlayer.load();
    radioPlayer.src = radioMp3Url;
    setRadioStatus("Povezivanje s rezervnim audio streamom…");
    const attempt = radioPlayer.play();
    if (attempt && typeof attempt.catch === "function") {
      attempt.then(() => setRadioStatus("Radio Kameleon svira uživo."))
        .catch(() => setRadioStatus("Stream nije dostupan ili je reprodukcija blokirana. Pritisni Play na playeru."));
    }
  };
  const startRadio = () => {
    if (!radioPlayer) return;
    radioFallbackUsed = false;
    setRadioStatus("Povezivanje s Radiom Kameleon…");

    if (window.Hls && window.Hls.isSupported()) {
      radioHls = new window.Hls({ enableWorker: true, lowLatencyMode: true });
      radioHls.on(window.Hls.Events.ERROR, (_event, data) => {
        if (data && data.fatal && !radioFallbackUsed) playRadioFallback();
      });
      radioHls.on(window.Hls.Events.MANIFEST_PARSED, () => {
        const attempt = radioPlayer.play();
        if (attempt && typeof attempt.then === "function") {
          attempt.then(() => setRadioStatus("Radio Kameleon svira uživo."))
            .catch(() => setRadioStatus("Pritisni Play na playeru za početak slušanja."));
        }
      });
      radioHls.loadSource(radioHlsUrl);
      radioHls.attachMedia(radioPlayer);
      // Start the media element inside the original user click; retry once the HLS manifest is ready.
      const immediateAttempt = radioPlayer.play();
      if (immediateAttempt && typeof immediateAttempt.catch === "function") {
        immediateAttempt.catch(() => {});
      }
      return;
    }

    if (radioPlayer.canPlayType("application/vnd.apple.mpegurl")) {
      radioPlayer.src = radioHlsUrl;
    } else {
      radioPlayer.src = radioMp3Url;
    }
    const attempt = radioPlayer.play();
    if (attempt && typeof attempt.then === "function") {
      attempt.then(() => setRadioStatus("Radio Kameleon svira uživo."))
        .catch(() => setRadioStatus("Pritisni Play na playeru za početak slušanja."));
    }
  };

  if (radioToggle && radioPanel && radioPlayer) {
    radioToggle.addEventListener("click", () => {
      const open = radioToggle.getAttribute("aria-expanded") === "true";
      radioToggle.setAttribute("aria-expanded", String(!open));
      radioPanel.hidden = open;
      if (open) {
        radioPlayer.pause();
        if (radioHls) {
          radioHls.destroy();
          radioHls = null;
        }
        setRadioStatus("Reprodukcija zaustavljena.");
      } else {
        startRadio();
      }
    });
    radioPlayer.addEventListener("playing", () => setRadioStatus("Radio Kameleon svira uživo."));
    radioPlayer.addEventListener("error", () => {
      if (!radioFallbackUsed && radioPlayer.currentSrc === radioHlsUrl) playRadioFallback();
      else setRadioStatus("Stream trenutno nije dostupan. Pokušaj ponovo za nekoliko trenutaka.");
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && radioToggle.getAttribute("aria-expanded") === "true") {
        radioToggle.setAttribute("aria-expanded", "false");
        radioPanel.hidden = true;
        radioPlayer.pause();
        if (radioHls) {
          radioHls.destroy();
          radioHls = null;
        }
        setRadioStatus("Reprodukcija zaustavljena.");
        radioToggle.focus();
      }
    });
  }

  // Admin entry is restricted to authorized event administrators.
  const adminLink = document.querySelector(".nav-admin");
  if (adminLink) {
    adminLink.addEventListener("click", (event) => {
      const message = "Ovaj dio stranice namijenjen je isključivo administratorima. Neovlašten pristup nije dozvoljen.\n\nŽeliš li nastaviti na administratorsku prijavu?";
      if (!window.confirm(message)) event.preventDefault();
    });
  }

  const menuButton = document.querySelector(".menu-toggle");
  const navigation = document.querySelector("#glavna-navigacija");

  if (menuButton && navigation) {
    const isMobileNavigation = () => window.matchMedia("(max-width: 1180px)").matches;
    const setMenuLabel = (open) => {
      const lang = document.documentElement.lang || "bs";
      const labels = {
        bs: open ? "Zatvori meni" : "Otvori meni",
        en: open ? "Close menu" : "Open menu",
        de: open ? "Menü schließen" : "Menü öffnen"
      };
      menuButton.setAttribute("aria-label", labels[lang] || labels.bs);
    };
    const closeMenu = ({ returnFocus = false } = {}) => {
      menuButton.setAttribute("aria-expanded", "false");
      navigation.classList.remove("is-open");
      setMenuLabel(false);
      if (returnFocus) menuButton.focus();
    };

    menuButton.addEventListener("click", () => {
      const open = menuButton.getAttribute("aria-expanded") === "true";
      const nextOpen = !open && isMobileNavigation();
      menuButton.setAttribute("aria-expanded", String(nextOpen));
      navigation.classList.toggle("is-open", nextOpen);
      setMenuLabel(nextOpen);
      if (nextOpen) {
        const firstLink = navigation.querySelector("a");
        if (firstLink) firstLink.focus({ preventScroll: true });
      }
    });

    navigation.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => closeMenu());
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && menuButton.getAttribute("aria-expanded") === "true") {
        closeMenu({ returnFocus: true });
      }
    });
    document.addEventListener("click", (event) => {
      if (!navigation.contains(event.target) && !menuButton.contains(event.target)) {
        closeMenu();
      }
    });
    window.addEventListener("resize", () => {
      if (!isMobileNavigation()) closeMenu();
    }, { passive: true });
    window.addEventListener("race-language-change", () => {
      setMenuLabel(menuButton.getAttribute("aria-expanded") === "true");
    });
  }

  // Ice-styled back-to-top control: hidden near the top, shown after meaningful scrolling.
  const backToTop = document.querySelector("#back-to-top");
  if (backToTop) {
    const updateBackToTop = () => {
      backToTop.classList.toggle("is-visible", window.scrollY > 300);
    };
    const updateBackToTopLabel = () => {
      const lang = document.documentElement.lang || "bs";
      const labels = {
        bs: "Vrati se na vrh stranice",
        en: "Back to top",
        de: "Zurück nach oben"
      };
      backToTop.setAttribute("aria-label", labels[lang] || labels.bs);
      backToTop.setAttribute("title", labels[lang] || labels.bs);
    };
    window.addEventListener("scroll", updateBackToTop, { passive: true });
    window.addEventListener("race-language-change", updateBackToTopLabel);
    backToTop.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "auto" : "smooth" });
    });
    updateBackToTop();
    updateBackToTopLabel();
  }

  // Activate each winter transition only when it enters the viewport.
  // Each transition plays once; no scroll polling or continuous background animation.
  const winterTransitionTargets = document.querySelectorAll(".winter-transition");
  if (winterTransitionTargets.length && !prefersReducedMotion && "IntersectionObserver" in window) {
    const winterTransitionObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.remove("wt-pending");
        entry.target.classList.add("is-active");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.16, rootMargin: "0px 0px -8% 0px" });

    winterTransitionTargets.forEach((element) => {
      element.classList.add("wt-pending");
      winterTransitionObserver.observe(element);
    });
  }

  // Reveal selected content once as it enters view; no continuous scroll calculations.
  if (!prefersReducedMotion && "IntersectionObserver" in window) {
    const revealTargets = document.querySelectorAll(
      ".new-year-countdown__panel, .countdown-shell, .organizer-portrait, .organizer-copy, .section-heading, .step-card, .participant-action, .activity-tile, .rule-card, .award-card, .faq-item, .contact-card"
    );
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-revealed");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -36px 0px" });
    revealTargets.forEach((element) => {
      element.classList.add("reveal-ready");
      revealObserver.observe(element);
    });
  }

  // User-controlled hero snowfall. Respect reduced-motion preferences and
  // remember the visitor's choice locally without sending it to the server.
  const snowLayer = document.querySelector(".snow-layer");
  const snowToggle = document.querySelector("#snow-toggle");
  const snowToggleLabel = document.querySelector("#snow-toggle-label");
  const mobileSnowQuery = window.matchMedia("(max-width: 600px)");
  const saveData = Boolean(navigator.connection && navigator.connection.saveData);
  const snowLabels = {
    bs: { on: "Snijeg: uključen", off: "Snijeg: isključen", enable: "Uključi snijeg", disable: "Isključi snijeg" },
    en: { on: "Snow: on", off: "Snow: off", enable: "Turn snow on", disable: "Turn snow off" },
    de: { on: "Schnee: an", off: "Schnee: aus", enable: "Schnee einschalten", disable: "Schnee ausschalten" }
  };
  let snowEnabled = true;
  try {
    const savedSnow = localStorage.getItem("race-snow");
    const mobileDefaultApplied = localStorage.getItem("race-snow-mobile-default-v2") === "yes";

    // On phones, migrate visitors from the old default-off state to snowfall on.
    // After this first visit, the visitor's own toggle choice is respected.
    if (mobileSnowQuery.matches && !mobileDefaultApplied) {
      snowEnabled = true;
      localStorage.setItem("race-snow-mobile-default-v2", "yes");
      localStorage.setItem("race-snow", "on");
    } else if (savedSnow === "on" || savedSnow === "off") {
      snowEnabled = savedSnow === "on";
    }
  } catch {}
  const renderSnow = () => {
    if (!snowLayer) return;
    snowLayer.replaceChildren();
    snowLayer.classList.toggle("is-enabled", snowEnabled);
    if (!snowEnabled) return;
    const count = mobileSnowQuery.matches ? (saveData ? 22 : 30) : (saveData ? 26 : 42);
    const fragment = document.createDocumentFragment();
    for (let i = 0; i < count; i += 1) {
      const flake = document.createElement("span");
      const size = 2 + Math.random() * 3;
      flake.className = "snowflake";
      flake.style.left = Math.random() * 100 + "%";
      flake.style.width = size + "px";
      flake.style.height = size + "px";
      flake.style.opacity = String(.25 + Math.random() * .65);
      flake.style.setProperty("--drift", (Math.random() * 90 - 45) + "px");
      flake.style.setProperty("--snow-duration", (10 + Math.random() * 14) + "s");
      flake.style.animationDelay = (-Math.random() * 22) + "s";
      fragment.appendChild(flake);
    }
    snowLayer.appendChild(fragment);
  };

  const updateSnowControl = () => {
    if (!snowToggle) return;
    const lang = document.documentElement.lang || "bs";
    const labels = snowLabels[lang] || snowLabels.bs;
    if (snowToggleLabel) snowToggleLabel.textContent = snowEnabled ? labels.on : labels.off;
    snowToggle.setAttribute("aria-pressed", String(snowEnabled));
    snowToggle.setAttribute("aria-label", snowEnabled ? labels.disable : labels.enable);
    snowToggle.title = snowEnabled ? labels.disable : labels.enable;
    snowToggle.disabled = false;
  };

  if (snowToggle) {
    snowToggle.addEventListener("click", () => {
      snowEnabled = !snowEnabled;
      try { localStorage.setItem("race-snow", snowEnabled ? "on" : "off"); } catch {}
      renderSnow();
      updateSnowControl();
    });
  }
  window.addEventListener("race-language-change", updateSnowControl);
  if (mobileSnowQuery.addEventListener) mobileSnowQuery.addEventListener("change", renderSnow);
  else mobileSnowQuery.addListener(renderSnow);
  renderSnow();
  updateSnowControl();



  // Count the hero challenge distance up to its published minimum.
  const challengeCount = document.querySelector(".challenge-count[data-count-target]");
  if (challengeCount) {
    const target = Number(challengeCount.dataset.countTarget);
    const setCount = (value) => { challengeCount.textContent = String(value); };
    if (prefersReducedMotion || !("IntersectionObserver" in window)) {
      setCount(target);
    } else {
      let counted = false;
      const observer = new IntersectionObserver((entries) => {
        if (counted || !entries.some((entry) => entry.isIntersecting)) return;
        counted = true;
        observer.disconnect();
        const duration = 1250;
        const startedAt = performance.now();
        const tick = (now) => {
          const progress = Math.min(1, (now - startedAt) / duration);
          const eased = 1 - Math.pow(1 - progress, 3);
          setCount(Math.min(target, Math.floor(eased * target + 0.001)));
          if (progress < 1) window.requestAnimationFrame(tick);
          else setCount(target);
        };
        window.requestAnimationFrame(tick);
      }, { threshold: 0.55 });
      observer.observe(challengeCount.closest(".hero-event-card") || challengeCount);
    }
  }

  const contactForms = [
    { form: document.querySelector("#contact-form"), statusId: "#contact-form-status", category: "general" },
    { form: document.querySelector("#issue-report-form"), statusId: "#issue-report-status", category: "problem" }
  ];
  for (const entry of contactForms) {
    const contactForm = entry.form;
    if (!contactForm) continue;
    const status = document.querySelector(entry.statusId);
    const submit = contactForm.querySelector('button[type="submit"]');
    contactForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (!contactForm.reportValidity()) return;
      const honey = contactForm.querySelector('[name="_honey"]');
      if (honey && honey.value) return;
      if (submit) submit.disabled = true;
      if (status) {
        status.className = "contact-form-status";
        status.textContent = entry.category === "problem" ? "Evidentiramo prijavu problema..." : "Slanje poruke...";
      }
      const form = new FormData(contactForm);
      const problemType = String(form.get("problem_type") || "").trim();
      const subjectText = String(form.get("subject") || "").trim();
      const messageText = String(form.get("message") || "").trim();
      const payload = {
        name: String(form.get("name") || "").trim(),
        email: String(form.get("email") || "").trim(),
        subject: entry.category === "problem" && problemType ? "[" + problemType + "] " + subjectText : subjectText,
        message: messageText,
        category: entry.category,
        privacy_consent: form.get("privacy_consent") === "Da",
        website: String(form.get("_honey") || "")
      };
      try {
        const response = await fetch(contactForm.action, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "apikey": "sb_publishable_5n8by1Vhfq3kPkHxKbTDng_A4uxHQ6O"
          },
          body: JSON.stringify(payload)
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok || result.ok !== true) {
          throw new Error(result.error || (entry.category === "problem" ? "Prijavu problema trenutno nije moguće poslati." : "Poruku trenutno nije moguće poslati."));
        }
        contactForm.reset();
        if (status) {
          status.className = "contact-form-status is-success";
          status.textContent = entry.category === "problem"
            ? "Prijava problema je zaprimljena i evidentirana. Organizator će ti odgovoriti na navedeni e-mail."
            : "Poruka je uspješno zaprimljena. Organizator će ti odgovoriti na navedeni e-mail.";
        }
      } catch (error) {
        if (status) {
          status.className = "contact-form-status is-error";
          status.textContent = error.message || "Slanje nije uspjelo. Pokušaj ponovo ili piši na detrix233@gmail.com.";
        }
      } finally {
        if (submit) submit.disabled = false;
      }
    });
  }
})();
