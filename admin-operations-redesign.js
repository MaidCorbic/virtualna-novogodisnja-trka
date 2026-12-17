/* Small presentation-only enhancements for the Race Operations Center.
   No data access, permissions, or business actions are implemented here. */
(() => {
  "use strict";

  const dashboard = document.querySelector("#dashboard");
  if (!dashboard) return;

  const iconByHref = {
    "#admin-work-queue": "▦",
    "#admin-checklist": "✓",
    "#admin-participants": "♙",
    "#admin-diplomas": "◇",
    "#admin-activities": "⌁",
    "#admin-quality": "◉",
    "#activity-risk-panel": "!",
    "#activity-trends-panel": "↗",
    "#activity-sla-panel": "◷",
    "#activity-appeals-panel": "↩",
    "#admin-messages": "✉",
    "#admin-public-notices": "▤",
    "#admin-notifications": "◌",
    "#admin-email-center": "↗",
    "#admin-clubs": "♧",
    "#admin-community-program": "✦",
    "#admin-community-goal": "◎",
    "#admin-analytics": "▥",
    "#admin-advanced-analytics": "▧",
    "#admin-roles": "♙",
    "#admin-system-health": "♥",
    "#admin-security": "⌑",
    "#admin-audit": "≡",
    "#admin-operations-centre": "⚙"
  };

  const enhance = () => {
    const sidebar = dashboard.querySelector("#admin-sidebar");
    const workspace = dashboard.querySelector(".admin-workspace");
    const nav = dashboard.querySelector("#admin-quick-nav");
    if (!sidebar || !workspace || !nav) return false;

    if (!sidebar.dataset.rocEnhanced) {
      sidebar.dataset.rocEnhanced = "true";

      nav.querySelectorAll("a[href^='#']").forEach(link => {
        const href = link.getAttribute("href");
        const label = link.querySelector(".admin-nav-label")?.textContent?.trim() || link.textContent.trim();
        const icon = document.createElement("span");
        icon.className = "admin-nav-icon";
        icon.setAttribute("aria-hidden", "true");
        icon.textContent = iconByHref[href] || "•";
        link.insertBefore(icon, link.firstChild);
        link.title = label;
      });

      const head = sidebar.querySelector(".admin-sidebar-head");
      if (head) {
        const collapse = document.createElement("button");
        collapse.type = "button";
        collapse.className = "admin-sidebar-collapse";
        collapse.setAttribute("aria-pressed", "false");
        collapse.setAttribute("aria-label", "Sažmi navigaciju");
        collapse.textContent = "Sažmi";
        head.append(collapse);

        const desktop = window.matchMedia("(min-width: 901px)");
        const applyCollapsed = collapsed => {
          const active = desktop.matches && collapsed;
          sidebar.classList.toggle("is-collapsed", active);
          workspace.classList.toggle("has-collapsed-sidebar", active);
          collapse.setAttribute("aria-pressed", String(active));
          collapse.setAttribute("aria-label", active ? "Proširi navigaciju" : "Sažmi navigaciju");
          collapse.textContent = active ? "Proširi" : "Sažmi";
          try {
            if (desktop.matches) localStorage.setItem("race-admin-sidebar-collapsed", active ? "1" : "0");
          } catch {}
        };

        let saved = false;
        try { saved = localStorage.getItem("race-admin-sidebar-collapsed") === "1"; } catch {}
        applyCollapsed(saved);
        collapse.addEventListener("click", () => {
          applyCollapsed(!sidebar.classList.contains("is-collapsed"));
        });
        const onBreakpoint = () => {
          if (!desktop.matches) applyCollapsed(false);
          else {
            let preference = false;
            try { preference = localStorage.getItem("race-admin-sidebar-collapsed") === "1"; } catch {}
            applyCollapsed(preference);
          }
        };
        if (desktop.addEventListener) desktop.addEventListener("change", onBreakpoint);
        else desktop.addListener(onBreakpoint);
      }
    }

    const heading = dashboard.querySelector(".dashboard-heading");
    if (heading && !heading.querySelector(".admin-heading-actions")) {
      const actions = document.createElement("div");
      actions.className = "admin-heading-actions";
      const logout = heading.querySelector("#logout-button");
      const refresh = heading.querySelector(".admin-heading-refresh");
      if (logout) actions.append(logout);
      if (refresh) actions.append(refresh);
      if (actions.children.length) heading.append(actions);
    }
    return true;
  };

  if (enhance()) return;
  const observer = new MutationObserver(() => {
    if (enhance()) observer.disconnect();
  });
  observer.observe(dashboard, { childList: true, subtree: true });
})();
