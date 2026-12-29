(() => {
  "use strict";

  const translations = {
    bs: {
      offline: "Nema internet veze. Neke funkcije trenutno nisu dostupne.",
      online: "Internet veza je ponovo uspostavljena.",
      close: "Zatvori fotografiju",
      photo: "Uvećani prikaz fotografije"
    },
    en: {
      offline: "No internet connection. Some features are temporarily unavailable.",
      online: "Your internet connection is back.",
      close: "Close photo",
      photo: "Enlarged photo view"
    },
    de: {
      offline: "Keine Internetverbindung. Einige Funktionen sind vorübergehend nicht verfügbar.",
      online: "Die Internetverbindung ist wiederhergestellt.",
      close: "Foto schließen",
      photo: "Vergrößerte Fotoansicht"
    }
  };

  const copy = () => translations[document.documentElement.lang] || translations.bs;
  let notice = null;
  let onlineTimer = 0;
  let wasOffline = !navigator.onLine;

  const showConnectionNotice = (state) => {
    if (!notice) {
      notice = document.createElement("div");
      notice.className = "vnt-connection-notice";
      notice.setAttribute("role", "status");
      notice.setAttribute("aria-live", "polite");
      notice.setAttribute("aria-atomic", "true");
      document.body.append(notice);
    }
    window.clearTimeout(onlineTimer);
    notice.dataset.state = state;
    notice.textContent = state === "offline" ? copy().offline : copy().online;
    notice.hidden = false;
    if (state === "online") {
      onlineTimer = window.setTimeout(() => {
        if (notice) notice.hidden = true;
      }, 3600);
    }
  };

  window.addEventListener("offline", () => {
    wasOffline = true;
    showConnectionNotice("offline");
  });
  window.addEventListener("online", () => {
    if (wasOffline) showConnectionNotice("online");
    wasOffline = false;
  });
  window.addEventListener("race-language-change", () => {
    if (notice && !notice.hidden) {
      notice.textContent = notice.dataset.state === "offline" ? copy().offline : copy().online;
    }
  });
  if (!navigator.onLine) showConnectionNotice("offline");

  let viewer = null;
  let viewerImage = null;
  let viewerCaption = null;
  let lastFocused = null;
  let previousOverflow = "";

  const ensureViewer = () => {
    if (viewer) return;
    viewer = document.createElement("div");
    viewer.className = "vnt-photo-viewer";
    viewer.hidden = true;
    viewer.setAttribute("role", "dialog");
    viewer.setAttribute("aria-modal", "true");
    viewer.setAttribute("aria-label", copy().photo);

    const close = document.createElement("button");
    close.className = "vnt-photo-viewer__close";
    close.type = "button";
    close.setAttribute("aria-label", copy().close);
    close.textContent = "×";

    viewerImage = document.createElement("img");
    viewerImage.className = "vnt-photo-viewer__image";
    viewerImage.alt = "";

    viewerCaption = document.createElement("p");
    viewerCaption.className = "vnt-photo-viewer__caption";

    viewer.append(close, viewerImage, viewerCaption);
    document.body.append(viewer);
    close.addEventListener("click", closeViewer);
    viewer.addEventListener("click", (event) => {
      if (event.target === viewer) closeViewer();
    });
  };

  function closeViewer() {
    if (!viewer || viewer.hidden) return;
    viewer.hidden = true;
    viewerImage.removeAttribute("src");
    document.body.style.overflow = previousOverflow;
    lastFocused?.focus?.({ preventScroll: true });
  }

  const openViewer = (image) => {
    if (!(image instanceof HTMLImageElement) || !image.currentSrc && !image.src) return;
    ensureViewer();
    lastFocused = image;
    previousOverflow = document.body.style.overflow;
    viewerImage.src = image.currentSrc || image.src;
    viewerImage.alt = image.alt || copy().photo;
    viewerCaption.textContent = image.alt || "";
    viewer.setAttribute("aria-label", copy().photo);
    viewer.querySelector(".vnt-photo-viewer__close").setAttribute("aria-label", copy().close);
    viewer.hidden = false;
    document.body.style.overflow = "hidden";
    viewer.querySelector(".vnt-photo-viewer__close").focus({ preventScroll: true });
  };

  document.addEventListener("click", (event) => {
    const image = event.target.closest?.(
      "#activity-evidence-preview-content img, #activity-gallery img, #activity-feed img, .participant-activity-item img"
    );
    if (!image) return;
    event.preventDefault();
    openViewer(image);
  });

  document.addEventListener("keydown", (event) => {
    if (viewer && !viewer.hidden) {
      if (event.key === "Escape") {
        event.preventDefault();
        closeViewer();
      }
      return;
    }
    if ((event.key === "Enter" || event.key === " ") &&
        event.target instanceof HTMLImageElement &&
        event.target.matches("#activity-evidence-preview-content img, #activity-gallery img, #activity-feed img, .participant-activity-item img")) {
      event.preventDefault();
      openViewer(event.target);
    }
  });

  const prepareImages = (root = document) => {
    root.querySelectorAll?.(
      "#activity-evidence-preview-content img, #activity-gallery img, #activity-feed img, .participant-activity-item img"
    ).forEach((image) => {
      if (image.dataset.vntPhotoViewerReady === "true") return;
      image.dataset.vntPhotoViewerReady = "true";
      image.tabIndex = 0;
      image.setAttribute("role", "button");
      image.setAttribute("aria-label", (image.alt || copy().photo) + " — " + copy().photo);
    });
  };

  prepareImages();
  const imageObserver = new MutationObserver((records) => {
    records.forEach((record) => record.addedNodes.forEach((node) => {
      if (node instanceof Element) {
        if (node.matches("img")) prepareImages(node.parentElement || document);
        else prepareImages(node);
      }
    }));
  });
  imageObserver.observe(document.body, { childList: true, subtree: true });
  window.addEventListener("race-language-change", () => prepareImages());
})();