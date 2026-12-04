/* Responsive admin workspace: keeps every existing data module and permission
   check intact while adding a grouped, searchable navigation shell. */
(() => {
  "use strict";

  const dashboard = document.querySelector("#dashboard");
  const originalNav = dashboard?.querySelector(":scope > .admin-quick-nav");
  if (!dashboard || !originalNav || dashboard.dataset.workspaceReady === "true") return;
  dashboard.dataset.workspaceReady = "true";

  const $ = (selector, root = document) => root.querySelector(selector);
  const create = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };

  const groups = [
    { title: "PREGLED", items: [
      ["#admin-work-queue", "Operativni pregled"],
      ["#admin-checklist", "Kontrolna lista"]
    ]},
    { title: "UČESNICI", items: [
      ["#admin-participants", "Registracije"],
      ["#admin-diplomas", "Diplome i priznanja"]
    ]},
    { title: "AKTIVNOSTI", items: [
      ["#admin-activities", "Pregled aktivnosti"],
      ["#admin-quality", "Kontrola kvaliteta"],
      ["#activity-risk-panel", "Upozorenja i rizici"],
      ["#activity-trends-panel", "Trendovi aktivnosti"],
      ["#activity-sla-panel", "Rokovi moderacije"],
      ["#activity-appeals-panel", "Žalbe učesnika"]
    ]},
    { title: "KOMUNIKACIJA", items: [
      ["#admin-messages", "Poruke i podrška"],
      ["#admin-public-notices", "Javne objave"],
      ["#admin-notifications", "Centar obavijesti"],
      ["#admin-email-center", "Dostava e-maila"]
    ]},
    { title: "ZAJEDNICA", items: [
      ["#admin-clubs", "Sportski klubovi"],
      ["#admin-community-program", "Dnevni izazovi i volonteri"],
      ["#admin-community-goal", "Zajednički cilj"]
    ]},
    { title: "ANALITIKA", items: [
      ["#admin-analytics", "Analitika događaja"],
      ["#admin-advanced-analytics", "Napredna analitika"]
    ]},
    { title: "ADMINISTRACIJA", items: [
      ["#admin-roles", "Administratorske uloge"],
      ["#admin-system-health", "Stanje sistema"],
      ["#admin-security", "Sigurnost i MFA"],
      ["#admin-audit", "Historija radnji"],
      ["#admin-operations-centre", "Napredne operacije"]
    ]}
  ];

  const existingLinks = new Map(
    [...originalNav.querySelectorAll("a[href^='#']")].map(link => [link.getAttribute("href"), link])
  );
  originalNav.id = "admin-quick-nav";
  originalNav.replaceChildren();
  originalNav.setAttribute("aria-label", "Navigacija administratorskim modulima");

  const sidebar = create("aside", "admin-sidebar");
  sidebar.id = "admin-sidebar";
  sidebar.setAttribute("aria-label", "Navigacija radnim prostorom");
  const sidebarHead = create("div", "admin-sidebar-head");
  const sidebarBrand = create("div", "admin-sidebar-brand");
  sidebarBrand.append(create("span", "admin-sidebar-kicker", "RADNI PROSTOR"), create("strong", "", "Moduli administracije"));
  const navToggle = create("button", "admin-mobile-nav-toggle", "Otvori module");
  navToggle.type = "button";
  navToggle.setAttribute("aria-expanded", "false");
  navToggle.setAttribute("aria-controls", "admin-quick-nav");
  navToggle.setAttribute("aria-label", "Otvori ili zatvori navigaciju modula");
  navToggle.innerHTML = '<span aria-hidden="true">☰</span><span class="admin-mobile-nav-label">Otvori module</span><span class="admin-mobile-nav-chevron" aria-hidden="true">⌄</span>';
  sidebarHead.append(sidebarBrand, navToggle);

  const searchWrap = create("label", "admin-sidebar-search");
  searchWrap.setAttribute("for", "admin-module-search");
  searchWrap.append(create("span", "admin-sidebar-search-label", "BRZA PRETRAGA"));
  const search = create("input");
  search.type = "search";
  search.id = "admin-module-search";
  search.placeholder = "Pronađi modul…";
  search.autocomplete = "off";
  search.setAttribute("aria-label", "Pretraži administracijske module");
  searchWrap.append(search);

  const navGroups = [];
  for (const groupData of groups) {
    const group = create("section", "admin-nav-group");
    const heading = create("h2", "admin-nav-group-title", groupData.title);
    const links = create("div", "admin-nav-group-links");
    for (const [href, label] of groupData.items) {
      const target = $(href);
      if (!target) continue;
      let link = existingLinks.get(href);
      if (!link) {
        link = create("a", "", label);
        link.href = href;
      }
      link.dataset.searchLabel = label;
      link.setAttribute("aria-label", label);
      link.removeAttribute("style");
      const oldBadge = link.querySelector("span");
      if (oldBadge) oldBadge.classList.add("admin-nav-count");
      const textNodes = [...link.childNodes].filter(node => node.nodeType === Node.TEXT_NODE);
      const currentLabel = textNodes.map(node => node.textContent).join(" ").replace(/\\s+/g, " ").trim();
      let labelNode = link.querySelector(".admin-nav-label");
      if (!labelNode) {
        labelNode = create("span", "admin-nav-label", currentLabel || label);
        textNodes.forEach(node => node.remove());
        if (oldBadge && oldBadge.parentElement === link) link.insertBefore(labelNode, oldBadge);
        else link.prepend(labelNode);
      } else if (currentLabel) {
        labelNode.textContent = currentLabel;
        textNodes.forEach(node => node.remove());
      }
      links.append(link);
    }
    if (!links.children.length) continue;
    group.append(heading, links);
    originalNav.append(group);
    navGroups.push(group);
  }

  sidebar.append(sidebarHead, searchWrap, originalNav);
  const content = create("div", "admin-content-column");
  const workspace = create("div", "admin-workspace");
  const movedNodes = [...dashboard.children].filter(node =>
    node !== originalNav &&
    !node.matches(".dashboard-heading, .global-message")
  );
  movedNodes.forEach(node => content.append(node));
  workspace.append(sidebar, content);
  dashboard.append(workspace);

  const mobileQuery = window.matchMedia("(max-width: 900px)");
  const setMobileNav = (open) => {
    sidebar.classList.toggle("is-open", open);
    navToggle.setAttribute("aria-expanded", String(open));
    navToggle.querySelector(".admin-mobile-nav-label").textContent = open ? "Zatvori module" : "Otvori module";
    originalNav.setAttribute("aria-hidden", String(mobileQuery.matches && !open));
  };
  setMobileNav(!mobileQuery.matches);
  navToggle.addEventListener("click", () => setMobileNav(!sidebar.classList.contains("is-open")));
  const handleBreakpoint = () => setMobileNav(!mobileQuery.matches);
  if (mobileQuery.addEventListener) mobileQuery.addEventListener("change", handleBreakpoint);
  else mobileQuery.addListener(handleBreakpoint);

  const normalize = value => String(value || "")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("bs")
    .replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
  const filterModules = () => {
    const query = normalize(search.value);
    navGroups.forEach(group => {
      let visible = 0;
      group.querySelectorAll("a").forEach(link => {
        const target = $(link.getAttribute("href"));
        const permitted = !!target && !target.hidden;
        const matches = !query || normalize(link.dataset.searchLabel + " " + group.querySelector("h2")?.textContent).includes(query);
        link.hidden = !permitted || !matches;
        if (!link.hidden) visible += 1;
      });
      group.hidden = visible === 0;
    });
  };
  search.addEventListener("focus", () => { if (mobileQuery.matches) setMobileNav(true); });
  search.addEventListener("input", () => { if (mobileQuery.matches && search.value.trim()) setMobileNav(true); filterModules(); });
  filterModules();

  originalNav.addEventListener("click", event => {
    const link = event.target.closest("a[href^='#']");
    if (!link) return;
    const target = $(link.getAttribute("href"));
    if (!target || target.hidden) {
      event.preventDefault();
      return;
    }
    originalNav.querySelectorAll("a[aria-current='location']").forEach(item => item.removeAttribute("aria-current"));
    link.setAttribute("aria-current", "location");
    if (mobileQuery.matches) setMobileNav(false);
  });

  const targetLinks = [...originalNav.querySelectorAll("a[href^='#']")];
  const updateActive = entries => {
    const candidates = entries.filter(entry => entry.isIntersecting);
    if (!candidates.length) return;
    candidates.sort((a, b) =>
      Math.abs(a.boundingClientRect.top - 112) - Math.abs(b.boundingClientRect.top - 112)
    );
    const id = "#" + candidates[0].target.id;
    const active = targetLinks.find(link => link.getAttribute("href") === id);
    if (!active || active.hidden) return;
    targetLinks.forEach(link => {
      if (link === active) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  };
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(updateActive, {
      rootMargin: "-15% 0px -72% 0px",
      threshold: [0, 0.1, 0.5]
    });
    targetLinks.forEach(link => {
      const target = $(link.getAttribute("href"));
      if (target) observer.observe(target);
    });
  }

  const refresh = create("span", "admin-workspace-shortcut", "Ctrl / ⌘ + K za pretragu");
  searchWrap.append(refresh);
  document.addEventListener("keydown", event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      search.focus();
      search.select();
    }
    if (event.key === "Escape" && document.activeElement === search) {
      if (search.value) {
        search.value = "";
        filterModules();
      } else if (mobileQuery.matches) {
        setMobileNav(false);
        navToggle.focus();
      }
    }
  });

  const visibilityObserver = new MutationObserver(filterModules);
  targetLinks.forEach(link => {
    const target = $(link.getAttribute("href"));
    if (target) visibilityObserver.observe(target, { attributes: true, attributeFilter: ["hidden"] });
  });

  const dashboardHeading = $(".dashboard-heading", dashboard);
  if (dashboardHeading && !$(".admin-heading-refresh", dashboardHeading)) {
    const button = create("button", "button button-primary admin-heading-refresh", "Osvježi podatke");
    button.type = "button";
    button.addEventListener("click", () => {
      const refreshButton = $("#refresh-button");
      if (refreshButton) refreshButton.click();
      else window.location.reload();
    });
    dashboardHeading.append(button);
  }

  const metricHeading = create("div", "admin-metrics-heading");
  metricHeading.append(
    create("p", "eyebrow", "PREGLED DOGAĐAJA"),
    create("h2", "", "Ključni pokazatelji")
  );
  const stats = $(".stats-grid", content);
  if (stats) content.insertBefore(metricHeading, stats);
})();
