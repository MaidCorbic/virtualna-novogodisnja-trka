(() => {
  "use strict";

  const menuButton = document.querySelector(".menu-toggle");
  const navigation = document.querySelector("#glavna-navigacija");

  if (menuButton && navigation) {
    const closeMenu = () => {
      menuButton.setAttribute("aria-expanded", "false");
      menuButton.setAttribute("aria-label", "Otvori meni");
      navigation.classList.remove("is-open");
    };

    menuButton.addEventListener("click", () => {
      const isOpen = menuButton.getAttribute("aria-expanded") === "true";
      menuButton.setAttribute("aria-expanded", String(!isOpen));
      menuButton.setAttribute("aria-label", isOpen ? "Otvori meni" : "Zatvori meni");
      navigation.classList.toggle("is-open", !isOpen);
    });

    navigation.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", closeMenu);
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeMenu();
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 680) closeMenu();
    }, { passive: true });
  }

  const year = document.querySelector("#footer-year");
  if (year) year.textContent = "2026";

  const snowLayer = document.querySelector(".snow-layer");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const smallScreen = window.matchMedia("(max-width: 600px)").matches;
  const saveData = navigator.connection && navigator.connection.saveData;

  if (snowLayer && !reduceMotion && !saveData) {
    const count = smallScreen ? 18 : 34;
    const fragment = document.createDocumentFragment();

    for (let i = 0; i < count; i += 1) {
      const flake = document.createElement("span");
      const size = 2 + Math.random() * 3;
      flake.className = "snowflake";
      flake.style.left = Math.random() * 100 + "%";
      flake.style.width = size + "px";
      flake.style.height = size + "px";
      flake.style.opacity = String(0.25 + Math.random() * 0.65);
      flake.style.setProperty("--drift", (Math.random() * 100 - 50) + "px");
      flake.style.animationDuration = (9 + Math.random() * 13) + "s";
      flake.style.animationDelay = (-Math.random() * 20) + "s";
      fragment.appendChild(flake);
    }

    snowLayer.appendChild(fragment);
  }
})();