/* Discourage casual saving/dragging of site imagery on touch and desktop.
   This is a UI deterrent only; public assets remain technically accessible. */
(() => {
  "use strict";
  const protectedTarget = (target) => {
    if (!(target instanceof Element)) return false;
    return Boolean(target.closest(".hero, img, picture, figure"));
  };

  document.addEventListener("contextmenu", (event) => {
    if (protectedTarget(event.target)) event.preventDefault();
  }, { capture: true });

  document.addEventListener("dragstart", (event) => {
    const image = event.target instanceof Element ? event.target.closest("img, picture") : null;
    if (image || protectedTarget(event.target)) event.preventDefault();
  }, { capture: true });

  document.addEventListener("selectstart", (event) => {
    if (event.target instanceof Element && event.target.closest(".hero img, .hero picture")) {
      event.preventDefault();
    }
  }, { capture: true });
})();
