(() => {
  "use strict";

  const nav = document.querySelector("body > nav.mobile-bottom-navigation");
  if (!nav) return;

  const links = Array.from(nav.querySelectorAll('a[href^="#"]'))
    .map(link => {
      const id = decodeURIComponent(link.getAttribute("href").slice(1));
      const target = document.getElementById(id);
      return target ? { link, target, id } : null;
    })
    .filter(Boolean);

  if (!links.length) return;

  let frame = 0;
  let activeId = "";

  const setActive = id => {
    if (!id || id === activeId) return;
    activeId = id;
    links.forEach(({ link, id: linkId }) => {
      const active = linkId === id;
      link.classList.toggle("is-active", active);
      if (active) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  };

  const update = () => {
    frame = 0;
    const marker = Math.max(110, Math.min(180, window.innerHeight * 0.28));
    let current = links[0];

    for (const entry of links) {
      if (entry.target.getBoundingClientRect().top <= marker) current = entry;
      else break;
    }

    if (window.scrollY + window.innerHeight >=
        document.documentElement.scrollHeight - 4) {
      current = links[links.length - 1];
    }

    setActive(current.id);
  };

  const schedule = () => {
    if (frame) return;
    frame = window.requestAnimationFrame(update);
  };

  nav.addEventListener("click", event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || !nav.contains(link)) return;
    const entry = links.find(item => item.link === link);
    if (entry) setActive(entry.id);
  });

  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule, { passive: true });
  window.addEventListener("hashchange", schedule);
  window.addEventListener("pageshow", schedule);
  window.addEventListener("load", schedule, { once: true });

  const initial = links.find(item => item.id === decodeURIComponent(location.hash.slice(1)));
  if (initial) setActive(initial.id);
  else schedule();
  window.setTimeout(schedule, 250);
})();