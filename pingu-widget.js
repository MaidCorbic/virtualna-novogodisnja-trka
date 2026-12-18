import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from "./supabase-config.js";


const words = {
  bs: {
    hello: "Zdravo! Ja sam Pingu, tvoj prijatelj na trci. Kako ti mogu uljepšati dan?",
    placeholder: "Napiši poruku Pinguu…",
    note: "AI razgovor koristi siguran serverski servis kada je aktivan; historija ostaje samo u ovoj sesiji.",
    prompts: ["Izračunaj moj rok", "Plan za 4 km", "Kako poslati dokaz?", "Dnevni izazov", "Puls zajednice", "Gdje su rezultati?"],
    micError: "Glasovni unos nije dostupan u ovom pregledniku.",
    replies: [
      [/zdravo|ćao|cao|hej/i, "Zdravo, prijatelju! Baš mi je drago što si tu!"],
      [/kako si/i, "Odlično sam! Malo skakućem po snijegu. A kako si ti?"],
      [/ko si|ko si ti/i, "Ja sam Pingu, tvoj mali prijatelj na Virtualnoj novogodišnjoj trci Tuzla!"],
      [/trka|trč|trc|hod|kilometr/i, "Svaki korak se računa! Uživaj u kretanju i idi svojim tempom."],
      [/tuzla/i, "Tuzla mi je najdraža! Šaljem pozdrav cijeloj našoj trkačkoj zajednici."],
      [/hvala/i, "Nema na čemu! Šaljem ti jedno veliko pingvinsko krilo!"]
    ]
  },
  en: {
    hello: "Hi! I'm Pingu, your race friend. How can I make your day better?",
    placeholder: "Write a message to Pingu…",
    note: "AI chat uses a secure server service when enabled; conversation history stays in this page session.",
    prompts: ["Calculate my deadline", "4 km plan", "How do I submit proof?", "Daily challenge", "Community pulse", "Where are the results?"],
    micError: "Voice input is not available in this browser.",
    replies: [
      [/hello|hi|hey/i, "Hello, friend! I'm so happy you're here!"],
      [/how are you/i, "I'm great! I've been hopping around in the snow. How are you?"],
      [/who are you/i, "I'm Pingu, your little friend for the Virtual New Year Race Tuzla!"],
      [/race|run|walk|kilomet|training/i, "Every step counts! Enjoy moving and go at your own pace."],
      [/tuzla/i, "Tuzla is my favourite! Sending a big hello to our running community."],
      [/thank/i, "You're welcome! Here's a big penguin flipper wave!"]
    ]
  }
};

createWidget(host => create2DPingu(host));

