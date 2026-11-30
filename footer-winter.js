(() => {
  "use strict";
  const scene = document.querySelector("#footer-winter-scene");
  const legacySled = document.querySelector("#footer-sled-runner");
  const canvas = document.querySelector("#footer-sled-canvas");
  if (!scene || !legacySled || !canvas) return;

  const ctx = canvas.getContext("2d", { alpha: true });
  if (!ctx) return;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isSmallScreen = window.matchMedia("(max-width: 760px)").matches;
  const saveData = Boolean(navigator.connection && navigator.connection.saveData);
  const starField = document.querySelector("#footer-winter-stars");
  const snowField = document.querySelector("#footer-winter-snow");
  const replayButton = document.querySelector("#footer-sled-replay");
  const labels = {
    bs: "Mala novogodišnja zimska avantura",
    en: "A little New Year winter adventure",
    de: "Ein kleines winterliches Neujahrsabenteuer"
  };
  const updateSceneLabel = () => {
    const lang = document.documentElement.lang || "bs";
    scene.setAttribute("aria-label", labels[lang] || labels.bs);
  };
  window.addEventListener("race-language-change", updateSceneLabel);
  updateSceneLabel();

  if (starField && !starField.children.length) {
    const fragment = document.createDocumentFragment();
    const count = window.matchMedia("(max-width: 600px)").matches ? 22 : 42;
    for (let i = 0; i < count; i += 1) {
      const star = document.createElement("i");
      star.className = "footer-winter-star";
      star.style.left = (2 + Math.random() * 96) + "%";
      star.style.top = (3 + Math.random() * 48) + "%";
      star.style.animationDelay = (-Math.random() * 4) + "s";
      fragment.appendChild(star);
    }
    starField.appendChild(fragment);
  }
  if (snowField && !reducedMotion && !saveData && !snowField.children.length) {
    const fragment = document.createDocumentFragment();
    const count = window.matchMedia("(max-width: 600px)").matches ? 10 : 19;
    for (let i = 0; i < count; i += 1) {
      const flake = document.createElement("i");
      flake.className = "footer-winter-flake";
      flake.textContent = i % 4 === 0 ? "✦" : "·";
      flake.style.left = (Math.random() * 100) + "%";
      flake.style.animationDuration = (8 + Math.random() * 10) + "s";
      flake.style.animationDelay = (-Math.random() * 16) + "s";
      flake.style.setProperty("--snow-drift", (Math.random() * 70 - 35) + "px");
      flake.style.fontSize = (7 + Math.random() * 9) + "px";
      fragment.appendChild(flake);
    }
    snowField.appendChild(fragment);
  }

  let width = 0, height = 0, dpr = 1;
  const resize = () => {
    const rect = scene.getBoundingClientRect();
    width = Math.max(1, rect.width);
    height = Math.max(1, rect.height);
    dpr = Math.min(window.devicePixelRatio || 1, isSmallScreen ? 1.5 : 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  if ("ResizeObserver" in window) new ResizeObserver(resize).observe(scene);
  else window.addEventListener("resize", resize, { passive: true });
  scene.classList.add("canvas-ready");

  const sparks = [];
  const snowParticles = [];
  let progress = reducedMotion ? 0.62 : 0;
  let startTime = 0;
  let pauseUntil = 0;
  let frame = 0;
  let visible = false;
  let lastSpark = 0;
  let lastFrame = 0;
  const duration = 11200;
  const pauseDuration = 950;
  const ease = (t) => t * t * (3 - 2 * t);

  function roundedRect(x,y,w,h,r) {
    ctx.beginPath();
    if (typeof ctx.roundRect === "function") {
      ctx.roundRect(x,y,w,h,r);
    } else {
      const radius = Math.min(r, w / 2, h / 2);
      ctx.moveTo(x + radius, y);
      ctx.arcTo(x + w, y, x + w, y + h, radius);
      ctx.arcTo(x + w, y + h, x, y + h, radius);
      ctx.arcTo(x, y + h, x, y, radius);
      ctx.arcTo(x, y, x + w, y, radius);
      ctx.closePath();
    }
  }
  function drawPine(x,y,scale,shade) {
    ctx.save(); ctx.translate(x,y); ctx.scale(scale,scale);
    ctx.fillStyle="#75583f"; ctx.fillRect(-2,18,4,12);
    ctx.fillStyle=shade;
    for(let k=0;k<3;k++){
      ctx.beginPath(); ctx.moveTo(0,-27+k*13); ctx.lineTo(-14+k*3,4+k*13); ctx.lineTo(14-k*3,4+k*13); ctx.closePath(); ctx.fill();
    }
    ctx.strokeStyle="rgba(238,248,255,.85)"; ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(-8,-5); ctx.lineTo(0,-20); ctx.lineTo(8,-5); ctx.stroke();
    ctx.restore();
  }
  function drawCharacter(x,y,angle,t,jump) {
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(angle);
    const bob = Math.sin(t*13)*1.6 + jump;
    ctx.translate(0,bob);

    // Soft contact shadow and kicked-up powder.
    ctx.fillStyle="rgba(23,48,72,.18)";
    ctx.beginPath(); ctx.ellipse(-2,25,43,7,0,0,Math.PI*2); ctx.fill();

    // Sled runners and curved tips.
    ctx.lineCap="round"; ctx.lineJoin="round";
    ctx.strokeStyle="#d9ad62"; ctx.lineWidth=4;
    ctx.beginPath(); ctx.moveTo(-43,17); ctx.quadraticCurveTo(-38,29,-22,27); ctx.lineTo(36,27); ctx.quadraticCurveTo(48,26,48,17); ctx.stroke();
    ctx.strokeStyle="#fff0cf"; ctx.lineWidth=1.2;
    ctx.beginPath(); ctx.moveTo(-39,20); ctx.lineTo(38,20); ctx.stroke();

    // Sled body, wood slats and front curl.
    ctx.fillStyle="#a52d35"; roundedRect(-35,5,68,11,5); ctx.fill();
    ctx.fillStyle="#e25a4c"; roundedRect(-31,3,61,7,3); ctx.fill();
    ctx.strokeStyle="#f2c77b"; ctx.lineWidth=2;
    for(let k=-20;k<=20;k+=13){ctx.beginPath();ctx.moveTo(k,5);ctx.lineTo(k+3,14);ctx.stroke();}
    ctx.beginPath();ctx.moveTo(31,7);ctx.quadraticCurveTo(46,7,43,-3);ctx.stroke();

    // Boots and legs.
    ctx.fillStyle="#263d5a";
    ctx.save();ctx.translate(9,1);ctx.rotate(.18+Math.sin(t*10)*.16);
    roundedRect(-2,-3,17,7,3);ctx.fill();ctx.restore();
    ctx.save();ctx.translate(-3,1);ctx.rotate(-.08-Math.sin(t*10+1.2)*.13);
    roundedRect(-3,-3,17,7,3);ctx.fill();ctx.restore();
    ctx.fillStyle="#e7bd75";
    ctx.save();ctx.translate(20,-1);ctx.rotate(Math.sin(t*10)*.11);roundedRect(0,0,12,7,3);ctx.fill();ctx.restore();
    ctx.save();ctx.translate(7,-1);ctx.rotate(-Math.sin(t*10+1.2)*.1);roundedRect(0,0,12,7,3);ctx.fill();ctx.restore();

    // Body and coat with highlights.
    ctx.save();ctx.translate(0,-13);ctx.rotate(-.18);
    ctx.fillStyle="#a92834";ctx.beginPath();ctx.moveTo(-13,9);ctx.quadraticCurveTo(-16,-5,-6,-12);ctx.quadraticCurveTo(8,-17,15,-5);ctx.lineTo(13,12);ctx.quadraticCurveTo(0,17,-13,9);ctx.fill();
    ctx.fillStyle="#e65a4d";ctx.beginPath();ctx.moveTo(-7,-9);ctx.quadraticCurveTo(1,-14,8,-7);ctx.lineTo(4,8);ctx.lineTo(-5,8);ctx.fill();
    ctx.strokeStyle="#f2c77b";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-8,0);ctx.lineTo(8,4);ctx.stroke();
    // Arm reaching forward.
    ctx.strokeStyle="#a92834";ctx.lineWidth=7;ctx.lineCap="round";
    const armSwing=Math.sin(t*8)*3.5;
    ctx.beginPath();ctx.moveTo(-8,-5);ctx.quadraticCurveTo(-20,-11+armSwing,-30,-5+armSwing);ctx.stroke();
    ctx.fillStyle="#efbd96";ctx.beginPath();ctx.arc(-30,-5+armSwing,4,0,Math.PI*2);ctx.fill();
    // Trailing scarf flutters in the wind.
    ctx.strokeStyle="#e8c477";ctx.lineWidth=5;
    ctx.beginPath();ctx.moveTo(7,-10);ctx.quadraticCurveTo(20,-19+Math.sin(t*12)*5,31,-12+Math.sin(t*12)*7);ctx.stroke();
    ctx.restore();

    // Head, ear, face, hair and knitted hat.
    ctx.fillStyle="#efbd96";ctx.beginPath();ctx.arc(2,-34,12,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#d99573";ctx.beginPath();ctx.arc(12,-34,3,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#5b4035";ctx.beginPath();ctx.arc(-3,-41,10,Math.PI,Math.PI*1.92);ctx.lineTo(8,-38);ctx.fill();
    ctx.fillStyle="#e7bd75";ctx.beginPath();ctx.moveTo(-12,-43);ctx.quadraticCurveTo(-10,-56,2,-55);ctx.quadraticCurveTo(14,-54,14,-43);ctx.closePath();ctx.fill();
    ctx.fillStyle="#fff4dd";roundedRect(-12,-45,27,5,3);ctx.fill();
    ctx.fillStyle="#fff8e9";ctx.beginPath();ctx.arc(2,-56,4,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#5a4038";ctx.beginPath();ctx.arc(7,-35,1.2,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle="#b56d5c";ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(9,-30,3,.2,1.5);ctx.stroke();
    ctx.restore();
  }
  function burst(x,y,now) {
    for(let i=0;i<22;i++){
      const a=(Math.PI*2*i)/22, speed=22+Math.random()*40;
      sparks.push({x,y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,life:1,age:0,hue:Math.random()>.5?42:195});
    }
  }
  function drawSparks(dt) {
    for(let i=sparks.length-1;i>=0;i--){
      const p=sparks[i];p.age+=dt;p.life=Math.max(0,1-p.age/1.1);
      p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=24*dt;
      if(!p.life){sparks.splice(i,1);continue;}
      ctx.globalAlpha=p.life;ctx.fillStyle=p.hue===42?"#f3ce7e":"#c9eaff";
      ctx.beginPath();ctx.arc(p.x,p.y,1.7,0,Math.PI*2);ctx.fill();
    }
    ctx.globalAlpha=1;
  }
  function drawAnimatedSnow(dt, now) {
    const targetCount = width < 600 ? 30 : 58;
    while (snowParticles.length < targetCount) {
      snowParticles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        radius: .7 + Math.random() * 2,
        speed: 18 + Math.random() * 38,
        drift: -10 + Math.random() * 20,
        phase: Math.random() * Math.PI * 2,
        alpha: .28 + Math.random() * .62
      });
    }
    ctx.save();
    for (const flake of snowParticles) {
      flake.y += flake.speed * dt;
      flake.x += (flake.drift + Math.sin(now / 1200 + flake.phase) * 9) * dt;
      if (flake.y > height + 5) {
        flake.y = -6;
        flake.x = Math.random() * width;
      }
      if (flake.x < -5) flake.x = width + 5;
      if (flake.x > width + 5) flake.x = -5;
      ctx.globalAlpha = flake.alpha;
      ctx.fillStyle = "#f4fbff";
      ctx.shadowColor = "#d9efff";
      ctx.shadowBlur = flake.radius > 1.8 ? 8 : 3;
      ctx.beginPath();
      ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
  }

  function render(now,dt) {
    ctx.clearRect(0,0,width,height);
    if (!reducedMotion) drawAnimatedSnow(dt, now);
    // Tiny distant village lights and foreground pines.
    const baseY=height*.79;
    drawPine(width*.075,baseY-17,.65,"#24465a");
    drawPine(width*.17,baseY-25,.92,"#1c3b53");
    drawPine(width*.84,baseY-18,.72,"#24465a");
    drawPine(width*.93,baseY-28,1.02,"#1c3b53");
    for(let i=0;i<6;i++){
      const hx=width*(.27+i*.075), hy=height*(.48+(i%3)*.035), houseW=width<500?13:18;
      ctx.fillStyle="rgba(11,28,47,.72)";
      ctx.beginPath();ctx.moveTo(hx-3,hy+5);ctx.lineTo(hx+houseW/2,hy-5);ctx.lineTo(hx+houseW+3,hy+5);ctx.closePath();ctx.fill();
      ctx.fillStyle="rgba(18,43,65,.88)";roundedRect(hx,hy+4,houseW,12,2);ctx.fill();
      const glow = .72 + .28 * Math.sin(now / 520 + i * 1.7);
      ctx.globalAlpha = glow;
      ctx.fillStyle=i%2?"rgba(255,215,135,.92)":"rgba(255,235,183,.82)";
      ctx.shadowColor="rgba(255,205,112,.7)";ctx.shadowBlur=9 + glow * 5;
      ctx.fillRect(hx+3,hy+8,3,5);ctx.fillRect(hx+houseW-6,hy+8,3,5);
      ctx.shadowBlur=0;
      ctx.globalAlpha=1;
    }

    const p=ease(progress);
    const x=width*(-.12+p*1.24);
    const pathY=height*(.49+p*.31-Math.sin(Math.PI*p)*.075);
    const dx=width*1.24, dy=height*(.31-.075*Math.PI*Math.cos(Math.PI*p));
    const angle=Math.atan2(dy,dx);
    const jump=Math.pow(Math.max(0,Math.sin(p* Math.PI*8)),18)*-13;
    // A soft blue-white speed trail makes the sled feel connected to the slope.
    if (!reducedMotion) {
      const trail = ctx.createLinearGradient(x-95,pathY+19,x-5,pathY+19);
      trail.addColorStop(0,"rgba(196,231,255,0)");
      trail.addColorStop(1,"rgba(230,246,255,.7)");
      ctx.strokeStyle=trail;ctx.lineWidth=3;ctx.lineCap="round";
      ctx.beginPath();ctx.moveTo(x-95,pathY+19);ctx.quadraticCurveTo(x-48,pathY+27,x-5,pathY+19);ctx.stroke();
    }
    drawCharacter(x,pathY,angle,now/1000,jump);

    // Powder puffs follow the sled and fade quickly.
    if(!reducedMotion && Math.random()<.42){
      sparks.push({x:x-28,y:pathY+17,vx:-12-Math.random()*18,vy:-8-Math.random()*12,life:.7,age:0,hue:195});
    }
    drawSparks(dt);

    // Small, occasional celebratory burst near the far side of the sky.
    if(!reducedMotion && now-lastSpark>8500 && progress>.38 && progress<.88){
      burst(width*(.72+Math.random()*.12),height*(.28+Math.random()*.12),now);
      lastSpark=now;
    }
  }
  function resetRide() {
    // Cancel the current frame first so the reset always starts a fresh ride,
    // including on mobile where a frame may still be queued.
    stop();
    progress=0;
    startTime=0;
    pauseUntil=0;
    sparks.length=0;
    lastSpark=0;

    // Paint the exact starting frame immediately, even when the scene is off-screen.
    render(0,0);
    if (reducedMotion) return;

    const bounds=scene.getBoundingClientRect();
    visible=bounds.bottom>0 && bounds.top<window.innerHeight;
    if(visible && !document.hidden) start();
  }
  function animate(now) {
    if(!visible || document.hidden){frame=0;return;}
    const dt=lastFrame?Math.min(.04,(now-lastFrame)/1000):.016;lastFrame=now;
    if(!startTime)startTime=now;
    if(pauseUntil && now>=pauseUntil){pauseUntil=0;startTime=now;}
    if(!pauseUntil){
      progress=Math.min(1,(now-startTime)/duration);
      if(progress>=1)pauseUntil=now+pauseDuration;
    }
    render(now,dt);
    frame=window.requestAnimationFrame(animate);
  }
  function start(){
    if(reducedMotion){render(0,0);return;}
    if(visible&&!document.hidden&&!frame)frame=window.requestAnimationFrame(animate);
  }
  function stop(){
    if(frame)window.cancelAnimationFrame(frame);
    frame=0;lastFrame=0;
  }
  if(replayButton) {
    // This is an animation control, never a navigation or form action.
    replayButton.type = "button";
    replayButton.addEventListener("click", event => {
      event.preventDefault();
      event.stopPropagation();
      resetRide();
    });
  }
  if(reducedMotion){progress=0;render(0,0);}
  else if("IntersectionObserver" in window){
    const observer=new IntersectionObserver(entries=>{
      visible=entries.some(entry=>entry.isIntersecting);
      if(visible)start();else stop();
    },{threshold:.08});
    observer.observe(scene);
  }else{visible=true;start();}
  document.addEventListener("visibilitychange",()=>{if(document.hidden)stop();else start();});
  window.addEventListener("pagehide",stop,{once:true});
})();