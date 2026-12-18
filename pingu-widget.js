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
    style.rel = "stylesheet"; style.href = "./pingu-widget.css?v=20261218-08"; document.head.appendChild(style);
  }
  const root = document.createElement("aside");
  root.id = "pingu-mascot"; root.className = "pingu-widget";
  root.innerHTML = '<button class="pingu-launcher" type="button" aria-label="Razgovaraj s Pinguom" aria-expanded="false">🐧<i></i></button><section class="pingu-panel" hidden aria-label="Pingu razgovor"><header><div class="pingu-avatar">🐧</div><div><b>Pingu</b><small data-subtitle>Tvoj prijatelj na trci</small></div><select data-lang aria-label="Jezik"><option value="bs">BS</option><option value="en">EN</option></select><button data-clear type="button" aria-label="Obriši razgovor" title="Obriši razgovor">↺</button><button data-close type="button" aria-label="Zatvori">×</button></header><div class="pingu-stage" data-stage><span>🐧</span><small data-hint>Dodirni me i pogledaj kako reagujem!</small></div><div class="pingu-messages" data-messages aria-live="polite"></div><div class="pingu-cards" data-cards aria-live="polite"></div><div class="pingu-prompts" data-prompts aria-label="Prijedlozi pitanja"></div><div class="pingu-status" data-status>Tu sam za razgovor</div><form data-form><button data-mic type="button" aria-label="Govorni unos">🎙</button><input data-input maxlength="500" autocomplete="off" placeholder="Napiši poruku Pinguu…" aria-label="Poruka za Pingua"><button type="submit" aria-label="Pošalji">➤</button></form><p class="pingu-note" data-note></p></section>';
  document.body.appendChild(root);
  const $ = s => root.querySelector(s);
  // Storage can be blocked in privacy-restricted mobile browsers; it must never prevent the launcher from wiring its click handlers.
  const safeStorage = {
    get(key) { try { return window.localStorage.getItem(key); } catch { return null; } },
    set(key, value) { try { window.localStorage.setItem(key, value); } catch { /* Optional preference only. */ } }
  };
  let lang = safeStorage.get("pingu-language") || ((document.documentElement.lang || "bs").startsWith("en") ? "en" : "bs");
  let scene = null, opened = false, recognition = null;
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
    if (!("speechSynthesis" in window)) return;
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
    scene?.resume(); setTimeout(() => $("[data-input]").focus(), 80);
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
    recognition = new API(); recognition.lang = lang === "en" ? "en-US" : "bs-BA"; recognition.interimResults = false;
    recognition.onresult = e => send(e.results[0][0].transcript);
    recognition.onerror = () => { $("[data-status]").textContent = words[lang].micError; };
    recognition.onend = () => { recognition = null; };
    recognition.start(); $("[data-status]").textContent = lang === "en" ? "Listening…" : "Slušam…";
  });
  $("[data-stage]").addEventListener("pingu-touch", e => touch(e.detail.zone));
  refreshLang();
}

