(() => {
  "use strict";

  const button = document.getElementById("sky-toggle");
  const layer = document.getElementById("aurora-sky-layer");
  const starfield = document.getElementById("starfield-layer");
  const label = document.getElementById("sky-toggle-label");
  if (!button || !layer || !starfield) return;

  const copy = {
    bs: { on: "Aurora: uključena", off: "Aurora: isključena", enable: "Uključi auroru i zvijezde", disable: "Isključi auroru i zvijezde" },
    en: { on: "Aurora: on", off: "Aurora: off", enable: "Enable aurora and stars", disable: "Disable aurora and stars" },
    de: { on: "Aurora: ein", off: "Aurora: aus", enable: "Aurora und Sterne einschalten", disable: "Aurora und Sterne ausschalten" }
  };
  const smallScreen = window.matchMedia("(max-width: 760px)");
  const saveData = Boolean(navigator.connection && navigator.connection.saveData);
  // On phones, start with aurora disabled once; preserve the visitor's later choice.
  let enabled = false;
  try {
    const mobileDefaultApplied = localStorage.getItem("race-sky-mobile-default-v1") === "yes";
    if (smallScreen.matches && !mobileDefaultApplied) {
      localStorage.setItem("race-sky-effects-v2", "off");
      localStorage.setItem("race-sky-mobile-default-v1", "yes");
      enabled = false;
    } else {
      const savedPreference = localStorage.getItem("race-sky-effects-v2");
      if (savedPreference === "on") enabled = true;
      else if (savedPreference === "off") enabled = false;
    }
  } catch {}

  function renderStars() {
    starfield.replaceChildren();
    if (!enabled) return;
    const count = smallScreen.matches ? (saveData ? 25 : 30) : (saveData ? 45 : 55);
    const fragment = document.createDocumentFragment();
    for (let index = 0; index < count; index += 1) {
      const star = document.createElement("i");
      star.className = "aurora-star" + (index % 8 === 0 ? " star-large" : "");
      star.style.left = (2 + Math.random() * 96).toFixed(2) + "%";
      star.style.top = (2 + Math.random() * 94).toFixed(2) + "%";
      star.style.setProperty("--twinkle-duration", (2.8 + Math.random() * 3.2).toFixed(2) + "s");
      star.style.setProperty("--twinkle-delay", (-Math.random() * 5).toFixed(2) + "s");
      fragment.append(star);
    }
    starfield.append(fragment);
  }

  function render() {
    const language = document.documentElement.lang || "bs";
    const words = copy[language] || copy.bs;
    document.documentElement.classList.toggle("sky-effects-enabled", enabled);
    button.setAttribute("aria-pressed", String(enabled));
    button.setAttribute("aria-label", enabled ? words.disable : words.enable);
    button.title = enabled ? words.disable : words.enable;
    if (label) label.textContent = enabled ? words.on : words.off;
    renderStars();
  }

  button.addEventListener("click", () => {
    enabled = !enabled;
    try { localStorage.setItem("race-sky-effects-v2", enabled ? "on" : "off"); } catch {}
    render();
  });
  window.addEventListener("race-language-change", render);
  if (smallScreen.addEventListener) smallScreen.addEventListener("change", renderStars);
  else smallScreen.addListener(renderStars);
  render();
})();
