import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from "./supabase-config.js";

const THREE_URL = "https://esm.sh/three@0.170.0";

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

createWidget(async host => createScene(await import(THREE_URL), host));

function createWidget(sceneFactory) {
  if (document.getElementById("pingu-mascot")) return;
  if (!document.querySelector('link[href*="pingu-widget.css"]')) {
    const style = document.createElement("link");
    style.rel = "stylesheet"; style.href = "./pingu-widget.css?v=20261218-10"; document.head.appendChild(style);
  }
  const root = document.createElement("aside");
  root.id = "pingu-mascot"; root.className = "pingu-widget";
  root.innerHTML = '<button class="pingu-launcher" type="button" aria-label="Razgovaraj s Pinguom" aria-expanded="false">🐧<i></i></button><section class="pingu-panel" hidden aria-label="Pingu razgovor"><header><div class="pingu-avatar">🐧</div><div><b>Pingu</b><small data-subtitle>Tvoj prijatelj na trci</small></div><select data-lang aria-label="Jezik"><option value="bs">BS</option><option value="en">EN</option></select><button data-clear type="button" aria-label="Obriši razgovor" title="Obriši razgovor">↺</button><button data-close type="button" aria-label="Zatvori">×</button></header><div class="pingu-stage" data-stage><span>🐧</span><small data-hint>Dodirni me i pogledaj kako reagujem!</small></div><nav class="pingu-toolbar"><button type="button" data-tool="guide">Vodič</button><button type="button" data-tool="coach">Trener</button><button type="button" data-tool="badges">Značke</button><button type="button" data-tool="style">Izgled</button><button type="button" data-tool="dance">Zapleši</button><button type="button" data-voice-toggle>🔊</button></nav><div class="pingu-messages" data-messages aria-live="polite"></div><div class="pingu-cards" data-cards aria-live="polite"></div><div class="pingu-prompts" data-prompts aria-label="Prijedlozi pitanja"></div><div class="pingu-status" data-status>Tu sam za razgovor</div><form data-form><button data-mic type="button" aria-label="Govorni unos">🎙</button><input data-input maxlength="500" autocomplete="off" placeholder="Napiši poruku Pinguu…" aria-label="Poruka za Pingua"><button type="submit" aria-label="Pošalji">➤</button></form><p class="pingu-note" data-note></p></section>';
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
  const readProgress=()=>{try{const v=JSON.parse(safeStorage.get(progressKey)||"{}");return {km:Math.max(0,Number(v.km)||0),entries:Array.isArray(v.entries)?v.entries:[]};}catch{return {km:0,entries:[]};}};
  const showCoach=()=>{
    const en=lang==="en",c=toolCard(),tag=document.createElement("small"),title=document.createElement("strong"),copy=document.createElement("p"),grid=document.createElement("div"),days=document.createElement("select"),pace=document.createElement("input"),out=document.createElement("div"),btn=document.createElement("button");
    tag.textContent=en?"INTERACTIVE COACH":"INTERAKTIVNI TRENER";title.textContent=en?"Your 4 km training plan":"Tvoj plan za 4 km";copy.textContent=en?"Choose available days and a comfortable pace.":"Odaberi broj dana i ugodan tempo.";
    grid.className="pingu-form-grid";[2,3,4,5,6,7].forEach(n=>{const o=document.createElement("option");o.value=n;o.textContent=n+" "+(en?"days":"dana");days.append(o);});
    pace.type="number";pace.min="3";pace.max="20";pace.step=".5";pace.value="8";pace.setAttribute("aria-label",en?"Pace in minutes per kilometre":"Tempo u minutama po kilometru");
    grid.append(days,pace);out.className="pingu-tool-result";out.setAttribute("aria-live","polite");btn.type="button";btn.textContent=en?"Build plan + calculate pace":"Napravi plan i izračunaj tempo";
    btn.addEventListener("click",()=>{const d=Number(days.value),p=Number(pace.value);if(!Number.isFinite(p)||p<3||p>20){out.textContent=en?"Enter a pace from 3 to 20 min/km.":"Unesi tempo od 3 do 20 min/km.";return;}const secs=Math.round(p*4*60),m=Math.floor(secs/60),ss=secs%60;out.textContent=(en?"4 km estimate: ":"Procjena za 4 km: ")+m+" min "+String(ss).padStart(2,"0")+" s. "+(en?"Weekly sessions: ":"Sedmični treninzi: ")+Array.from({length:d},()=>((4/d).toFixed(2).replace(/\\.?0+$/,""))+" km").join(" + ");scene?.mood("run");});
    c.append(tag,title,copy,grid,btn,out);
    const note=document.createElement("small");note.className="pingu-feature-note";note.textContent=en?"Training suggestion only; adjust effort and recovery to your fitness.":"Plan je informativan; prilagodi opterećenje kondiciji i oporavku.";c.append(note);
  };
  const showBadges=()=>{
    const en=lang==="en",p=readProgress(),c=toolCard(),tag=document.createElement("small"),title=document.createElement("strong"),summary=document.createElement("p"),level=document.createElement("div"),grid=document.createElement("div"),form=document.createElement("form"),input=document.createElement("input"),btn=document.createElement("button");
    tag.textContent=en?"YOUR COLLECTION":"TVOJA KOLEKCIJA";title.textContent=en?"Badges and levels":"Značke i nivoi";summary.textContent=(en?"Locally logged: ":"Lokalno evidentirano: ")+p.km.toFixed(2)+" km";
    level.className="pingu-level";level.textContent=(en?"LEVEL: ":"NIVO: ")+(p.km>=50?"Legenda":p.km>=25?"Maratonac":p.km>=10?"Istraživač":p.km>=4?"Finisher":"Početnik");
    grid.className="pingu-medal-grid";[[4,"🥉 4 km"],[10,"🥈 10 km"],[25,"🥇 25 km"],[50,"🏆 50 km"]].forEach(([n,label])=>{const item=document.createElement("div");item.textContent=label;item.className=p.km>=n?"is-earned":"";grid.append(item);});
    form.className="pingu-log-form";input.type="number";input.min=".1";input.max="100";input.step=".1";input.required=true;input.placeholder=en?"Add kilometres":"Dodaj kilometre";btn.type="submit";btn.textContent=en?"Log activity":"Evidentiraj aktivnost";form.append(input,btn);
    form.addEventListener("submit",e=>{e.preventDefault();const km=Number(input.value);if(!Number.isFinite(km)||km<=0||km>100)return;const n=readProgress();n.km=Math.round((n.km+km)*100)/100;n.entries.push({km,date:new Date().toISOString().slice(0,10)});safeStorage.set(progressKey,JSON.stringify(n));scene?.mood("celebrate");clearCards();showBadges();});
    c.append(tag,title,summary,level,grid,form);const note=document.createElement("small");note.className="pingu-feature-note";note.textContent=en?"This personal tracker stays in this browser and does not submit official results.":"Lični brojač ostaje u ovom pregledniku i ne šalje zvanične rezultate.";c.append(note);
  };
  const showStyle=()=>{
    const en=lang==="en",c=toolCard(),tag=document.createElement("small"),title=document.createElement("strong"),grid=document.createElement("div");tag.textContent=en?"SEASONAL OUTFITS":"SEZONSKI KOSTIMI";title.textContent=en?"Choose Pingu's look":"Odaberi Pinguov izgled";grid.className="pingu-style-options";
    [["classic",en?"Classic":"Klasični"],["winter",en?"Ice blue":"Ledeno plavi"],["holiday",en?"Holiday green":"Novogodišnji"],["night",en?"Midnight":"Ponoćni"]].forEach(([key,label])=>{const b=document.createElement("button");b.type="button";b.textContent=label;b.addEventListener("click",()=>{safeStorage.set("pingu-style",key);scene?.setStyle?.(key);$("[data-stage]").dataset.costume=key;grid.querySelectorAll("button").forEach(x=>x.classList.toggle("is-selected",x===b));scene?.mood("happy");});b.classList.toggle("is-selected",safeStorage.get("pingu-style")===key);grid.append(b);});
    c.append(tag,title,grid);const saved=safeStorage.get("pingu-style")||"classic";scene?.setStyle?.(saved);$("[data-stage]").dataset.costume=saved;
  };
  const showGuide=()=>{const en=lang==="en",c=toolCard(),tag=document.createElement("small"),title=document.createElement("strong"),copy=document.createElement("p"),links=document.createElement("div");tag.textContent=en?"RACE NAVIGATOR":"VODIČ KROZ TRKU";title.textContent=en?"Where would you like to go?":"Kuda želiš dalje?";copy.textContent=en?"Jump directly to an official section.":"Otvori direktno zvaničnu sekciju stranice.";links.className="pingu-guide-links";[["Prijava","prijava"],["Pravila","pravila"],["Rokovi","rokovi"],["Dostava aktivnosti","dostava-aktivnosti"],["Rezultati","rezultati"],["FAQ","pitanja"],["Kontakt","kontakt"]].forEach(([label,id])=>{const a=document.createElement("a");a.href="#"+id;a.textContent=label;links.append(a);});c.append(tag,title,copy,links);};
  const showTool=key=>{clearCards();if(key==="guide")showGuide();if(key==="coach")showCoach();if(key==="badges")showBadges();if(key==="style")showStyle();$("[data-cards]").scrollTop=0;};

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
    const u = new SpeechSynthesisUtterance(text); u.lang = lang === "en" ? "en-US" : "bs-BA"; u.rate = .94; u.pitch = 1.1;
    const voices = speechSynthesis.getVoices();
    const v = voices.find(x => x.lang.toLowerCase().startsWith(lang)) || (lang === "bs" ? voices.find(x => /hr|sr/i.test(x.lang)) : null);
    if (v) u.voice = v;
    scene?.mood("talk"); u.onend = () => scene?.mood("idle"); speechSynthesis.speak(u);
  };
  const refreshLang = () => {
    lang = lang === "en" ? "en" : "bs"; safeStorage.set("pingu-language", lang);
    $("[data-lang]").value = lang; $("[data-subtitle]").textContent = lang === "en" ? "Your race friend" : "Tvoj prijatelj na trci";
    $("[data-input]").placeholder = words[lang].placeholder; $("[data-note]").textContent = words[lang].note;
    const prompts = $("[data-prompts]"); prompts.replaceChildren();
    words[lang].prompts.forEach(label => { const button = document.createElement("button"); button.type = "button"; button.textContent = label; button.addEventListener("click", () => send(label)); prompts.appendChild(button); });
    $("[data-hint]").textContent = lang === "en" ? "Tap me and see how I react!" : "Dodirni me i pogledaj kako reagujem!";
    $("[data-tool=guide]").textContent=lang==="en"?"Guide":"Vodič";$("[data-tool=coach]").textContent=lang==="en"?"Coach":"Trener";$("[data-tool=badges]").textContent=lang==="en"?"Badges":"Značke";$("[data-tool=style]").textContent=lang==="en"?"Look":"Izgled";$("[data-tool=dance]").textContent=lang==="en"?"Dance":"Zapleši";$("[data-voice-toggle]").textContent=voiceEnabled?"🔊":"🔇";
  };
  const touch = zone => {
    const reactions = {
      head: ["Hihi! Golicaš mi perje!", "Hehe! That tickles my feathers!"],
      belly: ["Hahaha! Baš sam škakljiv!", "Hahaha! My belly is ticklish!"],
      beak: ["Bip! To je moj kljun!", "Boop! That's my beak!"],
      wing: ["Veliki pingvinski pozdrav za tebe!", "A big penguin wave for you!"],
      medal: ["Moja trkačka medalja! Ponosno je nosim.", "My race medal! I wear it with pride."]
    };
    const t = reactions[zone] || reactions.belly; msg(t[lang === "en" ? 1 : 0], "pingu"); scene?.mood(zone === "wing" ? "wave" : "happy"); say(t[lang === "en" ? 1 : 0]);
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
  let sending = false;
  const send = async text => {
    text = String(text || "").trim(); if (!text || sending) return;
    sending = true;
    const submit = $("[data-form] button[type=submit]"); submit.disabled = true; $("[data-input]").disabled = true;
    $("[data-prompts]").hidden = true;
    msg(text, "user"); conversation.push({ role: "user", content: text });
    showTyping();
    $("[data-input]").value = ""; $("[data-status]").textContent = lang === "en" ? "Pingu is thinking…" : "Pingu razmišlja…"; scene?.mood("think");
    try {
      const answer = await reply(text); hideTyping(); conversation.push({ role: "assistant", content: answer });
      if (conversation.length > 12) conversation.splice(0, conversation.length - 12);
      msg(answer, "pingu"); await renderCards(text); $("[data-status]").textContent = lang === "en" ? "Ready to chat" : "Tu sam za razgovor"; say(answer);
    } finally {
      hideTyping();
      sending = false; submit.disabled = false; $("[data-input]").disabled = false;
      if ($("[data-messages]").children.length <= 1) $("[data-prompts]").hidden = false;
    }
  };
  const open = async () => {
    opened = true; $("[data-panel]"); $(".pingu-panel").hidden = false; $(".pingu-launcher").setAttribute("aria-expanded", "true"); scene?.resume();
    if (!$("[data-messages]").children.length) msg(words[lang].hello, "pingu");
    if (!scene) {
      try {
        scene = await sceneFactory($("[data-stage]"), mood => scene?.mood(mood));
      } catch (error) {
        console.warn("Pingu 3D could not load; showing accessible fallback.", error);
        const stage = $("[data-stage]");
        stage.classList.add("pingu-fallback");
        scene = { mood() {}, pause() {}, resume() {} };
      }
    }
    scene?.setStyle?.(safeStorage.get("pingu-style")||"classic"); scene?.resume(); setTimeout(() => $("[data-input]").focus(), 80);
  };
  const close = () => {
    opened = false; $(".pingu-panel").hidden = true; $(".pingu-launcher").setAttribute("aria-expanded", "false"); scene?.pause();
    if (recognition) recognition.stop(); if ("speechSynthesis" in window) speechSynthesis.cancel();
  };
  $(".pingu-launcher").addEventListener("click", () => opened ? close() : open());
  document.addEventListener("keydown", e => { if (e.key === "Escape" && opened) close(); });
  $("[data-close]").addEventListener("click", close);
  $("[data-clear]").addEventListener("click", () => {
    if (sending) return;
    conversation.length = 0; $("[data-messages]").replaceChildren(); clearCards();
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
    recognition = new API(); recognition.lang = lang === "en" ? "en-US" : "bs-BA"; recognition.interimResults = true; recognition.continuous = false;
    recognition.onresult = e => { const result=e.results[e.results.length-1]; if(result.isFinal) send(result[0].transcript); else $("[data-status]").textContent=result[0].transcript; };
    recognition.onerror = () => { $("[data-status]").textContent = words[lang].micError; };
    recognition.onend = () => { recognition = null; $("[data-status]").textContent=lang==="en"?"Ready to chat":"Tu sam za razgovor"; };
    recognition.start(); $("[data-status]").textContent = lang === "en" ? "Listening…" : "Slušam…";
  });

  $("[data-tool=guide]").addEventListener("click",()=>showTool("guide"));
  $("[data-tool=coach]").addEventListener("click",()=>showTool("coach"));
  $("[data-tool=badges]").addEventListener("click",()=>showTool("badges"));
  $("[data-tool=style]").addEventListener("click",()=>showTool("style"));
  $("[data-tool=dance]").addEventListener("click",()=>{scene?.mood("dance");$("[data-status]").textContent=lang==="en"?"Pingu is dancing!":"Pingu pleše!";});
  $("[data-voice-toggle]").addEventListener("click",()=>{voiceEnabled=!voiceEnabled;safeStorage.set("pingu-voice",voiceEnabled?"on":"off");if(!voiceEnabled&&"speechSynthesis"in window)speechSynthesis.cancel();refreshLang();});

  $("[data-stage]").addEventListener("pingu-touch", e => touch(e.detail.zone));
  refreshLang();
}

