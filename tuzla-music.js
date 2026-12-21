/* Official Michael Jackson music video; load the third-party player only after an explicit user action. */
(() => {
  "use strict";
  const host=document.getElementById("tuzla-music-player");
  const button=document.getElementById("tuzla-music-play");
  const status=document.getElementById("tuzla-music-status");
  if(!host||!button||!status)return;
  const videoId="Zi_XLOBDo_Y";
  let started=false;
  button.addEventListener("click",()=>{
    if(started)return;
    started=true;
    const frame=document.createElement("iframe");
    frame.title="Michael Jackson — Billie Jean (Official Video)";
    frame.loading="eager";
    frame.allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
    frame.referrerPolicy="strict-origin-when-cross-origin";
    frame.allowFullscreen=true;
    frame.src="https://www.youtube-nocookie.com/embed/"+videoId+"?autoplay=1&playsinline=1&rel=0&modestbranding=1";
    host.replaceChildren(frame);
    host.classList.add("is-playing");
    status.textContent="Billie Jean · Michael Jackson — zvanični YouTube player. MP3 datoteka nije hostovana na stranici.";
  });
})();
