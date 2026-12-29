(() => {
  "use strict";
  const bar = document.getElementById("ny-progress");
  const fill = document.getElementById("ny-progress-fill");
  const value = document.getElementById("ny-progress-value");
  if (!bar || !fill) return;

  // The page journey is represented as the event's 4 km challenge.
  const TOTAL_KM = 4;
  const formatKm = (km) => km.toLocaleString("bs-BA", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

  // Keep the indicator completely dormant while the page is still loading.
  // This prevents image/font/layout shifts during refresh from moving the bar.
  const milestoneLayer = document.createElement("span");
  milestoneLayer.className = "ny-progress__milestones";
  milestoneLayer.setAttribute("aria-hidden", "true");
  const milestones = [1, 2, 3, 4].map((km) => {
    const marker = document.createElement("span");
    marker.className = "ny-progress__milestone";
    marker.style.left = km === TOTAL_KM ? "calc(100% - 2px)" : (km / TOTAL_KM * 100) + "%";
    milestoneLayer.appendChild(marker);
    return marker;
  });
  bar.insertBefore(milestoneLayer, value || null);

  let lastMilestone = null;
  let pageReady = document.readyState === "complete";
  let frame = 0;
  function render() {
    frame = 0;
    if (!pageReady) {
      bar.classList.remove("is-visible");
      fill.style.width = "0%";
      return;
    }
    const scrolling = document.scrollingElement || document.documentElement;
    // Use the browser's actual scrollable range, not a separately estimated page height.
    // clientHeight is more reliable than window.innerHeight on mobile browsers.
    const maxScroll = Math.max(0, scrolling.scrollHeight - scrolling.clientHeight);
    const position = Math.max(0, scrolling.scrollTop || window.scrollY || 0);
    const progress = maxScroll <= 0 ? 0 : Math.min(1, Math.max(0, position / maxScroll));
    const distanceKm = progress * TOTAL_KM;
    const roundedKm = Math.round(distanceKm * 100) / 100;

    bar.classList.toggle("is-visible", position > 0);
    fill.style.width = (progress * 100) + "%";
    bar.classList.toggle("is-finished", progress >= 1);
    const reachedMilestone = Math.min(TOTAL_KM, Math.floor(distanceKm + 1e-7));
    milestones.forEach((marker, index) => {
      const reached = index < reachedMilestone;
      marker.classList.toggle("is-reached", reached);
      if (lastMilestone !== null && reached && index + 1 > lastMilestone) {
        marker.classList.add("is-celebrating");
        window.setTimeout(() => marker.classList.remove("is-celebrating"), 950);
      }
    });
    lastMilestone = reachedMilestone;
    bar.setAttribute("aria-valuemin", "0");
    bar.setAttribute("aria-valuemax", String(TOTAL_KM));
    bar.setAttribute("aria-valuenow", String(roundedKm));
    bar.setAttribute("aria-valuetext", formatKm(distanceKm) + " od " + formatKm(TOTAL_KM) + " kilometara");

    if (value) value.textContent = "PREĐENO · " + formatKm(distanceKm) + " / " + formatKm(TOTAL_KM) + " km";
  }

  function requestRender() {
    if (!frame) frame = window.requestAnimationFrame(render);
  }

  window.addEventListener("scroll", requestRender, { passive: true });
  window.addEventListener("resize", requestRender, { passive: true });
  window.addEventListener("orientationchange", requestRender, { passive: true });
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", requestRender, { passive: true });
  }
  window.addEventListener("load", () => {
    pageReady = true;
    requestRender();
  }, { once: true });
  window.addEventListener("pageshow", () => {
    pageReady = true;
    requestRender();
  });
  document.addEventListener("load", requestRender, true);

  if ("ResizeObserver" in window) {
    const contentObserver = new ResizeObserver(requestRender);
    contentObserver.observe(document.documentElement);
    if (document.body) contentObserver.observe(document.body);
  }

  if (pageReady) requestRender();
})();
