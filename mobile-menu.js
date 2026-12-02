(() => {
  "use strict";
  const navigation = document.getElementById("glavna-navigacija");
  const menuButton = document.querySelector(".menu-toggle");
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