function createWidget(sceneFactory) {
  if (document.getElementById("pingu-mascot")) return;
  if (!document.querySelector('link[href*="pingu-widget.css"]')) {
    const style = document.createElement("link");
    style.rel = "stylesheet"; style.href = "./pingu-widget.css?v=20261218-16"; document.head.appendChild(style);
  }
  const root = document.createElement("aside");
  root.id = "pingu-mascot"; root.className = "pingu-widget";
  root.innerHTML = '<button class="pingu-launcher" type="button" aria-label="Razgovaraj s Pinguom" aria-expanded="false">🐧<i></i></button><section class="pingu-panel" hidden aria-label="Pingu razgovor"><header class="pingu-header"><div class="pingu-brand"><div class="pingu-avatar">🐧</div><div class="pingu-brand-copy"><b>Pingu</b><small data-subtitle>Tvoj prijatelj na trci</small></div></div><div class="pingu-header-actions"><select data-lang aria-label="Jezik"><option value="bs">BS</option><option value="en">EN</option></select><button class="pingu-header-icon" data-clear type="button" aria-label="Obriši razgovor" title="Obriši razgovor">↺</button><button class="pingu-header-icon pingu-close" data-close type="button" aria-label="Zatvori" title="Zatvori razgovor">×</button></div></header><div class="pingu-stage" data-stage><span>🐧</span><small data-hint>Dodirni me i pogledaj kako reagujem!</small></div><nav class="pingu-toolbar"><button type="button" data-tool="guide">Vodič</button><button type="button" data-tool="coach">Trener</button><button type="button" data-tool="diary">Dnevnik</button><button type="button" data-tool="badges">Značke</button><button type="button" data-tool="challenge">Izazov</button><button type="button" data-tool="quiz">Kviz</button><button type="button" data-tool="reminder">Podsjetnik</button><button type="button" data-tool="help">Pomoć</button><button type="button" data-tool="photo">Foto vodič</button><button type="button" data-tool="motivation">Motivacija</button><button type="button" data-tool="voice">Glas</button><button type="button" data-tool="calendar">Kalendar</button><button type="button" data-tool="insights">Analitika</button><button type="button" data-tool="world">Zimski svijet</button><button type="button" data-tool="style">Izgled</button><button type="button" data-tool="dance">Zapleši</button><button type="button" data-voice-toggle aria-label="Uključi ili isključi glas">🔊</button></nav><div class="pingu-messages" data-messages aria-live="polite"></div><div class="pingu-cards" data-cards aria-live="polite"></div><div class="pingu-prompts" data-prompts aria-label="Prijedlozi pitanja"></div><div class="pingu-status" data-status>Tu sam za razgovor</div><form data-form><button data-mic type="button" aria-label="Govorni unos">🎙</button><input data-input maxlength="500" autocomplete="off" placeholder="Napiši poruku Pinguu…" aria-label="Poruka za Pingua"><button type="submit" aria-label="Pošalji">➤</button></form><p class="pingu-note" data-note></p></section>';
  document.body.appendChild(root);
  const $ = s => root.querySelector(s);
  // Storage can be blocked in privacy-restricted mobile browsers; it must never prevent the launcher from wiring its click handlers.
  const safeStorage = {
    get(key) { try { return window.localStorage.getItem(key); } catch { return null; } },
    set(key, value) { try { window.localStorage.setItem(key, value); } catch { /* Optional preference only. */ } }
  };
  let lang = safeStorage.get("pingu-language") || ((document.documentElement.lang || "bs").startsWith("en") ? "en" : "bs");
  let scene = null, opened = false, recognition = null, voiceEnabled = safeStorage.get("pingu-voice") !== "off";
  const conversation = [];
  let typingNode = null;

  const appendInline = (parent, value) => {
    const parts=String(value||"").split(/(\*\*[^*]+\*\*)/g);
    parts.forEach(part=>{if(!part)return;if(part.startsWith("**")&&part.endsWith("**")){const strong=document.createElement("strong");strong.textContent=part.slice(2,-2);parent.append(strong);}else parent.append(document.createTextNode(part));});
  };
  const renderAssistantBody = (node, value) => {
    const lines=String(value||"").replace(/\r/g,"").split("\n");
    let list=null;
    lines.forEach(raw=>{
      const line=raw.trim();
      if(!line){list=null;return;}
      if(/^#{1,3}\s/.test(line)){list=null;const h=document.createElement("strong");h.className="pingu-answer-heading";appendInline(h,line.replace(/^#{1,3}\s/,""));node.append(h);return;}
      if(/^[-*•]\s/.test(line)||/^\d+[.)]\s/.test(line)){
        if(!list){list=document.createElement("ul");list.className="pingu-answer-list";node.append(list);}
        const li=document.createElement("li");appendInline(li,line.replace(/^([-*•]\s|\d+[.)]\s)/,""));list.append(li);return;
      }
      list=null;const p=document.createElement("p");appendInline(p,line);node.append(p);
    });
  };
  const msg = (text, who) => {
    const b = document.createElement("div"); b.className = "pingu-bubble " + who;
    if(who==="pingu"){renderAssistantBody(b,text);b.setAttribute("aria-label",lang==="en"?"Pingu's answer":"Pinguov odgovor");}
    else b.textContent = text;
    $("[data-messages]").appendChild(b); $("[data-messages]").scrollTop = $("[data-messages]").scrollHeight;
    return b;
  };
  const showTyping = () => {
    typingNode = document.createElement("div"); typingNode.className = "pingu-bubble pingu pingu-typing";
    typingNode.setAttribute("aria-label", lang === "en" ? "Pingu is typing" : "Pingu piše");
    typingNode.innerHTML = "<i></i><i></i><i></i>";
    $("[data-messages]").appendChild(typingNode); $("[data-messages]").scrollTop = $("[data-messages]").scrollHeight;
  };
  const hideTyping = () => { typingNode?.remove(); typingNode = null; };

  const clearCards = () => { $("[data-cards]").replaceChildren(); };
  const toolCard = () => { const c=document.createElement("article");c.className="pingu-feature-card pingu-tool-card";$("[data-cards]").append(c);return c; };
  const progressKey="pingu-progress-v1";
  const readProgress=()=>{try{const v=JSON.parse(safeStorage.get(progressKey)||"{}");const entries=(Array.isArray(v.entries)?v.entries:[]).filter(e=>e&&typeof e==="object"&&/^\d{4}-\d{2}-\d{2}$/.test(e.date||"")).map((e,i)=>({id:String(e.id||("legacy-"+i+"-"+e.date+"-"+e.km)),km:Math.max(0,Math.min(100,Number(e.km)||0)),date:e.date,type:String(e.type||"Aktivnost").slice(0,40)}));return {km:Math.round(entries.reduce((s,e)=>s+e.km,0)*100)/100,entries,goal:Math.max(1,Math.min(500,Number(v.goal)||20)),plan:v.plan&&typeof v.plan==="object"?v.plan:null};}catch{return {km:0,entries:[],goal:20,plan:null};}};
  const saveProgress=p=>{p.km=Math.round(p.entries.reduce((s,e)=>s+(Number(e.km)||0),0)*100)/100;safeStorage.set(progressKey,JSON.stringify(p));};
  const newEntryId=()=> "a"+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
  const csvCell=v=>'"'+String(v??"").replace(/"/g,'""')+'"';
  const showCoach=()=>{
    const en=lang==="en",c=toolCard(),tag=document.createElement("small"),title=document.createElement("strong"),copy=document.createElement("p"),grid=document.createElement("div"),days=document.createElement("select"),pace=document.createElement("input"),goal=document.createElement("input"),out=document.createElement("div"),btn=document.createElement("button"),save=document.createElement("button");
    tag.textContent=en?"PERSONAL COACH":"LIČNI TRENER";title.textContent=en?"Build a realistic 4 km plan":"Napravi realan plan za 4 km";copy.textContent=en?"Choose available days, comfortable pace and weekly distance target.":"Odaberi raspoložive dane, ugodan tempo i sedmični cilj.";
    grid.className="pingu-form-grid";[2,3,4,5,6,7].forEach(n=>{const o=document.createElement("option");o.value=n;o.textContent=n+" "+(en?"days":"dana");days.append(o);});
    pace.type="number";pace.min="3";pace.max="20";pace.step=".5";pace.value="8";pace.setAttribute("aria-label",en?"Pace in minutes per kilometre":"Tempo u minutama po kilometru");goal.type="number";goal.min="1";goal.max="20";goal.value="4";goal.setAttribute("aria-label",en?"Weekly target kilometres":"Sedmični cilj kilometara");grid.append(days,pace,goal);
    out.className="pingu-tool-result";out.setAttribute("aria-live","polite");btn.type="button";btn.textContent=en?"Generate plan":"Generiši plan";save.type="button";save.textContent=en?"Save plan":"Sačuvaj plan";save.disabled=true;let plan=null;
    btn.addEventListener("click",()=>{const d=Number(days.value),p=Number(pace.value),g=Number(goal.value);if(!Number.isFinite(p)||p<3||p>20||!Number.isFinite(g)||g<1||g>20){out.textContent=en?"Enter pace 3–20 and weekly target 1–20 km.":"Unesi tempo 3–20 i sedmični cilj 1–20 km.";return;}plan={days:d,pace:p,goal:g,created:new Date().toISOString()};out.replaceChildren();const head=document.createElement("strong");head.textContent=(en?"Estimated 4 km time: ":"Procjena za 4 km: ")+Math.floor(p*4)+" min "+String(Math.round(p*4*60)%60).padStart(2,"0")+" s";const list=document.createElement("ul");Array.from({length:d},(_,i)=>{const li=document.createElement("li");li.textContent=["Ponedjeljak","Utorak","Srijeda","Četvrtak","Petak","Subota","Nedjelja"][i]+" · "+(g/d).toFixed(2)+" km";list.append(li);});out.append(head,list);save.disabled=false;scene?.mood("run");});
    save.addEventListener("click",()=>{if(!plan)return;const p=readProgress();p.plan=plan;saveProgress(p);save.textContent=en?"Plan saved":"Plan sačuvan";save.disabled=true;});c.append(tag,title,copy,grid,btn,save,out);const note=document.createElement("small");note.className="pingu-feature-note";note.textContent=en?"Flexible training suggestion; adapt effort and recovery to your fitness.":"Fleksibilan prijedlog; prilagodi opterećenje kondiciji i oporavku.";c.append(note);
  };
  const showBadges=()=>{
    const en=lang==="en",p=readProgress(),c=toolCard(),tag=document.createElement("small"),title=document.createElement("strong"),summary=document.createElement("p"),level=document.createElement("div"),grid=document.createElement("div");
    const xp=p.entries.reduce((n,e)=>n+(e.type==="Izazov"||e.type==="Challenge"?25:Math.round(e.km*10)),0)+(p.entries.some(e=>e.km>0)?25:0)+(p.km>=4?50:0)+(p.km>=10?100:0),levelNo=[0,40,100,250,500].filter(x=>xp>=x).length;
    tag.textContent=en?"PERSONAL PROGRESS":"LIČNI NAPREDAK";title.textContent=en?"Diary, missions and achievements":"Dnevnik, misije i dostignuća";summary.textContent=(en?"Logged locally: ":"Lokalno evidentirano: ")+p.km.toFixed(2)+" km · "+xp+" XP";level.className="pingu-level";level.textContent=(en?"LEVEL ":"NIVO ")+levelNo+" · "+(p.km>=50?"Legenda":p.km>=25?"Maratonac":p.km>=10?"Istraživač":p.km>=4?"Finisher":"Početnik");
    const month=new Date().toISOString().slice(0,7),monthKm=p.entries.filter(e=>e.date.startsWith(month)).reduce((s,e)=>s+e.km,0),goalWrap=document.createElement("div"),goalLabel=document.createElement("label"),goalInput=document.createElement("input"),track=document.createElement("div"),fill=document.createElement("i");goalWrap.className="pingu-goal";goalLabel.textContent=(en?"Monthly goal: ":"Mjesečni cilj: ")+monthKm.toFixed(1)+" / "+p.goal+" km";goalInput.type="number";goalInput.min="1";goalInput.max="500";goalInput.value=p.goal;goalInput.setAttribute("aria-label",en?"Monthly distance goal":"Mjesečni cilj distance");track.className="pingu-goal-track";fill.style.width=Math.min(100,monthKm/p.goal*100)+"%";track.append(fill);const goalSave=document.createElement("button");goalSave.type="button";goalSave.textContent=en?"Update goal":"Promijeni cilj";goalSave.addEventListener("click",()=>{const v=Number(goalInput.value);if(!Number.isFinite(v)||v<1||v>500){goalLabel.textContent=en?"Enter 1–500 km.":"Unesi cilj od 1 do 500 km.";return;}const n=readProgress();n.goal=v;saveProgress(n);clearCards();showBadges();});goalWrap.append(goalLabel,goalInput,goalSave,track);
    const recent=[...p.entries].sort((x,y)=>y.date.localeCompare(x.date)),days=[...new Set(recent.filter(e=>e.km>0).map(e=>e.date))];let streak=0,cursor=new Date();cursor.setHours(0,0,0,0);for(;;){const key=cursor.getFullYear()+"-"+String(cursor.getMonth()+1).padStart(2,"0")+"-"+String(cursor.getDate()).padStart(2,"0");if(!days.includes(key))break;streak++;cursor.setDate(cursor.getDate()-1);}
    const stat=document.createElement("p");stat.className="pingu-diary-stats";stat.textContent=(en?"Current streak: ":"Trenutni niz: ")+streak+(en?" days · Entries: ":" dana · Unosi: ")+p.entries.length;grid.className="pingu-medal-grid";[[4,"🥉 4 km"],[10,"🥈 10 km"],[25,"🥇 25 km"],[50,"🏆 50 km"],[100,"⭐ 100 km"]].forEach(([n,label])=>{const item=document.createElement("div");item.textContent=label;item.className=p.km>=n?"is-earned":"";grid.append(item);});
    const missions=document.createElement("div");missions.className="pingu-missions";[[1,25,en?"Log your first activity":"Evidentiraj prvu aktivnost"],[4,50,en?"Reach 4 km":"Dostigni 4 km"],[10,100,en?"Reach 10 km":"Dostigni 10 km"]].forEach(([target,reward,label])=>{const row=document.createElement("div"),name=document.createElement("span"),status=document.createElement("b");name.textContent=label;status.textContent=p.km>=target?(en?"Completed":"Završeno"):"+"+reward+" XP";row.className=p.km>=target?"is-complete":"";row.append(name,status);missions.append(row);});
    const form=document.createElement("form"),input=document.createElement("input"),kind=document.createElement("select"),date=document.createElement("input"),btn=document.createElement("button");form.className="pingu-log-form";input.type="number";input.min=".1";input.max="100";input.step=".1";input.required=true;input.placeholder=en?"Distance (km)":"Distanca (km)";kind.setAttribute("aria-label",en?"Activity type":"Vrsta aktivnosti");(en?["Running","Walking","Cycling","Swimming","Hiking","Other"]:["Trčanje","Hodanje","Biciklizam","Plivanje","Planinarenje","Drugo"]).forEach(v=>{const o=document.createElement("option");o.value=v;o.textContent=v;kind.append(o);});date.type="date";date.value=new Date().toISOString().slice(0,10);date.max=date.value;date.setAttribute("aria-label",en?"Activity date":"Datum aktivnosti");btn.type="submit";btn.textContent=en?"Add activity":"Dodaj aktivnost";form.append(input,kind,date,btn);
    form.addEventListener("submit",e=>{e.preventDefault();const km=Number(input.value),d=date.value;if(!Number.isFinite(km)||km<=0||km>100||!d||d>new Date().toISOString().slice(0,10))return;const n=readProgress();n.entries.push({id:newEntryId(),km,date:d,type:kind.value});saveProgress(n);scene?.mood("celebrate");clearCards();showBadges();});
    const filter=document.createElement("input");filter.type="month";filter.value=month;filter.setAttribute("aria-label",en?"Filter by month":"Filtriraj po mjesecu");const exportBtn=document.createElement("button");exportBtn.type="button";exportBtn.textContent=en?"Export CSV":"Izvezi CSV";exportBtn.addEventListener("click",()=>{const rows=[[en?"Date":"Datum",en?"Activity":"Aktivnost",en?"Kilometres":"Kilometri"],...readProgress().entries.filter(e=>!filter.value||e.date.startsWith(filter.value)).map(e=>[e.date,e.type,e.km])];const blob=new Blob([String.fromCharCode(65279)+rows.map(row=>row.map(csvCell).join(";")).join(String.fromCharCode(13,10))],{type:"text/csv;charset=utf-8"}),url=URL.createObjectURL(blob),link=document.createElement("a");link.href=url;link.download="pingu-dnevnik-"+(filter.value||"sve")+".csv";link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
    const backupRow=document.createElement("div"),backup=document.createElement("button"),restore=document.createElement("button"),file=document.createElement("input");backupRow.className="pingu-diary-backup";backup.type=restore.type="button";backup.textContent=en?"Download backup":"Preuzmi backup";restore.textContent=en?"Restore backup":"Vrati backup";file.type="file";file.accept="application/json,.json";file.hidden=true;backup.addEventListener("click",()=>{const p=readProgress(),payload={version:1,exportedAt:new Date().toISOString(),entries:p.entries,goal:p.goal,plan:p.plan};const blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="pingu-backup-"+new Date().toISOString().slice(0,10)+".json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});restore.addEventListener("click",()=>file.click());file.addEventListener("change",()=>{const chosen=file.files?.[0];if(!chosen)return;const reader=new FileReader();reader.onload=()=>{try{const data=JSON.parse(String(reader.result||"{}"));if(data.version!==1||!Array.isArray(data.entries)||data.entries.length>5000)throw new Error("invalid");const entries=data.entries.filter(e=>e&&/^\\d{4}-\\d{2}-\\d{2}$/.test(e.date||"")&&Number.isFinite(Number(e.km))&&Number(e.km)>0&&Number(e.km)<=100).map(e=>({id:newEntryId(),date:e.date,km:Number(e.km),type:String(e.type||"Aktivnost").slice(0,40)}));if(!window.confirm((en?"Replace this browser's diary with ":"Zamijeniti dnevnik u ovom pregledniku sa ")+entries.length+(en?" backup entries?":" unosa iz backupa?")))return;const next={entries,goal:Math.max(1,Math.min(500,Number(data.goal)||20)),plan:data.plan&&typeof data.plan==="object"?data.plan:null};saveProgress(next);clearCards();showBadges();}catch{window.alert(en?"This backup file is invalid or unsupported.":"Backup datoteka nije ispravna ili nije podržana.");}finally{file.value="";}};reader.readAsText(chosen);});backupRow.append(backup,restore,file);const log=document.createElement("div");log.className="pingu-diary-log";const renderLog=()=>{log.replaceChildren();const entries=readProgress().entries.filter(e=>!filter.value||e.date.startsWith(filter.value)).sort((x,y)=>y.date.localeCompare(x.date));if(!entries.length){const empty=document.createElement("p");empty.textContent=en?"No activities in this month yet.":"Nema aktivnosti za odabrani mjesec.";log.append(empty);}entries.forEach(e=>{const row=document.createElement("div"),label=document.createElement("span"),edit=document.createElement("button"),del=document.createElement("button");label.textContent=e.date+" · "+e.type+" · "+e.km.toFixed(2)+" km";edit.type=del.type="button";edit.textContent=en?"Edit":"Uredi";del.textContent=en?"Delete":"Obriši";edit.addEventListener("click",()=>{const km=document.createElement("input"),day=document.createElement("input"),type=document.createElement("input"),save=document.createElement("button");km.type="number";km.min=".1";km.max="100";km.step=".1";km.value=e.km;day.type="date";day.max=new Date().toISOString().slice(0,10);day.value=e.date;type.type="text";type.maxLength=40;type.value=e.type;save.type="button";save.textContent=en?"Save":"Sačuvaj";row.replaceChildren(km,day,type,save);save.addEventListener("click",()=>{const v=Number(km.value),n=readProgress(),item=n.entries.find(x=>x.id===e.id);if(!item||!Number.isFinite(v)||v<=0||v>100||!day.value||day.value>day.max||!type.value.trim())return;Object.assign(item,{km:v,date:day.value,type:type.value.trim().slice(0,40)});saveProgress(n);clearCards();showBadges();});});del.addEventListener("click",()=>{if(!window.confirm(en?"Delete this local activity?":"Obrisati ovu lokalnu aktivnost?"))return;const n=readProgress();n.entries=n.entries.filter(x=>x.id!==e.id);saveProgress(n);clearCards();showBadges();});row.append(label,edit,del);log.append(row);});};filter.addEventListener("change",renderLog);renderLog();
    const weekly=document.createElement("div");weekly.className="pingu-week-chart";const today=new Date(),week=Array.from({length:7},(_,i)=>{const d=new Date(today);d.setDate(today.getDate()-6+i);const key=d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");return {key,km:p.entries.filter(e=>e.date===key).reduce((s,e)=>s+e.km,0)};}),max=Math.max(1,...week.map(x=>x.km));week.forEach(x=>{const col=document.createElement("div"),bar=document.createElement("i"),label=document.createElement("small");bar.style.height=Math.max(4,x.km/max*58)+"px";bar.title=x.key+": "+x.km.toFixed(2)+" km";label.textContent=x.key.slice(8);col.append(bar,label);weekly.append(col);});const record=document.createElement("p");record.className="pingu-diary-stats";record.textContent=(en?"Best logged session: ":"Najduža evidentirana aktivnost: ")+Math.max(0,...p.entries.map(e=>e.km)).toFixed(2)+" km";
    c.append(tag,title,summary,level,stat,goalWrap,grid,missions,form);const h2=document.createElement("strong");h2.textContent=en?"Weekly progress and diary":"Sedmični napredak i dnevnik";c.append(h2,weekly,filter,exportBtn,backupRow,record,log);const note=document.createElement("small");note.className="pingu-feature-note";note.textContent=en?"Private browser diary only. It does not change official results. CSV is saved on your device.":"Privatni dnevnik u ovom pregledniku. Ne mijenja zvanične rezultate. CSV se preuzima na tvoj uređaj.";c.append(note);
  };
    const showDiary=()=>showBadges();
  const showChallenge=()=>{addDailyChallenge();const c=$("[data-cards]").lastElementChild,en=lang==="en";const btn=document.createElement("button");btn.type="button";btn.textContent=en?"I completed this challenge":"Završio/la sam izazov";btn.addEventListener("click",()=>{const p=readProgress();if(!p.entries.some(e=>e.type==="Izazov"&&e.date===new Date().toISOString().slice(0,10))){p.entries.push({id:newEntryId(),km:0,date:new Date().toISOString().slice(0,10),type:"Izazov"});saveProgress(p);}scene?.mood("celebrate");btn.textContent=en?"Challenge saved":"Izazov evidentiran";btn.disabled=true;});c.append(btn);};
  const showQuiz=()=>{const en=lang==="en",c=toolCard(),tag=document.createElement("small"),title=document.createElement("strong"),q=document.createElement("p"),opts=document.createElement("div"),out=document.createElement("p");tag.textContent=en?"RACE KNOWLEDGE":"KVIZ O TRCI";title.textContent=en?"Quick race quiz":"Brzi kviz o trci";q.textContent=en?"What is the minimum approved distance needed for a digital medal?":"Koliko je najmanje odobrenih kilometara potrebno za digitalnu medalju?";opts.className="pingu-quiz-options";["2 km","4 km","5 km"].forEach(v=>{const b=document.createElement("button");b.type="button";b.textContent=v;b.addEventListener("click",()=>{out.textContent=v==="4 km"?(en?"Correct. You need at least 4 approved kilometres.":"Tačno. Potrebna su najmanje 4 odobrena kilometra."):(en?"Not quite. The minimum is 4 approved kilometres.":"Nije tačno. Minimum su 4 odobrena kilometra.");scene?.mood(v==="4 km"?"celebrate":"think");});opts.append(b);});c.append(tag,title,q,opts,out);};
  const reminderTimers = new Map();
  const reminderStorageKey = "pingu-reminders-v1";
  const readReminders = () => {
    try {
      const values = JSON.parse(safeStorage.get(reminderStorageKey) || "[]");
      return Array.isArray(values) ? values.filter(item => item && typeof item.id === "string" && typeof item.time === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(item.time) && ["once","daily","weekdays"].includes(item.repeat)).slice(0, 12) : [];
    } catch { return []; }
  };
  const writeReminders = values => safeStorage.set(reminderStorageKey, JSON.stringify(values.slice(0, 12)));
  const nextReminderDate = item => {
    const [hh, mm] = item.time.split(":").map(Number), now = new Date(), next = new Date();
    next.setHours(hh, mm, 0, 0);
    if (item.repeat === "weekdays") {
      while (next <= now || next.getDay() === 0 || next.getDay() === 6) next.setDate(next.getDate() + 1);
    } else if (next <= now) next.setDate(next.getDate() + 1);
    return next;
  };
  const scheduleReminder = item => {
    const previous = reminderTimers.get(item.id);
    if (previous) window.clearTimeout(previous);
    const target = nextReminderDate(item), delay = Math.max(0, target.getTime() - Date.now());
    const timer = window.setTimeout(() => {
      if (item.repeat !== "once" && reminderTimers.has(item.id)) scheduleReminder(item);
      if ("Notification" in window && Notification.permission === "granted") {
        const en = lang === "en";
        try { new Notification(item.label || (en ? "Time for your next step" : "Vrijeme je za sljedeći korak"), { body: en ? "A small, safe step is enough. — Pingu" : "I mali, siguran korak je sasvim dovoljan. — Pingu", tag: "pingu-" + item.id }); } catch { /* Browser support varies. */ }
      }
      if (item.repeat === "once") {
        reminderTimers.delete(item.id);
        writeReminders(readReminders().filter(value => value.id !== item.id));
        if (opened) { clearCards(); showReminder(); }
      }
    }, Math.min(delay, 2147480000));
    reminderTimers.set(item.id, timer);
  };
  const restoreReminders = () => readReminders().forEach(scheduleReminder);
  const showReminder=()=> {
    const en=lang==="en",c=toolCard(),tag=document.createElement("small"),title=document.createElement("strong"),copy=document.createElement("p"),time=document.createElement("input"),repeat=document.createElement("select"),label=document.createElement("input"),btn=document.createElement("button"),status=document.createElement("p"),list=document.createElement("div");
    tag.textContent=en?"SMART LOCAL REMINDERS":"PAMETNI LOKALNI PODSJETNICI";
    title.textContent=en?"Choose a rhythm that works for you":"Odaberi ritam koji ti odgovara";
    copy.textContent=en?"One-time, daily or weekday reminders. They run only while this page stays open; nothing is sent to a server.":"Jednokratni, dnevni ili radnim danima. Rade samo dok je stranica otvorena; ništa se ne šalje serveru.";
    time.type="time";time.value="18:00";time.setAttribute("aria-label",en?"Reminder time":"Vrijeme podsjetnika");
    label.type="text";label.maxLength=60;label.placeholder=en?"e.g. Easy 15-minute walk":"npr. Lagana šetnja 15 minuta";label.setAttribute("aria-label",en?"Reminder title":"Naziv podsjetnika");
    repeat.setAttribute("aria-label",en?"Repeat":"Ponavljanje");
    [["once",en?"Once":"Jednom"],["daily",en?"Every day":"Svaki dan"],["weekdays",en?"Weekdays":"Radnim danima"]].forEach(([value,text])=>{const option=document.createElement("option");option.value=value;option.textContent=text;repeat.append(option);});
    btn.type="button";btn.textContent=en?"Save reminder":"Sačuvaj podsjetnik";
    status.className="pingu-tool-result";status.setAttribute("aria-live","polite");
    const renderList=()=>{
      list.replaceChildren();list.className="pingu-reminder-list";
      const saved=readReminders();
      if(!saved.length){const empty=document.createElement("p");empty.textContent=en?"No reminders saved yet.":"Još nema sačuvanih podsjetnika.";list.append(empty);return;}
      saved.forEach(item=>{
        const row=document.createElement("div"),meta=document.createElement("span"),remove=document.createElement("button");
        row.className="pingu-reminder-row";meta.textContent=item.time+" · "+(item.repeat==="daily"?(en?"Daily":"Svaki dan"):item.repeat==="weekdays"?(en?"Weekdays":"Radnim danima"):(en?"Once":"Jednom"))+" · "+item.label;
        remove.type="button";remove.textContent=en?"Remove":"Ukloni";remove.setAttribute("aria-label",(en?"Remove reminder: ":"Ukloni podsjetnik: ")+item.label);
        remove.addEventListener("click",()=>{const timer=reminderTimers.get(item.id);if(timer)window.clearTimeout(timer);reminderTimers.delete(item.id);writeReminders(readReminders().filter(value=>value.id!==item.id));renderList();status.textContent=en?"Reminder removed.":"Podsjetnik uklonjen.";});
        row.append(meta,remove);list.append(row);
      });
    };
    btn.addEventListener("click",async()=>{
      if(!("Notification" in window)){status.textContent=en?"Notifications are not supported by this browser.":"Ovaj preglednik ne podržava obavijesti.";return;}
      let permission=Notification.permission;
      if(permission!=="granted"){try{permission=await Notification.requestPermission();}catch{permission="denied";}}
      if(permission!=="granted"){status.textContent=en?"Notification permission was not granted.":"Dozvola za obavijesti nije odobrena.";return;}
      if(!time.value){status.textContent=en?"Choose a time first.":"Prvo odaberi vrijeme.";return;}
      const saved=readReminders(),item={id:newEntryId(),time:time.value,repeat:repeat.value,label:(label.value.trim()||(en?"Movement break":"Pauza za kretanje")).slice(0,60)};
      if(saved.length>=12){status.textContent=en?"You can save up to 12 reminders.":"Možeš sačuvati najviše 12 podsjetnika.";return;}
      saved.push(item);writeReminders(saved);scheduleReminder(item);renderList();
      status.textContent=(en?"Saved for ":"Sačuvano za ")+nextReminderDate(item).toLocaleString(en?"en-GB":"bs-BA",{weekday:"short",hour:"2-digit",minute:"2-digit"});
    });
    c.append(tag,title,copy,time,label,repeat,btn,status,list);
    const note=document.createElement("small");note.className="pingu-feature-note";note.textContent=en?"Browser-local only. Closing this tab or browser stops scheduled notifications.":"Samo lokalno u pregledniku. Zatvaranje taba ili preglednika prekida zakazane obavijesti.";c.append(note);renderList();
  };
  const showVoice=()=>{
    const en=lang==="en",c=toolCard(),tag=document.createElement("small"),title=document.createElement("strong"),copy=document.createElement("p"),rate=document.createElement("input"),voice=document.createElement("select"),test=document.createElement("button"),stop=document.createElement("button"),state=document.createElement("div");
    tag.textContent=en?"VOICE STUDIO":"GLASOVNI MOD";title.textContent=en?"Pingu voice controls":"Kontrole Pinguovog glasa";copy.textContent=en?"Choose an available system voice, adjust speed, preview it or stop speech. Voice availability depends on your device.":"Odaberi dostupan sistemski glas, brzinu, poslušaj probu ili zaustavi govor. Dostupnost zavisi od uređaja.";
    rate.type="range";rate.min=".7";rate.max="1.3";rate.step=".05";rate.value=safeStorage.get("pingu-voice-rate")||".94";rate.setAttribute("aria-label",en?"Speech speed":"Brzina govora");rate.addEventListener("input",()=>safeStorage.set("pingu-voice-rate",rate.value));
    voice.setAttribute("aria-label",en?"Speech voice":"Glas");const populate=()=>{const selected=safeStorage.get("pingu-voice-name")||"";voice.replaceChildren();const auto=document.createElement("option");auto.value="";auto.textContent=en?"Automatic voice":"Automatski glas";voice.append(auto);if("speechSynthesis"in window)speechSynthesis.getVoices().filter(v=>v.lang.toLowerCase().startsWith(lang)||(lang==="bs"&&/hr|sr/i.test(v.lang))).forEach(v=>{const o=document.createElement("option");o.value=v.name;o.textContent=v.name+" · "+v.lang;voice.append(o);});voice.value=selected;};populate();if("speechSynthesis"in window)speechSynthesis.addEventListener?.("voiceschanged",populate);voice.addEventListener("change",()=>safeStorage.set("pingu-voice-name",voice.value));
    test.type=stop.type="button";test.textContent=en?"Preview voice":"Testiraj glas";stop.textContent=en?"Stop speaking":"Zaustavi govor";test.addEventListener("click",()=>say(en?"Hello! I'm Pingu. Every step counts.":"Zdravo! Ja sam Pingu. Svaki korak se računa."));stop.addEventListener("click",()=>{if("speechSynthesis"in window)speechSynthesis.cancel();if(recognition)recognition.stop();state.textContent=en?"Speech stopped.":"Govor je zaustavljen.";});state.className="pingu-voice-visual";state.setAttribute("aria-live","polite");state.textContent=en?"Voice controls ready":"Glasovne kontrole spremne";c.append(tag,title,copy,rate,voice,test,stop,state);
  };
  const showPhotoGuide=()=>{const c=toolCard(),en=lang==="en",tag=document.createElement("small"),title=document.createElement("strong"),list=document.createElement("ol"),note=document.createElement("p"),link=document.createElement("a");tag.textContent=en?"PHOTO PROOF GUIDE":"FOTO VODIČ ZA DOKAZ";title.textContent=en?"Make your activity proof easy to review":"Pripremi dokaz koji se lako provjerava";(en?["Open the activity in your tracking app.","Make sure the date and total distance are visible.","Include a GPS route/map when available or requested.","Keep the original screenshot; do not edit key details."]:["Otvori aktivnost u aplikaciji za praćenje.","Provjeri da su datum i ukupna distanca jasno vidljivi.","Priloži GPS rutu/mapu kada je dostupna ili potrebna.","Sačuvaj originalni snimak ekrana; ne mijenjaj ključne podatke."]).forEach(x=>{const li=document.createElement("li");li.textContent=x;list.append(li);});note.textContent=en?"Submit only through the official activity submission form. Never send private access tokens to Pingu.":"Dokaz pošalji isključivo kroz zvanični obrazac za dostavu aktivnosti. Pingu nikada ne šalji privatni pristupni token.";link.href="#dostava-aktivnosti";link.textContent=en?"Open submission":"Otvori dostavu aktivnosti";c.append(tag,title,list,note,link);};
  const showMotivation=()=>{const en=lang==="en",c=toolCard(),tag=document.createElement("small"),title=document.createElement("strong"),copy=document.createElement("p"),btn=document.createElement("button"),out=document.createElement("p");const lines=en?["A small, repeatable effort beats one perfect day.","Your pace is yours. Consistency matters more than speed.","Rest is part of training. Come back when you are ready."]:["Mali, ponovljiv napor vrijedi više od jednog savršenog dana.","Tvoj tempo je tvoj. Kontinuitet je važniji od brzine.","Odmor je dio treninga. Vrati se kada budeš spreman/spremna."];tag.textContent=en?"MOTIVATION MODE":"MOTIVACIJSKI MOD";title.textContent=en?"A little encouragement":"Malo ohrabrenja";copy.textContent=en?"Choose a short, pressure-free reminder.":"Odaberi kratku poruku bez pritiska.";btn.type="button";btn.textContent=en?"New message":"Nova poruka";btn.addEventListener("click",()=>{out.textContent=lines[Math.floor(Math.random()*lines.length)];scene?.mood("happy");});c.append(tag,title,copy,btn,out);};
  const showHelp=()=>{const c=toolCard(),en=lang==="en",tag=document.createElement("small"),title=document.createElement("strong"),copy=document.createElement("p"),links=document.createElement("div");tag.textContent=en?"HELP CENTRE":"CENTAR ZA POMOĆ";title.textContent=en?"Fast answers and safe guidance":"Brzi odgovori i sigurne upute";copy.textContent=en?"Pingu can explain registration, deadlines, eligible activities, proof and public results. Never share your private access token in chat.":"Pingu može objasniti prijavu, rokove, priznate aktivnosti, dokaze i javne rezultate. Nikada ne dijeli privatni pristupni token u chatu.";links.className="pingu-guide-links";[["FAQ","pitanja"],["Pravila","pravila"],["Dostava aktivnosti","dostava-aktivnosti"],["Kontakt","kontakt"]].forEach(([label,id])=>{const a=document.createElement("a");a.href="#"+id;a.textContent=label;links.append(a);});c.append(tag,title,copy,links);};
  const showStyle=()=>{
    const en=lang==="en",c=toolCard(),tag=document.createElement("small"),title=document.createElement("strong"),grid=document.createElement("div");tag.textContent=en?"SEASONAL OUTFITS":"SEZONSKI KOSTIMI";title.textContent=en?"Choose Pingu's look":"Odaberi Pinguov izgled";grid.className="pingu-style-options";
    [["classic",en?"Classic":"Klasični"],["winter",en?"Ice blue":"Ledeno plavi"],["holiday",en?"Holiday green":"Novogodišnji"],["night",en?"Midnight":"Ponoćni"]].forEach(([key,label])=>{const b=document.createElement("button");b.type="button";b.textContent=label;b.addEventListener("click",()=>{safeStorage.set("pingu-style",key);scene?.setStyle?.(key);$("[data-stage]").dataset.costume=key;grid.querySelectorAll("button").forEach(x=>x.classList.toggle("is-selected",x===b));scene?.mood("happy");});b.classList.toggle("is-selected",safeStorage.get("pingu-style")===key);grid.append(b);});
    c.append(tag,title,grid);const saved=safeStorage.get("pingu-style")||"classic";scene?.setStyle?.(saved);$("[data-stage]").dataset.costume=saved;
  };
  const showGuide=()=>{const en=lang==="en",c=toolCard(),tag=document.createElement("small"),title=document.createElement("strong"),copy=document.createElement("p"),links=document.createElement("div");tag.textContent=en?"RACE NAVIGATOR":"VODIČ KROZ TRKU";title.textContent=en?"Where would you like to go?":"Kuda želiš dalje?";copy.textContent=en?"Jump directly to an official section.":"Otvori direktno zvaničnu sekciju stranice.";links.className="pingu-guide-links";[["Prijava","prijava"],["Pravila","pravila"],["Rokovi","rokovi"],["Dostava aktivnosti","dostava-aktivnosti"],["Rezultati","rezultati"],["FAQ","pitanja"],["Kontakt","kontakt"]].forEach(([label,id])=>{const a=document.createElement("a");a.href="#"+id;a.textContent=label;links.append(a);});c.append(tag,title,copy,links);};
  const localDateKey=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
  const showCalendar=()=>{
    const en=lang==="en",p=readProgress(),c=toolCard(),tag=document.createElement("small"),title=document.createElement("strong"),copy=document.createElement("p"),month=document.createElement("input"),grid=document.createElement("div"),detail=document.createElement("div");
    tag.textContent=en?"ACTIVITY CALENDAR":"KALENDAR AKTIVNOSTI";title.textContent=en?"Your movement, day by day":"Tvoje aktivnosti, dan po dan";copy.textContent=en?"Select a day to inspect locally logged sessions.":"Odaberi dan za pregled lokalno evidentiranih aktivnosti.";
    month.type="month";month.value=new Date().toISOString().slice(0,7);month.setAttribute("aria-label",en?"Choose month":"Odaberi mjesec");grid.className="pingu-calendar-grid";detail.className="pingu-calendar-detail";detail.setAttribute("aria-live","polite");
    const render=()=>{grid.replaceChildren();const [y,m]=month.value.split("-").map(Number);if(!y||!m)return;const first=new Date(y,m-1,1),offset=(first.getDay()+6)%7,total=new Date(y,m,0).getDate(),days=en?["Mon","Tue","Wed","Thu","Fri","Sat","Sun"]:["Pon","Uto","Sri","Čet","Pet","Sub","Ned"];days.forEach(d=>{const x=document.createElement("span");x.className="pingu-calendar-weekday";x.textContent=d;grid.append(x);});for(let i=0;i<offset;i++){const x=document.createElement("span");x.className="pingu-calendar-empty";grid.append(x);}for(let day=1;day<=total;day++){const date=new Date(y,m-1,day),key=localDateKey(date),entries=p.entries.filter(e=>e.date===key),km=entries.reduce((s,e)=>s+e.km,0),button=document.createElement("button");button.type="button";button.className="pingu-calendar-day"+(entries.length?" has-activity":"");button.textContent=String(day);button.title=km.toFixed(2)+" km · "+entries.length+" "+(en?"activities":"aktivnosti");button.setAttribute("aria-label",key+", "+km.toFixed(2)+" km");button.addEventListener("click",()=>{detail.replaceChildren();const heading=document.createElement("strong");heading.textContent=key+" · "+km.toFixed(2)+" km";detail.append(heading);if(!entries.length){const empty=document.createElement("p");empty.textContent=en?"No activity logged.":"Nema evidentirane aktivnosti.";detail.append(empty);}entries.forEach(e=>{const line=document.createElement("p");line.textContent=e.type+" · "+e.km.toFixed(2)+" km";detail.append(line);});});grid.append(button);}};
    month.addEventListener("change",render);render();c.append(tag,title,copy,month,grid,detail);const note=document.createElement("small");note.className="pingu-feature-note";note.textContent=en?"Private diary calendar. Only this browser's entries appear here.":"Privatni kalendar dnevnika. Prikazuje samo unose iz ovog preglednika.";c.append(note);
  };
  const showInsights=()=>{
    const en=lang==="en",p=readProgress(),c=toolCard(),tag=document.createElement("small"),title=document.createElement("strong"),copy=document.createElement("p"),stats=document.createElement("div"),recommend=document.createElement("div");
    tag.textContent=en?"PERSONAL TRAINING INSIGHTS":"ANALIZA LIČNOG NAPRETKA";title.textContent=en?"A clearer view of your consistency":"Jasniji pregled tvog kontinuiteta";copy.textContent=en?"Based only on activities saved in this browser.":"Analiza koristi isključivo aktivnosti sačuvane u ovom pregledniku.";
    const start=new Date();start.setHours(0,0,0,0);const totalFor=(from,to)=>p.entries.filter(e=>{const d=new Date(e.date+"T00:00:00");return d>=from&&d<to;}).reduce((s,e)=>s+e.km,0),today=new Date(start),last7=new Date(start);last7.setDate(last7.getDate()-6);const prev7=new Date(last7);prev7.setDate(prev7.getDate()-7);const next=new Date(start);next.setDate(next.getDate()+1);const current=totalFor(last7,next),previous=totalFor(prev7,last7),allDays=new Set(p.entries.filter(e=>e.km>0).map(e=>e.date)).size,avg=p.entries.length?p.km/p.entries.filter(e=>e.km>0).length:0;
    stats.className="pingu-insight-grid";[[en?"Total distance":"Ukupna distanca",p.km.toFixed(2)+" km"],[en?"Last 7 days":"Posljednjih 7 dana",current.toFixed(2)+" km"],[en?"Previous 7 days":"Prethodnih 7 dana",previous.toFixed(2)+" km"],[en?"Active days":"Aktivni dani",String(allDays)],[en?"Average session":"Prosjek po aktivnosti",avg.toFixed(2)+" km"]].forEach(([label,value])=>{const item=document.createElement("div"),small=document.createElement("small"),strong=document.createElement("strong");small.textContent=label;strong.textContent=value;item.append(small,strong);stats.append(item);});
    recommend.className="pingu-insight-recommendation";const delta=current-previous;recommend.textContent=p.entries.length===0?(en?"Add a few activities to unlock meaningful trends.":"Dodaj nekoliko aktivnosti da bi analiza imala smisla."):delta>0.01?(en?"Your last 7 days are "+delta.toFixed(2)+" km ahead of the previous week. Keep the same comfortable rhythm.":"Posljednjih 7 dana si "+delta.toFixed(2)+" km iznad prethodne sedmice. Zadrži ugodan ritam."):delta<-.01?(en?"Your recent distance is lower. Consider an easy, manageable session—or rest if needed.":"Nedavna distanca je manja. Razmotri laganu aktivnost ili odmor ako ti je potreban."): (en?"Your weekly distance is steady. Consistency is a useful signal.":"Sedmična distanca je stabilna. Kontinuitet je dobar pokazatelj.");c.append(tag,title,copy,stats,recommend);const note=document.createElement("small");note.className="pingu-feature-note";note.textContent=en?"These are self-reported diary entries, not verified race results or medical guidance.":"Ovo su lični unosi iz dnevnika, a ne verifikovani rezultati trke niti medicinski savjet.";c.append(note);
  };
  const showWinterWorld=()=>{
    const en=lang==="en",p=readProgress(),c=toolCard(),tag=document.createElement("small"),title=document.createElement("strong"),copy=document.createElement("p"),world=document.createElement("div"),status=document.createElement("p");
    tag.textContent=en?"PINGU'S WINTER WORLD":"PINGUOV ZIMSKI SVIJET";title.textContent=en?"Explore the snowy village":"Istraži snježno selo";copy.textContent=en?"Tap a place to discover a small animation. Your progress unlocks new decorations.":"Dodirni lokaciju i otkrij animaciju. Tvoj napredak otključava nove ukrase.";
    world.className="pingu-winter-world";world.innerHTML='<button type="button" data-world="igloo"><span>🏠</span><b>Iglo</b></button><button type="button" data-world="tree"><span>🎄</span><b>Jelka</b></button><button type="button" data-world="hill"><span>⛰️</span><b>Brdo</b></button><button type="button" data-world="lake"><span>❄️</span><b>Jezero</b></button>';
    if(en)world.querySelectorAll("b").forEach((n,i)=>n.textContent=["Igloo","Tree","Hill","Lake"][i]);status.className="pingu-world-status";status.textContent=(en?"Your village level: ":"Nivo tvog sela: ")+Math.min(5,1+Math.floor(p.km/10))+" · "+p.km.toFixed(1)+" km";
    world.querySelectorAll("button").forEach(btn=>btn.addEventListener("click",()=>{const place=btn.dataset.world,moods={igloo:"happy",tree:"celebrate",hill:"run",lake:"dance"};scene?.mood(moods[place]);status.textContent=({igloo:en?"Pingu is warming up inside the igloo.":"Pingu se grije u iglou.",tree:en?"The tree lights are sparkling!":"Lampice na jelci svijetle!",hill:en?"Pingu is climbing the snowy hill!":"Pingu se penje uz snježno brdo!",lake:en?"A little dance on the frozen lake!":"Mali ples na zaleđenom jezeru!"})[place];}));c.append(tag,title,copy,world,status);const note=document.createElement("small");note.className="pingu-feature-note";note.textContent=en?"Decorative mini-world; no location or personal data is collected.":"Dekorativni mini-svijet; ne prikuplja lokaciju ni lične podatke.";c.append(note);
  };
  const showTool=key=>{clearCards();if(key==="guide")showGuide();if(key==="coach")showCoach();if(key==="badges"||key==="diary")showBadges();if(key==="calendar")showCalendar();if(key==="insights")showInsights();if(key==="world")showWinterWorld();if(key==="style")showStyle();if(key==="challenge")showChallenge();if(key==="quiz")showQuiz();if(key==="reminder")showReminder();if(key==="help")showHelp();if(key==="voice")showVoice();if(key==="photo")showPhotoGuide();if(key==="motivation")showMotivation();$("[data-cards]").scrollTop=0;};

  const addActionCard = (eyebrow, title, description, href, action) => {
    const card=document.createElement("article"); card.className="pingu-action-card";
    const tag=document.createElement("small"); tag.textContent=eyebrow;
    const heading=document.createElement("strong"); heading.textContent=title;
    const copy=document.createElement("p"); copy.textContent=description;
    const link=document.createElement("a"); link.href=href; link.textContent=action;
    card.append(tag,heading,copy,link); $("[data-cards]").append(card);
  };

  const addDeadlineCard = () => {
    const en=lang==="en";
    const card=document.createElement("article"); card.className="pingu-feature-card pingu-deadline-card";
    const eyebrow=document.createElement("small"); eyebrow.textContent=en?"PERSONAL DEADLINE":"TVOJ ROK";
    const title=document.createElement("strong"); title.textContent=en?"Calculate your race deadline":"Izračunaj svoj rok za trku";
    const copy=document.createElement("p"); copy.textContent=en?"Choose your registration date. No name or participant code is needed.":"Odaberi datum prijave. Nisu potrebni ime ni pristupni kod.";
    const input=document.createElement("input"); input.type="date"; input.min="2026-12-01"; input.max="2027-01-15"; input.setAttribute("aria-label",en?"Registration date":"Datum prijave");
    const result=document.createElement("div"); result.className="pingu-deadline-result"; result.setAttribute("aria-live","polite"); result.textContent=en?"Your deadline will appear here.":"Ovdje će se prikazati tvoj rok.";
    input.addEventListener("change",()=>{
      const value=input.value;
      if(!value){result.textContent=en?"Choose a valid date.":"Odaberi ispravan datum.";return;}
      if(value<"2026-12-01"||value>"2027-01-15"){result.textContent=en?"Registration dates are 1 Dec 2026–15 Jan 2027.":"Prijave traju od 1. decembra 2026. do 15. januara 2027.";return;}
      const deadline=value<="2027-01-03"?"03.01.2027.":"15.01.2027.";
      result.textContent=en?"Your activity and proof submission deadline is "+(deadline==="03.01.2027."?"3 January 2027":"15 January 2027")+".":"Tvoj rok za završetak aktivnosti i dostavu dokaza je "+deadline;
    });
    card.append(eyebrow,title,copy,input,result); $("[data-cards]").append(card);
  };
  const addDailyChallenge = () => {
    const en=lang==="en";
    const challenges=[
      ["Lagani start","Prošetaj 15 minuta i obrati pažnju na tempo koji ti najviše odgovara.","Easy start","Take a 15-minute walk and find a comfortable pace."],
      ["Mali kilometarski cilj","Sakupi 2 km laganog hodanja ili trčanja, bez pritiska na brzinu.","Small distance goal","Accumulate 2 km of easy walking or running, with no pressure on speed."],
      ["Aktivni predah","Napravi 10 minuta laganog kretanja i 5 minuta istezanja.","Active break","Move gently for 10 minutes, then stretch for 5 minutes."],
      ["Istraži okolinu","Odaberi novu sigurnu rutu i provedi 20 minuta na otvorenom.","Explore nearby","Choose a new safe route and spend 20 minutes outdoors."],
      ["Dan kontinuiteta","Odvoji 15–20 minuta za aktivnost koju voliš.","Consistency day","Set aside 15–20 minutes for an activity you enjoy."],
      ["Pokreni ekipu","Pozovi prijatelja u šetnju i zajedno napravite barem 1 km.","Bring a friend","Invite a friend for a walk and cover at least 1 km together."],
      ["Oporavak je trening","Izaberi laganu šetnju ili odmor ako ti je potreban.","Recovery counts","Choose an easy walk or rest if you need it."]
    ];
    const day=Math.floor(Date.now()/86400000); const c=challenges[((day%challenges.length)+challenges.length)%challenges.length];
    const card=document.createElement("article"); card.className="pingu-feature-card pingu-challenge-card";
    const eyebrow=document.createElement("small"); eyebrow.textContent=en?"TODAY'S COMMUNITY CHALLENGE":"DNEVNI IZAZOV";
    const title=document.createElement("strong"); title.textContent=en?c[2]:c[0];
    const copy=document.createElement("p"); copy.textContent=en?c[3]:c[1];
    const note=document.createElement("span"); note.textContent=en?"Move safely and adapt the challenge to your ability.":"Kreći se sigurno i prilagodi izazov svojim mogućnostima.";
    card.append(eyebrow,title,copy,note); $("[data-cards]").append(card);
  };
  const addCommunityCards = async () => {
    const en=lang==="en"; const headers={"apikey":SUPABASE_PUBLISHABLE_KEY,"Content-Type":"application/json"};
    try {
      const opts={method:"POST",headers,body:"{}",signal:AbortSignal.timeout(4500)};
      const [feedRes,clubRes]=await Promise.all([
        fetch(SUPABASE_URL+"/rest/v1/rpc/get_public_activity_feed",{...opts,headers:{...headers}}),
        fetch(SUPABASE_URL+"/rest/v1/rpc/get_public_club_leaderboard",{...opts,headers:{...headers}})
      ]);
      const wrap=document.createElement("article"); wrap.className="pingu-feature-card pingu-community-card";
      const title=document.createElement("strong"); title.textContent=en?"Community pulse":"Puls zajednice"; wrap.append(title);
      if(feedRes.ok){
        const feed=await feedRes.json(); const section=document.createElement("div"); section.className="pingu-community-list";
        const heading=document.createElement("small"); heading.textContent=en?"LATEST APPROVED ACTIVITIES":"POSLJEDNJE ODOBRENE AKTIVNOSTI"; section.append(heading);
        (Array.isArray(feed)?feed:[]).slice(0,5).forEach(item=>{
          const line=document.createElement("p"); const name=item.display_name|| (en?"Participant":"Učesnik");
          const type=String(item.activity_type||"").replace(/_/g," ");
          const km=Number(item.distance_km);
          line.textContent=name+" · "+type+" · "+(Number.isFinite(km)?km.toLocaleString(en?"en-US":"bs-BA",{maximumFractionDigits:2})+" km":"—");
          section.append(line);
        });
        if(!feed?.length){const empty=document.createElement("p");empty.textContent=en?"No approved activities yet.":"Još nema odobrenih aktivnosti.";section.append(empty);}
        wrap.append(section);
      }
      if(clubRes.ok){
        const clubs=await clubRes.json(); const section=document.createElement("div"); section.className="pingu-community-list";
        const heading=document.createElement("small"); heading.textContent=en?"CLUB LEADERS":"KLUBOVI U VODSTVU"; section.append(heading);
        (Array.isArray(clubs)?clubs:[]).slice(0,5).forEach(item=>{
          const line=document.createElement("p"); line.textContent="#"+item.rank_no+" "+item.club_name+" · "+item.participant_count+" "+(en?"members":"članova")+" · "+Number(item.approved_km||0).toLocaleString(en?"en-US":"bs-BA",{maximumFractionDigits:2})+" km"; section.append(line);
        });
        if(!clubs?.length){const empty=document.createElement("p");empty.textContent=en?"No club results yet.":"Još nema rezultata klubova.";section.append(empty);}
        wrap.append(section);
      }
      if(!feedRes.ok&&!clubRes.ok) throw new Error("community data unavailable");
      const note=document.createElement("small");note.className="pingu-feature-note";note.textContent=en?"Public data only. Names appear only where display consent was provided.":"Samo javni podaci. Imena se prikazuju isključivo uz datu saglasnost.";wrap.append(note);
      $("[data-cards]").append(wrap);
    } catch(error){console.warn("Pingu community snapshot unavailable",error);}
  };
  const addNextStepCard = question => {
    const q=String(question||"").toLocaleLowerCase("bs-BA"),en=lang==="en";
    let title=en?"Keep exploring the race":"Nastavi kroz trku",desc=en?"Choose a useful next step or open the official race information.":"Odaberi sljedeći korak ili otvori zvanične informacije o trci.",href="#pitanja",action=en?"Open FAQ":"Otvori FAQ",label=en?"YOUR NEXT STEP":"SLJEDEĆI KORAK";
    if(/prijav|registr|signup|sign up/.test(q)){title=en?"Ready to join?":"Spreman za prijavu?";desc=en?"Open the registration form and complete your entry.":"Otvori obrazac i završi prijavu na trku.";href="#prijava";action=en?"Register":"Prijavi se";}
    else if(/dokaz|proof|aktivnost|activity|dostav|submit/.test(q)){title=en?"Prepare your activity proof":"Pripremi dokaz aktivnosti";desc=en?"Check the requirements before submitting date and distance evidence.":"Provjeri šta dokaz treba sadržavati prije dostave.";href="#dostava-aktivnosti";action=en?"Submit activity":"Dostavi aktivnost";}
    else if(/rezultat|poredak|kilometr|učesnik|ucesnik|participants|leaderboard|results|klub|club|koliko/.test(q)){title=en?"See the live race board":"Pogledaj stanje trke";desc=en?"Open the public results and community progress.":"Otvori javne rezultate i napredak zajednice.";href="#rezultati";action=en?"View results":"Pogledaj rezultate";}
    else if(/rok|deadline|datum/.test(q)){title=en?"Check the official deadlines":"Provjeri zvanične rokove";desc=en?"See the registration-based activity and evidence deadlines.":"Pogledaj rokove koji zavise od datuma prijave.";href="#rokovi";action=en?"View deadlines":"Pogledaj rokove";}
    else if(/medalj|diplom|award/.test(q)){title=en?"What happens after 4 km?":"Šta nakon 4 km?";desc=en?"Review the medal, diploma and activity approval process.":"Pogledaj uslove za medalju, diplomu i pregled aktivnosti.";href="#pravila";action=en?"See the rules":"Pogledaj pravila";}
    const card=document.createElement("article");card.className="pingu-feature-card pingu-next-step";
    const tag=document.createElement("small");tag.textContent=label;
    const h=document.createElement("strong");h.textContent=title;
    const p=document.createElement("p");p.textContent=desc;
    const a=document.createElement("a");a.href=href;a.textContent=action;
    card.append(tag,h,p,a);
    const quick=document.createElement("div");quick.className="pingu-quick-actions";
    [[en?"Race rules":"Pravila trke","pravila"],[en?"Registration":"Prijava","prijava"],[en?"Results":"Rezultati","rezultati"]].forEach(([name,key])=>{const link=document.createElement("a");link.href="#"+key;link.textContent=name;quick.append(link);});
    card.append(quick);$("[data-cards]").append(card);
  };
  const addFourKmPlanner = () => {
    const en=lang==="en",card=document.createElement("article");card.className="pingu-feature-card pingu-planner-card";
    const tag=document.createElement("small");tag.textContent=en?"YOUR 4 KM PLAN":"PLAN ZA 4 KM";
    const title=document.createElement("strong");title.textContent=en?"Split the distance into small steps":"Podijeli kilometre na manje korake";
    const p=document.createElement("p");p.textContent=en?"A simple example: 2 km + 1 km + 1 km across eligible activities. Your total must reach at least 4 approved kilometres.":"Jednostavan primjer: 2 km + 1 km + 1 km kroz priznate aktivnosti. Ukupno moraš imati najmanje 4 odobrena kilometra.";
    const steps=document.createElement("ol");["2 km","1 km","1 km"].forEach((v,i)=>{const li=document.createElement("li");li.textContent=(en?"Activity ":"Aktivnost ")+(i+1)+" · "+v;steps.append(li);});
    const note=document.createElement("span");note.textContent=en?"Only activities with valid date and distance evidence count.":"Računaju se samo aktivnosti s ispravnim dokazom datuma i distance.";
    card.append(tag,title,p,steps,note);$("[data-cards]").append(card);
  };
  const addEvidenceChecklist = () => {
    const en=lang==="en",card=document.createElement("article");card.className="pingu-feature-card pingu-checklist-card";
    const tag=document.createElement("small");tag.textContent=en?"BEFORE YOU SUBMIT":"PRIJE DOSTAVE";
    const title=document.createElement("strong");title.textContent=en?"Activity evidence checklist":"Kontrolna lista dokaza aktivnosti";
    const list=document.createElement("ul");
    (en?["Date of the activity is visible","Distance is clearly shown","GPS route or credible proof is available when needed","Submission is within your deadline"]:["Datum aktivnosti je vidljiv","Pređena distanca je jasno prikazana","GPS ruta ili vjerodostojan dokaz postoji kada je potreban","Dokaz šalješ unutar svog roka"]).forEach(t=>{const li=document.createElement("li");li.textContent=t;list.append(li);});
    const a=document.createElement("a");a.href="#dostava-aktivnosti";a.textContent=en?"Go to activity submission":"Otvori dostavu aktivnosti";
    card.append(tag,title,list,a);$("[data-cards]").append(card);
  };

  const addAdminAnalyticsInfo = () => {
    const en=lang==="en"; const card=document.createElement("article");card.className="pingu-feature-card pingu-admin-card";
    const tag=document.createElement("small");tag.textContent=en?"ORGANIZER AREA":"ORGANIZATORSKI PANEL";
    const title=document.createElement("strong");title.textContent=en?"Protected race analytics":"Zaštićena analitika trke";
    const copy=document.createElement("p");copy.textContent=en?"Detailed participant, activity-review and operational analytics are available only to authorized event administrators in the existing admin panel.":"Detaljna analitika učesnika, pregleda aktivnosti i rada trke dostupna je samo ovlaštenim administratorima kroz postojeći administratorski panel.";
    const note=document.createElement("span");note.textContent=en?"Pingu displays public aggregates only.":"Pingu prikazuje isključivo javne zbirne podatke.";
    const link=document.createElement("a");link.href="./admin.html#admin-advanced-analytics";link.textContent=en?"Open protected admin analytics":"Otvori administratorsku analitiku";link.rel="noopener";
    card.append(tag,title,copy,link,note);$("[data-cards]").append(card);
  };

  const renderCards = async question => {
    clearCards(); const q=String(question||"").toLocaleLowerCase("bs-BA"); const en=lang==="en";
    const routes=[
      [/prijav|registr|signup|sign up/, "POČNI OVDJE","Prijavi se na trku","Otvori obrazac za prijavu i osiguraj svoje mjesto.","#prijava","Otvori prijavu"],
      [/pravil|rules|activity|aktivnost|rok|deadline|dokaz|proof|dostav|submit|4 km/, "VODIČ KROZ TRKU","Pravila i dostava aktivnosti","Pogledaj priznate aktivnosti, potrebne dokaze i rokove.", "#pravila","Otvori vodič"],
      [/rezultat|poredak|rang|koliko|kilometr|učesnik|ucesnik|participants|leaderboard|results|klub|club|cilj|goal/, "REZULTATI UŽIVO","Napredak trke","Pogledaj javni poredak i napredak zajednice.", "#rezultati","Pogledaj rezultate"],
      [/pitanj|faq|help|pomoć|pomoc/, "FAQ","Česta pitanja","Pronađi odgovore na najčešća pitanja.", "#pitanja","Otvori pitanja"],
      [/kontakt|contact|organizator|organiser/, "KONTAKT","Kontaktiraj organizatore","Pošalji poruku putem zvanične kontakt sekcije.", "#kontakt","Kontaktiraj tim"]
    ];
    const match=routes.find(item=>item[0].test(q));
    if(match) addActionCard(en?"RACE GUIDE":match[1],en?"Open the race section":match[2],en?"Go directly to the relevant official section.":match[3],match[4],en?"Open section":match[5]);
    if(/rok za mene|moj rok|datum prijave|calculate.*deadline|my deadline|registration date/.test(q)) addDeadlineCard();
    if(/izazov|challenge|motivacij|motivation/.test(q)) addDailyChallenge();
    if(/zajednic|community|aktivnosti drugih|recent activit|klubov|clubs|community pulse/.test(q)) await addCommunityCards();
    if(/admin|administrat|analitik|analytics|organizer panel/.test(q)) addAdminAnalyticsInfo();
    if(/4\s?km|kako da skupim|plan.*kilometr|distance plan|training plan/.test(q)) addFourKmPlanner();
    if(/dokaz|proof|dostav|submit.*activ|aktivnost.*poslati/.test(q)) addEvidenceChecklist();
    addNextStepCard(question);
    if(/rezultat|poredak|rang|koliko|kilometr|učesnik|ucesnik|participants|leaderboard|results|klub|club|cilj|goal/.test(q)){
      try {
        const headers={"apikey":SUPABASE_PUBLISHABLE_KEY,"Content-Type":"application/json"};
        const [sr,gr]=await Promise.all([fetch(SUPABASE_URL+"/rest/v1/rpc/get_public_event_stats",{method:"POST",headers,body:"{}"}),fetch(SUPABASE_URL+"/rest/v1/rpc/get_public_community_goal",{method:"POST",headers,body:"{}"})]);
        if(!sr.ok) throw new Error("stats unavailable"); const s=await sr.json(); const g=gr.ok?await gr.json():null;
        const card=document.createElement("article"); card.className="pingu-stats-card";
        const h=document.createElement("strong"); h.textContent=en?"Live race snapshot":"Trka u brojkama"; card.append(h);
        const grid=document.createElement("div"); grid.className="pingu-stats-grid";
        [[en?"Participants":"Učesnici",s.participants],[en?"Approved km":"Odobreni km",Number(s.kilometres||0).toLocaleString(en?"en-US":"bs-BA",{maximumFractionDigits:2})],[en?"Clubs":"Klubovi",s.clubs]].forEach(([label,value])=>{const item=document.createElement("div");const b=document.createElement("b");b.textContent=String(value??"—");const small=document.createElement("small");small.textContent=label;item.append(b,small);grid.append(item);});
        card.append(grid);
        if(g&&Number.isFinite(Number(g.progress_percent))){const goal=document.createElement("div");goal.className="pingu-goal";const label=document.createElement("span");label.textContent=(g.headline|| (en?"Community goal":"Zajednički cilj"))+" · "+Number(g.progress_percent).toLocaleString(en?"en-US":"bs-BA",{maximumFractionDigits:1})+"%";const track=document.createElement("div");track.className="pingu-goal-track";const fill=document.createElement("i");fill.style.width=Math.max(0,Math.min(100,Number(g.progress_percent)))+"%";track.append(fill);goal.append(label,track);card.append(goal);}
        const note=document.createElement("small");note.className="pingu-stats-note";note.textContent=en?"Latest public aggregate data.":"Posljednji dostupni javni zbirni podaci.";card.append(note);$("[data-cards]").append(card);
      } catch(error){console.warn("Pingu live stats card unavailable",error);}
    }
    $("[data-messages]").scrollTop=$("[data-messages]").scrollHeight;
  };
  const say = text => {
    if (!voiceEnabled || !("speechSynthesis" in window)) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text); u.lang = lang === "en" ? "en-US" : "bs-BA"; u.rate = Number(safeStorage.get("pingu-voice-rate")) || .94; u.pitch = 1.1;
    const voices = speechSynthesis.getVoices();
    const chosen=safeStorage.get("pingu-voice-name");const v=(chosen?voices.find(x=>x.name===chosen):null)||voices.find(x => x.lang.toLowerCase().startsWith(lang)) || (lang === "bs" ? voices.find(x => /hr|sr/i.test(x.lang)) : null);
    if (v) u.voice = v;
    const stage=$("[data-stage]");stage.classList.add("pingu-speaking");u.onstart=()=>{$("[data-status]").textContent=lang==="en"?"Pingu is speaking…":"Pingu govori…";};u.onend=()=>{stage.classList.remove("pingu-speaking");scene?.mood("idle");$("[data-status]").textContent=lang==="en"?"Ready to chat":"Tu sam za razgovor";};u.onerror=()=>stage.classList.remove("pingu-speaking");scene?.mood("talk");speechSynthesis.speak(u);
  };
  const refreshLang = () => {
    lang = lang === "en" ? "en" : "bs"; safeStorage.set("pingu-language", lang);
    $("[data-lang]").value = lang; $("[data-subtitle]").textContent = lang === "en" ? "Your race friend" : "Tvoj prijatelj na trci";
    $("[data-input]").placeholder = words[lang].placeholder; $("[data-note]").textContent = words[lang].note;
    const prompts = $("[data-prompts]"); prompts.replaceChildren();
    words[lang].prompts.forEach(label => { const button = document.createElement("button"); button.type = "button"; button.textContent = label; button.addEventListener("click", () => send(label)); prompts.appendChild(button); });
    $("[data-hint]").textContent = lang === "en" ? "Tap me and see how I react!" : "Dodirni me i pogledaj kako reagujem!";
    $("[data-tool=calendar]").textContent=lang==="en"?"Calendar":"Kalendar";$("[data-tool=insights]").textContent=lang==="en"?"Insights":"Analitika";$("[data-tool=world]").textContent=lang==="en"?"Winter world":"Zimski svijet";$("[data-tool=guide]").textContent=lang==="en"?"Guide":"Vodič";$("[data-tool=coach]").textContent=lang==="en"?"Coach":"Trener";$("[data-tool=badges]").textContent=lang==="en"?"Badges":"Značke";$("[data-tool=style]").textContent=lang==="en"?"Look":"Izgled";$("[data-tool=dance]").textContent=lang==="en"?"Dance":"Zapleši";$("[data-tool=diary]").textContent=lang==="en"?"Diary":"Dnevnik";$("[data-tool=challenge]").textContent=lang==="en"?"Challenge":"Izazov";$("[data-tool=quiz]").textContent=lang==="en"?"Quiz":"Kviz";$("[data-tool=reminder]").textContent=lang==="en"?"Remind":"Podsjetnik";$("[data-tool=help]").textContent=lang==="en"?"Help":"Pomoć";$("[data-tool=photo]").textContent=lang==="en"?"Photo proof":"Foto vodič";$("[data-tool=motivation]").textContent=lang==="en"?"Motivate":"Motivacija";$("[data-tool=voice]").textContent=lang==="en"?"Voice":"Glas";$("[data-tool=calendar]").textContent=lang==="en"?"Calendar":"Kalendar";$("[data-tool=insights]").textContent=lang==="en"?"Insights":"Analitika";$("[data-tool=world]").textContent=lang==="en"?"Winter world":"Zimski svijet";$("[data-voice-toggle]").textContent=voiceEnabled?"🔊":"🔇";
  };
  const touch = zone => {
    const reactions = {
      head: ["Hihi! Golicaš mi perje!", "Hehe! That tickles my feathers!"],
      belly: ["Hahaha! Baš sam škakljiv!", "Hahaha! My belly is ticklish!"],
      beak: ["Bip! To je moj kljun!", "Boop! That's my beak!"],
      wing: ["Veliki pingvinski pozdrav za tebe!", "A big penguin wave for you!"],
      medal: ["Moja trkačka medalja! Ponosno je nosim.", "My race medal! I wear it with pride."]
    };
    const t = reactions[zone] || reactions.belly;
    const line=t[lang === "en" ? 1 : 0];
    msg(line, "pingu");
    scene?.mood(zone === "wing" ? "wave" : "happy");
    const stage=$("[data-stage]");
    stage.classList.remove("pingu-touch-flash");
    void stage.offsetWidth;
    stage.classList.add("pingu-touch-flash");
    window.setTimeout(()=>stage.classList.remove("pingu-touch-flash"),720);
  };
  const reply = async text => {
    const endpoint = window.PINGU_CONFIG?.chatEndpoint || `${SUPABASE_URL}/functions/v1/pingu-chat`;
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);
      let res;
      try { res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "apikey": SUPABASE_PUBLISHABLE_KEY,
        },
        body: JSON.stringify({ message: text, language: lang, history: conversation.slice(-10) }),
        signal: controller.signal
      }); } finally { clearTimeout(timeout); }
      const data = await res.json().catch(() => ({}));
      if (res.ok && typeof data.reply === "string" && data.reply.trim()) {
        return data.reply.trim().slice(0, 1800);
      }
      if (res.status === 429) {
        return data.error || (lang === "en" ? "Let's take a short break. Try again in a minute." : "Hajde da napravimo kratku pauzu. Pokušaj ponovo za minut.");
      }
      if (res.status === 401 || res.status === 403) {
        console.warn("Pingu endpoint rejected the request:", data.error || res.status);
      }
    } catch (e) { console.warn("Pingu endpoint unavailable", e); }
    const found = words[lang].replies.find(([re]) => re.test(text));
    return found ? found[1] : (lang === "en" ? "That's interesting! Tell me a little more. I'm always here to cheer you on!" : "Baš zanimljivo! Ispričaj mi još malo. Uvijek sam tu da navijam za tebe!");
  };
  const conversationStorageKey = "pingu-conversation-v1";
  const persistConversation = () => safeStorage.set(conversationStorageKey, JSON.stringify(conversation.slice(-12)));
  const restoreConversation = () => {
    try {
      const saved = JSON.parse(safeStorage.get(conversationStorageKey) || "[]");
      if (!Array.isArray(saved)) return;
      saved.slice(-12).forEach(item => {
        if (!item || !["user","assistant"].includes(item.role) || typeof item.content !== "string") return;
        const content = item.content.trim().slice(0, 2400);
        if (!content) return;
        conversation.push({ role: item.role, content });
        msg(content, item.role === "assistant" ? "pingu" : "user");
      });
    } catch { /* Conversation continuity is optional when storage is unavailable. */ }
  };
  let sending = false;
  const send = async text => {
    text = String(text || "").trim(); if (!text || sending) return;
    sending = true;
    const submit = $("[data-form] button[type=submit]"); submit.disabled = true; $("[data-input]").disabled = true;
    $("[data-prompts]").hidden = true;
    msg(text, "user"); conversation.push({ role: "user", content: text });
    persistConversation();
    showTyping();
    $("[data-input]").value = ""; $("[data-status]").textContent = lang === "en" ? "Pingu is thinking…" : "Pingu razmišlja…"; scene?.mood("think");
    try {
      const answer = await reply(text); hideTyping(); conversation.push({ role: "assistant", content: answer });
      if (conversation.length > 12) conversation.splice(0, conversation.length - 12);
      persistConversation();
      msg(answer,"pingu");await renderCards(text);const lower=answer.toLocaleLowerCase("bs-BA");scene?.mood(/bravo|čestit|uspje|odlično|great|congrat|correct/i.test(lower)?"celebrate":/pitan|provjer|razmis|think|kako|how/i.test(lower)?"think":"happy");$("[data-status]").textContent=lang==="en"?"Ready to chat":"Tu sam za razgovor";say(answer);
    } catch (error) {
      console.warn("Pingu message could not be completed:", error);
      msg(lang === "en" ? "I lost the connection for a moment. Please try again." : "Veza mi je na trenutak pobjegla. Pokušaj ponovo.", "pingu");
      $("[data-status]").textContent = lang === "en" ? "Connection interrupted" : "Veza je prekinuta";
    } finally {
      hideTyping();
      sending = false; submit.disabled = false; $("[data-input]").disabled = false;
      if ($("[data-messages]").children.length <= 1) $("[data-prompts]").hidden = false;
    }
  };
  let ambientTimer = null;
  let ambientIndex = 0;
  const ambientScenes = ["aurora", "sunrise", "twilight", "frost"];
  const ambientMessages = {
    bs: ["Mali korak danas pravi razliku. Kako napreduje tvoj plan?", "Podsjetnik od Pingua: kontinuitet je važniji od brzine.", "Vrijeme je za kratko istezanje ili laganu šetnju — samo ako ti odgovara.", "Svaki kilometar je mali uspjeh. Nastavi svojim tempom."],
    en: ["A small step today makes a difference. How is your plan going?", "A note from Pingu: consistency matters more than speed.", "Time for a gentle stretch or short walk — only if it suits you.", "Every kilometre is a small win. Keep your own pace."]
  };
  const startAmbient = () => {
    if (ambientTimer) window.clearInterval(ambientTimer);
    const stage = $("[data-stage]");
    ambientIndex = Math.max(0, ambientScenes.indexOf(stage.dataset.scenery || "aurora"));
    ambientTimer = window.setInterval(() => {
      if (!opened || document.hidden) return;
      ambientIndex = (ambientIndex + 1) % ambientScenes.length;
      stage.dataset.scenery = ambientScenes[ambientIndex];
      if (sending || recognition || $("[data-input]").value.trim() || ("speechSynthesis" in window && speechSynthesis.speaking)) return;
      const line = ambientMessages[lang][Math.floor(Math.random() * ambientMessages[lang].length)];
      msg(line, "pingu");
      scene?.mood("wave");
      $("[data-status]").textContent = lang === "en" ? "A little note from Pingu" : "Mala poruka od Pingua";
    }, 180000);
  };
  const stopAmbient = () => {
    if (ambientTimer) window.clearInterval(ambientTimer);
    ambientTimer = null;
  };

  const open = async () => {
    opened = true; $("[data-panel]"); $(".pingu-panel").hidden = false; $(".pingu-launcher").setAttribute("aria-expanded", "true"); scene?.resume();
    if (!conversation.length && !$("[data-messages]").children.length) { restoreConversation(); if (!conversation.length) msg(words[lang].hello, "pingu"); }
    if (!scene) {
      try {
        scene = await sceneFactory($("[data-stage]"), mood => scene?.mood(mood));
      } catch (error) {
        console.warn("Pingu 2D scene could not load; showing accessible fallback.", error);
        const stage = $("[data-stage]");
        stage.classList.add("pingu-fallback");
        scene = { mood() {}, pause() {}, resume() {} };
      }
    }
    scene?.setStyle?.(safeStorage.get("pingu-style")||"classic");restoreReminders();const hour=new Date().getHours();$("[data-stage]").dataset.daypart=hour<6||hour>=19?"night":hour<10?"morning":"day";$("[data-stage]").dataset.scenery=$("[data-stage]").dataset.scenery||"aurora";scene?.resume();startAmbient();setTimeout(()=>$("[data-input]").focus(),80);
  };
  const close = () => {
    opened = false; stopAmbient(); $(".pingu-panel").hidden = true; $(".pingu-launcher").setAttribute("aria-expanded", "false"); scene?.pause();
    if (recognition) recognition.stop();$("[data-mic]").classList.remove("is-listening");$("[data-stage]").classList.remove("pingu-listening","pingu-speaking");if ("speechSynthesis" in window) speechSynthesis.cancel();
  };
  $(".pingu-launcher").addEventListener("click", () => opened ? close() : open());
  document.addEventListener("keydown", e => { if (e.key === "Escape" && opened) close(); });
  $("[data-close]").addEventListener("click", close);
  $("[data-clear]").addEventListener("click", () => {
    if (sending) return;
    conversation.length = 0; safeStorage.set(conversationStorageKey, "[]"); $("[data-messages]").replaceChildren(); clearCards();
    msg(words[lang].hello, "pingu"); $("[data-prompts]").hidden = false;
    $("[data-status]").textContent = lang === "en" ? "New conversation" : "Novi razgovor";
    $("[data-input]").focus();
  });
  $("[data-lang]").value = lang; $("[data-lang]").addEventListener("change", e => { lang = e.target.value; refreshLang(); });
  $("[data-form]").addEventListener("submit", e => { e.preventDefault(); send($("[data-input]").value); });
  $("[data-mic]").addEventListener("click", () => {
    const API = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!API) { $("[data-status]").textContent = words[lang].micError; return; }
    if (recognition) { recognition.stop(); recognition = null; return; }
    recognition = new API(); recognition.lang = lang === "en" ? "en-US" : "bs-BA"; recognition.interimResults = true; recognition.continuous = false;$("[data-mic]").classList.add("is-listening");$("[data-stage]").classList.add("pingu-listening");
    recognition.onresult = e => { const result=e.results[e.results.length-1]; if(result.isFinal) send(result[0].transcript); else $("[data-status]").textContent=result[0].transcript; };
    recognition.onerror = () => { $("[data-status]").textContent = words[lang].micError; };
    recognition.onend = () => { recognition = null;$("[data-mic]").classList.remove("is-listening");$("[data-stage]").classList.remove("pingu-listening");$("[data-status]").textContent=lang==="en"?"Ready to chat":"Tu sam za razgovor"; };
    recognition.start(); $("[data-status]").textContent = lang === "en" ? "Listening…" : "Slušam…";
  });

  ["calendar","insights","world"].forEach(key=>$("[data-tool="+key+"]").addEventListener("click",()=>showTool(key)));
  $("[data-tool=guide]").addEventListener("click",()=>showTool("guide"));
  ["photo","motivation","voice"].forEach(key=>$("[data-tool="+key+"]").addEventListener("click",()=>showTool(key)));
  ["diary","challenge","quiz","reminder","help"].forEach(key=>$("[data-tool="+key+"]").addEventListener("click",()=>showTool(key)));
  
  $("[data-tool=coach]").addEventListener("click",()=>showTool("coach"));
  $("[data-tool=badges]").addEventListener("click",()=>showTool("badges"));
  $("[data-tool=style]").addEventListener("click",()=>showTool("style"));
  $("[data-tool=dance]").addEventListener("click",()=>{scene?.mood("dance");$("[data-status]").textContent=lang==="en"?"Pingu is dancing!":"Pingu pleše!";});
  $("[data-voice-toggle]").addEventListener("click",()=>{voiceEnabled=!voiceEnabled;safeStorage.set("pingu-voice",voiceEnabled?"on":"off");if(!voiceEnabled&&"speechSynthesis"in window)speechSynthesis.cancel();refreshLang();});

  $("[data-stage]").addEventListener("pingu-touch", e => touch(e.detail.zone));
  refreshLang();
}


