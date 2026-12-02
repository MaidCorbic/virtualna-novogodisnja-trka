(() => {
  "use strict";
  const navigation = document.getElementById("glavna-navigacija");
  const menuButton = document.querySelector(".menu-toggle");

  // Single source of truth for the responsive navigation.
  const menuButton = document.querySelector(".menu-toggle");
  const navigation = document.getElementById("glavna-navigacija");
  if (menuButton && navigation) {
    const mobileQuery = window.matchMedia("(max-width: 1279px)");
    const labels = {
      bs: {open:"Otvori meni",close:"Zatvori meni"},
      en: {open:"Open menu",close:"Close menu"},
      de: {open:"Menü öffnen",close:"Menü schließen"}
    };
    const setMenuState = (open, returnFocus = false) => {
      const shouldOpen = Boolean(open && mobileQuery.matches);
      navigation.classList.toggle("is-open", shouldOpen);
      menuButton.setAttribute("aria-expanded", String(shouldOpen));
      const lang = document.documentElement.lang || "bs";
      menuButton.setAttribute("aria-label", (labels[lang] || labels.bs)[shouldOpen ? "close" : "open"]);
      if (returnFocus) menuButton.focus({ preventScroll: true });
    };

    // Never restore an expanded mobile menu on a fresh page entry or BFCache return.
    setMenuState(false);
    menuButton.addEventListener("click", () => {
      setMenuState(menuButton.getAttribute("aria-expanded") !== "true");
    });

    navigation.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => setMenuState(false));
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && menuButton.getAttribute("aria-expanded") === "true") {
        setMenuState(false, true);
      }
    });
    document.addEventListener("click", (event) => {
      if (menuButton.getAttribute("aria-expanded") === "true" &&
          !navigation.contains(event.target) && !menuButton.contains(event.target)) {
        setMenuState(false);
      }
    });
    const handleBreakpoint = () => setMenuState(false);
    if (mobileQuery.addEventListener) mobileQuery.addEventListener("change", handleBreakpoint);
    else mobileQuery.addListener(handleBreakpoint);
    window.addEventListener("pageshow", () => setMenuState(false));
    window.addEventListener("race-language-change", () => {
      setMenuState(menuButton.getAttribute("aria-expanded") === "true");
    });
  }

  const accessibilityPanel = document.getElementById("a11y-panel");
  const accessibilityButton = document.getElementById("nav-a11y-open");
  if (accessibilityButton && accessibilityPanel) {
    accessibilityButton.addEventListener("click", () => {
      accessibilityPanel.open = true;
      const summary = accessibilityPanel.querySelector("summary");
      if (summary) summary.focus();
      if (navigation && menuButton) {
        navigation.classList.remove("is-open");
        menuButton.setAttribute("aria-expanded", "false");
        const lang = document.documentElement.lang || "bs";
        const labels = {bs:"Otvori meni",en:"Open menu",de:"Menü öffnen"};
        menuButton.setAttribute("aria-label", labels[lang] || labels.bs);
      }
    });
  }
})();
