(() => {
  "use strict";

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Winter preloader: deliberate short intro, progress feedback and a skip control.
  const preloader = document.querySelector("#winter-preloader");
  if (preloader) {
    const progressBar = preloader.querySelector("#preloader-progress");
    const progressLabel = preloader.querySelector("#preloader-percent");
    const statusLabel = preloader.querySelector("#preloader-status");
    const skipButton = preloader.querySelector("#preloader-skip");
    const startedAt = performance.now();
    const minimumDisplay = prefersReducedMotion ? 0 : 1650;
    const maximumDisplay = prefersReducedMotion ? 700 : 5600;
    let pageReady = document.readyState === "complete";
    let dismissed = false;
    let progressTimer = null;

    const statusSteps = [
      [0, "Pripremamo zimsku atmosferu"],
      [850, "Slažemo detalje novogodišnje trke"],
      [1750, "Još samo trenutak..."],
      [3200, "Još malo i spremni smo..."]
    ];

    const setProgress = (value) => {
      const safeValue = Math.max(0, Math.min(100, Math.round(value)));
      preloader.style.setProperty("--load-progress", String(safeValue / 100));
      if (progressLabel) progressLabel.textContent = safeValue + "%";
      if (progressBar) progressBar.setAttribute("aria-valuenow", String(safeValue));
    };

    const closePreloader = (immediate = false) => {
      if (dismissed) return;
      dismissed = true;
      if (progressTimer) window.clearInterval(progressTimer);
      setProgress(100);
      preloader.classList.add("is-hidden");
      document.documentElement.classList.add("loader-timeout");
      document.documentElement.classList.remove("is-preloading");
      const removeDelay = immediate || prefersReducedMotion ? 0 : 720;
      window.setTimeout(() => preloader.remove(), removeDelay);
    };

    const updatePreloader = () => {
      if (dismissed) return;
      const elapsed = performance.now() - startedAt;
      const timeRatio = Math.min(0.94, elapsed / minimumDisplay * 0.94);
      const readyBonus = pageReady ? Math.min(6, Math.max(0, (elapsed - minimumDisplay) / 45)) : 0;
      setProgress(timeRatio * 100 + readyBonus);

      const status = [...statusSteps].reverse().find(([time]) => elapsed >= time);
      if (status && statusLabel) statusLabel.textContent = status[1];

      if ((pageReady && elapsed >= minimumDisplay) || elapsed >= maximumDisplay) {
        closePreloader();
      }
    };

    if (pageReady) {
      updatePreloader();
    } else {
      window.addEventListener("load", () => {
        pageReady = true;
        updatePreloader();
      }, { once: true });
    }

    progressTimer = window.setInterval(updatePreloader, 50);
    window.setTimeout(() => closePreloader(), maximumDisplay + 150);

    if (skipButton) {
      skipButton.addEventListener("click", () => closePreloader(true));
    }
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
      bs: "PRIJAVE SU OTVORENE",
      en: "REGISTRATION IS OPEN",
      de: "DIE ANMELDUNG IST GEÖFFNET"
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
    window.addEventListener("race-language-change", refreshOpenLabel);
    window.addEventListener("beforeunload", () => {
      window.clearInterval(countdownTimer);
      window.removeEventListener("race-language-change", refreshOpenLabel);
    }, { once: true });
  }

  const menuButton = document.querySelector(".menu-toggle");
  const navigation = document.querySelector("#glavna-navigacija");

  if (menuButton && navigation) {
    const closeMenu = () => {
      menuButton.setAttribute("aria-expanded", "false");
      const lang = document.documentElement.lang || "bs";
      menuButton.setAttribute("aria-label", lang === "en" ? "Open menu" : lang === "de" ? "Menü öffnen" : "Otvori meni");
      navigation.classList.remove("is-open");
    };

    menuButton.addEventListener("click", () => {
      const open = menuButton.getAttribute("aria-expanded") === "true";
      menuButton.setAttribute("aria-expanded", String(!open));
      const lang = document.documentElement.lang || "bs";
      menuButton.setAttribute("aria-label", open ? (lang === "en" ? "Open menu" : lang === "de" ? "Menü öffnen" : "Otvori meni") : (lang === "en" ? "Close menu" : lang === "de" ? "Menü schließen" : "Zatvori meni"));
      navigation.classList.toggle("is-open", !open);
    });

    navigation.querySelectorAll("a").forEach((link) => link.addEventListener("click", closeMenu));
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeMenu();
    });
    document.addEventListener("click", (event) => {
      if (!navigation.contains(event.target) && !menuButton.contains(event.target)) {
        closeMenu();
      }
    });
    window.addEventListener("resize", () => {
      if (window.innerWidth > 1180) closeMenu();
    }, { passive: true });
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

  const snowLayer = document.querySelector(".snow-layer");
  const reduceMotion = prefersReducedMotion;
  const smallScreen = window.matchMedia("(max-width: 600px)").matches;
  const saveData = navigator.connection && navigator.connection.saveData;

  if (snowLayer && !reduceMotion && !saveData) {
    const count = smallScreen ? 14 : 28;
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
  }

  const communityStats=document.querySelector(".community-stats");if(communityStats){const loadStats=async()=>{try{const r=await fetch("./stats.json",{cache:"no-store"});if(!r.ok)throw new Error();const s=await r.json(),p=Number(s.participants),k=Number(s.kilometres);if(!Number.isFinite(p)||p<0||!Number.isFinite(k)||k<0)throw new Error();const locale=document.documentElement.lang||"bs",pn=communityStats.querySelector('[data-stat="participants"]'),kn=communityStats.querySelector('[data-stat="kilometres"]');if(pn)pn.textContent=new Intl.NumberFormat(locale).format(p);if(kn)kn.textContent=new Intl.NumberFormat(locale,{maximumFractionDigits:1}).format(k);const u=document.querySelector("[data-stats-updated]");if(u&&s.updated){const dt=new Date(s.updated);if(!Number.isNaN(dt.getTime()))u.textContent="Posljednje ažuriranje: "+new Intl.DateTimeFormat(locale,{dateStyle:"medium"}).format(dt);}}catch{const u=document.querySelector("[data-stats-updated]");if(u)u.textContent="Statistika trenutno nije dostupna. Pokušaj ponovo kasnije.";}};loadStats();window.addEventListener("race-language-change",loadStats);}
  const contactForm=document.querySelector("#contact-form");if(contactForm){const status=document.querySelector("#contact-form-status"),submit=contactForm.querySelector('button[type="submit"]');contactForm.addEventListener("submit",async e=>{e.preventDefault();if(!contactForm.reportValidity())return;if(contactForm.querySelector('[name="_honey"]').value)return;if(submit)submit.disabled=true;if(status){status.className="contact-form-status";status.textContent="Slanje poruke...";}try{const r=await fetch(contactForm.action,{method:"POST",body:new FormData(contactForm),headers:{Accept:"application/json"}}),j=await r.json();if(!r.ok||j.success===false||j.success==="false")throw new Error();contactForm.reset();if(status){status.className="contact-form-status is-success";status.textContent="Poruka je poslana. Hvala na javljanju!";}}catch{if(status){status.className="contact-form-status is-error";status.textContent="Poruku nije bilo moguće poslati. Pokušaj ponovo ili piši direktno na detrix233@gmail.com.";}}finally{if(submit)submit.disabled=false;}});}
})();