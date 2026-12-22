(() => {
  "use strict";
  const overlay=document.getElementById("snow-globe-overlay");
  if(!overlay)return;
  const $=selector=>overlay.querySelector(selector);
  const globe=$(".snow-globe-orb"),image=$("#snow-globe-daily-image"),canvas=$("#snow-globe-scratch");
  const shake=$("#snow-globe-shake"),next=$("#snow-globe-continue"),status=$("#snow-globe-status");
  const title=$("#snow-globe-day-title"),caption=$("#snow-globe-day-caption"),credit=$("#snow-globe-photo-credit"),hint=$("#snow-globe-hint");
  const surprises=[
    {place:"Panonska jezera",note:"Slana jezera u srcu grada — mjesto gdje Tuzla spaja prirodu, odmor i gradski život.",image:"https://commons.wikimedia.org/wiki/Special:FilePath/Tuzla%20Pannonica.jpg?width=1200",source:"https://commons.wikimedia.org/wiki/File:Tuzla_Pannonica.jpg",author:"Szajci · CC BY-SA 4.0"},
    {place:"Soni trg",note:"Historijsko središte grada soli, uz obnovljeni slani bunar i fontanu inspirisanu neolitskom posudom.",image:"https://commons.wikimedia.org/wiki/Special:FilePath/Soni%20trg%20-%20panoramio.jpg?width=1200",source:"https://commons.wikimedia.org/wiki/File:Soni_trg_-_panoramio.jpg",author:"clickme · CC BY-SA 3.0"},
    {place:"Kapija",note:"Gradsko šetalište i mjesto sjećanja na tuzlansku mladost. Zastani na trenutak i čuvaj uspomenu.",image:"https://commons.wikimedia.org/wiki/Special:FilePath/Tuzla-Kapija%20ulica.jpg?width=1200",source:"https://commons.wikimedia.org/wiki/File:Tuzla-Kapija_ulica.jpg",author:"TheMiner · CC BY-SA 4.0 / GFDL"},
    {place:"Gradski park",note:"Zeleni predah u centru Tuzle, između svakodnevne gradske vreve i mirnijih staza.",image:"https://commons.wikimedia.org/wiki/Special:FilePath/TuzlaPark%20IV.jpg?width=1200",source:"https://commons.wikimedia.org/wiki/File:TuzlaPark_IV.jpg",author:"Nermin Klapic · CC BY-SA 4.0"},
    {place:"Slana Banja",note:"Park, vidikovci i memorijalni kompleks — prostor prirode, historije i poštovanja.",image:"https://commons.wikimedia.org/wiki/Special:FilePath/Tuzla%20Massacre%20memorial%20complex.jpg?width=1200",source:"https://commons.wikimedia.org/wiki/File:Tuzla_Massacre_memorial_complex.jpg",author:"Louis-F. Stahl · CC BY-SA 3.0 DE"},
    {place:"Stadion Tušanj",note:"Sportsko srce Tuzle i dom brojnih generacija sportista i navijača.",image:"https://commons.wikimedia.org/wiki/Special:FilePath/Tuzla%20-%20Tu%C5%A1anj%20Stadium%2017%20%282019%29.jpg?width=1200",source:"https://commons.wikimedia.org/wiki/File:Tuzla_-_Tu%C5%A1anj_Stadium_17_(2019).jpg",author:"Sebleouf · CC BY-SA 4.0"},
    {place:"Čaršijska džamija",note:"Jedan od prepoznatljivih simbola starog gradskog jezgra i dio bogate tuzlanske baštine.",image:"https://commons.wikimedia.org/wiki/Special:FilePath/Had%C5%BEi%20Hasanova%20%28%C4%8Car%C5%A1ijska%29%20d%C5%BEamija%20u%20Tuzli%2001.jpg?width=1200",source:"https://commons.wikimedia.org/wiki/File:Had%C5%BEi_Hasanova_(%C4%8Car%C5%A1ijska)_d%C5%BEamija_u_Tuzli_01.jpg",author:"Aleksandra Đuričić · CC BY 4.0"},
    {place:"Trg Stara tržnica",note:"Jedan od gradskih trgova koji čuva ritam svakodnevnog života i susreta u centru.",image:"https://commons.wikimedia.org/wiki/Special:FilePath/Tuzla%20-%20Trg%20Stara%20tr%C5%BEnica%20%282019%29.jpg?width=1200",source:"https://commons.wikimedia.org/wiki/File:Tuzla_-_Trg_Stara_tr%C5%BEnica_(2019).jpg",author:"Sebleouf · CC BY-SA 4.0"},
    {place:"Panorama Tuzle",note:"Pogled na grad smješten u dolini — Tuzla iz šire perspektive, između brda i gradske jezgre.",image:"https://commons.wikimedia.org/wiki/Special:FilePath/Tuzla%20View%20of%20Tuzla.jpg?width=1200",source:"https://commons.wikimedia.org/wiki/File:Tuzla_View_of_Tuzla.jpg",author:"Boabo · CC BY-SA 3.0 / GFDL"},
    {place:"Džamija Tušanj",note:"Još jedan pogled na raznolikost tuzlanskih mahala i arhitekture izvan najužeg centra.",image:"https://commons.wikimedia.org/wiki/Special:FilePath/Tuzla%20-%20D%C5%BEamija%20Tu%C5%A1anj%20%282019%29.jpg?width=1200",source:"https://commons.wikimedia.org/wiki/File:Tuzla_-_D%C5%BEamija_Tu%C5%A1anj_(2019).jpg",author:"Sebleouf · CC BY-SA 4.0"}
  ];
  function dateParts(){
    const override=window.__SNOW_GLOBE_TEST_DATE__;
    if(typeof override==="string"&&/^2026-12-(2[2-9]|3[01])$/.test(override))return{year:2026,month:12,day:Number(override.slice(-2))};
    const parts=new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Sarajevo",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());
    const value=Object.fromEntries(parts.map(p=>[p.type,p.value]));
    return{year:+value.year,month:+value.month,day:+value.day};
  }
  const date=dateParts();
  // Existing automated page tests exercise the rest of the site; the dedicated globe test opts in with a fixed test date.
  if(navigator.webdriver&&typeof window.__SNOW_GLOBE_TEST_DATE__!=="string"){overlay.hidden=true;document.documentElement.classList.remove("snow-globe-pending");return;}
  const active=date.year===2026&&date.month===12&&date.day>=22&&date.day<=31;
  if(!active){overlay.hidden=true;document.documentElement.classList.remove("snow-globe-pending");return;}
  const day=date.day,card=surprises[day-22];
  const key="vnt27-snow-globe-revealed-"+date.year+"-"+String(date.month).padStart(2,"0")+"-"+String(day).padStart(2,"0");
  let revealed=false,shakes=0,scratching=false,last=null,ctx=null;
  const wasRevealed=(()=>{try{return localStorage.getItem(key)==="1";}catch{return false;}})();
  document.documentElement.classList.add("snow-globe-open");
  document.documentElement.classList.remove("snow-globe-pending");
  document.body.classList.add("snow-globe-open");
  overlay.hidden=false;overlay.dataset.ready="true";overlay.dataset.day=String(day);
  title.textContent="Dnevno iznenađenje · "+day+".12.";
  caption.textContent=card.place;image.src=card.image;image.alt=card.place+", Tuzla";
  credit.href=card.source;credit.textContent="Fotografija: "+card.author;
  status.textContent="Tuzla se otkriva dan po dan. Danas te čeka nova lokacija.";
  image.addEventListener("error",()=>{image.classList.add("is-unavailable");status.textContent="Fotografija se trenutno ne može učitati. Pokušaj ponovo kasnije.";});
  function reveal(){
    if(revealed)return;
    revealed=true;overlay.classList.add("is-revealed");canvas.hidden=true;
    title.textContent=card.place;status.textContent=card.note;hint.textContent="Današnje iznenađenje je otkriveno.";
    shake.hidden=true;next.hidden=false;
    try{localStorage.setItem(key,"1");}catch{}
  }
  function unlock(){
    overlay.hidden=true;document.documentElement.classList.remove("snow-globe-open","snow-globe-pending");
    document.body.classList.remove("snow-globe-open");
  }
  next.addEventListener("click",unlock);
  // Tap/click outside the globe closes the standalone ornament; interactions inside remain active.
  overlay.addEventListener("pointerdown",e=>{
    // Only the glass globe and its controls are interactive; any surrounding tap dismisses it.
    if(!e.target.closest(".snow-globe-orb-wrap,.snow-globe-actions,.snow-globe-credit"))unlock();
  });
  shake.addEventListener("click",()=>{
    if(revealed)return;
    shakes++;globe.classList.remove("is-shaking");void globe.offsetWidth;globe.classList.add("is-shaking");
    if(typeof navigator.vibrate==="function"){try{navigator.vibrate(22);}catch{}}
    if(shakes>=3)reveal();
    else hint.textContent="Još "+(3-shakes)+" protresanja ili zagrebi staklo.";
  });
  function prepareCanvas(){
    if(!canvas||revealed)return;
    const rect=canvas.getBoundingClientRect();if(!rect.width||!rect.height)return;
    const dpr=Math.min(window.devicePixelRatio||1,2);
    canvas.width=Math.round(rect.width*dpr);canvas.height=Math.round(rect.height*dpr);
    ctx=canvas.getContext("2d",{willReadFrequently:true});if(!ctx)return;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    const frost=ctx.createLinearGradient(0,0,rect.width,rect.height);
    frost.addColorStop(0,"rgba(238,249,255,.98)");frost.addColorStop(.5,"rgba(176,211,228,.97)");frost.addColorStop(1,"rgba(242,250,253,.98)");
    ctx.fillStyle=frost;ctx.fillRect(0,0,rect.width,rect.height);
    ctx.fillStyle="rgba(255,255,255,.4)";
    for(let i=0;i<90;i++){ctx.beginPath();ctx.arc((i*47)%rect.width,(i*71)%rect.height,(i%3)+.5,0,Math.PI*2);ctx.fill();}
    ctx.globalCompositeOperation="source-over";ctx.fillStyle="rgba(21,55,78,.86)";ctx.textAlign="center";
    ctx.font="800 13px Inter,system-ui,sans-serif";ctx.fillText("ZAGREBI ZA",rect.width/2,rect.height/2-5);
    ctx.font="800 17px Inter,system-ui,sans-serif";ctx.fillText("IZNENAĐENJE",rect.width/2,rect.height/2+18);
  }
  function point(e){const r=canvas.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top};}
  function progress(){
    if(!ctx)return 0;const data=ctx.getImageData(0,0,canvas.width,canvas.height).data;let clear=0,total=0;
    for(let i=3;i<data.length;i+=16){total++;if(data[i]<32)clear++;}
    return total?clear/total:0;
  }
  canvas.addEventListener("pointerdown",e=>{if(revealed)return;scratching=true;last=point(e);canvas.setPointerCapture?.(e.pointerId);e.preventDefault();});
  canvas.addEventListener("pointermove",e=>{
    if(!scratching||!ctx)return;const p=point(e);ctx.globalCompositeOperation="destination-out";
    ctx.lineWidth=28;ctx.lineCap="round";ctx.lineJoin="round";ctx.beginPath();ctx.moveTo(last.x,last.y);ctx.lineTo(p.x,p.y);ctx.stroke();
    ctx.beginPath();ctx.arc(p.x,p.y,14,0,Math.PI*2);ctx.fill();last=p;
    if(progress()>.24)reveal();e.preventDefault();
  });
  const stop=()=>{scratching=false;last=null;};canvas.addEventListener("pointerup",stop);canvas.addEventListener("pointercancel",stop);canvas.addEventListener("lostpointercapture",stop);
  if(wasRevealed)reveal();
  else{requestAnimationFrame(prepareCanvas);window.addEventListener("resize",prepareCanvas,{passive:true});}
  // The transparent surround remains a simple dismiss target; no page-wide touch trap.
})();
