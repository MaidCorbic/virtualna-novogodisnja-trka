(() => {
  "use strict";

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Winter preloader: bounded intro, smooth fill and safe cleanup.
  const preloader = document.querySelector("#winter-preloader");
  if (preloader) {
    const progressFill = preloader.querySelector("#preloader-progress-fill");
    const progressBar = preloader.querySelector("#preloader-progress");
    const skipButton = preloader.querySelector("#preloader-skip");
    const startedAt = performance.now();
    const minimumDisplay = prefersReducedMotion ? 0 : 1900;
    const maximumDisplay = prefersReducedMotion ? 1100 : 4300;
    let pageReady = document.readyState === "complete";
    let dismissed = false;
    let progressTimer = null;
    let hardStopTimer = null;

    const setLoaderProgress = (ratio) => {
      const amount = Math.max(0, Math.min(1, ratio));
      if (progressFill) progressFill.style.width = (amount * 100) + "%";
      if (progressBar) progressBar.setAttribute("aria-valuenow", String(Math.round(amount * 100)));
    };

    const closePreloader = (immediate = false) => {
      if (dismissed) return;
      dismissed = true;
      if (progressTimer !== null) window.clearInterval(progressTimer);
      if (hardStopTimer !== null) window.clearTimeout(hardStopTimer);
      setLoaderProgress(1);
      preloader.classList.add("is-hidden");
      document.documentElement.classList.add("loader-timeout");
      document.documentElement.classList.remove("is-preloading");
      window.setTimeout(() => preloader.remove(), immediate || prefersReducedMotion ? 0 : 680);
    };

    const updatePreloader = () => {
      if (dismissed) return;
      const elapsed = performance.now() - startedAt;
      const progress = pageReady ? 1 : Math.min(.94, elapsed / Math.max(maximumDisplay, 1));
      const easedProgress = 1 - Math.pow(1 - progress, 3);
      setLoaderProgress(prefersReducedMotion ? 1 : easedProgress);
      if ((pageReady && elapsed >= minimumDisplay) || elapsed >= maximumDisplay) closePreloader();
    };

    progressTimer = window.setInterval(updatePreloader, 40);
    hardStopTimer = window.setTimeout(() => closePreloader(), maximumDisplay + 100);

    if (pageReady) {
      updatePreloader();
    } else {
      window.addEventListener("load", () => {
        pageReady = true;
        updatePreloader();
      }, { once: true });
    }

    if (skipButton) skipButton.addEventListener("click", () => closePreloader(true));
  }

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
      ".countdown-shell, .organizer-portrait, .organizer-copy, .section-heading, .step-card, .activity-tile, .rule-card, .award-card, .faq-item, .contact-card"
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
  let snowEnabled = !prefersReducedMotion;
  try {
    const savedSnow = localStorage.getItem("race-snow");
    const mobileDefaultApplied = localStorage.getItem("race-snow-mobile-default-v1") === "yes";

    // On phones, migrate visitors from the old default-off state to snowfall on.
    // After this first visit, the visitor's own toggle choice is respected.
    if (mobileSnowQuery.matches && !mobileDefaultApplied) {
      snowEnabled = true;
      localStorage.setItem("race-snow-mobile-default-v1", "yes");
      localStorage.setItem("race-snow", "on");
    } else if (savedSnow === "on" || savedSnow === "off") {
      snowEnabled = savedSnow === "on";
    }
  } catch {}
  if (prefersReducedMotion) snowEnabled = false;

  const renderSnow = () => {
    if (!snowLayer) return;
    snowLayer.replaceChildren();
    if (!snowEnabled || prefersReducedMotion) return;
    const count = mobileSnowQuery.matches ? (saveData ? 12 : 18) : (saveData ? 20 : 30);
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
      flake.style.animationDuration = (10 + Math.random() * 14) + "s";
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
    snowToggle.disabled = prefersReducedMotion;
  };

  if (snowToggle) {
    snowToggle.addEventListener("click", () => {
      if (prefersReducedMotion) return;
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

  const contactForm=document.querySelector("#contact-form");if(contactForm){const status=document.querySelector("#contact-form-status"),submit=contactForm.querySelector('button[type="submit"]');contactForm.addEventListener("submit",async e=>{e.preventDefault();if(!contactForm.reportValidity())return;if(contactForm.querySelector('[name="_honey"]').value)return;if(submit)submit.disabled=true;if(status){status.className="contact-form-status";status.textContent="Slanje poruke...";}try{const r=await fetch(contactForm.action,{method:"POST",body:new FormData(contactForm),headers:{Accept:"application/json"}}),j=await r.json();if(!r.ok||j.success===false||j.success==="false")throw new Error();contactForm.reset();if(status){status.className="contact-form-status is-success";status.textContent="Poruka je poslana. Hvala na javljanju!";}}catch{if(status){status.className="contact-form-status is-error";status.textContent="Poruku nije bilo moguće poslati. Pokušaj ponovo ili piši direktno na detrix233@gmail.com.";}}finally{if(submit)submit.disabled=false;}});}
})();