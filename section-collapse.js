(() => {
  "use strict";

  function makeToggle(panel, type, headingSelector, index) {
    const buttonClass = type + "-collapse-toggle";
    if (!panel || panel.querySelector(":scope > ." + buttonClass)) return;

    const heading = headingSelector ? panel.querySelector(":scope > " + headingSelector) : null;
    const titleNode = heading?.querySelector("h1,h2,h3,h4") || heading || panel.querySelector("h1,h2,h3,h4");
    const title = (titleNode?.textContent || panel.getAttribute("aria-label") || panel.id || ("Panel " + index))
      .replace(/\s+/g, " ").trim().slice(0, 70);

    const button = document.createElement("button");
    button.type = "button";
    button.className = buttonClass + " street-art-toggle street-art-hide-" + ((index % 4) + 1);
    button.textContent = "SAKRIJ";
    button.setAttribute("aria-expanded", "true");
    button.setAttribute("aria-label", "Sakrij: " + title);
    button.title = "Sakrij: " + title;

    button.addEventListener("click", () => {
      const collapsed = panel.classList.toggle(type + "-is-collapsed");
      button.setAttribute("aria-expanded", String(!collapsed));
      button.textContent = collapsed ? "PRIKAŽI" : "SAKRIJ";
      button.setAttribute("aria-label", (collapsed ? "Prikaži: " : "Sakrij: ") + title);
      button.title = (collapsed ? "Prikaži: " : "Sakrij: ") + title;
    });

    panel.classList.add(type + "-collapse-enabled");
    panel.insertBefore(button, panel.firstChild);
  }

  function init() {
    const main = document.querySelector("#glavni-sadrzaj");
    if (!main) return;

    // Top-level sections keep their existing section-level hide/show control.
    Array.from(main.children)
      .filter(section =>
        section.tagName === "SECTION" &&
        section.id !== "race-radio" &&
        !section.hasAttribute("data-no-collapse")
      )
      .forEach((section, index) => makeToggle(section, "section", null, index + 1));

    // Add hide/show controls to important inner panels that are not direct
    // children of <main>, while retaining their headings when collapsed.
    const innerPanels = [
      ...main.querySelectorAll(".participant-panel"),
      ...main.querySelectorAll(".tuzla-anthem-card"),
      ...main.querySelectorAll("#organizator.organizer-section"),
      ...main.querySelectorAll("#organizator .organizer-subsection")
    ];

    innerPanels.forEach((panel, index) => {
      if (panel.closest("[data-no-collapse]")) return;
      const headingSelector = panel.classList.contains("participant-panel")
        ? ".registration-card-heading"
        : panel.classList.contains("organizer-subsection")
          ? ".organizer-subsection-heading"
          : panel.matches("#organizator.organizer-section")
            ? ".organizer-copy h2"
            : ".tuzla-anthem__heading";
      makeToggle(panel, "panel", headingSelector, index + 1);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();