/* Lazy YouTube playback for the Virtual Race anthem: no iframe until deliberate click. */
(() => {
  "use strict";
  const wrap = document.getElementById("tuzla-anthem-player-wrap");
  const button = document.getElementById("tuzla-anthem-load");
  const status = document.getElementById("tuzla-anthem-status");
  if (!wrap || !button || !status) return;
  const videoId = "DvyW8oVLUcY";
  const label = button.querySelector(".tuzla-anthem__load-label");
  let frame = null;
  const translate = (source) => typeof window.raceTranslate === "function" ? window.raceTranslate(source) : source;
  const loadAndPlay = () => {
    if (frame || button.disabled) return;
    button.disabled = true;
    button.setAttribute("aria-busy", "true");
    label.textContent = translate("Himna se učitava…");
    status.textContent = translate("YouTube player se učitava nakon tvog odabira.");
    const player = document.createElement("iframe");
    frame = player;
    player.title = translate("Grad na zrnu soli — himna virtualne trke");
    player.loading = "eager";
    player.allow = "accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; web-share";
    player.referrerPolicy = "strict-origin-when-cross-origin";
    player.allowFullscreen = true;
    player.addEventListener("load", () => {
      button.remove();
      status.textContent = translate("Himna je učitana. Kontrole reprodukcije dostupne su u YouTube playeru.");
    }, { once: true });
    player.addEventListener("error", () => {
      frame = null; player.remove(); button.disabled = false; button.removeAttribute("aria-busy");
      label.textContent = translate("Pokušaj ponovo");
      status.textContent = translate("Himna se nije mogla učitati. Provjeri vezu i pokušaj ponovo.");
    }, { once: true });
    const params = new URLSearchParams({ autoplay:"1", controls:"1", playsinline:"1", rel:"0", modestbranding:"1" });
    player.src = `https://www.youtube-nocookie.com/embed/${videoId}?${params.toString()}`;
    wrap.append(player);
  };
  button.addEventListener("click", loadAndPlay);
})();
