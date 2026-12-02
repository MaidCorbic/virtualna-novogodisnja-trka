const t = (value) => window.raceTranslate ? window.raceTranslate(value) : value;

document.addEventListener("race-participant-achievements", (event) => {
  const { result, record, profile, badges } = event.detail || {};
  if (!result || !record || !profile) return;
  const existing = result.querySelector(".participant-share-panel");
  existing?.remove();

  const earned = (Array.isArray(badges) ? badges : []).filter((badge) => badge.earned === true);
  const panel = document.createElement("section");
  panel.className = "participant-share-panel";
  panel.setAttribute("aria-labelledby", "participant-share-title");
  const title = document.createElement("h4");
  title.id = "participant-share-title";
  title.textContent = t("Tvoj rezultat. Tvoja priča.");
  const intro = document.createElement("p");
  intro.textContent = t("Izaberi format i napravi personalizovanu karticu spremnu za Instagram, Facebook ili WhatsApp. Kartica koristi samo odobrene kilometre.");
  const preview = document.createElement("div");
  preview.className = "participant-share-preview";
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1920;
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", t("Pregled personalizovane kartice rezultata"));
  preview.append(canvas);
  const controls = document.createElement("div");
  controls.className = "participant-share-controls";
  const status = document.createElement("p");
  status.className = "participant-share-status";
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");
  let format = "story";

  const rounded = (ctx, x, y, w, h, r) => {
    ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  };
  const draw = () => {
    const story = format === "story";
    canvas.width = story ? 1080 : 1080;
    canvas.height = story ? 1920 : 1350;
    const ctx = canvas.getContext("2d");
    const w = canvas.width, h = canvas.height;
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, "#07172b"); bg.addColorStop(.52, "#153653"); bg.addColorStop(1, "#08192c");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
    const glow = ctx.createRadialGradient(w*.82,h*.12,10,w*.82,h*.12,w*.75);
    glow.addColorStop(0,"rgba(211,176,112,.24)"); glow.addColorStop(1,"rgba(211,176,112,0)");
    ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
    ctx.strokeStyle="rgba(229,205,160,.22)";ctx.lineWidth=3;
    rounded(ctx,34,34,w-68,h-68,34);ctx.stroke();
    ctx.strokeStyle="rgba(255,255,255,.07)";ctx.lineWidth=1;
    for(let i=0;i<8;i++){ctx.beginPath();ctx.moveTo(70,150+i*18);ctx.lineTo(w-70,150+i*18);ctx.stroke();}
    // Snow crystals are vector-drawn, so the exported card is fully self-contained.
    for(let i=0;i<42;i++){
      const x=(i*197+83)%w, y=(i*311+117)%h, r=5+(i%5)*2;
      ctx.strokeStyle="rgba(238,244,248,"+(.12+(i%4)*.035)+")";ctx.lineWidth=2;
      ctx.beginPath();ctx.moveTo(x-r,y);ctx.lineTo(x+r,y);ctx.moveTo(x,y-r);ctx.lineTo(x,y+r);
      ctx.moveTo(x-r*.7,y-r*.7);ctx.lineTo(x+r*.7,y+r*.7);ctx.moveTo(x-r*.7,y+r*.7);ctx.lineTo(x+r*.7,y-r*.7);ctx.stroke();
    }
    const top = story ? 190 : 130;
    ctx.textAlign="center";
    ctx.fillStyle="#e6c98e";ctx.font="800 24px Arial";ctx.letterSpacing="7px";
    ctx.fillText("TUZLA  ·  BOSNA I HERCEGOVINA",w/2,top);
    ctx.fillStyle="#fff";ctx.font="800 62px Arial";ctx.letterSpacing="2px";
    ctx.fillText("VIRTUALNA NOVOGODIŠNJA",w/2,top+92);
    ctx.fillStyle="#f0d49b";ctx.font="900 86px Arial";
    ctx.fillText("TRKA 2026 / 2027",w/2,top+190);
    ctx.strokeStyle="rgba(225,195,139,.72)";ctx.lineWidth=3;
    ctx.beginPath();ctx.moveTo(w*.2,top+245);ctx.lineTo(w*.8,top+245);ctx.stroke();
    const name=String(profile.full_name||record.participant_code||"UČESNIK").trim().toLocaleUpperCase("bs-BA");
    ctx.fillStyle="#cbd7e2";ctx.font="700 23px Arial";ctx.letterSpacing="6px";
    ctx.fillText("OVO JE MOJ OSTVARENI REZULTAT",w/2,top+330);
    ctx.fillStyle="#fff";ctx.font="800 "+(name.length>24?42:54)+"px Arial";ctx.letterSpacing="0px";
    const safeName=name.length>34?name.slice(0,33)+"…":name;
    ctx.fillText(safeName,w/2,top+415);
    const metricY=top+520, metricH=story?390:290;
    const metricGrad=ctx.createLinearGradient(120,metricY,w-120,metricY+metricH);
    metricGrad.addColorStop(0,"rgba(255,255,255,.12)");metricGrad.addColorStop(1,"rgba(255,255,255,.035)");
    ctx.fillStyle=metricGrad;rounded(ctx,110,metricY,w-220,metricH,34);ctx.fill();
    ctx.strokeStyle="rgba(229,205,160,.42)";ctx.lineWidth=2;ctx.stroke();
    ctx.fillStyle="#e8d5ae";ctx.font="800 23px Arial";ctx.letterSpacing="7px";
    ctx.fillText("UKUPNO ODOBRENO",w/2,metricY+72);
    ctx.fillStyle="#fff";ctx.font="900 178px Arial";ctx.letterSpacing="-5px";
    ctx.fillText(new Intl.NumberFormat("bs-BA",{maximumFractionDigits:1}).format(Number(record.approved_kilometres)||0),w/2,metricY+245);
    ctx.fillStyle="#f0d49b";ctx.font="800 42px Arial";ctx.letterSpacing="4px";
    ctx.fillText("KILOMETARA",w/2,metricY+310);
    const badgeY=metricY+metricH+(story?105:72);
    ctx.fillStyle="#e6c98e";ctx.font="800 22px Arial";ctx.letterSpacing="6px";
    ctx.fillText("OSVOJENA PRIZNANJA",w/2,badgeY);
    const shown=earned.slice(0,story?5:4);
    if(shown.length){
      const gap=14, boxW=Math.min(190,(w-160-gap*(shown.length-1))/shown.length), total=boxW*shown.length+gap*(shown.length-1);
      let x=(w-total)/2;
      shown.forEach((badge)=>{
        ctx.fillStyle="rgba(222,190,128,.16)";rounded(ctx,x,badgeY+35,boxW,104,17);ctx.fill();
        ctx.strokeStyle="rgba(222,190,128,.5)";ctx.lineWidth=2;ctx.stroke();
        ctx.fillStyle="#f2dba9";ctx.font="800 15px Arial";ctx.letterSpacing="0px";
        const label=String(badge.title||"BEDŽ").toLocaleUpperCase("bs-BA");
        ctx.fillText(label.length>18?label.slice(0,17)+"…":label,x+boxW/2,badgeY+95);
        x+=boxW+gap;
      });
    } else {
      ctx.fillStyle="#cbd7e2";ctx.font="24px Arial";ctx.letterSpacing="0px";
      ctx.fillText("Svaki kilometar je važan.",w/2,badgeY+85);
    }
    const footerY=story?h-190:h-125;
    ctx.strokeStyle="rgba(229,205,160,.38)";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(130,footerY-48);ctx.lineTo(w-130,footerY-48);ctx.stroke();
    ctx.fillStyle="#f0d49b";ctx.font="800 24px Arial";ctx.letterSpacing="4px";
    ctx.fillText("SVAKI KORAK JE NOVI POČETAK",w/2,footerY);
    ctx.fillStyle="#c6d2df";ctx.font="20px Arial";ctx.letterSpacing="1px";
    ctx.fillText("maidcorbic.github.io/virtualna-novogodisnja-trka",w/2,footerY+44);
    ctx.fillStyle="rgba(255,255,255,.58)";ctx.font="17px Arial";ctx.letterSpacing="2px";
    ctx.fillText("UČESNIČKI KOD  "+String(record.participant_code||""),w/2,footerY+80);
    canvas.style.aspectRatio=w+"/"+h;
  };

  const addButton=(label,kind,handler)=>{
    const button=document.createElement("button");button.type="button";button.textContent=label;
    if(kind==="primary")button.className="primary";
    button.addEventListener("click",handler);controls.append(button);return button;
  };
  const storyButton=addButton(t("Instagram Story · 9:16"),"primary",()=>{format="story";draw();status.textContent=t("Story format je spreman.");});
  const postButton=addButton(t("Objava · 4:5"),"",()=>{format="post";draw();status.textContent=t("Format objave je spreman.");});
  const downloadButton=addButton(t("Preuzmi PNG"),"",()=>{
    draw();canvas.toBlob((blob)=>{if(!blob){status.textContent=t("Karticu nije moguće izvesti.");return;}
      const url=URL.createObjectURL(blob),link=document.createElement("a");link.href=url;
      link.download="virtualna-trka-"+String(record.participant_code||"rezultat").toLowerCase()+"-"+format+".png";
      link.click();setTimeout(()=>URL.revokeObjectURL(url),1500);status.textContent=t("Kartica je preuzeta.");},"image/png");
  });
  const shareButton=addButton(t("Podijeli rezultat"),"primary",async()=>{
    draw();shareButton.disabled=true;status.textContent=t("Pripremamo karticu za dijeljenje…");
    try{
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/png"));
      if(!blob)throw new Error("Export nije dostupan.");
      const file=new File([blob],"virtualna-trka-"+format+".png",{type:"image/png"});
      if(navigator.share&&navigator.canShare&&navigator.canShare({files:[file]})){
        await navigator.share({title:t("Moj rezultat · Virtualna novogodišnja trka"),text:t("Moj rezultat sa Virtualne novogodišnje trke u Tuzli 2026/2027."),files:[file]});
        status.textContent=t("Dijeljenje je pokrenuto.");
      }else{
        const url=URL.createObjectURL(blob),link=document.createElement("a");link.href=url;link.download=file.name;link.click();
        setTimeout(()=>URL.revokeObjectURL(url),1500);status.textContent=t("Preglednik ne podržava direktno dijeljenje fajla. Kartica je preuzeta.");
      }
    }catch(error){if(error?.name!=="AbortError")status.textContent=t("Dijeljenje nije uspjelo. Preuzmi PNG i podijeli ga ručno.");}
    finally{shareButton.disabled=false;}
  });
  panel.append(title,intro,preview,controls,status);
  const badgeSection=result.querySelector(".participant-badges");
  if(badgeSection)badgeSection.insertAdjacentElement("afterend",panel);else result.append(panel);
  draw();
});