function createScene(T, host) {
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(34, 1, .1, 60); camera.position.set(0, 2.0, 7.1); camera.lookAt(0, 1.55, 0);
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true }); renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5)); renderer.shadowMap.enabled = true; renderer.outputColorSpace = T.SRGBColorSpace; host.prepend(renderer.domElement);
  scene.add(new T.HemisphereLight(0xeaf7ff, 0x60758d, 2.0));
  const light = new T.DirectionalLight(0xffffff, 3.0); light.position.set(-3, 6, 5); light.castShadow = true; scene.add(light);
  const fill = new T.DirectionalLight(0x76caff, 1.5); fill.position.set(4, 3, -4); scene.add(fill);
  const floor = new T.Mesh(new T.CircleGeometry(2.1, 48), new T.MeshStandardMaterial({ color: 0xf5fbff, roughness: 1 })); floor.rotation.x = -Math.PI/2; floor.position.y = .02; scene.add(floor);
  const bird = new T.Group(); scene.add(bird);
  const mat = (color, roughness=.75, metalness=0) => new T.MeshStandardMaterial({ color, roughness, metalness });
  const dark=mat(0x202c3e), white=mat(0xfffbf4), orange=mat(0xff9d25,.45), blue=mat(0x37aafa,.32), black=mat(0x101827,.3), red=mat(0xc8213b), gold=mat(0xffcf59,.28,.65);
  const sphere = (parent, material, pos, scale, zone) => { const m=new T.Mesh(new T.SphereGeometry(1,32,24),material); m.position.set(...pos); m.scale.set(...scale); m.castShadow=true; m.userData.zone=zone; parent.add(m); return m; };
  sphere(bird,dark,[0,1.16,0],[.82,1.05,.58]);
  sphere(bird,white,[0,1.12,.43],[.61,.82,.23],"belly");
  const head=new T.Group(); head.position.set(0,2.12,.03); bird.add(head);
  sphere(head,dark,[0,.2,0],[.76,.73,.62],"head"); sphere(head,white,[0,.12,.43],[.59,.5,.23],"head");
  const pupils=[];
  [-1,1].forEach(s=>{sphere(head,white,[s*.25,.25,.62],[.17,.22,.09],"head");sphere(head,blue,[s*.25,.24,.704],[.092,.125,.042],"head");pupils.push(sphere(head,black,[s*.25,.235,.741],[.047,.073,.025],"head"));sphere(head,white,[s*.25-.025,.282,.767],[.025,.032,.012],"head");});
  const beak=new T.Mesh(new T.ConeGeometry(.16,.27,5),orange);beak.position.set(0,-.02,.78);beak.rotation.x=Math.PI/2;beak.scale.set(1.08,.8,.72);beak.userData.zone="beak";head.add(beak);
  const wings=[];
  [-1,1].forEach(s=>{const p=new T.Group();p.position.set(s*.69,1.56,.02);bird.add(p);const w=sphere(p,dark,[s*.16,-.12,0],[.22,.53,.22],"wing");w.rotation.z=s*-.35;wings.push({p,s});});
  [-1,1].forEach(s=>sphere(bird,orange,[s*.36,.15,.23],[.32,.14,.43]));
  const scarf=new T.Mesh(new T.TorusGeometry(.55,.12,14,64),red);scarf.rotation.x=Math.PI/2;scarf.position.set(0,1.93,.03);bird.add(scarf);
  sphere(bird,red,[.43,1.56,.39],[.16,.48,.08]);
  const brim=new T.Mesh(new T.TorusGeometry(.45,.105,12,48),white);brim.position.set(0,2.83,.02);bird.add(brim);
  const hat=new T.Mesh(new T.ConeGeometry(.39,.86,32),red);hat.position.set(.02,3.2,0);hat.rotation.z=-.25;bird.add(hat);sphere(bird,white,[.22,2.82,.02],[.16,.16,.16]);
  const medal=new T.Mesh(new T.CylinderGeometry(.22,.22,.07,40),gold);medal.rotation.x=Math.PI/2;medal.position.set(0,1.43,.67);medal.userData.zone="medal";bird.add(medal);
  const ray=new T.Raycaster(), pointer=new T.Vector2();let mood="idle",until=0,paused=true,raf=0;
  const clock=new T.Clock();
  function resize(){const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);camera.aspect=w/h;camera.position.z=w<390?8:7.1;camera.updateProjectionMatrix();renderer.setSize(w,h,false);}
  const ro=new ResizeObserver(resize);ro.observe(host);resize();
  renderer.domElement.addEventListener("pointerdown",e=>{const r=renderer.domElement.getBoundingClientRect();pointer.x=(e.clientX-r.left)/r.width*2-1;pointer.y=-((e.clientY-r.top)/r.height*2-1);ray.setFromCamera(pointer,camera);const hit=ray.intersectObjects(bird.children,true).find(x=>x.object.userData.zone);if(hit)host.dispatchEvent(new CustomEvent("pingu-touch",{detail:{zone:hit.object.userData.zone}}));else setMood("happy");});
  function setMood(v){mood=v;until=performance.now()+1500;}
  function draw(){if(paused)return;raf=requestAnimationFrame(draw);const t=clock.getElapsedTime();if(mood!=="idle"&&performance.now()>until)mood="idle";bird.position.y=Math.sin(t*2)*.045;bird.rotation.y=Math.sin(t*.45)*.08;head.rotation.z=mood==="think"?Math.sin(t*4)*.12:Math.sin(t)*.025;wings.forEach(({p,s})=>{p.rotation.z=(mood==="wave"||mood==="happy")?s*(.38+Math.sin(t*13)*.34):s*(-.08+Math.sin(t*1.6)*.03);});beak.scale.y=mood==="talk"&&Math.sin(t*18)>0?1.2:.8;const blink=t%4.8>4.65&&t%4.8<4.75?0.25:1;pupils.forEach(p=>p.scale.y=.073*blink);renderer.render(scene,camera);}
  return {mood:setMood,resume(){if(paused){paused=false;clock.start();draw();}},pause(){paused=true;cancelAnimationFrame(raf);}};
}
