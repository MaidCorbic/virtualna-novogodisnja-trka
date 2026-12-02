/* Scroll-triggered count-up for the key event facts. */
(() => {
  "use strict";
  const stats = document.querySelector("#rokovi .dates-stats");
  if (!stats) return;

  const metrics = Array.from(stats.querySelectorAll(".dates-minimum"));
  const counters = Array.from(stats.querySelectorAll("[data-countup-to]"));
  const infinity = stats.querySelector("[data-countup-symbol]");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  function finishWithoutAnimation() {
    counters.forEach((counter) => {
      counter.textContent = String(Number(counter.dataset.countupTo));
      counter.closest(".dates-minimum")?.classList.add("is-counted");
    });
    metrics.forEach((metric) => metric.classList.add("is-counted"));
  }

  function countTo(counter, delay = 0) {
    const target = Number(counter.dataset.countupTo);
    if (!Number.isFinite(target)) return;
    let startTime = null;
    const duration = 950;

    const frame = (now) => {
      if (startTime === null) startTime = now + delay;
      if (now < startTime) { window.requestAnimationFrame(frame); return; }
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      counter.textContent = String(Math.round(target * eased));
      if (progress < 1) window.requestAnimationFrame(frame);
      else {
        counter.textContent = String(target);
        counter.closest(".dates-minimum")?.classList.add("is-counted");
      }
    };
    window.requestAnimationFrame(frame);
  }

  let started = false;
  function start() {
    if (started) return;
    started = true;
    if (reduceMotion.matches) { finishWithoutAnimation(); return; }
    counters.forEach((counter, index) => countTo(counter, index * 190));
    if (infinity) {
      const metric = infinity.closest(".dates-minimum");
      window.setTimeout(() => metric?.classList.add("is-counted"), 560);
    }
  }

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        start();
        observer.disconnect();
      }
    }, { threshold: 0.28 });
    observer.observe(stats);
  } else {
    start();
  }

  reduceMotion.addEventListener?.("change", () => {
    if (reduceMotion.matches) finishWithoutAnimation();
  });
})();
