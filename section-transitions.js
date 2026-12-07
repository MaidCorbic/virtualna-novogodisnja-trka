/* Lightweight, one-shot section entrance observer. */
(() => {
  "use strict";
  const main = document.getElementById("glavni-sadrzaj");
  if (!main) return;
  const sections = Array.from(main.querySelectorAll(":scope > section:not(.hero)"));
  if (!sections.length) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (reduceMotion.matches || !("IntersectionObserver" in window)) return;

  main.classList.add("section-reveal-ready");
  const reveal = (section) => section.classList.add("is-section-visible");
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      reveal(entry.target);
      observer.unobserve(entry.target);
    });
  }, { rootMargin: "240px 0px", threshold: 0.02 });

  sections.forEach((section) => {
    if (section.getBoundingClientRect().top < window.innerHeight * 0.92) reveal(section);
    else observer.observe(section);
  });
  window.addEventListener("pagehide", () => observer.disconnect(), { once: true });
})();
