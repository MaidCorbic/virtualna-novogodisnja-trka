(() => {
  "use strict";
  const root = document.querySelector("#new-year-countdown");
  const panel = document.querySelector(".new-year-countdown__panel");
  if (!root || !panel) return;

  const target = new Date(root.dataset.target).getTime();
  const fields = {
    days: root.querySelector("[data-ny-days]"),
    hours: root.querySelector("[data-ny-hours]"),
    minutes: root.querySelector("[data-ny-minutes]"),
    seconds: root.querySelector("[data-ny-seconds]")
  };
  const finalMessage = panel.querySelector("[data-ny-final]");
  const copy = panel.querySelector("[data-ny-copy]");
  const title = panel.querySelector("[data-ny-title]");
  const eyebrow = panel.querySelector("[data-ny-eyebrow]");
  const labels = {
    bs: { eyebrow:"NOVA GODINA · 2027", title:"Odbrojavamo do <em>ponoći.</em>", copy:"Još malo do novog početka. Dočekajmo 2027. zajedno iz Tuzle!", units:["DANA","SATI","MINUTA","SEKUNDI"], final:"SRETNA NOVA 2027. GODINA!", aria:"Odbrojavanje do Nove godine" },
    en: { eyebrow:"NEW YEAR · 2027", title:"Counting down to <em>midnight.</em>", copy:"A new beginning is almost here. Welcome 2027 with us from Tuzla!", units:["DAYS","HOURS","MINUTES","SECONDS"], final:"HAPPY NEW YEAR 2027!", aria:"Countdown to the New Year" },
    de: { eyebrow:"NEUJAHR · 2027", title:"Der Countdown bis <em>Mitternacht.</em>", copy:"Ein neuer Anfang ist nah. Begrüße 2027 mit uns aus Tuzla!", units:["TAGE","STUNDEN","MINUTEN","SEKUNDEN"], final:"FROHES NEUES JAHR 2027!", aria:"Countdown bis Neujahr" }
  };
  const unitLabels = ["[data-ny-days-label]","[data-ny-hours-label]","[data-ny-minutes-label]","[data-ny-seconds-label]"];
  function applyLanguage() {
    const lang = document.documentElement.lang || "bs";
    const t = labels[lang] || labels.bs;
    eyebrow.textContent = t.eyebrow;
    title.innerHTML = t.title;
    copy.textContent = t.copy;
    finalMessage.textContent = t.final;
    root.setAttribute("aria-label",t.aria);
    unitLabels.forEach((selector,i) => { const el=root.querySelector(selector); if(el) el.textContent=t.units[i]; });
  }
  function update() {
    const remaining = Math.max(0,target-Date.now());
    const total = Math.floor(remaining/1000);
    const values = {
      days:Math.floor(total/86400),
      hours:Math.floor((total%86400)/3600),
      minutes:Math.floor((total%3600)/60),
      seconds:total%60
    };
    Object.keys(fields).forEach(key => { if(fields[key]) fields[key].textContent=String(values[key]).padStart(2,"0"); });
    if(remaining<=0) {
      finalMessage.hidden=false;
      copy.hidden=true;
      Object.values(fields).forEach(el=>{if(el) el.textContent="00";});
      celebrating=true;
      startFireworks();
      return false;
    }
    return true;
  }

  const canvas = document.getElementById("new-year-fireworks");
  const ctx = canvas && canvas.getContext ? canvas.getContext("2d",{alpha:true}) : null;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const mobile = window.matchMedia("(max-width: 760px)");
  let width=0,height=0,raf=0,lastBurst=0,bursts=[],running=false,visible=true,celebrating=false;
  function resize() {
    if(!canvas||!ctx) return;
    const rect=panel.getBoundingClientRect();
    const ratio=Math.min(window.devicePixelRatio||1,1.25);
    width=Math.max(1,rect.width); height=Math.max(1,rect.height);
    canvas.width=Math.round(width*ratio); canvas.height=Math.round(height*ratio);
    ctx.setTransform(ratio,0,0,ratio,0,0);
  }
  function burst() {
    const x=width*(.14+Math.random()*.72);
    const y=height*(.16+Math.random()*.43);
    const colors=["#f0ce82","#d9efff","#e85d70","#ffffff"];
    const particles=[];
    const count=mobile.matches?(celebrating?16:22):(celebrating?26:34);
    for(let i=0;i<count;i++){
      const angle=(Math.PI*2*i)/count+(Math.random()-.5)*.12;
      const speed=1.05+Math.random()*1.55;
      particles.push({x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,life:42+Math.random()*20,max:62,size:.8+Math.random()*1.25,color:colors[(Math.random()*colors.length)|0]});
    }
    bursts.push(...particles);
    if(bursts.length>150) bursts=bursts.slice(-150);
  }
  function draw(now) {
    if(!running||!ctx) return;
    ctx.clearRect(0,0,width,height);
    if(now-lastBurst>(celebrating?(mobile.matches?2500:1900):(mobile.matches?3400:2700))){burst();lastBurst=now;}
    for(let i=bursts.length-1;i>=0;i--){
      const p=bursts[i]; p.x+=p.vx; p.y+=p.vy; p.vy+=.018; p.vx*=.992; p.vy*=.992; p.life--;
      if(p.life<=0){bursts.splice(i,1);continue;}
      ctx.globalAlpha=Math.min(1,p.life/18)*.82;
      ctx.fillStyle=p.color; ctx.beginPath(); ctx.arc(p.x,p.y,p.size,0,Math.PI*2); ctx.fill();
    }
    ctx.globalAlpha=1;
    raf=window.requestAnimationFrame(draw);
  }
  function startFireworks() {
    if(!ctx||running||!visible||document.hidden||reducedMotion.matches) return;
    running=true; resize(); lastBurst=0; raf=window.requestAnimationFrame(draw);
  }
  function stopFireworks() {
    running=false;
    if(raf) window.cancelAnimationFrame(raf);
    raf=0;
    if(ctx) ctx.clearRect(0,0,width,height);
    bursts=[];
  }
  function syncMotion() { if(reducedMotion.matches) stopFireworks(); else startFireworks(); }
  if(ctx) {
    if("IntersectionObserver" in window) {
      const observer=new IntersectionObserver(entries=>{
        visible=entries.some(entry=>entry.isIntersecting);
        if(visible) startFireworks(); else stopFireworks();
      },{threshold:.05});
      observer.observe(panel);
    }
    window.addEventListener("resize",()=>{if(running) resize();},{passive:true});
    document.addEventListener("visibilitychange",()=>{if(document.hidden)stopFireworks();else startFireworks();});
    if(reducedMotion.addEventListener) reducedMotion.addEventListener("change",syncMotion);
    startFireworks();
  }
  applyLanguage();
  update();
  const timer=window.setInterval(()=>{if(!update())window.clearInterval(timer);},1000);
  window.addEventListener("race-language-change",applyLanguage);
  window.addEventListener("pageshow",update);
})();