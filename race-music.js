(() => {
  "use strict";
  const VIDEO_ID = "_6ItzP5HjY0";
  const STORAGE_KEY = "vnt27-race-music-enabled";
  const player = document.createElement("section");
  player.className = "race-music-player";
  player.setAttribute("aria-label", "Muzika Virtualne novogodišnje trke");
  player.innerHTML = '<button type="button" class="race-music-toggle" aria-pressed="false" aria-label="Pokreni muziku">♫ <span>Muzika trke</span></button><span class="race-music-status" aria-live="polite">Dodirni za reprodukciju</span><div class="race-music-frame" hidden aria-hidden="true"></div>';
  document.body.append(player);
  const button = player.querySelector(".race-music-toggle");
  const status = player.querySelector(".race-music-status");
  const frameHost = player.querySelector(".race-music-frame");
  const styles = document.createElement("style");
  styles.textContent = '.race-music-player{position:fixed;right:16px;bottom:16px;z-index:9998;display:flex;align-items:center;gap:10px;padding:9px 12px;border:1px solid rgba(215,185,120,.48);border-radius:999px;background:rgba(10,27,48,.94);color:#f7f2e7;box-shadow:0 8px 28px rgba(0,0,0,.24);font:600 12px/1.3 Inter,system-ui,sans-serif}.race-music-toggle{border:0;border-radius:999px;padding:9px 13px;background:linear-gradient(135deg,#173b59,#126f70);color:#fff;font-weight:800;cursor:pointer}.race-music-status{max-width:150px;color:#d5e0ec}.race-music-frame{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}@media(max-width:600px){.race-music-player{right:10px;bottom:10px;max-width:calc(100vw - 20px);gap:7px;padding:7px 9px}.race-music-status{max-width:110px;font-size:10px}}@media(prefers-reduced-motion:reduce){.race-music-player{transition:none}}';
  document.head.append(styles);
  let enabled = false;
  function start() {
    if (enabled) return;
    enabled = true;
    const iframe = document.createElement("iframe");
    iframe.title = "Muzika trke";
    iframe.width = "1";
    iframe.height = "1";
    iframe.allow = "autoplay; encrypted-media";
    iframe.src = "https://www.youtube-nocookie.com/embed/" + VIDEO_ID + "?autoplay=1&loop=1&playlist=" + VIDEO_ID + "&controls=0&playsinline=1";
    frameHost.replaceChildren(iframe);
    frameHost.hidden = false;
    frameHost.setAttribute("aria-hidden", "true");
    button.setAttribute("aria-pressed", "true");
    button.setAttribute("aria-label", "Zaustavi muziku");
    button.querySelector("span").textContent = "Muzika uključena";
    status.textContent = "Reprodukcija";
    try { sessionStorage.setItem(STORAGE_KEY, "1"); } catch {}
  }
  function stop() {
    enabled = false;
    frameHost.replaceChildren();
    frameHost.hidden = true;
    button.setAttribute("aria-pressed", "false");
    button.setAttribute("aria-label", "Pokreni muziku");
    button.querySelector("span").textContent = "Muzika trke";
    status.textContent = "Dodirni za reprodukciju";
    try { sessionStorage.removeItem(STORAGE_KEY); } catch {}
  }
  button.addEventListener("click", () => enabled ? stop() : start());
  // Browsers block audible autoplay without a user gesture; a prior explicit
  // opt-in is remembered only for this tab and retried on subsequent page loads.
  try {
    if (sessionStorage.getItem(STORAGE_KEY) === "1") {
      status.textContent = "Dodirni za nastavak";
    }
  } catch {}
})();