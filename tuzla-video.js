/* Click-to-load playback for the embedded Tuzla tourism video. */
(() => {
  "use strict";

  const frameWrap = document.getElementById("tuzla-video-frame-wrap");
  const loadButton = document.getElementById("tuzla-video-load");
  const speed = document.getElementById("tuzla-video-speed");
  const status = document.getElementById("tuzla-video-status");

  if (!frameWrap || !loadButton || !speed || !status) return;

  const videoId = "ClWG7HBEw1M";
  const videoTitle = "Tuzla i njena ljepota iz druge perspektive — Turistička zajednica grada Tuzla";
  const buttonLabel = loadButton.querySelector(".tuzla-video-load__label");
  let frame = null;
  let frameReady = false;

  const translate = (source) => (
    typeof window.raceTranslate === "function" ? window.raceTranslate(source) : source
  );

  const applySpeed = () => {
    if (!frameReady || !frame || !frame.contentWindow) return;

    const rate = Number(speed.value);
    if (!Number.isFinite(rate)) return;

    frame.contentWindow.postMessage(
      JSON.stringify({ event: "command", func: "setPlaybackRate", args: [rate] }),
      "https://www.youtube-nocookie.com"
    );
  };

  const loadVideo = () => {
    if (frame || loadButton.disabled) return;

    loadButton.disabled = true;
    loadButton.setAttribute("aria-busy", "true");
    buttonLabel.textContent = translate("Video se učitava…");
    status.textContent = translate("Video se učitava…");

    const player = document.createElement("iframe");
    frame = player;
    player.id = "tuzla-video-frame";
    player.title = videoTitle;
    player.loading = "eager";
    player.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
    player.referrerPolicy = "strict-origin-when-cross-origin";
    player.allowFullscreen = true;

    player.addEventListener("load", () => {
      frameReady = true;
      frameWrap.classList.add("is-loaded");
      loadButton.remove();
      speed.disabled = false;
      status.textContent = translate(
        "Video je spreman. Ako se reprodukcija ne pokrene, pritisni Play u YouTube playeru."
      );

      if (Number(speed.value) !== 1) window.setTimeout(applySpeed, 450);
    }, { once: true });

    player.addEventListener("error", () => {
      frameReady = false;
      frame = null;
      player.remove();
      loadButton.disabled = false;
      loadButton.removeAttribute("aria-busy");
      buttonLabel.textContent = translate("Učitaj i pokreni video");
      status.textContent = translate(
        "Video se nije mogao učitati. Provjeri vezu i pokušaj ponovo."
      );
      speed.disabled = true;
    }, { once: true });

    const params = new URLSearchParams({
      autoplay: "1",
      controls: "1",
      loop: "1",
      playlist: videoId,
      playsinline: "1",
      rel: "0",
      modestbranding: "1",
      enablejsapi: "1",
      origin: window.location.origin
    });

    player.src = `https://www.youtube-nocookie.com/embed/${videoId}?${params.toString()}`;
    frameWrap.append(player);
  };

  loadButton.addEventListener("click", loadVideo);
  speed.addEventListener("change", applySpeed);
})();
