(function () {
  "use strict";
  function prepareImage(img) {
    if (!(img instanceof HTMLImageElement) || img.dataset.galleryPrepared === "true") return;
    img.dataset.galleryPrepared = "true";
    img.loading = "lazy";
    img.decoding = "async";
    img.fetchPriority = "low";
    img.addEventListener("load", function () { img.classList.add("gallery-image-loaded"); }, { once: true });
    img.addEventListener("error", function () { img.classList.add("gallery-image-error"); }, { once: true });
  }
  function observeGallery() {
    var root = document.querySelector("#activity-gallery");
    if (!root || root.dataset.state === "paused") return;
    var grid = root.querySelector("[data-gallery-grid]");
    if (!grid || grid.dataset.imageObserverReady === "true") return;
    grid.dataset.imageObserverReady = "true";
    grid.querySelectorAll("img").forEach(prepareImage);
    var observer = new MutationObserver(function (records) {
      records.forEach(function (record) {
        record.addedNodes.forEach(function (node) {
          if (!(node instanceof Element)) return;
          if (node.matches("img")) prepareImage(node);
          node.querySelectorAll("img").forEach(prepareImage);
        });
      });
    });
    observer.observe(grid, { childList: true, subtree: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", observeGallery, { once: true });
  else observeGallery();
})();
