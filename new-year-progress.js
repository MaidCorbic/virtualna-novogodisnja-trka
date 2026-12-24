(() => {
  "use strict";
  const bar = document.getElementById("ny-progress");
  const fill = document.getElementById("ny-progress-fill");
  const value = document.getElementById("ny-progress-value");
  if (!bar || !fill) return;

  let frame = 0;
  function render() {
    frame = 0;
    const root = document.documentElement;
    const scrolling = document.scrollingElement || root;
    const pageHeight = Math.max(root.scrollHeight, document.body ? document.body.scrollHeight : 0);
    const max = Math.max(0, pageHeight - window.innerHeight);
    const position = Math.max(0, scrolling.scrollTop || window.scrollY || 0);
    const percent = max === 0 ? 0 : Math.min(100, Math.max(0, (position / max) * 100));
    const rounded = Math.round(percent);
    bar.classList.toggle("is-visible", position > 0);
    fill.style.width = percent + "%";
    bar.setAttribute("aria-valuenow", String(rounded));
    bar.setAttribute("aria-valuetext", rounded + "%");
    if (value) value.textContent = rounded + "%";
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