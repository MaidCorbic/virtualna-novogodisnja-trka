/* Playback-speed control for the embedded Tuzla tourism video. */
(() => {
  "use strict";
  const frame = document.getElementById("tuzla-video-frame");
  const speed = document.getElementById("tuzla-video-speed");
  if (!frame || !speed) return;

  let frameLoaded = false;
  const applySpeed = () => {
    if (!frameLoaded || !frame.contentWindow) return;
    const rate = Number(speed.value);
    if (!Number.isFinite(rate)) return;
    frame.contentWindow.postMessage(
      JSON.stringify({ event: "command", func: "setPlaybackRate", args: [rate] }),
      "*"
    );
  };

  frame.addEventListener("load", () => {
    frameLoaded = true;
    if (Number(speed.value) !== 1) applySpeed();
  });
  speed.addEventListener("change", applySpeed);
})();
