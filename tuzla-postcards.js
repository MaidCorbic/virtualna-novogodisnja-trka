(() => {
  "use strict";

  const root = document.querySelector("#tuzla-postcards");
  const grid = root && root.querySelector("#tuzla-postcards-grid");
  if (!root || !grid) return;

  const copy = {
    bs: {
      flip: "Okreni razglednicu", back: "Vrati razglednicu", santa: "Poruka Djeda Mraza",
      note: "Autorska poruka inspirisana godinom — nije historijski citat.",
      source: "Izvor događaja", photoSource: "Foto-arhiva", image: "Arhivska fotografija",
      cards: [
        ["Početak novogodišnje tradicije","Prvi veliki doček na Trgu slobode uz Amela Ćurića i vatromet.","Tuzla je te noći pokazala da trg može biti dnevna soba cijelog grada.","Kad se ljudi okupe s osmijehom, nastane uspomena koju nijedan snijeg ne može prekriti. Čuvajte jedni druge i u novu godinu ponesite dobrotu."],
        ["The Frajle i praznični trg","The Frajle, lokalni izvođači i vatromet na Trgu slobode.","Pjesma je povezala više od deset hiljada okupljenih na gradskom trgu.","Neka vam svaki novi početak bude kao dobra pjesma — da se pjeva zajedno, od srca i bez žurbe. Ostavite mjesta za radost."],
        ["Plavi orkestar pod tuzlanskim nebom","Plavi orkestar, lokalni izvođači i vatromet dočekali su 2019. godinu.","Trg slobode bio je ispunjen uprkos kiši; muzički program trajao je do iza ponoći.","Ako vam kiša pokvasi planove, zapamtite: najljepše uspomene često nastanu kad ostanemo zajedno. Neka vam nova godina donese hrabrost i vedrinu."],
        ["Van Gogh, Al Dino i Divan","Doček 2020. uz Van Gogh, Al Dina i tuzlanski bend Divan.","Na Trgu slobode okupilo se oko 15.000 građana i gostiju.","Neka vam dom bude pun pjesme, a grad pun susreta. Najveći poklon nije u paketu — nego u ljudima s kojima dijelite ponoć."],
        ["Pandemijska pauza","Javni doček na otvorenom nije održan zbog pandemijskih okolnosti.","Arhivski zimski prizor Tuzle; godina bez organizovanog javnog dočeka.","Nekad je najvažnije sačuvati zdravlje i biti blizu onih koje volimo, makar na daljinu. Strpljenje je također dar — i svaki novi susret vrijedi čekanja."],
        ["Zajedno, uz domaće izvođače","VIS Kapitalisti, Salt City Band i VIS Retro uveli su Tuzlu u 2022. godinu.","Doček je organizovan uz epidemiološke mjere i kontrolisani vatromet.","Poslije teških dana, muzika nas je ponovo okupila. Želim vam godinu u kojoj ćemo češće biti jedni uz druge i u kojoj će male radosti ponovo biti velike."],
        ["Zabranjeno pušenje i vatromet","Više od deset hiljada ljudi dočekalo je 2023. uz Zabranjeno pušenje.","Trg slobode bio je ispunjen muzikom, novogodišnjim kućicama i zajedničkim odbrojavanjem.","Neka vam nova godina bude glasna od smijeha, a tiha od briga. Čuvajte prijateljstva, dijelite radost i ne zaboravite sanjati."],
        ["Bajaga i Instruktori","Bajaga i Instruktori, DJ Shadow Kid i bend Divan obilježili su doček 2024.","Hiljade građana zajedno je odbrojavalo posljednje sekunde godine na Trgu slobode.","Neka vam svaki dan ima svoj dobar refren. Budite hrabri za nove puteve, nježni prema ljudima i ponosni na svoj grad."],
        ["Crvena jabuka i više od 10.000 posjetilaca","Crvena jabuka, Rock ko fol i TNT nastupili su na dočeku 2025.","Trg slobode ispunili su posjetioci, praznične kućice i svjetlosne dekoracije.","Želim vam godinu punu toplih susreta, dobrih pjesama i malih pobjeda. Neka se dobrota širi brže od novogodišnjih svjetala."],
        ["Zajedništvo u drugačijoj noći","Nakon otkazivanja zvaničnog javnog dočeka, građani su se okupili u Gradskom parku i na Trgu slobode; nastupio je VIS Retro.","Javni program Grada i Turističke zajednice otkazan je nakon tragedije u Domu penzionera.","Ove godine ne mjerimo praznik vatrometom, nego pažnjom koju pružamo jedni drugima. Neka sjećanje bude dostojanstveno, a nova godina donese mir, snagu i solidarnost."]
      ]
    },
    en: {
      flip: "Turn postcard", back: "Return postcard", santa: "Santa's message",
      note: "An original message inspired by the year — not a historical quote.",
      source: "Event source", photoSource: "Photo archive", image: "Archive photograph",
      cards: [
        ["The beginning of a New Year tradition","The first major public celebration at Freedom Square with Amel Ćurić and fireworks.","The square became a meeting place for the whole city.","When people gather with a smile, they create a memory no snowfall can cover. Look after one another and carry kindness into the new year."],
        ["The Frajle and the festive square","The Frajle, local performers and fireworks at Freedom Square.","More than ten thousand people gathered in the city square.","May every new beginning feel like a good song — shared, heartfelt and unhurried. Leave room for joy."],
        ["Plavi orkestar beneath Tuzla's sky","Plavi orkestar, local performers and fireworks welcomed 2019.","The square filled despite the rain; the music continued past midnight.","If rain changes your plans, remember: the best memories often happen when we stay together. May the new year bring courage and brighter days."],
        ["Van Gogh, Al Dino and Divan","The 2020 celebration featured Van Gogh, Al Dino and Tuzla's band Divan.","Around 15,000 residents and visitors gathered at Freedom Square.","May your home be full of song and your city full of encounters. The greatest gift is not in a box, but in the people beside you at midnight."],
        ["A pandemic pause","The public outdoor celebration was not held due to the pandemic.","An archival winter view of Tuzla; a year without an organised public celebration.","Sometimes the most important thing is to protect our health and stay close to those we love, even from afar. Patience is a gift too — every reunion is worth the wait."],
        ["Together, with local performers","VIS Kapitalisti, Salt City Band and VIS Retro welcomed 2022 in Tuzla.","The celebration took place under public-health measures and with a controlled fireworks display.","After difficult days, music brought us together again. I wish you a year with more time for one another and small joys that feel enormous."],
        ["Zabranjeno pušenje and fireworks","More than ten thousand people welcomed 2023 with Zabranjeno pušenje.","Freedom Square filled with music, winter stalls and a shared countdown.","May your new year be loud with laughter and quiet with worries. Protect your friendships, share joy and keep dreaming."],
        ["Bajaga i Instruktori","Bajaga i Instruktori, DJ Shadow Kid and Divan marked the 2024 celebration.","Thousands counted down together at Freedom Square.","May every day have its own good chorus. Be brave enough for new roads, kind to people and proud of your city."],
        ["Crvena jabuka and more than 10,000 visitors","Crvena jabuka, Rock ko fol and TNT performed for the 2025 celebration.","Visitors, festive stalls and illuminated decorations filled Freedom Square.","I wish you a year of warm encounters, good songs and small victories. May kindness spread faster than the New Year lights."],
        ["Together in a different kind of night","After the official public event was cancelled, residents gathered in the City Park and at Freedom Square; VIS Retro performed.","The City and Tourist Board cancelled the official programme following the tragedy at the Retirement Home.","This year, we measure the holiday not by fireworks, but by the care we show each other. May remembrance remain dignified, and may the new year bring peace, strength and solidarity."]
      ]
    },
    de: {
      flip: "Postkarte umdrehen", back: "Postkarte zurückdrehen", santa: "Botschaft vom Weihnachtsmann",
      note: "Eine eigens verfasste, vom Jahr inspirierte Botschaft — kein historisches Zitat.",
      source: "Quelle des Ereignisses", photoSource: "Fotoarchiv", image: "Archivfoto",
      cards: [
        ["Der Beginn einer Neujahrstradition","Der erste große öffentliche Jahreswechsel auf dem Freiheitsplatz mit Amel Ćurić und Feuerwerk.","Der Platz wurde zum Treffpunkt der ganzen Stadt.","Wenn Menschen mit einem Lächeln zusammenkommen, entsteht eine Erinnerung, die kein Schnee bedecken kann. Passt aufeinander auf und nehmt Freundlichkeit mit ins neue Jahr."],
        ["The Frajle und der festliche Platz","The Frajle, lokale Künstler und Feuerwerk auf dem Freiheitsplatz.","Mehr als zehntausend Menschen versammelten sich auf dem Stadtplatz.","Möge jeder Neuanfang wie ein gutes Lied sein — gemeinsam, von Herzen und ohne Eile. Lasst Platz für Freude."],
        ["Plavi orkestar unter Tuzlas Himmel","Plavi orkestar, lokale Künstler und Feuerwerk begrüßten 2019.","Der Platz war trotz Regen gefüllt; das Musikprogramm dauerte bis nach Mitternacht.","Wenn Regen eure Pläne verändert, denkt daran: Die schönsten Erinnerungen entstehen oft, wenn wir zusammenbleiben. Möge das neue Jahr Mut und Zuversicht bringen."],
        ["Van Gogh, Al Dino und Divan","Zum Jahreswechsel 2020 traten Van Gogh, Al Dino und Tuzlas Band Divan auf.","Etwa 15.000 Einwohner und Gäste versammelten sich auf dem Freiheitsplatz.","Möge euer Zuhause voller Musik und eure Stadt voller Begegnungen sein. Das größte Geschenk steckt nicht in einer Schachtel, sondern in den Menschen an eurer Seite."],
        ["Eine Pause während der Pandemie","Die öffentliche Feier im Freien fand aufgrund der Pandemie nicht statt.","Ein archivierter Winterblick auf Tuzla; ein Jahr ohne organisierte öffentliche Feier.","Manchmal ist es am wichtigsten, unsere Gesundheit zu schützen und den Menschen, die wir lieben, nahe zu bleiben — auch aus der Ferne. Geduld ist ebenfalls ein Geschenk."],
        ["Gemeinsam mit lokalen Künstlern","VIS Kapitalisti, Salt City Band und VIS Retro begrüßten 2022 in Tuzla.","Die Feier fand unter Gesundheitsmaßnahmen und mit kontrolliertem Feuerwerk statt.","Nach schwierigen Tagen brachte uns die Musik wieder zusammen. Ich wünsche euch ein Jahr mit mehr Zeit füreinander und kleinen Freuden, die groß wirken."],
        ["Zabranjeno pušenje und Feuerwerk","Mehr als zehntausend Menschen begrüßten 2023 mit Zabranjeno pušenje.","Der Freiheitsplatz war voller Musik, Winterstände und gemeinsamem Countdown.","Möge euer neues Jahr laut vor Lachen und leise vor Sorgen sein. Pflegt Freundschaften, teilt Freude und träumt weiter."],
        ["Bajaga i Instruktori","Bajaga i Instruktori, DJ Shadow Kid und Divan prägten den Jahreswechsel 2024.","Tausende zählten auf dem Freiheitsplatz gemeinsam die letzten Sekunden.","Möge jeder Tag seinen eigenen guten Refrain haben. Seid mutig für neue Wege, freundlich zu Menschen und stolz auf eure Stadt."],
        ["Crvena jabuka und mehr als 10.000 Besucher","Crvena jabuka, Rock ko fol und TNT traten zum Jahreswechsel 2025 auf.","Besucher, festliche Stände und Lichtdekorationen füllten den Freiheitsplatz.","Ich wünsche euch ein Jahr voller herzlicher Begegnungen, guter Lieder und kleiner Siege. Möge Freundlichkeit schneller wachsen als die Neujahrslichter."],
        ["Gemeinschaft in einer anderen Nacht","Nach der Absage der offiziellen Feier versammelten sich Menschen im Stadtpark und auf dem Freiheitsplatz; VIS Retro trat auf.","Die Stadt und der Tourismusverband sagten das offizielle Programm nach der Tragödie im Seniorenheim ab.","In diesem Jahr messen wir das Fest nicht am Feuerwerk, sondern an der Fürsorge füreinander. Möge das Gedenken würdevoll bleiben und das neue Jahr Frieden, Kraft und Solidarität bringen."]
      ]
    }
  };

  const records = [
    { year: "2016", image: "https://static.klix.ba/media/images/vijesti/b_170101006.jpg?v=1", alt: "Vatromet iznad Trga slobode u Tuzli tokom prvog velikog javnog dočeka", credit: "Foto: Darko Zabuš / Klix.ba", source: "https://www.klix.ba/vijesti/bih/tuzlaci-uz-amela-curica-i-spektakularan-vatromet-docekali-2017-godinu/170101006" },
    { year: "2017", image: "https://static.klix.ba/media/images/vijesti/b_180101006.jpg?v=1", alt: "Vatromet i publika na Trgu slobode u Tuzli", credit: "Foto: Darko Zabuš / Klix.ba", source: "https://www.klix.ba/magazin/muzika/tuzlaci-uz-grupu-the-frajle-i-spektakularan-vatromet-docekali-2018-godinu/180101006" },
    { year: "2018", image: "https://static.klix.ba/media/images/vijesti/b_190101001.jpg?v=1", alt: "Vatromet iznad publike na Trgu slobode tokom dočeka 2019.", credit: "Foto: D. Z. / Klix.ba", source: "https://www.klix.ba/magazin/tuzlaci-uz-plavi-orkestar-i-spektakularan-vatromet-usli-u-2019-godinu/190101001" },
    { year: "2019", image: "https://static.klix.ba/media/images/vijesti/b_200103062.jpg?v=1", alt: "Publika na Trgu slobode tokom dočeka 2020. godine", credit: "Foto: A. K. / Klix.ba", source: "https://www.klix.ba/vijesti/bih/tuzla-oborila-svoj-rekord-na-javnom-doceku-nove-godine/200103062" },
    { year: "2020", image: "https://media.federalna.ba/storage/article_photos/tzngd0006.jpg", alt: "Praznično osvijetljeno drvo i Trg slobode u Tuzli tokom decembra 2020.", credit: "Foto: Dino Durmić / Federalna.ba", source: "https://federalna.ba/tuzla-nocnom-u-novogodisnjem-odijelu-4l3w1" },
    { year: "2021", image: "https://tztz.ba/ba/wp-content/uploads/2022/01/271042895_1080942886061917_6107155204431121738_n.jpg", alt: "Publika na Trgu slobode tokom javnog dočeka Nove 2022. godine", credit: "Foto: Turistička zajednica grada Tuzle", source: "https://tztz.ba/ba/javni-docek-nove-godine-uz-domace-izvodace-na-trgu-slobode-u-tuzli/" },
    { year: "2022", image: "https://static.klix.ba/media/images/vijesti/b_230101001.jpg?v=1", alt: "Vatromet i publika na Trgu slobode tokom dočeka 2023.", credit: "Foto: A. K. / Klix.ba", source: "https://www.klix.ba/vijesti/bih/vise-od-10-hiljada-tuzlaka-uz-zabranjeno-pusenje-docekalo-novu-godinu/230101001" },
    { year: "2023", image: "https://www.vijesti.ba/fajlovi/news_image/viber-slika-2023-12-31-23-53-14-995-copy_6591f53216423.jpg", alt: "Publika na Trgu slobode u Tuzli tokom dočeka 2024. godine", credit: "Foto: Vijesti.ba", source: "https://www.vijesti.ba/clanak/625570/pocela-zabava-u-tuzli-ocekuje-se-preko-10-hiljada-gradjana" },
    { year: "2024", image: "https://tuzlalive.ba/wp-content/uploads/2025/01/docek-nova-godina-tuzla05-768x511.jpg", alt: "Publika na Trgu slobode tokom dočeka 2025. uz Crvenu jabuku", credit: "Foto: TuzlaLIVE.ba", source: "https://tuzlalive.ba/crvena-jabuka-uvela-tuzlake-u-2025-godinu-foto/" },
    { year: "2025", image: "https://static.klix.ba/media/images/vijesti/b_251231192.jpg?v=1", alt: "Praznična svjetlosna instalacija na Trgu slobode tokom večeri 31. decembra 2025.", credit: "Foto: A. K. / Klix.ba", source: "https://www.klix.ba/magazin/muzika/tuzlaci-docekali-novu-godinu-uz-zabavu-i-praznicnu-atmosferu-u-centru-grada/251231192" }
  ];

  const translations = {
    bs: { kicker: "TUZLA · NOVOGODIŠNJA ARHIVA · 2016–2025", title: "Deset godina novogodišnjih uspomena.", intro: "Od prvih velikih okupljanja na Trgu slobode do zimskih večeri koje su nas podsjetile koliko znači biti zajedno. Svaka godina čuva svoju priču i poruku Djeda Mraza.", count: "10 razglednica · 2016–2025", hint: "Dodirni ili klikni fotografiju da je okreneš", footnote: "Fotografije su arhivski prikazi događaja i zimskog ambijenta, uz navedene izvore i autore. Poruke Djeda Mraza su autorski tekstovi inspirisani godinama i događajima, a ne historijski citati." },
    en: { kicker: "TUZLA · NEW YEAR ARCHIVE · 2016–2025", title: "Ten years of New Year memories.", intro: "From the first large gatherings at Freedom Square to winter evenings that reminded us why being together matters. Each year holds its own story and Santa's message.", count: "10 postcards · 2016–2025", hint: "Tap or click a photograph to turn it", footnote: "Photographs are archival views of events and the winter atmosphere, with sources and credits listed. Santa's messages are original texts inspired by each year, not historical quotations." },
    de: { kicker: "TUZLA · NEUJAHRSARCHIV · 2016–2025", title: "Zehn Jahre voller Neujahrserinnerungen.", intro: "Von den ersten großen Treffen auf dem Freiheitsplatz bis zu Winterabenden, die uns daran erinnerten, wie wichtig Gemeinschaft ist. Jedes Jahr bewahrt seine eigene Geschichte und Botschaft des Weihnachtsmanns.", count: "10 Postkarten · 2016–2025", hint: "Tippe oder klicke auf ein Foto, um es umzudrehen", footnote: "Die Fotos zeigen archivierte Ereignisse und winterliche Eindrücke; Quellen und Bildnachweise sind angegeben. Die Botschaften des Weihnachtsmanns sind eigens verfasste Texte, keine historischen Zitate." }
  };

  const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);

  const getLanguage = () => {
    const language = (document.documentElement.lang || "bs").toLowerCase();
    return language.startsWith("de") ? "de" : language.startsWith("en") ? "en" : "bs";
  };

  let activeBellBed = null;

  const startNewYearBellBed = (utterance) => {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;

    let context;
    try {
      context = new AudioContextClass();
    } catch (_) {
      return null;
    }

    const master = context.createGain();
    master.gain.value = 0.035;
    master.connect(context.destination);

    const playChime = (frequency, delay = 0) => {
      const startAt = context.currentTime + delay;
      const tone = context.createOscillator();
      const envelope = context.createGain();
      tone.type = "sine";
      tone.frequency.setValueAtTime(frequency, startAt);
      envelope.gain.setValueAtTime(0.0001, startAt);
      envelope.gain.exponentialRampToValueAtTime(0.42, startAt + 0.025);
      envelope.gain.exponentialRampToValueAtTime(0.0001, startAt + 1.15);
      tone.connect(envelope);
      envelope.connect(master);
      tone.start(startAt);
      tone.stop(startAt + 1.18);
    };

    const playPhrase = () => {
      // A light, repeating four-note bell motif; speech remains in the foreground.
      [1046.5, 1318.5, 1568, 2093].forEach((frequency, index) => playChime(frequency, index * 0.34));
      playChime(1760, 1.65);
    };

    const stop = () => {
      if (activeBellBed && activeBellBed.interval) window.clearInterval(activeBellBed.interval);
      try {
        master.gain.cancelScheduledValues(context.currentTime);
        master.gain.setTargetAtTime(0.0001, context.currentTime, 0.08);
        window.setTimeout(() => context.close().catch(() => {}), 350);
      } catch (_) {
        context.close().catch(() => {});
      }
      if (activeBellBed && activeBellBed.context === context) activeBellBed = null;
      if (window.__tuzlaBellBed && window.__tuzlaBellBed.context === context) window.__tuzlaBellBed = null;
    };

    const bed = { context, interval: null, stop };
    activeBellBed = bed;
    if (context.state === "suspended") context.resume().catch(() => {});
    playPhrase();
    bed.interval = window.setInterval(playPhrase, 4200);
    utterance.addEventListener("end", stop, { once: true });
    utterance.addEventListener("error", stop, { once: true });
    return bed;
  };

  const render = () => {
    const language = getLanguage();
    const strings = copy[language];
    const labels = translations[language];
    root.querySelectorAll("[data-postcards-i18n]").forEach((element) => {
      const key = element.dataset.postcardsI18n;
      if (labels[key]) element.textContent = labels[key];
    });

    grid.innerHTML = records.map((record, index) => {
      const card = strings.cards[index];
      const sourceLabel = strings.source;
      return `
        <article class="tuzla-postcard" data-postcard-year="${record.year}">
          <div class="tuzla-postcard-inner">
            <div class="tuzla-postcard-face tuzla-postcard-front">
              <img class="tuzla-postcard-photo" src="${record.image}" alt="${escapeHtml(record.alt)}" loading="lazy" decoding="async" referrerpolicy="no-referrer">
              <span class="tuzla-postcard-photo-credit">${escapeHtml(record.credit)}</span>
              <div class="tuzla-postcard-front-copy">
                <span class="tuzla-postcard-year">${record.year}</span>
                <strong class="tuzla-postcard-title">${escapeHtml(card[0])}</strong>
                <button class="tuzla-postcard-flip" type="button" data-postcard-flip aria-pressed="false" aria-label="${strings.flip}">
                  <span aria-hidden="true">↻</span> ${strings.flip}
                </button>
              </div>
            </div>
            <div class="tuzla-postcard-face tuzla-postcard-back" aria-hidden="true">
              <div class="tuzla-postcard-watermark" aria-hidden="true">GRAD TUZLA</div>
              <div class="tuzla-postcard-back-top">
                <span class="tuzla-postcard-back-year">${record.year}</span>
                <h3>${escapeHtml(card[0])}</h3>
                <span class="tuzla-postcard-message-label">${strings.santa}</span>
                <p class="tuzla-postcard-message">“${escapeHtml(card[3])}”</p>
                <p class="tuzla-postcard-event">${escapeHtml(card[1])} ${escapeHtml(card[2])}</p>
              </div>
              <div class="tuzla-postcard-back-bottom">
                <span class="tuzla-postcard-source-links">
                  <a class="tuzla-postcard-source" href="${record.source}" target="_blank" rel="noopener noreferrer">${sourceLabel} ↗</a>
                  ${record.photoSource ? `<a class="tuzla-postcard-source" href="${record.photoSource}" target="_blank" rel="noopener noreferrer">${strings.photoSource} ↗</a>` : ""}
                </span>
                <button class="tuzla-postcard-flip tuzla-postcard-flip-back" type="button" data-postcard-flip aria-pressed="true" aria-label="${strings.back}">${strings.back}</button>
              </div>
              <p class="tuzla-postcard-note">${strings.note}</p>
            </div>
          </div>
        </article>`;
    }).join("");

    const compactLayout = window.matchMedia("(max-width: 760px)").matches;
    grid.querySelectorAll(".tuzla-postcard").forEach((cardElement) => {
      const buttons = cardElement.querySelectorAll("[data-postcard-flip]");
      const front = cardElement.querySelector(".tuzla-postcard-front");
      const back = cardElement.querySelector(".tuzla-postcard-back");
      if (compactLayout) cardElement.classList.remove("is-flipped");

      // Mobile-only narration: prefer a female B/H/S voice and keep a soft New Year bell bed underneath.
      cardElement.addEventListener("click", (event) => {
        if (!window.matchMedia("(max-width: 760px)").matches) return;
        if (event.target.closest("a, button")) return;
        if (!("speechSynthesis" in window) || typeof window.SpeechSynthesisUtterance !== "function") return;

        const recordIndex = records.findIndex((record) => record.year === cardElement.dataset.postcardYear);
        const message = copy.bs.cards[recordIndex] && copy.bs.cards[recordIndex][3];
        if (!message) return;

        const voices = window.speechSynthesis.getVoices();
        const languageVoices = [
          ...voices.filter((voice) => /^bs([_-]|$)/i.test(voice.lang)),
          ...voices.filter((voice) => /^hr([_-]|$)/i.test(voice.lang)),
          ...voices.filter((voice) => /^sr([_-]|$)/i.test(voice.lang))
        ];
        const femaleName = /female|woman|girl|sara|sarah|ana|anja|ivana|marija|jelena|milica|sanja|tanja|nina|lana|zora|mila|iva/i;
        const femaleVoice = languageVoices.find((voice) =>
          String(voice.gender || "").toLowerCase() === "female" || femaleName.test(voice.name || "")
        );
        const selectedVoice = femaleVoice || languageVoices[0] || null;

        const utterance = new SpeechSynthesisUtterance(message);
        utterance.lang = selectedVoice ? selectedVoice.lang : "bs-BA";
        if (selectedVoice) utterance.voice = selectedVoice;
        utterance.pitch = 1;
        utterance.rate = 1;
        utterance.volume = 0.92;

        window.speechSynthesis.cancel();
        if (window.__tuzlaBellBed) window.__tuzlaBellBed.stop();
        window.speechSynthesis.speak(utterance);
        window.__tuzlaBellBed = startNewYearBellBed(utterance);
      });
      buttons.forEach((button) => { button.hidden = compactLayout; });
      front.setAttribute("aria-hidden", "false");
      back.setAttribute("aria-hidden", String(!compactLayout));
      front.inert = false;
      back.inert = !compactLayout;
      front.addEventListener("click", (event) => {
        if (compactLayout || event.target.closest("[data-postcard-flip]")) return;
        buttons[0].click();
      });
      buttons.forEach((button) => {
        button.addEventListener("click", () => {
          if (window.matchMedia("(max-width: 760px)").matches) return;
          const flipped = cardElement.classList.toggle("is-flipped");
          front.setAttribute("aria-hidden", String(flipped));
          back.setAttribute("aria-hidden", String(!flipped));
          front.inert = flipped;
          back.inert = !flipped;
          buttons.forEach((item) => item.setAttribute("aria-pressed", String(flipped)));
          const target = cardElement.querySelector(flipped ? ".tuzla-postcard-flip-back" : ".tuzla-postcard-front [data-postcard-flip]");
          if (target) target.focus({ preventScroll: true });
        });
      });
      const photo = cardElement.querySelector(".tuzla-postcard-photo");
      photo.addEventListener("error", () => {
        photo.classList.add("is-unavailable");
        photo.removeAttribute("src");
        photo.alt = strings.image + ": " + cardElement.dataset.postcardYear;
        photo.parentElement.classList.add("has-photo-fallback");
        const fallback = document.createElement("span");
        fallback.className = "tuzla-postcard-photo-fallback";
        fallback.textContent = strings.image + " · " + cardElement.dataset.postcardYear;
        photo.parentElement.appendChild(fallback);
      }, { once: true });
    });
  };

  render();
  window.addEventListener("race-language-change", render);
  const postcardBreakpoint = window.matchMedia("(max-width: 760px)");
  if (postcardBreakpoint.addEventListener) postcardBreakpoint.addEventListener("change", render);
  else postcardBreakpoint.addListener(render);
})();
