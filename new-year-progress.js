(() => {
  "use strict";
  const bar = document.getElementById("ny-progress");
  const fill = document.getElementById("ny-progress-fill");
  const value = document.getElementById("ny-progress-value");
  if (!bar || !fill) return;

  // The page journey is represented as the event's 4 km challenge.
  const TOTAL_KM = 4;
  const formatKm = (km) => km.toLocaleString("bs-BA", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1
  });

  let frame = 0;
  function render() {
    frame = 0;
    const root = document.documentElement;
    const scrolling = document.scrollingElement || root;
    const pageHeight = Math.max(root.scrollHeight, document.body ? document.body.scrollHeight : 0);
    const maxScroll = Math.max(0, pageHeight - window.innerHeight);
    const position = Math.max(0, scrolling.scrollTop || window.scrollY || 0);
    const progress = maxScroll === 0 ? 0 : Math.min(1, Math.max(0, position / maxScroll));
    const distanceKm = progress * TOTAL_KM;
    const roundedKm = Math.round(distanceKm * 100) / 100;

    bar.classList.toggle("is-visible", position > 0);
    fill.style.width = (progress * 100) + "%";
    bar.setAttribute("aria-valuemin", "0");
    bar.setAttribute("aria-valuemax", String(TOTAL_KM));
    bar.setAttribute("aria-valuenow", String(roundedKm));
    bar.setAttribute("aria-valuetext", formatKm(distanceKm) + " od " + formatKm(TOTAL_KM) + " kilometara");

    if (value) value.textContent = formatKm(distanceKm) + " / " + formatKm(TOTAL_KM) + " km";
  }

  function requestRender() {
    if (!frame) frame = window.requestAnimationFrame(render);
  }

  window.addEventListener("scroll", requestRender, { passive: true });
  window.addEventListener("resize", requestRender, { passive: true });
  window.addEventListener("load", requestRender, { once: true });
  window.addEventListener("pageshow", requestRender);
  document.addEventListener("load", requestRender, true);

  if ("ResizeObserver" in window) {
    const contentObserver = new ResizeObserver(requestRender);
    contentObserver.observe(document.documentElement);
    if (document.body) contentObserver.observe(document.body);
  }

  requestRender();
})();