function createScene(T, host) {
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(31, 1, .1, 80);
  camera.position.set(0, 2.05, 7.8);
  camera.lookAt(0, 1.62, 0);

  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  host.prepend(renderer.domElement);

  scene.add(new T.HemisphereLight(0xeaf7ff, 0x52677c, 2.15));
  const key = new T.DirectionalLight(0xfff4df, 3.1);
  key.position.set(-3.5, 6, 5); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -4; key.shadow.camera.right = 4;
  key.shadow.camera.top = 5; key.shadow.camera.bottom = -2;
  key.shadow.bias = -0.00025; scene.add(key);
  const rim = new T.DirectionalLight(0x67d9ff, 2.2); rim.position.set(4, 3, -4); scene.add(rim);
  const faceLight = new T.PointLight(0xffd7a0, 24, 9, 2); faceLight.position.set(0, 2.7, 3.5); scene.add(faceLight);

  const mat = (color, roughness=.72, metalness=0) => new T.MeshStandardMaterial({ color, roughness, metalness });
  const feather = mat(0x172b42,.46), featherLight = mat(0x29445d,.52);
  const bellyMat = mat(0xfffbf2,.88), faceMat = mat(0xfffdf8,.9);
  const orange = mat(0xff9b27,.42), orangeLight = mat(0xffbd4a,.38);
  const iris = mat(0x1688c6,.28), pupilMat = mat(0x071522,.18);
  const scarfMat = mat(0xd7193f,.38), scarfShade = mat(0x9f102e,.48);
  const gold = mat(0xffd36b,.24,.72), snowMat = mat(0xf4fbff,.92);
  const whiteFur = mat(0xffffff,.85);
  const sphereGeo = new T.SphereGeometry(1,40,32);
  const addSphere = (parent, material, position, scale, zone) => {
    const mesh = new T.Mesh(sphereGeo,material);
    mesh.position.set(...position); mesh.scale.set(...scale);
    mesh.castShadow = true; mesh.receiveShadow = true;
    if(zone) mesh.userData.zone=zone;
    parent.add(mesh); return mesh;
  };
  const addMesh = (parent, geometry, material, position, rotation) => {
    const mesh = new T.Mesh(geometry,material);
    mesh.position.set(...position); if(rotation) mesh.rotation.set(...rotation);
    mesh.castShadow=true; mesh.receiveShadow=true; parent.add(mesh); return mesh;
  };

  // A soft, layered snow stage gives the character depth without a heavy scene.
  const ground = addMesh(scene,new T.CircleGeometry(2.35,64),snowMat,[0,.015,0],[-Math.PI/2,0,0]);
  ground.receiveShadow=true;
  const shadow = new T.Mesh(new T.CircleGeometry(.88,48),new T.MeshBasicMaterial({color:0x416b88,transparent:true,opacity:.13,depthWrite:false}));
  shadow.rotation.x=-Math.PI/2; shadow.position.set(0,.025,0); shadow.scale.set(1.35,.62,1); scene.add(shadow);

  const bird = new T.Group(); scene.add(bird);
  const torso = addSphere(bird,feather,[0,1.13,0],[.78,1.08,.59]);
  torso.scale.set(.79,1.09,.61);
  addSphere(bird,bellyMat,[0,1.13,.435],[.59,.83,.235],"belly");
  // Soft cheek patches and the head are separate forms for a readable silhouette.
  const head = new T.Group(); head.position.set(0,2.12,.025); bird.add(head);
  addSphere(head,feather,[0,.18,0],[.72,.69,.61],"head");
  addSphere(head,faceMat,[0,.105,.405],[.555,.465,.245],"head");
  addSphere(head,faceMat,[-.42,-.005,.30],[.18,.19,.12],"head");
  addSphere(head,faceMat,[.42,-.005,.30],[.18,.19,.12],"head");

  const pupils=[];
  [-1,1].forEach(side=>{
    const eye = new T.Group(); eye.position.set(side*.235,.225,.595); head.add(eye);
    addSphere(eye,whiteFur,[0,0,0],[.145,.178,.075],"head");
    addSphere(eye,iris,[.012,-.006,.061],[.086,.112,.035],"head");
    const pupil=addSphere(eye,pupilMat,[.018,-.012,.089],[.046,.068,.022],"head");
    addSphere(eye,whiteFur,[-.012,.034,.108],[.022,.027,.012]);
    pupils.push({mesh:pupil,eye,side});
  });
  const beakGroup = new T.Group(); beakGroup.position.set(0,-.055,.68); head.add(beakGroup);
  addSphere(beakGroup,orange,[0,0,0],[.155,.105,.19],"beak");
  const beakTip=addMesh(beakGroup,new T.ConeGeometry(.115,.19,7),orangeLight,[0,-.075,.085],[Math.PI,0,0]);
  beakTip.scale.set(1,.78,.8);

  // Flippers have a shoulder joint, a rounded leading edge and feather tips.
  const wings=[];
  [-1,1].forEach(side=>{
    const pivot=new T.Group(); pivot.position.set(side*.68,1.48,.015); bird.add(pivot);
    const wing=addSphere(pivot,feather,[side*.13,-.12,0],[.235,.57,.235],"wing");
    wing.rotation.z=side*-.19;
    addSphere(pivot,featherLight,[side*.17,-.48,.045],[.145,.19,.18],"wing");
    wings.push({pivot,side});
  });
  // Feet with individual toes.
  const feet=[];
  [-1,1].forEach(side=>{
    const foot=new T.Group(); foot.position.set(side*.34,.19,.2); bird.add(foot);
    addSphere(foot,orange,[0,0,0],[.23,.105,.28]);
    for(let toe=-1;toe<=1;toe++) addSphere(foot,orangeLight,[toe*.105,-.025,.19],[.075,.06,.19]);
    feet.push({foot,side});
  });

  // A sculpted scarf: neck ring, folded knot and two fluttering tails.
  const scarf=new T.Group(); scarf.position.set(0,1.91,.02); bird.add(scarf);
  const collar=addMesh(scarf,new T.TorusGeometry(.49,.105,18,64),scarfMat,[0,0,0],[Math.PI/2,0,0]);
  collar.scale.set(1,.88,1);
  addSphere(scarf,scarfShade,[.42,-.04,.12],[.13,.16,.105]);
  const tailPivot=new T.Group(); tailPivot.position.set(.42,-.12,.14); scarf.add(tailPivot);
  const tail=addMesh(tailPivot,new T.BoxGeometry(.17,.62,.075),scarfMat,[0,-.29,0],[0,0,-.13]);
  tail.geometry.translate(0,-.12,0);
  addMesh(tailPivot,new T.ConeGeometry(.12,.19,4),scarfShade,[.02,-.65,0],[0,0,Math.PI]);

  // Festive beanie with a soft brim, rib detail and pom-pom.
  const hat=new T.Group(); hat.position.set(0,2.78,.005); hat.rotation.z=-.12; bird.add(hat);
  addMesh(hat,new T.CylinderGeometry(.39,.34,.13,40),whiteFur,[0,0,0]);
  const cap=addMesh(hat,new T.ConeGeometry(.34,.77,40),scarfMat,[.045,.42,0],[0,0,-.12]);
  addSphere(hat,whiteFur,[.015,.83,0],[.12,.12,.12]);
  for(let y=.08;y<.58;y+=.12){
    const ring=addMesh(hat,new T.TorusGeometry(.34*(1-y/.95),.012,8,40),scarfShade,[.02,y,0]);
  }

  // A small medal catches the key light and reacts when tapped.
  const medalGroup=new T.Group(); medalGroup.position.set(0,1.39,.64); bird.add(medalGroup);
  addMesh(medalGroup,new T.CylinderGeometry(.19,.19,.055,48),gold,[0,0,0],[Math.PI/2,0,0]);
  addMesh(medalGroup,new T.ConeGeometry(.065,.12,5),scarfMat,[0,.005,.04],[Math.PI/2,0,0]);
  medalGroup.userData.zone="medal";

  // A handful of slow snow motes adds depth; count stays deliberately low for phones.
  const snowCount=34, snowPositions=new Float32Array(snowCount*3);
  for(let i=0;i<snowCount;i++){snowPositions[i*3]=(Math.random()-.5)*4.7;snowPositions[i*3+1]=Math.random()*4.2;snowPositions[i*3+2]=(Math.random()-.5)*2.2-1;}
  const snowGeo=new T.BufferGeometry(); snowGeo.setAttribute("position",new T.BufferAttribute(snowPositions,3));
  const snow=new T.Points(snowGeo,new T.PointsMaterial({color:0xffffff,size:.035,transparent:true,opacity:.78,depthWrite:false}));
  scene.add(snow);

  const ray=new T.Raycaster(), pointer=new T.Vector2();
  let mood="idle", until=0, paused=true, raf=0, lastTime=0;
  const clock=new T.Clock();
  const reducedMotion=window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches||false;
  function resize(){
    const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);
    camera.aspect=w/h; camera.position.z=w<390?8.35:7.8; camera.updateProjectionMatrix();
    renderer.setSize(w,h,false);
  }
  const ro=new ResizeObserver(resize); ro.observe(host); resize();
  renderer.domElement.setAttribute("aria-label","Interaktivni 3D Pingu pingvin");
  renderer.domElement.setAttribute("role","img");
  renderer.domElement.addEventListener("pointerdown",e=>{
    const rect=renderer.domElement.getBoundingClientRect();
    pointer.x=(e.clientX-rect.left)/rect.width*2-1;
    pointer.y=-((e.clientY-rect.top)/rect.height*2-1);
    ray.setFromCamera(pointer,camera);
    const hit=ray.intersectObjects(bird.children,true).find(x=>x.object.userData.zone);
    if(hit) host.dispatchEvent(new CustomEvent("pingu-touch",{detail:{zone:hit.object.userData.zone}}));
    else setMood("happy");
  });
  function setMood(value){mood=value;until=performance.now()+2200;}
  function draw(){
    if(paused)return;
    raf=requestAnimationFrame(draw);
    const elapsed=clock.getElapsedTime(), dt=Math.min(.04,Math.max(0,elapsed-lastTime)); lastTime=elapsed;
    if(mood!=="idle"&&performance.now()>until)mood="idle";
    const wave=mood==="wave"||mood==="happy"||mood==="celebrate";
    const dancing=mood==="dance", running=mood==="run", celebrating=mood==="celebrate";
    const energy=mood==="happy"||mood==="talk"||mood==="wave"||dancing||running||celebrating;
    bird.position.y=Math.sin(elapsed*(running?10:dancing?5.5:2.15))*(running?.075:.035)+(energy?Math.abs(Math.sin(elapsed*(running?10:5.5)))*.045:0);
    bird.rotation.y=Math.sin(elapsed*(dancing?4:running?2.4:.48))*(dancing?.28:.105)+(mood==="think"?.12:0);
    bird.rotation.z=Math.sin(elapsed*1.1)*.018;
    head.rotation.z=(mood==="think"?Math.sin(elapsed*3.3)*.1:Math.sin(elapsed*1.35)*.018);
    head.rotation.x=Math.sin(elapsed*.8)*.025+(mood==="talk"?Math.sin(elapsed*10)*.035:0);
    wings.forEach(({pivot,side})=>{
      const base=wave?(side===1?-.75:.2):dancing?side*.55:running?side*.28:Math.sin(elapsed*1.8+side)*.055;
      pivot.rotation.z=base+(wave||dancing?Math.sin(elapsed*(dancing?7:8.5))*(dancing?.35:.24):running?Math.sin(elapsed*10+side)*.28:Math.sin(elapsed*1.7+side)*.025);
      pivot.rotation.x=wave?-.22+Math.sin(elapsed*8.5)*.12:dancing?Math.sin(elapsed*7+side)*.24:running?Math.sin(elapsed*10+side)*.2:Math.sin(elapsed*1.5+side)*.025;
    });
    feet.forEach(({foot,side})=>{foot.rotation.x=energy?Math.sin(elapsed*5+side)*.13:Math.sin(elapsed*1.5+side)*.018;});
    tailPivot.rotation.x=Math.sin(elapsed*4)*.08;
    tailPivot.rotation.z=-.13+Math.sin(elapsed*3)*.06;
    beakGroup.scale.y=mood==="talk"?.92+Math.max(0,Math.sin(elapsed*13))*.23:1;
    const blinkPhase=elapsed%5.1;
    const blink=blinkPhase>4.82&&blinkPhase<4.98?Math.max(.12,Math.abs(blinkPhase-4.9)*12):1;
    pupils.forEach(({mesh,eye,side})=>{mesh.scale.y=.068*blink;eye.position.x=side*.235+Math.sin(elapsed*.65)*.012;});
    const pos=snow.geometry.attributes.position;
    for(let i=0;i<snowCount;i++){
      let y=pos.array[i*3+1]-dt*(.22+(i%4)*.055);
      if(y<0)y=4.2;
      pos.array[i*3+1]=y;
    }
    pos.needsUpdate=true;
    shadow.material.opacity=.12-Math.min(.045,bird.position.y*.35);
    if(!reducedMotion) renderer.render(scene,camera);
    else if(elapsed<.08) renderer.render(scene,camera);
  }
  return {
    mood:setMood,
    setStyle(style){const palette={classic:[0x172b42,0xd7193f],winter:[0x173e59,0x168fc4],holiday:[0x172b42,0x14805e],night:[0x101a35,0x7554c8]};const p=palette[style]||palette.classic;feather.color.setHex(p[0]);featherLight.color.setHex(p[0]);scarfMat.color.setHex(p[1]);scarfShade.color.setHex(p[1]);},
    resume(){if(paused){paused=false;clock.start();lastTime=0;draw();}},
    pause(){paused=true;cancelAnimationFrame(raf);},
    dispose(){paused=true;cancelAnimationFrame(raf);ro.disconnect();renderer.dispose();snow.geometry.dispose();snow.material.dispose();}
  };
}
