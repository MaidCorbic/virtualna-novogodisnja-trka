/* Functional mobile bottom navigation. Links point to existing page sections. */
(() => {
  "use strict";
  const start = () => {
    if (document.querySelector(".mobile-bottom-nav")) return;
    const labels = {
      bs: ["Početna","Aktivnosti","Pošalji","Poredak","Profil"],
      en: ["Home","Activities","Submit","Ranking","Profile"],
      de: ["Start","Aktivitäten","Senden","Rangliste","Profil"]
    };
    const entries = [
      { id:"pocetak", key:0, icon:'<path d="m3 10 9-7 9 7"/><path d="M5 9v11h14V9M9 20v-6h6v6"/>' },
      { id:"aktivnosti", key:1, icon:'<path d="M3 12h4l3-8 4 16 3-8h4"/>' },
      { id:"dostava-aktivnosti", key:2, primary:true, icon:'<path d="M12 5v14M5 12h14"/>' },
      { id:"poredak", key:3, icon:'<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4Z"/><path d="M7 7H4v2a4 4 0 0 0 4 4M17 7h3v2a4 4 0 0 1-4 4"/>' },
      { id:"provjera-statusa", key:4, icon:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>' }
    ];
    const nav = document.createElement("nav");
    nav.className = "mobile-bottom-nav";
    nav.setAttribute("aria-label","Brza mobilna navigacija");
    nav.innerHTML = entries.map(item => {
      const text = labels.bs[item.key];
      return '<a class="mobile-bottom-nav__item'+(item.primary?' mobile-bottom-nav__item--primary':'')+'" href="#'+item.id+'" data-bottom-target="'+item.id+'" aria-label="'+text+'">'+
        '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">'+item.icon+'</svg>'+
        '<span data-bottom-label="'+item.key+'">'+text+'</span></a>';
    }).join("");
    document.body.appendChild(nav);

    const language = document.getElementById("language-select");
    const translate = () => {
      const lang = labels[language && labels[language.value] ? language.value : "bs"];
      nav.querySelectorAll("[data-bottom-label]").forEach(el => {
        el.textContent = lang[Number(el.dataset.bottomLabel)];
      });
      nav.setAttribute("aria-label", language && language.value === "en" ? "Quick mobile navigation" : language && language.value === "de" ? "Mobile Schnellnavigation" : "Brza mobilna navigacija");
    };
    if (language) language.addEventListener("change", translate);
    translate();

    const links = [...nav.querySelectorAll("a[data-bottom-target]")];
    const setActive = id => {
      links.forEach(link => {
        if (link.dataset.bottomTarget === id) link.setAttribute("aria-current","page");
        else link.removeAttribute("aria-current");
      });
    };
    links.forEach(link => link.addEventListener("click", () => {
      setActive(link.dataset.bottomTarget);
      const menu = document.getElementById("glavna-navigacija");
      if (menu && menu.classList.contains("is-open")) {
        menu.classList.remove("is-open","nav-open");
        const toggle = document.querySelector(".menu-toggle");
        if (toggle) toggle.setAttribute("aria-expanded","false");
      }
    }));

    const targets = entries.map(item => document.getElementById(item.id)).filter(Boolean);
    if ("IntersectionObserver" in window && targets.length) {
      const observer = new IntersectionObserver(items => {
        const visible = items.filter(item => item.isIntersecting).sort((a,b) => b.intersectionRatio-a.intersectionRatio)[0];
        if (visible) setActive(visible.target.id);
      }, { rootMargin:"-22% 0px -58% 0px", threshold:[0,.15,.35,.6] });
      targets.forEach(target => observer.observe(target));
    } else {
      const update = () => {
        let current = "pocetak";
        targets.forEach(target => { if (target.getBoundingClientRect().top < window.innerHeight * .42) current = target.id; });
        setActive(current);
      };
      window.addEventListener("scroll",update,{passive:true});
      update();
    }
    if (location.hash) setActive(location.hash.slice(1));
    else setActive("pocetak");
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded",start,{once:true});
  else start();
})();
