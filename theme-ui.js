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
  let dark = false;
  try { dark = localStorage.getItem("race-theme") === "dark"; } catch {}

  function render() {
    const lang = root.lang || "bs";
    const copy = words[lang] || words.bs;
    root.setAttribute("data-theme", dark ? "dark" : "light");
    button.setAttribute("aria-pressed", String(dark));
    button.setAttribute("aria-label", dark ? copy.disable : copy.enable);
    button.title = dark ? copy.disable : copy.enable;
    if (label) label.textContent = dark ? copy.dark : copy.light;
    button.classList.toggle("is-active", dark);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = dark ? "#0c1727" : "#0b1930";
  }

  button.addEventListener("click", () => {
    dark = !dark;
    try { localStorage.setItem("race-theme", dark ? "dark" : "light"); } catch {}
    render();
  });
  window.addEventListener("race-language-change", render);
  render();
})();