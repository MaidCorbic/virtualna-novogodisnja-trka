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
    const max = Math.max(0, root.scrollHeight - window.innerHeight);
    const percent = max === 0 ? 0 : Math.min(100, Math.max(0, (window.scrollY / max) * 100));
    fill.style.width = percent + "%";
    bar.setAttribute("aria-valuenow", String(Math.round(percent)));
    bar.setAttribute("aria-valuetext", Math.round(percent) + "%");
    if (value) value.textContent = Math.round(percent) + "%";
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
  }
  requestRender();
})();