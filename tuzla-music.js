/* Single-song Tuzla music player. Playback starts only after an explicit tap/click. */
(() => {
  "use strict";
  const host=document.getElementById("tuzla-music-player");
  const button=document.getElementById("tuzla-music-play");
  const status=document.getElementById("tuzla-music-status");
  if(!host||!button||!status)return;
  const videoId="JkNcIGeDqgE";
  let started=false;
  button.addEventListener("click",()=>{
    if(started)return;
    started=true;
    const frame=document.createElement("iframe");
    frame.title="Muzika Tuzle — pjesma za Virtualnu novogodišnju trku";
    frame.loading="eager";
    frame.allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
    frame.referrerPolicy="strict-origin-when-cross-origin";
    frame.allowFullscreen=true;
    frame.src="https://www.youtube-nocookie.com/embed/"+videoId+"?autoplay=1&playsinline=1&rel=0&modestbranding=1";
    host.replaceChildren(frame);
    host.classList.add("is-playing");
    status.textContent="Ako reprodukcija ne počne, koristi Play u YouTube playeru.";
  });
})();
