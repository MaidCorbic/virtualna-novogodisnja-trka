(() => {
  "use strict";
  const scene = document.querySelector("#footer-winter-scene");
  const sled = document.querySelector("#footer-sled-runner");
  if (!scene || !sled) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const saveData = Boolean(navigator.connection && navigator.connection.saveData);
  const starField = document.querySelector("#footer-winter-stars");
  const snowField = document.querySelector("#footer-winter-snow");\n  const updateSceneLabel = () => {\n    const lang = document.documentElement.lang || "bs";\n    const labels = { bs: "Mala novogodišnja zimska avantura", en: "A little New Year winter adventure", de: "Ein kleines winterliches Neujahrsabenteuer" };\n    scene.setAttribute("aria-label", labels[lang] || labels.bs);\n  };\n  window.addEventListener("race-language-change", updateSceneLabel);\n  updateSceneLabel();

  if (starField) {
    const fragment = document.createDocumentFragment();
    const starCount = window.matchMedia("(max-width: 600px)").matches ? 22 : 42;
    for (let i = 0; i < starCount; i += 1) {
      const star = document.createElement("i");
      star.className = "footer-winter-star";
      star.style.left = (2 + Math.random() * 96) + "%";
      star.style.top = (3 + Math.random() * 48) + "%";
      star.style.animationDelay = (-Math.random() * 4) + "s";
      fragment.appendChild(star);
    }
    starField.appendChild(fragment);
  }

  if (snowField && !reducedMotion && !saveData) {
    const fragment = document.createDocumentFragment();
    const flakeCount = window.matchMedia("(max-width: 600px)").matches ? 9 : 17;
    for (let i = 0; i < flakeCount; i += 1) {
      const flake = document.createElement("i");
      flake.className = "footer-winter-flake";
      flake.textContent = i % 3 === 0 ? "✦" : "·";
      flake.style.left = (Math.random() * 100) + "%";
      flake.style.animationDuration = (8 + Math.random() * 10) + "s";
      flake.style.animationDelay = (-Math.random() * 16) + "s";
      flake.style.setProperty("--snow-drift", (Math.random() * 70 - 35) + "px");
      flake.style.fontSize = (7 + Math.random() * 9) + "px";
      fragment.appendChild(flake);
    }
    snowField.appendChild(fragment);
  }

  if (reducedMotion) {
    sled.style.left = "48%";
    sled.style.top = "59%";
    return;
  }

  let visible = false;
  let frame = 0;
  let startTime = 0;
  let pauseUntil = 0;
  const duration = 10800;
  const pauseDuration = 1100;

  const animate = (now) => {
    if (!visible || document.hidden) {
      frame = 0;
      return;
    }
    if (!startTime) startTime = now;
    if (pauseUntil && now < pauseUntil) {
      frame = window.requestAnimationFrame(animate);
      return;
    }
    if (pauseUntil && now >= pauseUntil) {
      pauseUntil = 0;
      startTime = now;
    }

    const progress = Math.min(1, (now - startTime) / duration);
    const x = -12 + progress * 124;
    const y = 19 + progress * 59 - Math.sin(Math.PI * progress) * 12;
    const slope = (59 - 12 * Math.PI * Math.cos(Math.PI * progress)) / 124;
    const angle = Math.atan(slope) * (180 / Math.PI);
    sled.style.left = x + "%";
    sled.style.top = y + "%";
    sled.style.transform = "translate(-50%, -50%) rotate(" + angle + "deg)";

    if (progress >= 1) {
      pauseUntil = now + pauseDuration;
      startTime = 0;
    }
    frame = window.requestAnimationFrame(animate);
  };

  const start = () => {
    if (visible && !document.hidden && !frame) frame = window.requestAnimationFrame(animate);
  };
  const stop = () => {
    if (frame) window.cancelAnimationFrame(frame);
    frame = 0;
  };

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
      if (visible) start();
      else stop();
    }, { threshold: 0.08 });
    observer.observe(scene);
  } else {
    visible = true;
    start();
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
    else start();
  });
  window.addEventListener("pagehide", stop, { once: true });
})();