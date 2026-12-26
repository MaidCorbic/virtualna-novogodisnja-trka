(() => {
  "use strict";

  const hiddenByCollapse = new WeakMap();

  function headingFor(panel, selector) {
    if (selector) {
      const selected = panel.querySelector(selector);
      if (selected) return selected;
    }
    // Never borrow a heading from a nested section: each section keeps its own title.
    const headings = Array.from(panel.querySelectorAll("h1,h2,h3,h4"));
    return headings.find(node => node.closest("section") === panel) || null;
  }

  function makeHeadingRow(panel, heading, button, title) {
    const row = document.createElement("div");
    row.className = "collapse-heading-row";
    if (heading && heading.parentNode) {
      heading.parentNode.insertBefore(row, heading);
      row.appendChild(heading);
    } else {
      const label = document.createElement("span");
      label.className = "collapse-generated-heading";
      label.textContent = title;
      row.appendChild(label);
      panel.insertBefore(row, panel.firstChild);
    }
    row.appendChild(button);
    return row;
  }

  function setCollapsedContent(panel, row, collapsed) {
    if (!collapsed) {
      (hiddenByCollapse.get(panel) || []).forEach(node => { node.hidden = false; });
      hiddenByCollapse.delete(panel);
      return;
    }

    const keepPath = new Set();
    let node = row;
    while (node && node !== panel) {
      keepPath.add(node);
      node = node.parentElement;
    }

    const hidden = [];
    const visit = parent => {
      Array.from(parent.children).forEach(child => {
        if (child === row) {
          return;
        } else if (keepPath.has(child)) {
          visit(child);
        } else if (!child.hidden) {
          child.hidden = true;
          hidden.push(child);
        }
      });
    };
    visit(panel);
    hiddenByCollapse.set(panel, hidden);
  }

  function addStyles() {
    if (document.getElementById("section-collapse-unified-positioning")) return;
    const style = document.createElement("style");
    style.id = "section-collapse-unified-positioning";
    style.textContent = `
      /* Hidden content must stay hidden even when legacy selectors set display:flex/grid!important. */
      html body #glavni-sadrzaj [hidden] {display:none!important}
      html body #glavni-sadrzaj .collapse-heading-row {
        display:flex!important;align-items:center!important;justify-content:space-between!important;
        gap:12px!important;width:100%!important;min-width:0!important;box-sizing:border-box!important;
      }
      html body #glavni-sadrzaj .collapse-heading-row > :is(h1,h2,h3,h4,.registration-card-heading,.organizer-subsection-heading,.tuzla-anthem__heading,.collapse-generated-heading) {
        flex:1 1 auto!important;min-width:0!important;margin-block:0!important;
      }
      html body #glavni-sadrzaj .collapse-generated-heading {
        display:block!important;color:inherit!important;font:inherit!important;line-height:1.3!important;
      }
      html body #glavni-sadrzaj .collapse-heading-row > .section-collapse-toggle,
      html body #glavni-sadrzaj .collapse-heading-row > .panel-collapse-toggle {
        position:relative!important;inset:auto!important;top:auto!important;right:auto!important;left:auto!important;
        display:inline-flex!important;flex:0 0 auto!important;align-items:center!important;justify-content:center!important;
        width:auto!important;min-width:104px!important;max-width:100%!important;min-height:40px!important;
        margin:0!important;padding:9px 13px!important;white-space:nowrap!important;
        border:2px solid #101820!important;border-radius:3px 11px 3px 11px!important;
        background:linear-gradient(135deg,#d8ff3e 0%,#9fe52b 100%)!important;
        color:#101820!important;-webkit-text-fill-color:#101820!important;
        box-shadow:4px 4px 0 #00cdbd,6px 6px 0 rgba(255,102,133,.65)!important;
        font:950 9px/1.1 Inter,system-ui,sans-serif!important;letter-spacing:.1em!important;
        transform:none!important;z-index:4!important;
      }
      html body #glavni-sadrzaj .collapse-heading-row > .section-collapse-toggle[aria-expanded="false"],
      html body #glavni-sadrzaj .collapse-heading-row > .panel-collapse-toggle[aria-expanded="false"] {
        background:linear-gradient(135deg,#79f5e6 0%,#36d6c5 100%)!important;
      }
      html body #glavni-sadrzaj .collapse-heading-row > .section-collapse-toggle:hover,
      html body #glavni-sadrzaj .collapse-heading-row > .panel-collapse-toggle:hover {
        transform:translateY(-2px)!important;
      }
      html body #glavni-sadrzaj .section-collapse-enabled,
      html body #glavni-sadrzaj .panel-collapse-enabled {min-width:0!important}
      html body #glavni-sadrzaj #organizator .organizer-subsection .collapse-heading-row > .panel-collapse-toggle {
        position:relative!important;inset:auto!important;top:auto!important;right:auto!important;left:auto!important;
        display:inline-flex!important;min-width:104px!important;min-height:40px!important;margin:0!important;
        transform:none!important;
      }
      html body #glavni-sadrzaj #organizator .organizer-subsection.panel-is-collapsed > .collapse-heading-row {
        display:flex!important;align-items:center!important;justify-content:space-between!important;
      }
      html body #glavni-sadrzaj #organizator .organizer-subsection.panel-is-collapsed > :not(.collapse-heading-row) {
        display:none!important;
      }
      html body #glavni-sadrzaj #organizator .organizer-subsection.panel-is-collapsed .organizer-subsection-heading {
        max-width:none!important;margin:0!important;
      }
      html body #glavni-sadrzaj .section-collapse-enabled.section-is-collapsed,
      html body #glavni-sadrzaj .panel-collapse-enabled.panel-is-collapsed {
        min-height:58px!important;max-height:none!important;height:auto!important;
        overflow:visible!important;padding:12px 14px!important;
      }
      html body #glavni-sadrzaj .collapse-heading-row > :is(h1,h2,h3,h4) {text-wrap:balance!important}
      @media(max-width:640px) {
        html body #glavni-sadrzaj .collapse-heading-row {align-items:flex-start!important;gap:8px!important}
        html body #glavni-sadrzaj .collapse-heading-row > .section-collapse-toggle,
        html body #glavni-sadrzaj .collapse-heading-row > .panel-collapse-toggle {
          min-width:92px!important;min-height:40px!important;padding:8px 10px!important;font-size:8px!important;
        }
      }
      @media(max-width:390px) {
        html body #glavni-sadrzaj .collapse-heading-row {flex-wrap:wrap!important}
        html body #glavni-sadrzaj .collapse-heading-row > :is(h1,h2,h3,h4) {flex-basis:100%!important}
        html body #glavni-sadrzaj .collapse-heading-row > .section-collapse-toggle,
        html body #glavni-sadrzaj .collapse-heading-row > .panel-collapse-toggle {margin-left:auto!important}
      }
      @media(prefers-reduced-motion:reduce) {
        html body #glavni-sadrzaj .collapse-heading-row > .section-collapse-toggle,
        html body #glavni-sadrzaj .collapse-heading-row > .panel-collapse-toggle {transition:none!important}
      }
    `;
    document.head.appendChild(style);
  }

  function makeToggle(panel, type, headingSelector, index) {
    const buttonClass = type + "-collapse-toggle";
    if (!panel || panel.dataset.collapseControlInitialized === type) return;

    const heading = headingFor(panel, headingSelector);
    const labelledBy = (panel.getAttribute("aria-labelledby") || "")
      .split(/\s+/).map(id => document.getElementById(id)).find(Boolean);
    const titleNode = heading?.querySelector("h1,h2,h3,h4") || heading || labelledBy;
    const title = (titleNode?.textContent || panel.getAttribute("aria-label") || panel.id || ("Sekcija " + index))
      .replace(/\s+/g, " ").trim().slice(0, 70);

    const button = document.createElement("button");
    button.type = "button";
    button.className = buttonClass + " street-art-toggle street-art-hide-" + ((index % 4) + 1);
    button.textContent = "SAKRIJ";
    button.setAttribute("aria-expanded", "true");
    button.setAttribute("aria-label", "Sakrij: " + title);
    button.title = "Sakrij: " + title;

    panel.classList.add(type + "-collapse-enabled");
    const row = makeHeadingRow(panel, heading, button, title);
    panel.dataset.collapseControlInitialized = type;

    button.addEventListener("click", () => {
      const collapsed = panel.classList.toggle(type + "-is-collapsed");
      setCollapsedContent(panel, row, collapsed);
      button.setAttribute("aria-expanded", String(!collapsed));
      button.textContent = collapsed ? "PRIKAŽI" : "SAKRIJ";
      button.setAttribute("aria-label", (collapsed ? "Prikaži: " : "Sakrij: ") + title);
      button.title = (collapsed ? "Prikaži: " : "Sakrij: ") + title;
    });
  }

  function init() {
    const main = document.querySelector("#glavni-sadrzaj");
    if (!main) return;
    addStyles();

    // Every visible content section receives its own control, including nested sections.
    Array.from(main.querySelectorAll("section"))
      .filter(section =>
        !section.hidden &&
        !section.closest("[hidden],[data-no-collapse]") &&
        !section.hasAttribute("data-no-collapse") &&
        !section.closest('[role="dialog"],.race-welcome-dialog') &&
        !section.matches("#leaderboard-participant-card,#activity-evidence-review")
      )
      .forEach((section, index) => makeToggle(section, "section", null, index + 1));

    // Preserve the existing independent controls on non-section cards and subpanels.
    const innerPanels = [
      ...main.querySelectorAll(".participant-panel"),
      ...main.querySelectorAll(".tuzla-anthem-card"),
      ...main.querySelectorAll("#organizator .organizer-subsection")
    ];

    innerPanels.forEach((panel, index) => {
      if (panel.closest("[hidden],[data-no-collapse]")) return;
      const headingSelector = panel.classList.contains("participant-panel")
        ? ".registration-card-heading"
        : panel.classList.contains("organizer-subsection")
          ? ".organizer-subsection-heading"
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
