import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from "./supabase-config.js";


const words = {
  bs: {
    hello: "Zdravo! Ja sam Pingu, tvoj prijatelj na trci. Kako ti mogu uljepšati dan?",
    placeholder: "Napiši poruku Pinguu…",
    note: "AI razgovor koristi siguran serverski servis kada je aktivan; historija ostaje samo u ovoj sesiji.",
    prompts: ["Pitaj me bilo šta", "Objasni mi jednostavno", "Reci mi neobičnu činjenicu", "Pomozi mi da odlučim", "Daj mi mini-kviz", "Šta ima novo u trci?"],
    replies: [
      [/zdravo|ćao|cao|hej/i, ["Zdravo! Dobro došao/dobro došla u našu zimsku trkačku družinu. Šta te danas zanima?", "Hej! Pingu je tu. Možemo pričati o trci, planu ili samo razmijeniti koju lijepu riječ.", "Dobro došao/dobro došla! Snijeg je spreman, a ja sam spreman za tvoje pitanje."]],
      [/kako si/i, ["Odlično — danas mi je raspoloženje na nivou novogodišnjih lampica. A kako napreduju tvoji planovi?", "Dobro sam! Čuvam energiju za sve trkače. Jesi li danas više za šetnju ili trčanje?", "Baš dobro, hvala na pitanju. Ovdje je uvijek dovoljno mjesta za još jedan dobar razgovor."]],
      [/ko si|ko si ti/i, ["Ja sam Pingu, digitalni pingvin Virtualne novogodišnje trke Tuzla 2026/2027. Tu sam da ti olakšam snalaženje i bodrim svaki korak.", "Pingu, tvoj mali vodič kroz trku! Znam pravila događaja i mogu pomoći oko rokova, aktivnosti i dokaza.", "Ja sam maskota trke — kombinacija vodiča, malog trenera i velikog navijača."]],
      [/trka|trč|trc|hod|kilometr/i, ["Svaki korak se računa — važno je da pronađeš ritam koji ti odgovara.", "Ne moraš juriti vrijeme. Kretanje u vlastitom tempu je sasvim dobar rezultat.", "Bilo da trčiš ili hodaš, svaki siguran kilometar vrijedi."]],
      [/prijav|registr|upis|prijava/i, ["Prijava je online i besplatna. Otvorite odjeljak **Prijava** na stranici trke i popunite obrazac.", "Učešće je besplatno, a prijaviti se mogu punoljetne osobe. Sve se završava putem online obrasca."]],
      [/rok|datum|do kad|deadline|zavrset|zavrsiti/i, ["Rok zavisi od datuma prijave: prijavljeni do 03.01.2027. završavaju do 03.01.2027, a prijavljeni od 04.01. do 15.01.2027. imaju rok do 15.01.2027.", "Provjeri datum prijave: postoje dva roka, 03.01.2027. i 15.01.2027. prema grupi prijave."]],
      [/4\s?km|cetiri kilomet|kilometra|distanc/i, ["Cilj je najmanje 4 km ukupno. Kilometre možeš sakupiti kroz jednu ili više prihvatljivih aktivnosti.", "Za završetak trke potrebno je evidentirati najmanje 4 km; ne moraju biti pređeni odjednom."]],
      [/dokaz|slik|strava|gps|poslati|predati|upload/i, ["Dokaz treba jasno prikazati datum i pređenu udaljenost. Pošalji ga kroz odjeljak **Dostava aktivnosti** na web-stranici.", "Za svaku aktivnost priloži vjerodostojan dokaz datuma i distance, najbolje snimak ili GPS zapis."]],
      [/medal|diplom|priznanj/i, ["Nakon pregleda dokaza, učesnici s najmanje 4 odobrena kilometra dobijaju digitalnu medalju i diplomu."]],
      [/cijena|cijene|koliko kosta|besplat|novac|plat/i, ["Učešće u trci je potpuno besplatno — kotizacija je 0 KM."]],
      [/gdje|lokacij|odakle|mogu.*ucestv|where/i, ["Trka je virtualna: možeš učestvovati iz bilo kojeg grada ili države. Nije potrebno dolaziti u Tuzlu."]],
      [/tuzla/i, ["Tuzla je polazna tačka naše priče, ali trka je virtualna i možeš učestvovati odakle god želiš.", "Šaljem pozdrav Tuzli i svim učesnicima koji se priključuju iz drugih gradova i zemalja.", "Naša zajednica nema granice — baš kao ni tvoja ruta u ovoj virtualnoj trci."]],
      [/hvala/i, ["Nema na čemu! Svaki dobar razgovor je kao još jedan mali krug oko jelke.", "Uvijek rado! Neka ti dan bude lagan, a koraci sigurni.", "Tu sam kad god zatreba objašnjenje ili malo podrške."]]
    ]
  },
  en: {
    hello: "Hi! I'm Pingu, your race friend. How can I make your day better?",
    placeholder: "Write a message to Pingu…",
    note: "AI chat uses a secure server service when enabled; conversation history stays in this page session.",
    prompts: ["Ask me anything", "Explain it simply", "Tell me a surprising fact", "Help me decide", "Give me a mini quiz", "What’s new in the race?"],
    replies: [
      [/hello|hi|hey/i, ["Hello! Welcome to our winter running crew. What would you like to explore today?", "Hey there — Pingu is ready. Ask me about the race, your plan, or anything on your mind.", "Good to see you! The snow is ready and so am I."]],
      [/how are you/i, ["I'm great — my mood is brighter than New Year's lights. How are your plans going?", "Doing well, thanks! Are you in the mood for a walk or a run today?", "All good here. There is always room for one more friendly chat."]],
      [/who are you/i, ["I'm Pingu, the digital penguin mascot of the 2026/2027 Virtual New Year Race Tuzla. I can guide you through the event and cheer you on.", "Your little race guide! I can help with rules, deadlines, activities and proof.", "I'm the race mascot: part guide, part coach, and a full-time supporter."]],
      [/register|registration|sign up|join/i, ["Registration is online and free. Open the Registration section on the event website and complete the form."]],
      [/deadline|due date|when.*finish/i, ["Your deadline depends on registration date: registrations through 3 January 2027 have a 3 January deadline; registrations from 4–15 January have a 15 January deadline."]],
      [/4\\s?km|four kilomet|distance/i, ["The target is at least 4 km in total. You can accumulate the distance across one or more eligible activities."]],
      [/proof|evidence|submit|upload|strava|gps/i, ["Submit evidence showing both the activity date and distance through the Activity Submission section of the website."]],
      [/medal|diploma|certificate/i, ["After evidence review, participants with at least 4 approved kilometres receive a digital medal and diploma."]],
      [/free|cost|price|pay|fee/i, ["Participation is completely free; there is no entry fee."]],
      [/where|location|from.*join/i, ["The race is virtual, so you can participate from any city or country. You do not need to travel to Tuzla."]],
      [/race|run|walk|kilomet|training/i, ["Every step counts — find a rhythm that feels right for you.", "There is no need to chase the clock. Moving at your own pace is a meaningful result.", "Whether you run or walk, every safe kilometre matters."]],
      [/tuzla/i, ["Tuzla is where our story begins, but the race is virtual and you can join from wherever you are.", "A big hello to Tuzla and everyone taking part from other cities and countries.", "Our community has no borders — just like your route in this virtual race."]],
      [/thank/i, ["You are very welcome! A good chat feels like one more little lap around the tree.", "My pleasure. May your day be light and your steps steady.", "I am here whenever you need a clear answer or a little encouragement."]]
    ]
  }
};


