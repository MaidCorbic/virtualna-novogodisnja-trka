/* Load and play the anthem inside its own player window after an explicit user action. */
(() => {
  "use strict";
  const wrap = document.getElementById("tuzla-anthem-player-wrap");
  const loadButton = document.getElementById("tuzla-anthem-load");
  if (!wrap || !loadButton) return;

  const videoId = "JkNcIGeDqgE";
  let started = false;

  loadButton.addEventListener("click", () => {
    if (started) return;
    started = true;
    loadButton.disabled = true;
    loadButton.querySelector(".tuzla-anthem__load-label").textContent = "Otvaranje himne…";

    const player = document.createElement("iframe");
    player.title = "Himna Virtualne novogodišnje trke";
    player.loading = "eager";
    player.allow = "autoplay; encrypted-media; picture-in-picture; web-share";
    player.referrerPolicy = "strict-origin-when-cross-origin";
    player.allowFullscreen = true;

    player.addEventListener("load", () => {
      loadButton.remove();
      wrap.classList.add("is-loaded");
    }, { once: true });

    const params = new URLSearchParams({
      autoplay: "1",
      controls: "1",
      playsinline: "1",
      rel: "0"
    });
    player.src = `https://www.youtube-nocookie.com/embed/${videoId}?${params.toString()}`;
    wrap.append(player);
  }, { once: true });
})();