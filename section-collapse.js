(() => {
  "use strict";

  const hiddenByCollapse = new WeakMap();

  function headingFor(panel, selector) {
    if (selector) {
      const selected = panel.querySelector(selector);
      if (selected) {
        if (selected.matches("h1,h2,h3,h4")) return selected;
        const nestedHeading = selected.querySelector("h1,h2,h3,h4");
        if (nestedHeading) return nestedHeading;
        return selected;
      }
    }

    // A section may use nested sections, but must never borrow their headings.
    return Array.from(panel.querySelectorAll("h1,h2,h3,h4"))
      .find(node => node.closest("section") === panel) || null;
  }

  function attachControl(panel, heading, button, title) {
    let visibleHeading = heading;
    if (!visibleHeading) {
      visibleHeading = document.createElement("span");
      visibleHeading.className = "collapse-generated-heading";
      visibleHeading.textContent = title;
      panel.insertBefore(visibleHeading, panel.firstChild);
    }

    // Keep the existing heading and its parent structure intact. The button is
    // appended to the heading's current host and positioned beside it with CSS.
    const host = visibleHeading.parentElement || panel;
    host.classList.add("collapse-control-host");
    host.appendChild(button);
    return visibleHeading;
  }

  function setCollapsedContent(panel, button, heading, collapsed) {
    if (!collapsed) {
      (hiddenByCollapse.get(panel) || []).forEach(node => { node.hidden = false; });
      hiddenByCollapse.delete(panel);
      return;
    }

    const keepNodes = new Set([button, heading]);
    const keepPath = new Set();

    keepNodes.forEach(keep => {
      let node = keep;
      while (node && node !== panel) {
        keepPath.add(node);
        node = node.parentElement;
      }
    });

    const hidden = [];
    const visit = parent => {
      Array.from(parent.children).forEach(child => {
        if (keepNodes.has(child)) {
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
      /* Hidden content must stay hidden despite legacy display rules. */
      html body #glavni-sadrzaj [hidden] {display:none!important}
      html body #glavni-sadrzaj .collapse-control-host {
        position:relative!important;min-width:0!important;
      }
      html body #glavni-sadrzaj .collapse-control-host > .section-collapse-toggle,
      html body #glavni-sadrzaj .collapse-control-host > .panel-collapse-toggle {
        position:absolute!important;top:0!important;right:0!important;bottom:auto!important;left:auto!important;
        display:inline-flex!important;align-items:center!important;justify-content:center!important;
        width:auto!important;min-width:104px!important;max-width:100%!important;min-height:40px!important;
        margin:0!important;padding:9px 13px!important;white-space:nowrap!important;
        border:2px solid #101820!important;border-radius:3px 11px 3px 11px!important;
        background:linear-gradient(135deg,#d8ff3e 0%,#9fe52b 100%)!important;
        color:#101820!important;-webkit-text-fill-color:#101820!important;
        box-shadow:4px 4px 0 #00cdbd,6px 6px 0 rgba(255,102,133,.65)!important;
        font:950 9px/1.1 Inter,system-ui,sans-serif!important;letter-spacing:.1em!important;
        text-align:center!important;transform:none!important;z-index:8!important;
      }
      html body #glavni-sadrzaj .collapse-control-host > .section-collapse-toggle[aria-expanded="false"],
      html body #glavni-sadrzaj .collapse-control-host > .panel-collapse-toggle[aria-expanded="false"] {
        background:linear-gradient(135deg,#79f5e6 0%,#36d6c5 100%)!important;
      }
      html body #glavni-sadrzaj .collapse-control-host > :is(h1,h2,h3,h4,.collapse-generated-heading) {
        max-width:calc(100% - 120px)!important;
      }
      html body #glavni-sadrzaj .collapse-generated-heading {
        display:block!important;color:inherit!important;font:inherit!important;line-height:1.3!important;
      }
      html body #glavni-sadrzaj #organizator .organizer-subsection.panel-is-collapsed > .collapse-control-host {
        display:block!important;
      }
      html body #glavni-sadrzaj #organizator .organizer-subsection.panel-is-collapsed.collapse-control-host > .panel-collapse-toggle,
      html body #glavni-sadrzaj #organizator .organizer-subsection.panel-is-collapsed .collapse-control-host > .panel-collapse-toggle {
        position:absolute!important;top:0!important;right:0!important;bottom:auto!important;left:auto!important;
        margin:0!important;transform:none!important;
      }
      html body #glavni-sadrzaj .section-collapse-enabled,
      html body #glavni-sadrzaj .panel-collapse-enabled {min-width:0!important}
      html body #glavni-sadrzaj .section-collapse-enabled.section-is-collapsed,
      html body #glavni-sadrzaj .panel-collapse-enabled.panel-is-collapsed {
        min-height:58px!important;max-height:none!important;height:auto!important;
        overflow:visible!important;padding:12px 14px!important;
      }
      @media(max-width:640px) {
        html body #glavni-sadrzaj .collapse-control-host > .section-collapse-toggle,
        html body #glavni-sadrzaj .collapse-control-host > .panel-collapse-toggle {
          min-width:92px!important;min-height:40px!important;padding:8px 10px!important;font-size:8px!important;
        }
        html body #glavni-sadrzaj .collapse-control-host > :is(h1,h2,h3,h4,.collapse-generated-heading) {
          max-width:calc(100% - 108px)!important;
        }
      }
      @media(max-width:390px) {
        html body #glavni-sadrzaj .collapse-control-host > .section-collapse-toggle,
        html body #glavni-sadrzaj .collapse-control-host > .panel-collapse-toggle {
          min-width:88px!important;min-height:38px!important;padding:7px 9px!important;font-size:8px!important;
        }
        html body #glavni-sadrzaj .collapse-control-host > :is(h1,h2,h3,h4,.collapse-generated-heading) {
          max-width:100%!important;padding-right:98px!important;
        }
      }
      @media(prefers-reduced-motion:reduce) {
        html body #glavni-sadrzaj .collapse-control-host > .section-collapse-toggle,
        html body #glavni-sadrzaj .collapse-control-host > .panel-collapse-toggle {transition:none!important}
      }
    `;
    document.head.appendChild(style);
  }

  function makeToggle(panel, type, headingSelector, index) {
    if (!panel || panel.dataset.collapseControlInitialized === type) return;

    const heading = headingFor(panel, headingSelector);
    const labelledBy = (panel.getAttribute("aria-labelledby") || "")
      .split(/\s+/).map(id => document.getElementById(id)).find(Boolean);
    const titleNode = heading?.matches("h1,h2,h3,h4")
      ? heading
      : heading?.querySelector("h1,h2,h3,h4") || heading || labelledBy;
    const title = (titleNode?.textContent || panel.getAttribute("aria-label") || panel.id || ("Sekcija " + index))
      .replace(/\s+/g, " ").trim().slice(0, 70);

    const button = document.createElement("button");
    button.type = "button";
    button.className = type + "-collapse-toggle street-art-toggle street-art-hide-" + ((index % 4) + 1);
    button.textContent = "SAKRIJ";
    button.setAttribute("aria-expanded", "true");
    button.setAttribute("aria-label", "Sakrij: " + title);
    button.title = "Sakrij: " + title;

    panel.classList.add(type + "-collapse-enabled");
    const keepHeading = attachControl(panel, heading, button, title);
    panel.dataset.collapseControlInitialized = type;

    button.addEventListener("click", () => {
      const collapsed = panel.classList.toggle(type + "-is-collapsed");
      setCollapsedContent(panel, button, keepHeading, collapsed);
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

    // Add one independent control to every eligible visible section, nested or not.
    Array.from(main.querySelectorAll("section"))
      .filter(section =>
        !section.hidden &&
        !section.closest("[hidden],[data-no-collapse]") &&
        !section.hasAttribute("data-no-collapse") &&
        !section.closest('[role="dialog"],.race-welcome-dialog') &&
        !section.matches("#leaderboard-participant-card,#activity-evidence-review")
      )
      .forEach((section, index) => makeToggle(section, "section", null, index + 1));

    // Keep independent controls on the existing non-section panels.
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
