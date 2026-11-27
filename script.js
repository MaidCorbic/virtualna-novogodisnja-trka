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
      const open = menuButton.getAttribute("aria-expanded") === "true";
      menuButton.setAttribute("aria-expanded", String(!open));
      menuButton.setAttribute("aria-label", open ? "Otvori meni" : "Zatvori meni");
      navigation.classList.toggle("is-open", !open);
    });

    navigation.querySelectorAll("a").forEach((link) => link.addEventListener("click", closeMenu));
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeMenu();
    });
    window.addEventListener("resize", () => {
      if (window.innerWidth > 700) closeMenu();
    }, { passive: true });
  }

  const snowLayer = document.querySelector(".snow-layer");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const smallScreen = window.matchMedia("(max-width: 600px)").matches;
  const saveData = navigator.connection && navigator.connection.saveData;

  if (snowLayer && !reduceMotion && !saveData) {
    const count = smallScreen ? 16 :  thirtyFour();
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

  function thirtyFour() { return 34; }
})();