function create2DPingu(host) {
  host.classList.add("pingu-stage-2d");
  host.innerHTML = `
    <div class="pingu-2d-scene" aria-label="Pingu, ilustrirani pingvin">
      <div class="pingu-snow pingu-snow-a"></div><div class="pingu-snow pingu-snow-b"></div><div class="pingu-ground-shadow"></div>
      <svg class="pingu-illustration" viewBox="0 0 300 300" role="img" aria-label="Pingu, nasmijani pingvin u zimskom šalu i kapi">
        <defs>
          <linearGradient id="pingu-body" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#344e68"/><stop offset=".48" stop-color="#172b42"/><stop offset="1" stop-color="#0a192b"/></linearGradient>
          <linearGradient id="pingu-belly" x1="0" y1="0" x2=".8" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#e6eef2"/></linearGradient>
          <linearGradient id="pingu-scarf" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ff5265"/><stop offset="1" stop-color="#b50f36"/></linearGradient>
          <linearGradient id="pingu-beak" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ffd16c"/><stop offset="1" stop-color="#e77b1c"/></linearGradient>
          <filter id="pingu-shadow" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="7" stdDeviation="6" flood-color="#17344d" flood-opacity=".22"/></filter>
        </defs>
        <g class="pingu-bird" filter="url(#pingu-shadow)">
          <g class="pingu-left-wing" data-zone="wing"><path d="M78 147C48 150 34 184 46 219c8 22 29 24 45 7l20-47z" fill="url(#pingu-body)"/><path d="M55 197q15 18 32 5" fill="none" stroke="#6f8798" stroke-width="3" stroke-linecap="round" opacity=".5"/></g>
          <g class="pingu-right-wing" data-zone="wing"><path d="M222 147c30 3 44 37 32 72-8 22-29 24-45 7l-20-47z" fill="url(#pingu-body)"/><path d="M245 197q-15 18-32 5" fill="none" stroke="#6f8798" stroke-width="3" stroke-linecap="round" opacity=".5"/></g>
          <path d="M150 58c-60 0-92 54-91 132 1 64 35 91 91 91s90-27 91-91c1-78-31-132-91-132z" fill="url(#pingu-body)"/>
          <path d="M150 125c-43 0-67 35-66 82 1 45 23 65 66 65s65-20 66-65c1-47-23-82-66-82z" fill="url(#pingu-belly)"/>
          <g class="pingu-head" data-zone="head">
            <path d="M82 95c0-48 28-75 68-75s68 27 68 75c0 39-28 66-68 66S82 134 82 95z" fill="url(#pingu-body)"/>
            <path d="M91 108c5-28 26-44 59-44s54 16 59 44c-8 26-28 40-59 40s-51-14-59-40z" fill="url(#pingu-belly)"/>
            <ellipse cx="124" cy="104" rx="9" ry="12" fill="#fff"/><ellipse cx="176" cy="104" rx="9" ry="12" fill="#fff"/>
            <g class="pingu-eyes"><ellipse cx="126" cy="105" rx="4.8" ry="7" fill="#101e2c"/><ellipse cx="178" cy="105" rx="4.8" ry="7" fill="#101e2c"/><circle cx="128" cy="102" r="2" fill="#fff"/><circle cx="180" cy="102" r="2" fill="#fff"/></g><g class="pingu-blink-lines" fill="none" stroke="#30485b" stroke-width="2.6" stroke-linecap="round"><path d="M112 91l-5-5m8 2-2-7m8 6 1-7M166 91l5-5m-8 2 2-7m-8 6-1-7"/></g>
            <path d="M137 122q13-12 26 0l-13 15z" fill="url(#pingu-beak)"/>
            <path d="M130 143q20 15 40 0" fill="none" stroke="#bf6570" stroke-width="2.5" stroke-linecap="round" opacity=".75"/>
            <ellipse cx="104" cy="128" rx="10" ry="5" fill="#f5a3a4" opacity=".4"/><ellipse cx="196" cy="128" rx="10" ry="5" fill="#f5a3a4" opacity=".4"/>
          </g>
          <g class="pingu-scarf"><path d="M96 158q54 28 108 0l-5 19q-50 25-98 0z" fill="url(#pingu-scarf)"/><path d="M180 171l22 10-5 55-24-12z" fill="#c91c42"/><path d="M181 181l15 7" stroke="#ff9ba4" stroke-width="3" opacity=".55"/></g>
          <g class="pingu-hat" data-zone="head"><path d="M99 53q4-38 51-38t51 38z" fill="url(#pingu-scarf)"/><path d="M94 51q56 15 112 0v13q-56 18-112 0z" fill="#fff"/><circle cx="151" cy="14" r="11" fill="#fff"/><path d="M112 38q39 9 78 0" fill="none" stroke="#ff9ca5" stroke-width="3" opacity=".7"/></g>
          <g class="pingu-medal" data-zone="medal"><path d="M134 180l-10 35 17-6 10 13 7-36" fill="#d7193f"/><circle cx="150" cy="185" r="14" fill="#f4c75e" stroke="#fff0b7" stroke-width="3"/><path d="M150 176l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill="#fff5cf"/></g>
          <g class="pingu-feet"><path d="M104 269q-9 11 3 17h32q12-7 0-17z" fill="url(#pingu-beak)"/><path d="M162 269q-9 11 3 17h32q12-7 0-17z" fill="url(#pingu-beak)"/></g>
        </g>
      </svg>
      <small class="pingu-2d-hint" data-hint>Dodirni Pingua i pogledaj kako reaguje!</small>
    </div>`;
  let mood="idle", until=0, paused=true, raf=0;
  const reduced=window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches||false;
  const bird=host.querySelector(".pingu-bird");
  const setMood=value=>{mood=value;until=performance.now()+2800;host.dataset.mood=value;};
  host.querySelector(".pingu-illustration").addEventListener("click",event=>{
    const zone=event.target.closest("[data-zone]")?.dataset.zone;
    if(zone) host.dispatchEvent(new CustomEvent("pingu-touch",{detail:{zone}}));
    else setMood("happy");
  });
  function frame(){
    if(paused)return;
    raf=requestAnimationFrame(frame);
    if(mood!=="idle"&&performance.now()>until){mood="idle";host.dataset.mood="idle";}
    const t=performance.now()/1000;
    bird.style.setProperty("--pingu-bob",mood==="run"?"-10px":mood==="dance"?String(Math.sin(t*5)*8)+"px":mood==="celebrate"?"-13px":"0px");
    bird.style.setProperty("--pingu-tilt",mood==="dance"?String(Math.sin(t*4)*7)+"deg":mood==="run"?String(Math.sin(t*11)*4)+"deg":String(Math.sin(t)*1.2)+"deg");
    if(!reduced){
      host.querySelector(".pingu-left-wing").style.transform=mood==="wave"||mood==="happy"||mood==="celebrate"?"rotate(-35deg) translateY(-5px)":mood==="dance"?"rotate("+String(Math.sin(t*6)*24-12)+"deg)":"rotate(0deg)";
      host.querySelector(".pingu-right-wing").style.transform=mood==="wave"||mood==="happy"||mood==="celebrate"?"rotate(35deg) translateY(-5px)":mood==="dance"?"rotate("+String(Math.sin(t*6+1)*24+12)+"deg)":"rotate(0deg)";
      const blink=Math.sin(t*1.4)>0.985;host.querySelector(".pingu-eyes").style.transform=blink?"scaleY(.08)":"scaleY(1)";host.classList.toggle("pingu-blinking",blink);
    }
  }
  const ro=new ResizeObserver(()=>host.style.setProperty("--pingu-stage-width",host.clientWidth+"px"));ro.observe(host);
  return {
    mood:setMood,
    setStyle(style){const palette={classic:["#172b42","#d7193f"],winter:["#173e59","#168fc4"],holiday:["#172b42","#14805e"],night:["#101a35","#7554c8"]};const p=palette[style]||palette.classic;host.style.setProperty("--pingu-feather",p[0]);host.style.setProperty("--pingu-scarf",p[1]);host.dataset.costume=style||"classic";},
    resume(){if(paused){paused=false;frame();}},
    pause(){paused=true;cancelAnimationFrame(raf);},
    dispose(){paused=true;cancelAnimationFrame(raf);ro.disconnect();}
  };
}
