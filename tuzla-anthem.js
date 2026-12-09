/* Autoplay attempt for the standalone Virtual Race anthem.
   Browsers may block audible autoplay; the native YouTube Play control remains available. */
(() => {
  "use strict";
  const wrap = document.getElementById("tuzla-anthem-player-wrap");
  const loading = document.getElementById("tuzla-anthem-loading");
  const status = document.getElementById("tuzla-anthem-status");
  if (!wrap || !loading) return;

  const videoId = "JkNcIGeDqgE";
  const player = document.createElement("iframe");
  player.title = "Himna Virtualne novogodišnje trke";
  player.loading = "eager";
  player.allow = "autoplay; encrypted-media; picture-in-picture; web-share";
  player.referrerPolicy = "strict-origin-when-cross-origin";
  player.allowFullscreen = true;

  player.addEventListener("load", () => {
    loading.remove();
    if (status) status.textContent = "Himna je spremna. Ako automatsko pokretanje nije dozvoljeno, pokreni je dugmetom Play.";
  }, { once: true });

  const params = new URLSearchParams({
    autoplay: "1",
    controls: "1",
    playsinline: "1",
    rel: "0",
    enablejsapi: "1"
  });
  player.src = `https://www.youtube-nocookie.com/embed/${videoId}?${params.toString()}`;
  wrap.append(player);
})();
