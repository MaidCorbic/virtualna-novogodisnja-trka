/* Responsive two-track YouTube playlist. Playback starts only after a user action. */
(() => {
  "use strict";
  const section=document.getElementById("tuzla-anthem");
  const host=document.getElementById("tuzla-anthem-player-wrap");
  const status=document.getElementById("tuzla-playlist-status");
  const startButton=document.getElementById("tuzla-playlist-start");
  const previous=document.getElementById("tuzla-playlist-prev");
  const next=document.getElementById("tuzla-playlist-next");
  const counter=document.getElementById("tuzla-playlist-counter");
  const tracks=Array.from(document.querySelectorAll(".tuzla-playlist-track"));
  if(!section||!host||!status||!startButton||!previous||!next||!counter||tracks.length!==2)return;

  const ids=["Vp7_Bjuuxm0","_0cYWopeKws"];
  let player=null;
  let playerCreated=false;
  let activeIndex=0;
  let sectionVisible=false;
  let apiPromise=null;

  const setStatus=(message)=>{status.textContent=message;};
  const updateSelection=()=>{
    tracks.forEach((track,index)=>{
      const active=index===activeIndex;
      track.classList.toggle("is-active",active);
      track.setAttribute("aria-pressed",String(active));
    });
    counter.textContent=(activeIndex+1)+" / "+ids.length;
    previous.disabled=activeIndex===0;
    next.disabled=activeIndex===ids.length-1;
  };
  const loadApi=()=>{
    if(window.YT&&window.YT.Player)return Promise.resolve();
    if(apiPromise)return apiPromise;
    apiPromise=new Promise((resolve,reject)=>{
      const prior=window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady=()=>{
        if(typeof prior==="function")prior();
        resolve();
      };
      const script=document.createElement("script");
      script.src="https://www.youtube.com/iframe_api";
      script.async=true;
      script.onerror=()=>reject(new Error("YouTube player nije dostupan."));
      document.head.append(script);
    });
    return apiPromise;
  };
  const showAutoplayFallback=()=>{
    startButton.hidden=false;
    startButton.textContent="Pokreni muziku";
    setStatus("Dodirni „Pokreni muziku“ kada želiš početi slušati.");
  };
  const createPlayer=async()=>{
    if(playerCreated||!sectionVisible)return;
    playerCreated=true;
    setStatus("Učitavamo playlistu…");
    try{
      await loadApi();
      const loading=document.getElementById("tuzla-anthem-loading");
      if(loading)loading.remove();
      player=new YT.Player(host,{
        width:"100%",
        height:"100%",
        videoId:ids[0],
        playerVars:{
          autoplay:0,controls:0,disablekb:1,fs:0,iv_load_policy:3,
          loop:1,playlist:ids.slice(1).join(","),playsinline:1,rel:0,
          enablejsapi:1,origin:window.location.origin
        },
        events:{
          onReady:()=>{
            startButton.hidden=false;
            startButton.textContent="Pokreni muziku";
            setStatus("Playlist je spremna. Muzika se neće pokrenuti automatski.");
          },
          onStateChange:(event)=>{
            if(event.data===YT.PlayerState.PLAYING){
              startButton.hidden=true;
              const id=event.target.getVideoData().video_id;
              const index=ids.indexOf(id);
              if(index>=0){activeIndex=index;updateSelection();}
              setStatus("Sada svira video "+(activeIndex+1)+" od "+ids.length+".");
            }
          },
          onAutoplayBlocked:showAutoplayFallback,
          onError:()=>{
            setStatus("Ovaj video trenutno nije dostupan za ugrađenu reprodukciju. Odaberi drugi video.");
            startButton.hidden=false;
            startButton.textContent="Pokreni muziku";
          }
        }
      });
    }catch(error){
      playerCreated=false;
      setStatus("YouTube player se nije mogao učitati. Provjeri internet vezu i osvježi stranicu.");
      startButton.hidden=false;
    }
  };
  const selectTrack=(index)=>{
    activeIndex=Math.max(0,Math.min(ids.length-1,index));
    updateSelection();
    if(!player){if(sectionVisible)createPlayer();return;}
    player.loadPlaylist(ids,activeIndex,0);
    startButton.hidden=true;
    setStatus("Učitavamo video "+(activeIndex+1)+"…");
  };
  tracks.forEach((track)=>track.addEventListener("click",()=>{
    const index=Number(track.dataset.trackIndex);
    if(Number.isInteger(index))selectTrack(index);
  }));
  previous.addEventListener("click",()=>selectTrack(activeIndex-1));
  next.addEventListener("click",()=>selectTrack(activeIndex+1));
  startButton.addEventListener("click",()=>{
    if(!player){sectionVisible=true;createPlayer();return;}
    player.unMute();
    player.setVolume(100);
    player.playVideo();
    startButton.hidden=true;
    setStatus("Pokrećemo reprodukciju…");
  });

  updateSelection();
  if("IntersectionObserver"in window){
    const observer=new IntersectionObserver((entries)=>{
      const entry=entries[0];
      sectionVisible=Boolean(entry&&entry.isIntersecting&&entry.intersectionRatio>=.5);
      if(sectionVisible)createPlayer();
    },{threshold:[.5]});
    observer.observe(host);
  }else{
    const check=()=>{
      const rect=host.getBoundingClientRect();
      sectionVisible=rect.top<innerHeight&&rect.bottom>0;
      if(sectionVisible)createPlayer();
    };
    window.addEventListener("scroll",check,{passive:true});
    check();
  }
})();