const pinguFunReplies = {
  bs: [
    [/ko si|ko si ti|predstavi se|tvoj identitet|o sebi/i, [
      "Ja sam Pingu, digitalni pingvin Virtualne novogodišnje trke Tuzla 2026/2027. Moj posao je da objasnim trku, bodrim ekipu i ubacim poneku zanimljivost. Slab sam na snijeg, dobre fore i male pobjede!",
      "Pingu na dužnosti! Ja sam pingvinski vodič trke iz Tuzle: znam gdje pronaći pravila, kako prijaviti kilometre i kako proslaviti svaki napredak. Moj moto? Polako, sigurno i s osmijehom.",
      "Zovu me Pingu. Nisam najbrži pingvin na ledu, ali sam odličan u navijanju, objašnjavanju i pamćenju zanimljivih činjenica. Ovdje sam da ti trka bude jednostavnija."
    ]],
    [/zagonetk|mozgalic|riddle|puzzle/i, [
      "Pingvinska zagonetka: Šta ima gradove, ali nema kuće; rijeke, ali nema vode? Razmisli malo — odgovor je **karta**!",
      "Mala mozgalica: Šta postaje sve mokrije dok suši? **Peškir!** Jesi li pogodio/la prije mene?",
      "Zagonetka s leda: Ima vrat, ali nema glavu. Šta je? **Boca!** Hoćeš još jednu?"
    ]],
    [/vic|nasmej|nasmij|fora|joke|smijes|smijeh/i, [
      "Zašto pingvin ne koristi lift? Zato što mu je draže da se spušta nizbrdo — klizanje mu je u opisu posla!",
      "Pitao sam pahulju zna li gdje je ljeto. Kaže: „Ne znam, ja sam tek sletjela!“",
      "Trener pita pingvina: „Koliko krugova možeš istrčati?“ Pingu odgovara: „Računa li se i krug oko frižidera?“"
    ]],
    [/zanimljivost.*tuzl|tuzl.*zanimljivost|istorij.*tuzl|povijest.*tuzl|soni trg|tuzlanska so|so u tuzli/i, [
      "Evo tuzlanske zanimljivosti: ime **Tuzla** dolazi od turske riječi *tuz*, što znači so. Grad je doslovno dobio ime po svom najpoznatijem bogatstvu.",
      "Na području današnje Tuzle pronađeni su ostaci neolitskog sojeničkog naselja. Tragovi života i proizvodnje soli ovdje sežu oko 7.000 godina unazad — prava vremenska kapsula!",
      "Znaš li da je organizovanija proizvodnja soli na današnjem Sonom trgu zabilježena još 1476. godine? Pingu bi tamo otvorio prodavnicu… ali samo za slane perece!"
    ]],
    [/zanimljivost|reci.*činjenic|reci.*zanim|fun fact|svijet|svemir|planeta|životinj|zivotinj/i, [
      "Činjenica iz svemira: na Veneri jedan dan traje oko 243 zemaljska dana, a godina oko 225. Tamo bi ti rođendan stigao prije kraja jednog dana!",
      "Pingvinski kviz iz prirode: kolibri može letjeti unazad. To je kao da ima ugrađen rikverc!",
      "Hobotnica ima tri srca, a krv joj je plavičasta. Da je hobotnica trkač, imala bi baš ozbiljan tim za pumpanje!"
    ]]
  ],
  en: [
    [/who are you|your identity|introduce yourself|about you/i, [
      "I'm Pingu, the digital penguin mascot of the 2026/2027 Virtual New Year Race Tuzla. I explain the race, cheer on the crew and share curious facts. I have a soft spot for snow, good jokes and small victories!",
      "Pingu on duty! I'm your race guide from Tuzla: here to help with rules, activity submissions and celebrating progress. My motto? Steady, safe and smiling.",
      "They call me Pingu. I may not be the fastest penguin on ice, but I'm excellent at cheering, explaining and collecting curious facts."
    ]],
    [/riddle|puzzle|brain teaser/i, [
      "Penguin riddle: What has cities but no houses, rivers but no water? **A map!**",
      "Quick brain teaser: What gets wetter the more it dries? **A towel!** Did you get it?",
      "A chilly riddle: What has a neck but no head? **A bottle!** Want another?"
    ]],
    [/joke|make me laugh|funny/i, [
      "Why don't penguins use elevators? They prefer sliding downhill — it's in the job description!",
      "I asked a snowflake where summer was. It said, 'No idea, I just landed!'",
      "The coach asked Pingu how many laps he could run. Pingu said, 'Does circling the fridge count?'"
    ]],
    [/tuzla.*fact|fact.*tuzla|history.*tuzla|salt square|tuzla salt/i, [
      "A Tuzla fact: the city's name comes from the Turkish word *tuz*, meaning salt. The city is literally named after its famous resource.",
      "Archaeologists found remains of a Neolithic pile-dwelling settlement in today's Tuzla. Evidence of life and salt production here reaches back roughly 7,000 years.",
      "Organized salt production at today's Salt Square is recorded as early as 1476. Pingu would open a shop there — selling only salty pretzels!"
    ]],
    [/fun fact|interesting fact|world|space|planet|animal/i, [
      "Space fact: one day on Venus lasts about 243 Earth days, while its year lasts about 225. Your birthday would arrive before the day was over!",
      "Nature fact: hummingbirds can fly backwards. It's like having a built-in reverse gear!",
      "An octopus has three hearts and bluish blood. That's quite a pumping team!"
    ]]
  ]
};

createWidget(host => create2DPingu(host));

