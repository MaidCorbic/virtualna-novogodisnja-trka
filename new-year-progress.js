(() => {
  "use strict";
  const bar=document.getElementById("ny-progress");
  if(!bar)return;
  const fill=document.getElementById("ny-progress-fill");
  const runner=document.getElementById("ny-progress-runner");
  const value=document.getElementById("ny-progress-value");
  const stage=document.getElementById("ny-progress-stage");
  const bottom=document.getElementById("ny-progress-bottom");
  const reduceMotion=window.matchMedia("(prefers-reduced-motion: reduce)");
  let frame=0,lastStage="";
  let completionSeen=false;
  const stages=[
    {at:0,key:"POČETAK PUTOVANJA"},
    {at:25,key:"UPOZNAJ PRIČU"},
    {at:60,key:"SVE SMO BLIŽE CILJU"},
    {at:90,key:"NOVOGODIŠNJA ZAVRŠNICA"},
    {at:100,key:"PUTOVANJE ZAVRŠENO"}
  ];
  const translate=(s)=>window.raceTranslate?window.raceTranslate(s):s;
  function render(){
    frame=0;
    const doc=document.documentElement;
    const max=Math.max(0,doc.scrollHeight-window.innerHeight);
    const percent=max===0?0:Math.min(100,Math.max(0,Math.round((window.scrollY/max)*100)));
    const stageKey=[...stages].reverse().find(item=>percent>=item.at).key;
    fill.style.width=percent+"%";
    runner.style.left=percent+"%";
    value.innerHTML=percent+'<span>%</span>';
    bottom.style.width=percent+"%";
    bar.setAttribute("aria-valuenow",String(percent));
    bar.setAttribute("aria-valuetext",percent+"%");
    bar.setAttribute("aria-label",translate("NOVOGODIŠNJE PUTOVANJE")+": "+percent+"%");
    if(stageKey!==lastStage){stage.textContent=translate(stageKey);lastStage=stageKey;}
    const complete=percent===100;
    if(complete&&!completionSeen){bar.classList.remove("is-complete");void bar.offsetWidth;bar.classList.add("is-complete");completionSeen=true;}
    if(!complete){bar.classList.remove("is-complete");completionSeen=false;}
  }
  function requestRender(){if(!frame)frame=window.requestAnimationFrame(render);}
  window.addEventListener("scroll",requestRender,{passive:true});
  window.addEventListener("resize",requestRender,{passive:true});
  window.addEventListener("load",requestRender,{once:true});
  window.addEventListener("race-language-change",()=>{lastStage="";requestRender();});
  if(reduceMotion.matches)bar.classList.add("motion-reduced");
  requestRender();
})();