(() => {
  "use strict";

  const preloader = document.querySelector("#winter-preloader");
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (preloader) {
    let dismissed = false;
    const startedAt = performance.now();
    const dismissPreloader = () => {
      if (dismissed) return;
      dismissed = true;
      const minimumDisplay = prefersReducedMotion ? 0 : 650;
      const remaining = Math.max(0, minimumDisplay - (performance.now() - startedAt));
      window.setTimeout(() => {
        preloader.classList.add("is-hidden");
        document.documentElement.classList.add("loader-timeout");
        window.setTimeout(() => preloader.remove(), 600);
      }, remaining);
    };

    if (document.readyState === "complete") {
      dismissPreloader();
    } else {
      window.addEventListener("load", dismissPreloader, { once: true });
    }
    window.setTimeout(dismissPreloader, 2600);
  }

  const heroImage = document.querySelector(".hero-art img[data-fallback]");
  if (heroImage) {
    const useFallbackImage = () => {
      const fallback = heroImage.dataset.fallback;
      if (fallback && heroImage.src !== fallback) {
        heroImage.dataset.fallback = "";
        heroImage.src = fallback;
      }
    };
    heroImage.addEventListener("error", useFallbackImage, { once: true });
    if (heroImage.complete && heroImage.naturalWidth === 0) useFallbackImage();
  }

  const menuButton = document.querySelector(".menu-toggle");
  const navigation = document.querySelector("#glavna-navigacija");

  if (menuButton && navigation) {
    const closeMenu = () => {
      menuButton.setAttribute("aria-expanded", "false");
      menuButton.setAttribute("aria-label", "Otvori meni");
      navigation.classList.remove("is-open");
    };

    menuButton.addEventListener("click", () => {
      const open = menuButton.getAttribute("aria-expanded") === "true";
      menuButton.setAttribute("aria-expanded", String(!open));
      menuButton.setAttribute("aria-label", open ? "Otvori meni" : "Zatvori meni");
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
      if (window.innerWidth > 1020) closeMenu();
    }, { passive: true });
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
})();