function createWidget(sceneFactory) {
  if (document.getElementById("pingu-mascot")) return;
  if (!document.querySelector('link[href*="pingu-widget.css"]')) {
    const style = document.createElement("link");
    style.rel = "stylesheet"; style.href = "./pingu-widget.css?v=20261219-15"; document.head.appendChild(style);
  }
  const root = document.createElement("aside");
  root.id = "pingu-mascot"; root.className = "pingu-widget";
  root.innerHTML = '<button class="pingu-launcher" type="button" aria-label="Razgovaraj s Pinguom" aria-controls="pingu-chat-panel" aria-expanded="false"><span class="pingu-launcher-penguin" aria-hidden="true">🐧</span><i></i><span class="pingu-unread-badge" data-unread hidden>0</span></button><section class="pingu-panel" id="pingu-chat-panel" hidden aria-label="Pingu razgovor"><header class="pingu-header"><div class="pingu-brand"><div class="pingu-avatar">🐧</div><div class="pingu-brand-copy"><b>Pingu</b><small data-subtitle>Tvoj prijatelj na trci</small></div></div><div class="pingu-header-actions"><select data-lang aria-label="Jezik"><option value="bs">BS</option><option value="en">EN</option></select><button class="pingu-header-icon pingu-refresh" data-clear type="button" aria-label="Novi razgovor" title="Novi razgovor"><span class="pingu-icon" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><path d="M20 7v5h-5M4.8 9a7.5 7.5 0 0 1 12.7-2L20 12M4 17v-5h5m10.2 3a7.5 7.5 0 0 1-12.7 2L4 12"/></svg></span></button><button class="pingu-header-icon pingu-close" data-close type="button" aria-label="Zatvori razgovor" title="Zatvori razgovor"><span class="pingu-icon" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><path d="m18 6-12 12M6 6l12 12"/></svg></span></button></div></header><div class="pingu-stage" data-stage><span>🐧</span><small data-hint>Dodirni me i pogledaj kako reagujem!</small></div><nav class="pingu-toolbar" aria-label="Pingu alati"><details class="pingu-tool-category" open><summary data-category="race">Trka</summary><div class="pingu-tool-items"><button type="button" data-tool="guide">Vodič</button><button type="button" data-tool="coach">Trener</button><button type="button" data-tool="photo">Foto vodič</button><button type="button" data-tool="help">Pomoć</button></div></details><details class="pingu-tool-category"><summary data-category="progress">Napredak</summary><div class="pingu-tool-items"><button type="button" data-tool="diary">Dnevnik</button><button type="button" data-tool="badges">Značke</button><button type="button" data-tool="challenge">Izazov</button><button type="button" data-tool="calendar">Kalendar</button><button type="button" data-tool="insights">Analitika</button><button type="button" data-tool="reminder">Podsjetnik</button></div></details><details class="pingu-tool-category"><summary data-category="fun">Zabava</summary><div class="pingu-tool-items"><button type="button" data-tool="quiz">Kviz</button><button type="button" data-tool="world">Zimski svijet</button><button type="button" data-tool="fun">Zanimljivosti</button><button type="button" data-tool="game">Igra</button><button type="button" data-tool="motivation">Motivacija</button></div></details><details class="pingu-tool-category"><summary data-category="personal">Lično</summary><div class="pingu-tool-items"><button type="button" data-tool="memory">Pamćenje</button><button type="button" data-tool="style">Izgled</button></div></details></nav><div class="pingu-messages" data-messages aria-live="polite"></div><div class="pingu-cards" data-cards aria-live="polite"></div><div class="pingu-prompts" data-prompts aria-label="Prijedlozi pitanja"></div><div class="pingu-status" data-status>Tu sam za razgovor</div><form data-form><input data-input maxlength="500" autocomplete="off" placeholder="Napiši poruku Pinguu…" aria-label="Poruka za Pingua"><button type="submit" aria-label="Pošalji">➤</button></form><p class="pingu-note" data-note></p></section>';
  document.body.appendChild(root);
  const $ = s => root.querySelector(s);
  // Storage can be blocked in privacy-restricted mobile browsers; it must never prevent the launcher from wiring its click handlers.
  const safeStorage = {
    get(key) { try { return window.localStorage.getItem(key); } catch { return null; } },
    set(key, value) { try { window.localStorage.setItem(key, value); } catch { /* Optional preference only. */ } }
  };
  let lang = safeStorage.get("pingu-language") || ((document.documentElement.lang || "bs").startsWith("en") ? "en" : "bs");
  let scene = null, opened = false;
  let unreadCount = 0;
  const updateUnread = (count = unreadCount) => {
    unreadCount = Math.max(0, Math.floor(Number(count) || 0));
    const badge = $("[data-unread]");
    badge.textContent = unreadCount > 99 ? "99+" : String(unreadCount);
    badge.hidden = unreadCount === 0;
    const label = lang === "en" ? "Open Pingu chat" : "Otvori Pingu razgovor";
    $(".pingu-launcher").setAttribute("aria-label", unreadCount ? `${label}, ${unreadCount} ${lang === "en" ? "unread notifications" : "novih obavijesti"}` : label);
  };
  const memoryKey="pingu-approved-memory-v2", legacyMemoryKey="pingu-approved-memory-v1", memoryConsentKey="pingu-memory-consent-v1";
  const readApprovedMemories=()=>{
    if(safeStorage.get(memoryConsentKey)!=="yes")return [];
    try{
      const raw=safeStorage.get(memoryKey);
      if(raw){const parsed=JSON.parse(raw);if(Array.isArray(parsed))return parsed.filter(x=>x&&typeof x.text==="string").slice(0,8).map(x=>({category:String(x.category||"Lično").slice(0,32),text:x.text.trim().slice(0,160)})).filter(x=>x.text);}
      const legacy=safeStorage.get(legacyMemoryKey);
      if(legacy){const migrated=[{category:"Lično",text:String(legacy).trim().slice(0,160)}];safeStorage.set(memoryKey,JSON.stringify(migrated));return migrated;}
    }catch{/* Ignore invalid local memory. */}
    return [];
  };
  const getApprovedMemory=()=>readApprovedMemories().map(x=>"["+x.category+"] "+x.text).join("\n").slice(0,900);
  const saveApprovedMemories=items=>{if(safeStorage.get(memoryConsentKey)!=="yes")return false;safeStorage.set(memoryKey,JSON.stringify(items.slice(0,8)));return true;};
  const normalizeModerationText=value=>String(value||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
  const profanityTerms=["jebem","jebiga","jebote","jebi","kurac","kurvo","kurva","picka","pizda","govno","sranje","serem","stoko","idiot","kreten","retard","fuck","fucking","shit","bitch","asshole","bastard"];
  const threatTerms=["ubit cu te","ubicu te","zaklat cu te","pobit cu te","kill you","i will kill you","hurt you"];
  const classifyLanguage=value=>{const n=" "+normalizeModerationText(value)+" ";if(threatTerms.some(t=>n.includes(" "+t+" ")))return "threat";if(profanityTerms.some(t=>n.includes(" "+t+" ")))return "profanity";return "";};
  const detectMood=value=>{const t=normalizeModerationText(value);if(/\b(tuzan|tuzna|lose mi je|depres|usamljen|sad|crying|lonely|upset)\b/.test(t))return "sad";if(/\b(ljut|bijesan|nervoz|iznerv|mrzim|angry|furious|annoyed|hate)\b/.test(t))return "angry";if(/\b(sretan|sretna|presretan|super sam|odlicno|happy|excited|great day)\b/.test(t))return "happy";if(/\b(dosadno|smara|nemam sta|bored|nothing to do)\b/.test(t))return "bored";if(/\b(umoran|umorna|iscrpljen|exhausted|tired)\b/.test(t))return "tired";return "neutral";};
  let moderationWarnings=Number(safeStorage.get("pingu-moderation-warnings")||0);
  const chatPalettes = ["ice", "aurora", "lavender", "mint", "sunset"];
  let chatPaletteIndex = 0;
  const applyChatPalette = () => {
    root.dataset.chatPalette = chatPalettes[chatPaletteIndex];
    chatPaletteIndex = (chatPaletteIndex + 1) % chatPalettes.length;
  };
  applyChatPalette();
  window.setInterval(applyChatPalette, 5 * 60 * 1000);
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
    if(who==="pingu"){renderAssistantBody(b,text);b.setAttribute("aria-label",lang==="en"?"Pingu's answer":"Pinguov odgovor");if(!opened)updateUnread(unreadCount+1);}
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
  const showPhotoGuide=()=>{const c=toolCard(),en=lang==="en",tag=document.createElement("small"),title=document.createElement("strong"),list=document.createElement("ol"),note=document.createElement("p"),link=document.createElement("a");tag.textContent=en?"PHOTO PROOF GUIDE":"FOTO VODIČ ZA DOKAZ";title.textContent=en?"Make your activity proof easy to review":"Pripremi dokaz koji se lako provjerava";(en?["Open the activity in your tracking app.","Make sure the date and total distance are visible.","Include a GPS route/map when available or requested.","Keep the original screenshot; do not edit key details."]:["Otvori aktivnost u aplikaciji za praćenje.","Provjeri da su datum i ukupna distanca jasno vidljivi.","Priloži GPS rutu/mapu kada je dostupna ili potrebna.","Sačuvaj originalni snimak ekrana; ne mijenjaj ključne podatke."]).forEach(x=>{const li=document.createElement("li");li.textContent=x;list.append(li);});note.textContent=en?"Submit only through the official activity submission form. Never send private access tokens to Pingu.":"Dokaz pošalji isključivo kroz zvanični obrazac za dostavu aktivnosti. Pingu nikada ne šalji privatni pristupni token.";link.href="#dostava-aktivnosti";link.textContent=en?"Open submission":"Otvori dostavu aktivnosti";c.append(tag,title,list,note,link);};
  const showMotivation=()=>{const en=lang==="en",c=toolCard(),tag=document.createElement("small"),title=document.createElement("strong"),copy=document.createElement("p"),btn=document.createElement("button"),out=document.createElement("p");const lines=en?["A small, repeatable effort beats one perfect day.","Your pace is yours. Consistency matters more than speed.","Rest is part of training. Come back when you are ready.","Curiosity is a workout for the mind.","Progress is often quiet before it becomes visible.","A short walk can reset a long day.","You do not need perfect conditions to begin.","Celebrate the effort, not only the finish line."]:["Mali, ponovljiv napor vrijedi više od jednog savršenog dana.","Tvoj tempo je tvoj. Kontinuitet je važniji od brzine.","Odmor je dio treninga. Vrati se kada budeš spreman/spremna.","Znatiželja je trening za um.","Napredak je često tih prije nego što postane vidljiv.","Kratka šetnja može popraviti i dug dan.","Ne trebaju ti savršeni uslovi da počneš.","Proslavi trud, ne samo cilj."];tag.textContent=en?"MOTIVATION MODE":"MOTIVACIJSKI MOD";title.textContent=en?"A little encouragement":"Malo ohrabrenja";copy.textContent=en?"Choose a short, pressure-free reminder.":"Odaberi kratku poruku bez pritiska.";btn.type="button";btn.textContent=en?"New message":"Nova poruka";btn.addEventListener("click",()=>{out.textContent=lines[Math.floor(Math.random()*lines.length)];scene?.mood("happy");});c.append(tag,title,copy,btn,out);};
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

  const showFunDeck = () => {
    const en=lang==="en",c=toolCard(),tag=document.createElement("small"),title=document.createElement("strong"),copy=document.createElement("p"),controls=document.createElement("div"),out=document.createElement("div");
    tag.textContent=en?"PINGU'S CURIOSITY CORNER":"PINGUOV KUTAK ZANIMLJIVOSTI";
    title.textContent=en?"A little wonder, every time":"Svaki put nešto novo";
    copy.textContent=en?"Choose a topic for a rotating fact, mini-quiz, joke or riddle.":"Izaberi temu i otkrij novu činjenicu, mini-kviz, vic ili zagonetku.";
    controls.className="pingu-fun-controls";out.className="pingu-fun-result";out.setAttribute("aria-live","polite");
    const sets={
      tuzla:[
        ["Ime Tuzla dolazi od turske riječi „tuz“ — so. Grad je dobio ime po svom poznatom prirodnom bogatstvu.","Izvor: Grad Tuzla","Tuzla takes its name from the Turkish word “tuz”, meaning salt.","Source: City of Tuzla"],
        ["U centru Tuzle pronađeni su ostaci neolitskog sojeničkog naselja, s tragovima života starim približno 7.000 godina.","Izvor: Turistička zajednica Tuzle","Neolithic settlement remains in central Tuzla point to life here roughly 7,000 years ago.","Source: Tuzla Tourist Board"],
        ["Organizovana proizvodnja soli na današnjem Sonom trgu zabilježena je još 1476. godine.","Izvor: Grad Tuzla","Organized salt production at today's Salt Square is recorded as early as 1476.","Source: City of Tuzla"],
        ["Panonska jezera čine tri slana jezera u centru Tuzle — spoj gradskog kupališta i geološke priče.","Izvor: Turistička zajednica Tuzle","Tuzla's Pannonian Lakes complex has three salt lakes in the city centre.","Source: Tuzla Tourist Board"],["Tuzla je jedan od rijetkih gradova čiji centar ima slana jezera povezana s geološkom i industrijskom baštinom.","Izvor: Turistička zajednica Tuzle","Tuzla is unusual for having salt lakes in its city centre, tied to its geological and industrial heritage.","Source: Tuzla Tourist Board"],["So je kroz historiju bila toliko važna da su se oko nje razvijali trgovački putevi i naselja.","Izvor: Encyclopaedia Britannica","Salt was historically valuable enough for trade routes and settlements to grow around it.","Source: Encyclopaedia Britannica"]
      ],
      svemir:[
        ["Na Veneri solarni dan traje oko 243 zemaljska dana, duže od njene godine od oko 225 dana.","Izvor: NASA","A solar day on Venus lasts about 243 Earth days — longer than its 225-day year.","Source: NASA"],
        ["Jupiter se okrene oko svoje ose za približno 9 sati i 56 minuta.","Izvor: NASA","Jupiter rotates in about 9 hours and 56 minutes.","Source: NASA"],
        ["Mjesec se svake godine udalji od Zemlje za oko 3,8 centimetara.","Izvor: NASA","The Moon moves away from Earth by about 3.8 centimetres each year.","Source: NASA"],
        ["Marsovski zalasci Sunca mogu izgledati plavičasto oko Sunca zbog raspršivanja svjetlosti u prašini.","Izvor: NASA","Martian sunsets can appear bluish near the Sun because of light scattering in dust.","Source: NASA"],["Saturn ima upečatljivu šestougaonu atmosfersku formaciju oko sjevernog pola.","Izvor: NASA","Saturn has a striking hexagon-shaped atmospheric pattern near its north pole.","Source: NASA"],["Merkur se okrene oko svoje ose za približno 59 zemaljskih dana, a njegova godina traje 88 dana.","Izvor: NASA","Mercury rotates once in about 59 Earth days and orbits the Sun in 88 days.","Source: NASA"]
      ],
      priroda:[
        ["Kolibri može letjeti unazad i lebdjeti u mjestu — mali helikopter s perjem.","Izvor: Smithsonian National Zoo","Hummingbirds can fly backwards and hover in place.","Source: Smithsonian National Zoo"],
        ["Hobotnica ima tri srca i plavičastu krv; dva srca šalju krv prema škrgama, a treće kroz tijelo.","Izvor: Smithsonian Magazine","An octopus has three hearts and bluish blood; two pump blood to the gills and one to the body.","Source: Smithsonian Magazine"],
        ["Morske vidre se ponekad drže za šape dok plutaju i odmaraju, kako se ne bi razdvojile.","Izvor: Smithsonian Ocean","Sea otters sometimes hold paws while resting so they do not drift apart.","Source: Smithsonian Ocean"],
        ["Leptiri okus osjete receptorima na stopalima — mogu „probati“ biljku dok na nju slete.","Izvor: Smithsonian","Butterflies taste with sensors on their feet when they land on a plant.","Source: Smithsonian"],["Vrane mogu prepoznati ljudska lica i zapamtiti osobe koje su im predstavljale prijetnju.","Izvor: University of Washington","Crows can recognize human faces and remember people they perceive as threats.","Source: University of Washington"],["Morske zvijezde nemaju centralizovan mozak poput čovjeka; njihov nervni sistem raspoređen je kroz tijelo.","Izvor: Smithsonian Ocean","Sea stars do not have a centralized brain like humans; their nervous system is distributed through the body.","Source: Smithsonian Ocean"]
      ],
      nauka:[
        ["Munja može zagrijati okolni zrak na temperaturu veću od površine Sunca, ali samo nakratko.","Izvor: NOAA","Lightning can briefly heat the surrounding air to a temperature hotter than the Sun's surface.","Source: NOAA"],
        ["Zvuk se kroz vodu širi brže nego kroz zrak.","Izvor: NOAA","Sound travels faster through water than through air.","Source: NOAA"],
        ["Med se može veoma dugo očuvati ako je pravilno zatvoren i zaštićen od vlage.","Izvor: Smithsonian Magazine","Honey can remain preserved for a very long time when properly sealed and protected from moisture.","Source: Smithsonian Magazine"],["Voda se širi kada se zaledi, zbog čega led ima manju gustoću od tečne vode i pluta.","Izvor: USGS","Water expands when it freezes, making ice less dense than liquid water so it floats.","Source: USGS"],["Duga nastaje kada se Sunčeva svjetlost lomi, odbija i razlaže u kapljicama vode.","Izvor: NOAA","A rainbow forms as sunlight is refracted, reflected and dispersed inside water droplets.","Source: NOAA"]
      ],
      historija:[
        ["Univerzitet u Oxfordu imao je nastavu još u 11. stoljeću, mnogo prije osnivanja Astečkog carstva u 15. stoljeću.","Izvor: University of Oxford; Encyclopaedia Britannica","Teaching at the University of Oxford dates to the 11th century, centuries before the Aztec Empire emerged.","Source: University of Oxford; Encyclopaedia Britannica"],
        ["Veliki kineski zid nije jedna neprekinuta građevina iz jednog doba — sastoji se od mnogih dionica građenih i obnavljanih kroz različite dinastije.","Izvor: UNESCO","The Great Wall is not one single wall from one era; it is a network of sections built and rebuilt across dynasties.","Source: UNESCO"],
        ["Papirni novac se u Kini koristio mnogo prije nego što je postao uobičajen u Evropi.","Izvor: Encyclopaedia Britannica","Paper money was used in China long before it became common in Europe.","Source: Encyclopaedia Britannica"],["Kleopatra je živjela vremenski bliže prvom slijetanju na Mjesec nego izgradnji Velike piramide u Gizi.","Izvor: Encyclopaedia Britannica","Cleopatra lived closer in time to the Moon landing than to the construction of the Great Pyramid of Giza.","Source: Encyclopaedia Britannica"],["Univerzitet u Oxfordu postojao je prije nego što je osnovano Astečko carstvo.","Izvor: University of Oxford; Encyclopaedia Britannica","The University of Oxford predates the rise of the Aztec Empire.","Source: University of Oxford; Encyclopaedia Britannica"]
      ],
      okean:[
        ["Fitoplankton u okeanima proizvodi približno polovinu svjetske proizvodnje kisika — sićušni organizmi imaju ogroman uticaj.","Izvor: NOAA","Ocean phytoplankton produces roughly half of the world's oxygen production.","Source: NOAA"],
        ["Najdublji dijelovi okeana imaju pritisak stotina puta veći od pritiska na površini.","Izvor: NOAA","The deepest ocean zones experience pressure hundreds of times greater than at the surface.","Source: NOAA"],
        ["Plima i oseka nastaju prvenstveno zbog gravitacijskog djelovanja Mjeseca, uz doprinos Sunca.","Izvor: NOAA","Tides are driven mainly by the Moon's gravity, with the Sun also contributing.","Source: NOAA"],["Koraljni grebeni zauzimaju mali dio morskog dna, ali pružaju stanište velikom broju morskih vrsta.","Izvor: NOAA","Coral reefs cover a small part of the seafloor but provide habitat for many marine species.","Source: NOAA"],["Zvuk se u okeanu može širiti veoma daleko jer se u vodi energija zvuka gubi drugačije nego u zraku.","Izvor: NOAA","Sound can travel very long distances underwater.","Source: NOAA"]
      ],
      tijelo:[
        ["Odraslo ljudsko tijelo obično ima 206 kostiju; bebe ih imaju više, jer se neke kosti tokom rasta spajaju.","Izvor: Cleveland Clinic","An adult human usually has 206 bones; babies have more because some bones fuse as they grow.","Source: Cleveland Clinic"],
        ["Koža je najveći organ ljudskog tijela i pomaže u zaštiti, regulaciji temperature i osjetu dodira.","Izvor: Cleveland Clinic","The skin is the body's largest organ and helps protect us, regulate temperature and sense touch.","Source: Cleveland Clinic"],
        ["Srce u mirovanju najčešće kuca desetine puta u minuti, ali se ritam mijenja s aktivnošću i emocijama.","Izvor: American Heart Association","A resting heart usually beats dozens of times per minute, with rate changing during activity and emotion.","Source: American Heart Association"],["Mozak troši značajan dio energije tijela iako čini samo mali dio njegove mase.","Izvor: Cleveland Clinic","The brain uses a substantial share of the body's energy despite making up only a small share of its mass.","Source: Cleveland Clinic"],["Kosti su živo tkivo koje se stalno obnavlja, a ne statična konstrukcija.","Izvor: Cleveland Clinic","Bones are living tissue that is continually remodeled, not a static framework.","Source: Cleveland Clinic"]
      ],
      geografija:[
        ["Antarktik je najveća pustinja na Zemlji — pustinja se određuje po maloj količini padavina, a ne po vrućini.","Izvor: National Geographic","Antarctica is Earth's largest desert: deserts are defined by low precipitation, not by heat.","Source: National Geographic"],
        ["Rusija se prostire kroz 11 vremenskih zona, pa se lokalno vrijeme znatno razlikuje od zapada do istoka zemlje.","Izvor: Encyclopaedia Britannica","Russia spans 11 time zones, so local time varies widely from west to east.","Source: Encyclopaedia Britannica"],
        ["Afrika je jedini kontinent koji se prostire na sve četiri hemisfere: sjevernu, južnu, istočnu i zapadnu.","Izvor: National Geographic","Africa is the only continent crossed by both the Equator and the Prime Meridian.","Source: National Geographic"],["Kanada ima najdužu obalu među državama svijeta, zahvaljujući brojnim ostrvima i zalivima.","Izvor: Government of Canada","Canada has the longest coastline of any country.","Source: Government of Canada"],["Istanbul se prostire na dva kontinenta — Evropi i Aziji — razdvojena Bosforom.","Izvor: Encyclopaedia Britannica","Istanbul spans two continents, Europe and Asia, separated by the Bosporus.","Source: Encyclopaedia Britannica"]
      ],
      izumi:[
        ["Mikrotalasna pećnica razvijena je nakon što je istraživač Percy Spencer primijetio da mu je rad s radarom otopio čokoladicu u džepu.","Izvor: Smithsonian","The microwave oven grew out of Percy Spencer's observation that radar equipment had melted a chocolate bar in his pocket.","Source: Smithsonian"],
        ["Prvi javni web-sajt objavljen je 1991. godine, a World Wide Web je osmislio Tim Berners-Lee.","Izvor: CERN","The first public website went live in 1991; Tim Berners-Lee invented the World Wide Web.","Source: CERN"],
        ["Ljepljiva traka Post-it nastala je spajanjem slabog ljepila i ideje za praktične pomične oznake.","Izvor: 3M","Post-it Notes emerged by pairing a low-tack adhesive with the idea of reusable, movable notes.","Source: 3M"],["Bluetooth je dobio ime po danskom kralju Haraldu Plavozubom.","Izvor: Bluetooth SIG","Bluetooth is named after Danish king Harald Bluetooth.","Source: Bluetooth SIG"],["Rani digitalni fotoaparat razvijen je u Kodaku 1975. godine; prototip je snimao crno-bijele slike.","Izvor: Smithsonian","An early digital camera prototype was developed at Kodak in 1975 and captured black-and-white images.","Source: Smithsonian"]
      ],
      zabava:[
        ["Zašto pingvin ne koristi lift? Draže mu je spuštanje nizbrdo — klizanje mu je u opisu posla!","Pinguov humor","Why don't penguins use elevators? They prefer sliding downhill!","Pingu's joke"],
        ["Pitao sam pahulju zna li gdje je ljeto. Kaže: „Ne znam, ja sam tek sletjela!“","Pinguov humor","I asked a snowflake where summer was. It said, “No idea, I just landed!”","Pingu's joke"],
        ["Trener pita pingvina koliko krugova može istrčati. Pingu: „Računa li se i krug oko frižidera?“","Pinguov humor","The coach asked Pingu how many laps he could run. “Does circling the fridge count?”","Pingu's joke"],
        ["Zagonetka: Šta ima gradove, ali nema kuće; rijeke, ali nema vode? Odgovor: karta!","Pinguova mozgalica","Riddle: What has cities but no houses and rivers but no water? A map!","Pingu's riddle"],["Zašto knjiga iz matematike djeluje tužno? Zato što ima previše problema!","Pinguov humor","Why did the maths book look sad? It had too many problems!","Pingu's joke"],["Zagonetka: Što više uzimaš, više ostavljaš iza sebe. Šta je to? Koraci!","Pinguova mozgalica","Riddle: The more you take, the more you leave behind. What are they? Footsteps!","Pingu's riddle"],["Zašto je kompjuter otišao doktoru? Imao je virus!","Pinguov humor","Why did the computer visit the doctor? It had a virus!","Pingu's joke"]
      ]
    };
    const bags=Object.fromEntries(Object.keys(sets).map(k=>[k,[]]));
    const refill=kind=>{const bag=sets[kind].map((_,i)=>i);for(let i=bag.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]];}if(bag.length>1&&bag[bag.length-1]===bags[kind].lastShown)[bag[0],bag[bag.length-1]]=[bag[bag.length-1],bag[0]];bags[kind]=bag;};
    const show=(kind,randomAny=false)=>{const chosen=randomAny?Object.keys(sets)[Math.floor(Math.random()*Object.keys(sets).length)]:kind;if(!bags[chosen].length)refill(chosen);const index=bags[chosen].pop();bags[chosen].lastShown=index;const list=sets[chosen];out.replaceChildren();const p=document.createElement("p"),source=document.createElement("small"),topic=document.createElement("small");topic.className="pingu-fun-topic";topic.textContent=(en?"TOPIC: ":"TEMA: ")+chosen;p.textContent=list[index][en?2:0];source.textContent=list[index][en?3:1];out.append(topic,p,source);scene?.mood(chosen==="zabava"?"happy":"think");};
    [["tuzla",en?"Tuzla":"Tuzla"],["svemir",en?"Space":"Svemir"],["priroda",en?"Nature":"Priroda"],["nauka",en?"Science":"Nauka"],["historija",en?"History":"Historija"],["okean",en?"Ocean":"Okean"],["tijelo",en?"Human body":"Ljudsko tijelo"],["geografija",en?"Geography":"Geografija"],["izumi",en?"Inventions":"Izumi"],["zabava",en?"Jokes & riddles":"Vicevi i zagonetke"]].forEach(([kind,label])=>{const button=document.createElement("button");button.type="button";button.textContent=label;button.addEventListener("click",()=>show(kind));controls.append(button);});
    const allTopics=document.createElement("button");allTopics.type="button";allTopics.className="pingu-fun-all";allTopics.textContent=en?"Random topic":"Nasumična oblast";allTopics.addEventListener("click",()=>show("",true));controls.append(allTopics);
    const surprise=document.createElement("button");surprise.type="button";surprise.className="pingu-fun-surprise";surprise.textContent=en?"Surprise me":"Iznenadi me";surprise.addEventListener("click",()=>{const kinds=Object.keys(sets),fresh=kinds.filter(kind=>kind!==last.surprise),pool=fresh.length?fresh:kinds,kind=pool[Math.floor(Math.random()*pool.length)];last.surprise=kind;show(kind);});controls.append(surprise);
    c.append(tag,title,copy,controls,out);show("tuzla");
  };

  const showMemorySettings=()=>{
    const en=lang==="en",card=document.createElement("article");card.className="pingu-feature-card pingu-memory-card";
    const title=document.createElement("strong");title.textContent=en?"Pingu's memory notebook":"Pinguovo pamćenje — bilježnica";
    const copy=document.createElement("p");copy.textContent=en?"Save up to eight short notes in different categories. Pingu can use them in future replies on this device. Notes stay in this browser. Never save passwords, access codes or sensitive information.":"Sačuvaj do osam kratkih bilješki u različitim kategorijama. Pingu ih može koristiti u narednim odgovorima na ovom uređaju. Bilješke ostaju u ovom pregledniku. Ne čuvaj lozinke, pristupne kodove ni osjetljive podatke.";
    const toggle=document.createElement("input");toggle.type="checkbox";toggle.checked=safeStorage.get(memoryConsentKey)==="yes";toggle.setAttribute("aria-label",en?"Enable local memory":"Uključi lokalno pamćenje");
    const label=document.createElement("label");label.className="pingu-memory-consent";label.append(toggle,document.createTextNode(en?" Enable local memory":" Dozvoli lokalno pamćenje"));
    const editor=document.createElement("div");editor.className="pingu-memory-editor";
    const category=document.createElement("select");category.setAttribute("aria-label",en?"Memory category":"Kategorija bilješke");
    const categories=en?[["Personal","Personal"],["Interests","Interests"],["Goals","Goals"],["Preferences","Preferences"],["Race & activity","Race & activity"],["Other","Other"]]:["Lično","Interesi","Ciljevi","Preference","Trka i aktivnosti","Ostalo"].map(x=>[x,x]);
    categories.forEach(([value,labelText])=>{const o=document.createElement("option");o.value=value;o.textContent=labelText;category.append(o);});
    const input=document.createElement("textarea");input.maxLength=160;input.rows=3;input.placeholder=en?"Example: I prefer practical answers and short explanations.":"Primjer: Više volim praktične savjete i kratka objašnjenja.";input.setAttribute("aria-label",en?"Memory note":"Tekst bilješke");
    const save=document.createElement("button");save.type="button";save.textContent=en?"Save note":"Sačuvaj bilješku";
    const list=document.createElement("div");list.className="pingu-memory-list";const status=document.createElement("small");status.className="pingu-memory-status";
    const refresh=()=>{const items=readApprovedMemories();list.replaceChildren();if(!items.length){const empty=document.createElement("p");empty.textContent=en?"No saved notes yet.":"Još nema sačuvanih bilješki.";list.append(empty);}items.forEach((item,index)=>{const row=document.createElement("div");row.className="pingu-memory-item";const tag=document.createElement("small"),body=document.createElement("p"),remove=document.createElement("button");tag.textContent=item.category;body.textContent=item.text;remove.type="button";remove.textContent=en?"Delete":"Obriši";remove.addEventListener("click",()=>{const next=readApprovedMemories();next.splice(index,1);saveApprovedMemories(next);refresh();});row.append(tag,body,remove);list.append(row);});status.textContent=(en?"Saved notes: ":"Sačuvane bilješke: ")+items.length+"/8";editor.hidden=!toggle.checked;};
    toggle.addEventListener("change",()=>{safeStorage.set(memoryConsentKey,toggle.checked?"yes":"no");if(!toggle.checked){safeStorage.set(memoryKey,"");safeStorage.set(legacyMemoryKey,"");}refresh();});
    save.addEventListener("click",()=>{if(!toggle.checked){status.textContent=en?"Enable memory first.":"Prvo uključi pamćenje.";return;}const value=input.value.trim();if(!value){status.textContent=en?"Write a note first.":"Prvo napiši bilješku.";return;}const items=readApprovedMemories();if(items.length>=8){status.textContent=en?"You can keep up to 8 notes. Delete one first.":"Možeš sačuvati najviše 8 bilješki. Prvo obriši neku.";return;}items.push({category:category.value,text:value});saveApprovedMemories(items);input.value="";refresh();status.textContent=en?"Saved on this device.":"Sačuvano na ovom uređaju.";});
    editor.append(category,input,save);card.append(title,copy,label,editor,list,status);$("[data-cards]").append(card);refresh();
  };

  const showGameDeck=()=>{const en=lang==="en",card=document.createElement("article");card.className="pingu-feature-card pingu-game-card";const title=document.createElement("strong");title.textContent=en?"Pingu's quick game":"Pinguova brza igra";const question=document.createElement("p"),result=document.createElement("p");result.setAttribute("aria-live","polite");const options=document.createElement("div");options.className="pingu-game-options";const games=[{q:en?"Which planet has the longest day?":"Koja planeta ima najduži dan?",a:["Mars","Venus","Jupiter"],correct:1,why:en?"A solar day on Venus lasts about 243 Earth days.":"Sunčev dan na Veneri traje oko 243 zemaljska dana."},{q:en?"How many hearts does an octopus have?":"Koliko srca ima hobotnica?",a:["One","Two","Three"],correct:2,why:en?"An octopus has three hearts.":"Hobotnica ima tri srca."},{q:en?"What is Tuzla named after?":"Po čemu je Tuzla dobila ime?",a:["Salt","River","Mountain"],correct:0,why:en?"Tuz comes from Turkish and means salt.":"Tuz dolazi iz turskog jezika i znači so."},{q:en?"Which continent is also the world's largest desert?":"Koji kontinent je ujedno najveća pustinja na svijetu?",a:["Asia","Antarctica","Africa"],correct:1,why:en?"Deserts are defined by low precipitation, not heat.":"Pustinja se određuje po maloj količini padavina, a ne po vrućini."},{q:en?"What does Bluetooth refer to?":"Na koga se odnosi naziv Bluetooth?",a:["A Danish king","A scientist","A mountain"],correct:0,why:en?"It refers to Danish king Harald Bluetooth.":"Naziv se odnosi na danskog kralja Haralda Plavozubog."},{q:en?"Which animal has three hearts?":"Koja životinja ima tri srca?",a:["Dolphin","Octopus","Penguin"],correct:1,why:en?"An octopus has three hearts.":"Hobotnica ima tri srca."}];const game=games[Math.floor(Math.random()*games.length)];question.textContent=game.q;game.a.forEach((answer,index)=>{const button=document.createElement("button");button.type="button";button.textContent=answer;button.addEventListener("click",()=>{[...options.querySelectorAll("button")].forEach(b=>b.disabled=true);result.textContent=(index===game.correct?(en?"Correct! ":"Tačno! "):(en?"Not quite. ":"Nije baš. "))+game.why;});options.append(button);});card.append(title,question,options,result);const start=document.createElement("button");start.type="button";start.textContent=en?"Start a mini adventure":"Pokreni mini avanturu";start.addEventListener("click",()=>{question.textContent=en?"A snowstorm blocks the path. What do you do?":"Snježna oluja je blokirala put. Šta ćeš uraditi?";options.replaceChildren();result.textContent="";[en?"Find shelter":"Potraži sklonište",en?"Follow the lights":"Prati svjetla"].forEach((choice,index)=>{const b=document.createElement("button");b.type="button";b.textContent=choice;b.addEventListener("click",()=>{question.textContent=index===0?(en?"You find a warm cabin and help another traveller. Adventure complete!":"Pronalaziš toplu kolibu i pomažeš drugom putniku. Avantura završena!"):(en?"The lights lead to a friendly winter village. Adventure complete!":"Svjetla te vode do prijateljskog zimskog sela. Avantura završena!");options.replaceChildren();result.textContent=en?"Kindness and calm choices win the day.":"Ljubaznost i smirene odluke uvijek pobjeđuju.";});options.append(b);});});card.append(start);$("[data-cards]").append(card);};

  const showTool=key=>{clearCards();if(key==="memory")showMemorySettings();if(key==="game")showGameDeck();if(key==="fun")showFunDeck();if(key==="guide")showGuide();if(key==="coach")showCoach();if(key==="badges"||key==="diary")showBadges();if(key==="calendar")showCalendar();if(key==="insights")showInsights();if(key==="world")showWinterWorld();if(key==="style")showStyle();if(key==="challenge")showChallenge();if(key==="quiz")showQuiz();if(key==="reminder")showReminder();if(key==="help")showHelp();if(key==="photo")showPhotoGuide();if(key==="motivation")showMotivation();$("[data-cards]").scrollTop=0;};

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
    const raceIntent=/virtualna novogodisnja trka|virtual new year race|trka|race|prijav|registr|kilometr|\bkm\b|aktivnost|activity|dokaz|proof|rok|deadline|medalj|diplom|rezultat|poredak|leaderboard|ucestnik|participant|klub|club|organizator|organiser|faq|pravila|rules/.test(q);
    if(!raceIntent)return;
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
      [/rezultat|poredak|rang|kilometr|učesnik|ucesnik|participants|leaderboard|results|klub|club|cilj|goal/, "REZULTATI UŽIVO","Napredak trke","Pogledaj javni poredak i napredak zajednice.", "#rezultati","Pogledaj rezultate"],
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
    if(/rezultat|poredak|rang|kilometr|učesnik|ucesnik|participants|leaderboard|results|klub|club|cilj|goal/.test(q)){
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
  const refreshLang = () => {
    const categoryLabels = lang === "en" ? { race: "Race", progress: "Progress", fun: "Fun", personal: "Personal" } : { race: "Trka", progress: "Napredak", fun: "Zabava", personal: "Lično" };
    root.querySelectorAll("[data-category]").forEach(node => { node.textContent = categoryLabels[node.dataset.category]; });
    lang = lang === "en" ? "en" : "bs"; safeStorage.set("pingu-language", lang);
    $("[data-lang]").value = lang; $("[data-subtitle]").textContent = lang === "en" ? "Your race friend" : "Tvoj prijatelj na trci";
    $("[data-input]").placeholder = words[lang].placeholder; $("[data-note]").textContent = words[lang].note;
    const prompts = $("[data-prompts]"); prompts.replaceChildren();
    words[lang].prompts.forEach(label => { const button = document.createElement("button"); button.type = "button"; button.textContent = label; button.addEventListener("click", () => send(label)); prompts.appendChild(button); });

    $("[data-tool=calendar]").textContent=lang==="en"?"Calendar":"Kalendar";$("[data-tool=insights]").textContent=lang==="en"?"Insights":"Analitika";$("[data-tool=world]").textContent=lang==="en"?"Winter world":"Zimski svijet";$("[data-tool=fun]").textContent=lang==="en"?"Fun facts":"Zanimljivosti";$("[data-tool=guide]").textContent=lang==="en"?"Guide":"Vodič";$("[data-tool=coach]").textContent=lang==="en"?"Coach":"Trener";$("[data-tool=badges]").textContent=lang==="en"?"Badges":"Značke";$("[data-tool=style]").textContent=lang==="en"?"Look":"Izgled";$("[data-tool=diary]").textContent=lang==="en"?"Diary":"Dnevnik";$("[data-tool=challenge]").textContent=lang==="en"?"Challenge":"Izazov";$("[data-tool=quiz]").textContent=lang==="en"?"Quiz":"Kviz";$("[data-tool=reminder]").textContent=lang==="en"?"Remind":"Podsjetnik";$("[data-tool=help]").textContent=lang==="en"?"Help":"Pomoć";$("[data-tool=photo]").textContent=lang==="en"?"Photo proof":"Foto vodič";$("[data-tool=motivation]").textContent=lang==="en"?"Motivate":"Motivacija";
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
    const normalizeRecent = value => String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    const recentAssistantAnswers = conversation.filter(item => item.role === "assistant").slice(-6).map(item => normalizeRecent(item.content));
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
        body: JSON.stringify({ message: text, language: lang, history: conversation.slice(-10), memory: getApprovedMemory() }),
        signal: controller.signal
      }); } finally { clearTimeout(timeout); }
      const data = await res.json().catch(() => ({}));
      if (res.ok && typeof data.reply === "string" && data.reply.trim()) {
        const answer = data.reply.trim().slice(0, 1800);
        if (!recentAssistantAnswers.includes(normalizeRecent(answer))) return answer;
        console.info("Pingu skipped a repeated AI answer and will choose a fresh offline variation.");
      }
      if (res.status === 429) {
        return data.error || (lang === "en" ? "Let's take a short break. Try again in a minute." : "Hajde da napravimo kratku pauzu. Pokušaj ponovo za minut.");
      }
      if (res.status === 401 || res.status === 403) {
        console.warn("Pingu endpoint rejected the request:", data.error || res.status);
      }
    } catch (e) { console.warn("Pingu endpoint unavailable", e); }
    const normalized = text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").toLocaleLowerCase(lang === "en" ? "en" : "bs-BA");
    const original = text.normalize("NFC").toLocaleLowerCase(lang === "en" ? "en" : "bs-BA");
    const normalizeAnswer = value => String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    const recentAnswers = conversation.filter(item => item.role === "assistant").slice(-8).map(item => normalizeAnswer(item.content));
    const chooseFresh = variants => {
      const fresh = variants.filter(item => !recentAnswers.includes(normalizeAnswer(item)));
      const pool = fresh.length ? fresh : variants;
      return pool[Math.floor(Math.random() * pool.length)];
    };
    const shortReply = () => {
      const key = normalizeAnswer(text);
      const recent = conversation.filter(item => item.role === "assistant").slice(-8).map(item => normalizeAnswer(item.content));
      const choices = lang === "en" ? {
        yes: ["Absolutely. What part should we tackle first?", "Great — tell me one detail and I’ll take it from there.", "Got it. I’ll build on that; what would you like next?"],
        no: ["No problem. We can take another direction.", "All right — what would work better for you?", "That’s fine. Want me to explain it differently?"],
        thanks: ["You’re welcome! What else can I help with?", "Anytime. Glad that helped.", "Happy to help — send the next question whenever you’re ready."],
        ok: ["Sounds good. What shall we look at next?", "All right — I’m following. Go on.", "Got it. Is there a detail you want me to expand?"],
        example: ["Of course — an example of which part?", "Sure. Tell me the topic and I’ll make it concrete.", "Happy to. What would you like an example of?"],
        unsure: ["No rush. Tell me what feels unclear and we’ll unpack it.", "That’s okay. We can work it out one small step at a time.", "Which part is giving you the most trouble?"]
      } : {
        yes: ["Može! Koji dio da prvo riješimo?", "Odlično — reci mi još jednu pojedinost pa nastavljamo.", "Važi. Nadovezat ću se na to; šta želiš dalje?"],
        no: ["Nema problema. Možemo drugim putem.", "U redu — šta bi ti više odgovaralo?", "Važi. Želiš li da objasnim na drugačiji način?"],
        thanks: ["Nema na čemu! Ima li još nešto da razjasnimo?", "Uvijek rado. Drago mi je ako je pomoglo.", "Tu sam — samo pošalji sljedeće pitanje."],
        ok: ["Dogovoreno. Šta ćemo sljedeće pogledati?", "Važi, pratim te. Slobodno nastavi.", "Razumijem. Želiš li da nešto dodatno pojasnim?"],
        example: ["Naravno — za koji dio želiš primjer?", "Može. Reci mi temu i dat ću ti konkretan primjer.", "Rado! Šta tačno želiš da prikažem na primjeru?"],
        unsure: ["Nema žurbe. Reci šta ti nije jasno pa ćemo razložiti.", "U redu je. Možemo polako, korak po korak.", "Koji dio ti je trenutno najnejasniji?"]
      };
      let group = "";
      if (/^(da|jes|jeste|moze|vazi|slazem se|yes|yep|yeah)$/.test(key)) group = "yes";
      else if (/^(ne|nije|no|nope|nah)$/.test(key)) group = "no";
      else if (/^(hvala|fala|tnx|thanks|thank you)$/.test(key)) group = "thanks";
      else if (/^(ok|okej|okay|aha|aha jasno|jasno|dobro)$/.test(key)) group = "ok";
      else if (/^(npr|naprimjer|primjer|example|for example)$/.test(key)) group = "example";
      else if (/^(ne znam|nemam pojma|not sure|i dont know)$/.test(key)) group = "unsure";
      if (!group && key.split(" ").filter(Boolean).length <= 3) {
        return (lang === "en" ? "I caught “" : "Uhvatila sam „") + text.slice(0, 60) + (lang === "en" ? "”. Can you add one detail so I respond to exactly what you mean?" : "“. Dodaj još jednu pojedinost da odgovorim baš na ono što misliš?");
      }
      if (!group) return "";
      const fresh = choices[group].filter(item => !recent.includes(normalizeAnswer(item)));
      const pool = fresh.length ? fresh : choices[group];
      return pool[Math.floor(Math.random() * pool.length)];
    };
    const concise = text.trim().split(/\s+/).length <= 4;
    if (concise) {
      const contextual = shortReply();
      if (contextual) return contextual;
    }
    const funMatch = pinguFunReplies[lang].find(([re]) => re.test(original) || re.test(normalized));
    if (funMatch) return chooseFresh(funMatch[1]);
    const found = words[lang].replies.find(([re]) => re.test(original) || re.test(normalized));
    if (found) {
      const variants = Array.isArray(found[1]) ? found[1] : [found[1]];
      return chooseFresh(variants);
    }
    const fallbacks = lang === "en"
      ? ["We can talk about anything — music, films, work, everyday life or a random idea. What is on your mind today?", "I am not sure I caught your point yet, but tell me a little more. It does not have to be about the race.", "I am here for serious topics and silly ones too. Would you like advice, a chat or a fun fact?"]
      : ["Možemo pričati o čemu god želiš — muzici, filmovima, poslu, svakodnevici ili nekoj ludoj ideji. Šta ti je danas na umu?", "Nisam siguran da sam uhvatio poentu, ali rado ću pokušati. Ispričaj mi još malo — ne mora imati veze s trkom.", "Tu sam i za ozbiljne teme i za zezanje. Želiš li savjet, razgovor ili da ti skrenem misli nekom zanimljivošću?"];
    return chooseFresh(fallbacks);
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
      msg(answer,"pingu");await renderCards(text);const lower=answer.toLocaleLowerCase("bs-BA");scene?.mood(/bravo|čestit|uspje|odlično|great|congrat|correct/i.test(lower)?"celebrate":/pitan|provjer|razmis|think|kako|how/i.test(lower)?"think":"happy");$("[data-status]").textContent=lang==="en"?"Ready to chat":"Tu sam za razgovor";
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

  const open = async () => {
    opened = true; updateUnread(0); $("[data-panel]"); $(".pingu-panel").hidden = false; $(".pingu-launcher").setAttribute("aria-expanded", "true"); scene?.resume();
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
    scene?.setStyle?.(safeStorage.get("pingu-style")||"classic");restoreReminders();scene?.resume();setTimeout(()=>$("[data-input]").focus(),80);
  };
  const close = () => {
    opened = false;
    $(".pingu-panel").hidden = true;
    $(".pingu-launcher").setAttribute("aria-expanded", "false");
    scene?.pause();
    $(".pingu-launcher").focus({ preventScroll: true });
  };
  $(".pingu-launcher").addEventListener("click", () => opened ? close() : open());
  document.addEventListener("keydown", e => { if (e.key === "Escape" && opened) close(); });
  $("[data-close]").addEventListener("click", close);
  $("[data-clear]").addEventListener("click", () => {
    if (sending) return;
    const confirmed = window.confirm(lang === "en" ? "Start a new conversation? The current chat messages will be cleared; saved Pingu memory and diary remain untouched." : "Započeti novi razgovor? Trenutne poruke će biti obrisane; sačuvano Pingu pamćenje i dnevnik ostaju netaknuti.");
    if (!confirmed) return;
    conversation.length = 0; safeStorage.set(conversationStorageKey, "[]"); $("[data-messages]").replaceChildren(); clearCards();
    msg(words[lang].hello, "pingu"); $("[data-prompts]").hidden = false;
    $("[data-status]").textContent = lang === "en" ? "New conversation" : "Novi razgovor";
    $("[data-input]").focus();
  });
  $("[data-lang]").value = lang; $("[data-lang]").addEventListener("change", e => { lang = e.target.value; refreshLang(); });
  $("[data-form]").addEventListener("submit", e => { e.preventDefault(); send($("[data-input]").value); });


  ["calendar","insights","world","fun","game","memory"].forEach(key=>$("[data-tool="+key+"]").addEventListener("click",()=>showTool(key)));
  $("[data-tool=guide]").addEventListener("click",()=>showTool("guide"));
  ["photo","motivation"].forEach(key=>$("[data-tool="+key+"]").addEventListener("click",()=>showTool(key)));
  ["diary","challenge","quiz","reminder","help"].forEach(key=>$("[data-tool="+key+"]").addEventListener("click",()=>showTool(key)));
  
  $("[data-tool=coach]").addEventListener("click",()=>showTool("coach"));
  $("[data-tool=badges]").addEventListener("click",()=>showTool("badges"));
  $("[data-tool=style]").addEventListener("click",()=>showTool("style"));
  


  refreshLang();
}


function create2DPingu(host) {
  host.classList.add("pingu-stage-static");
  host.innerHTML = '<div class="pingu-static-orbit"><span class="pingu-static-avatar" role="img" aria-label="Pingu, maskota trke">🐧</span><span class="pingu-orbit-dot" aria-hidden="true"></span></div><div class="pingu-static-copy"><strong>Pingu</strong><span data-hint>Tu sam da pomognem oko trke.</span></div>';
  return {
    mood(value) { host.dataset.mood = value || "idle"; },
    setStyle(style) { host.dataset.costume = style || "classic"; },
    resume() { host.dataset.active = "true"; },
    pause() { host.dataset.active = "false"; },
    dispose() { host.dataset.active = "false"; }
  };
}
