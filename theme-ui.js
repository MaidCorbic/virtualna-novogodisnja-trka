(() => {
  "use strict";
  const root = document.documentElement;
  const button = document.getElementById("theme-toggle");
  const label = document.getElementById("theme-toggle-label");
  if (!button) return;

  const words = {
    bs: { light: "Tamna tema", dark: "Svijetla tema", enable: "Uključi tamnu temu", disable: "Uključi svijetlu temu" },
    en: { light: "Dark theme", dark: "Light theme", enable: "Enable dark theme", disable: "Enable light theme" },
    de: { light: "Dunkles Design", dark: "Helles Design", enable: "Dunkles Design einschalten", disable: "Helles Design einschalten" }
  };

  // i18n.js owns the visible theme menu and writes both data-theme and data-palette.
  // Do not attach a second click toggle when that menu exists: changing only one
  // attribute leaves cards, forms and navigation in a mixed colour palette.
  const managedByPaletteMenu = Boolean(document.getElementById("theme-menu"));
  let dark = managedByPaletteMenu
    ? root.dataset.palette === "dark"
    : root.dataset.theme === "dark";

  if (!managedByPaletteMenu) {
    try { dark = localStorage.getItem("race-theme") === "dark"; } catch {}
  }

  function render() {
    if (managedByPaletteMenu) {
      dark = root.dataset.palette === "dark";
      root.setAttribute("data-theme", dark ? "dark" : "light");
    } else {
      root.setAttribute("data-theme", dark ? "dark" : "light");
      root.setAttribute("data-palette", dark ? "dark" : "light");
    }

    const lang = root.lang || "bs";
    const copy = words[lang] || words.bs;
    button.setAttribute("aria-pressed", String(dark));
    button.setAttribute("aria-label", dark ? copy.disable : copy.enable);
    button.title = dark ? copy.disable : copy.enable;
    if (label) label.textContent = dark ? copy.dark : copy.light;
    button.classList.toggle("is-active", dark);

    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = dark ? "#0c1727" : "#0b1930";
  }

  // Standalone fallback is used only when the palette menu is not available.
  if (!managedByPaletteMenu) {
    button.addEventListener("click", () => {
      dark = !dark;
      try { localStorage.setItem("race-theme", dark ? "dark" : "light"); } catch {}
      render();
    });
  }

  // i18n.js dispatches this after selecting a palette or changing language.
  // In menu mode, always read the authoritative palette before updating labels.
  window.addEventListener("race-language-change", render);
  render();
})();
