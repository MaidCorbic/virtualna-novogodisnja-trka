/* Dashboard layout helpers: collapsible sections without changing stored data or business logic. */
const dashboardRoot = document.querySelector("#dashboard");
if (dashboardRoot) {
  const addCollapseControl = (panel, label) => {
    if (panel.dataset.collapseReady === "true") return;
    panel.dataset.collapseReady = "true";
    let heading = panel.querySelector(":scope > .section-heading");
    if (!heading) {
      heading = document.createElement("div");
      heading.className = "admin-dashboard-overview";
      const title = document.createElement("strong");
      title.textContent = label;
      const meta = document.createElement("span");
      meta.textContent = "Pregled sadržaja";
      heading.append(title, meta);
      panel.insertBefore(heading, panel.firstChild);
    }
    const actions = document.createElement("div");
    actions.className = "admin-panel-heading-actions";
    const existing = heading.querySelector(":scope > .admin-panel-heading-actions");
    if (existing) return;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "admin-collapse-button";
    button.textContent = "Sakrij sadržaj";
    button.setAttribute("aria-expanded", "true");
    button.setAttribute("aria-label", "Sakrij: " + label);
    actions.append(button);
    heading.append(actions);
    const contentNodes = [...panel.children].filter(node => node !== heading);
    contentNodes.forEach(node => node.classList.add("admin-collapsible"));
    button.addEventListener("click", () => {
      const expanded = button.getAttribute("aria-expanded") === "true";
      button.setAttribute("aria-expanded", String(!expanded));
      button.textContent = expanded ? "Prikaži sadržaj" : "Sakrij sadržaj";
      button.setAttribute("aria-label", (expanded ? "Prikaži: " : "Sakrij: ") + label);
      contentNodes.forEach(node => { node.hidden = expanded; });
    });
  };

  dashboardRoot.querySelectorAll(".data-panel, .admin-analytics").forEach((panel, index) => {
    const heading = panel.querySelector(":scope > .section-heading");
    const label = heading?.querySelector("h2,h3")?.textContent?.trim()
      || panel.id?.replace(/^admin-/, "").replaceAll("-", " ")
      || "Ovaj dio panela " + (index + 1);
    addCollapseControl(panel, label);
  });

  const stats = dashboardRoot.querySelector(":scope > .stats-grid");
  if (stats) {
    const wrap = document.createElement("section");
    wrap.className = "panel data-panel admin-summary-panel";
    wrap.setAttribute("aria-label", "Sažetak događaja");
    const heading = document.createElement("div");
    heading.className = "admin-dashboard-overview";
    const title = document.createElement("strong");
    title.textContent = "Brzi pregled događaja";
    const meta = document.createElement("span");
    meta.textContent = "Ključni pokazatelji";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "admin-collapse-button";
    button.textContent = "Sakrij sažetak";
    button.setAttribute("aria-expanded", "true");
    button.addEventListener("click", () => {
      const expanded = button.getAttribute("aria-expanded") === "true";
      button.setAttribute("aria-expanded", String(!expanded));
      button.textContent = expanded ? "Prikaži sažetak" : "Sakrij sažetak";
      stats.hidden = expanded;
    });
    heading.append(title, meta, button);
    wrap.append(heading);
    stats.parentNode.insertBefore(wrap, stats);
    wrap.append(stats);
  }
}
