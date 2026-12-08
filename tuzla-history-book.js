(() => {
  "use strict";

  const section = document.querySelector("#tuzla-history-book");
  if (!section) return;

  const cover = section.querySelector("#tuzla-history-book-cover");
  const coverButton = section.querySelector("#tuzla-history-book-open");
  const book = section.querySelector("#tuzla-history-book-opened");
  const pages = section.querySelector("#tuzla-history-book-pages");
  const leftPage = section.querySelector("#tuzla-history-book-left");
  const rightPage = section.querySelector("#tuzla-history-book-right");
  const previousButton = section.querySelector("#tuzla-history-book-previous");
  const nextButton = section.querySelector("#tuzla-history-book-next");
  const closeButton = section.querySelector("#tuzla-history-book-close");
  const soundButton = section.querySelector("#tuzla-history-book-sound");
  const pageIndicator = section.querySelector("#tuzla-history-book-page-indicator");
  const swipeHint = section.querySelector("#tuzla-history-book-swipe-hint");

  if (![cover, coverButton, book, pages, leftPage, rightPage, previousButton, nextButton, closeButton, soundButton, pageIndicator, swipeHint].every(Boolean)) return;

  const tx = (value) => window.raceTranslate ? window.raceTranslate(value) : value;
  const pageData = [
    {
      eyebrow: "POČETAK PRIČE",
      title: "Ime koje čuva trag",
      paragraphs: [
        "Historija Tuzle ne počinje jednom građevinom, već prirodnim bogatstvom koje je privlačilo ljude: slanom vodom i naslagama kamene soli.",
        "U djelu De administrando imperio, nastalom u 10. stoljeću, spominje se naselje Salines. Univerzitetska monografija Tuzle taj zapis navodi kao jedan od najranijih pisanih tragova o ovom prostoru.",
        "Ime Tuzla vezuje se za tursku riječ tuz — so. Tako je so postala mnogo više od robe: postala je dio imena, privrede i identiteta grada."
      ],
      quote: "Grad je svoje ime ponio iz onoga što je čuvao ispod zemlje.",
      image: "https://untz.ba/wp-content/uploads/2025/04/ALBUM-STARIH-GRADJANA-TUZLE-drustveni-zivot-i-razonoda-gradjana-pocetkom-XX-vijeka_002-nasl.jpg",
      alt: "Historijska fotografija Sonog trga u Tuzli s početka 20. stoljeća",
      caption: "Soni trg u Tuzli početkom 20. stoljeća",
      photoCredit: "Arhiva Tuzlanskog kantona / Univerzitet u Tuzli",
      photoUrl: "https://untz.ba/en/dariah-tuzla/historical-photographs-of-tuzla/",
      sourceLabel: "Univerzitet u Tuzli — monografija",
      sourceUrl: "https://untz.ba/wp-content/uploads/2021/02/Monografija_Univerziteta_u_Tuzli_eng.pdf#page=19"
    },
    {
      eyebrow: "OSMANSKI PERIOD",
      title: "Soni trg i stari bunar",
      paragraphs: [
        "Za vrijeme osmanske uprave proizvodnja soli postala je organizovanija. Bunar na današnjem Sonom trgu modernizovan je 1476. godine, a Tuzla je naredne godine proglašena carskim hasom.",
        "Na trgu se slana voda iskuhavala u velikim tavama. Prema historijskom prikazu Grada Tuzle, u jednom periodu bilo ih je i do osamdeset.",
        "Oko bunara, posla i trgovine razvijalo se naselje. Soni trg ostao je jedan od najvažnijih simbola veze između Tuzle i soli."
      ],
      fact: { number: "1476", label: "godina modernizacije sonog bunara na današnjem Sonom trgu" },
      image: "https://tztz.ba/ba/wp-content/uploads/2018/07/Historija-Tuzle-Foto.jpg",
      alt: "Kolaž historijskih razglednica i pogleda na Tuzlu",
      caption: "Arhivski prikazi starog gradskog jezgra",
      photoCredit: "Turistička zajednica grada Tuzla",
      photoUrl: "https://tztz.ba/ba/historija-tuzle/",
      sourceLabel: "Grad Tuzla — Grad na zrnu soli",
      sourceUrl: "https://grad.tuzla.ba/tuzla/grad-na-zrnu-soli/"
    },
    {
      eyebrow: "INDUSTRIJSKO NASLIJEĐE",
      title: "Kada je so ušla u fabrike",
      paragraphs: [
        "U 19. stoljeću proizvodnja soli počela se mijenjati. Godine 1885. u Simin Hanu pokrenuta je industrijska proizvodnja, što je otvorilo novo poglavlje privredne historije Tuzle.",
        "So je povezala rudarsko znanje, tehnologiju, radnike i željezničke pravce. Fabrike i postrojenja postala su prepoznatljiv dio gradskog i prigradskog pejzaža.",
        "Stara solana Kreka danas čuva dio tog industrijskog naslijeđa kroz muzejski prostor i priču o radu koji je oblikovao grad."
      ],
      fact: { number: "1885", label: "početak industrijske proizvodnje soli u Tuzli" },
      image: "https://cdn.radiosrebrenik.ba/Foto_1.jpg",
      alt: "Crno-bijela historijska fotografija solane u Kreki s kraja 19. stoljeća",
      caption: "Solana u Kreki krajem 19. stoljeća",
      photoCredit: "Radio Srebrenik",
      photoUrl: "https://www.radiosrebrenik.ba/nacionalni-spomenici-tuzlanskog-kantona-1/",
      sourceLabel: "Rudnik soli Tuzla — historijat",
      sourceUrl: "https://rudniksoli.ba/historijat"
    },
    {
      eyebrow: "MUZEJ SOLI",
      title: "Predmeti koji pričaju",
      paragraphs: [
        "Muzej soli čuva alate, dokumente i predmete koji pokazuju kako se slana voda pretvarala u so kroz različita razdoblja.",
        "Postavka povezuje dugu tradiciju proizvodnje — od tragova neolitskog naselja i posuda za iskuhavanje, do industrijskih uređaja i fotografija radničkog života.",
        "Muzejski predmeti podsjećaju da historija nije samo niz datuma. Ona živi i u rukama ljudi koji su radili, učili i prenosili zanat."
      ],
      image: "https://visitbih.ba/wp-content/uploads/2018/10/Muzej-3.jpg",
      alt: "Historijski uređaj za proizvodnju soli izložen u Muzeju soli",
      caption: "Historijski uređaj iz muzejske zbirke",
      photoCredit: "Visit B&H",
      photoUrl: "https://visitbih.ba/en/salt-museum-in-tuzla-from-the-neolithic-to-the-present-day/",
      sourceLabel: "Turistička zajednica Tuzle — Muzej soli",
      sourceUrl: "https://tztz.ba/en/salt-museum/"
    },
    {
      eyebrow: "KULTURNO NASLIJEĐE",
      title: "Grad više vjera i slojeva",
      paragraphs: [
        "Tuzlanski identitet oblikovali su susreti različitih zajednica, običaja i graditeljskih tradicija. U starom gradskom tkivu nalaze se džamije, crkve, groblja, javne zgrade i tragovi industrijskog razvoja.",
        "Poljska, odnosno Turalibegova džamija, sa grobljem i turbetom, uvrštena je među nacionalne spomenike Bosne i Hercegovine.",
        "Takva mjesta nisu samo arhitektura. Ona svjedoče o ljudima, komšilucima i svakodnevnom životu koji su se kroz stoljeća slagali u jedan grad."
      ],
      image: "https://lll.ba/wp-content/uploads/2024/08/Turalibeg-Polish-Mosque-Turalibegova-Poljska-dzamija-Tuzla-Bosnia-Herzegovina-lll.ba-%40iskustvobosne.ba-2.jpg",
      alt: "Turalibegova Poljska džamija u Tuzli u večernjem svjetlu",
      caption: "Turalibegova (Poljska) džamija",
      photoCredit: "Discover Bosnia & Herzegovina",
      photoUrl: "https://lll.ba/turalibeg-polish-mosque-turalibegova-poljska-dzamija-tuzla/",
      sourceLabel: "Turistička zajednica Tuzle — spomenici",
      sourceUrl: "https://tztz.ba/ba/spomenici-i-znamenitosti/"
    },
    {
      eyebrow: "GRAD KOJI SE MIJENJAO",
      title: "So, tlo i cijena razvoja",
      paragraphs: [
        "Ispod Tuzle nalaze se naslage kamene soli. Njihova eksploatacija donijela je radna mjesta i industrijski razvoj, ali je nekontrolisano izluživanje slanice izazvalo i slijeganje tla.",
        "Tokom 20. stoljeća promjene tla postale su ozbiljan urbanistički izazov. Sedamdesetih godina slijeganje je bilo posebno izraženo, a grad je izgubio brojne stambene, privredne i kulturne objekte.",
        "Ova složena priča podsjeća da prirodni resurs može biti i blagoslov i odgovornost: razvoj mora čuvati prostor u kojem ljudi žive."
      ],
      image: "https://tztz.ba/ba/wp-content/uploads/2018/07/Historija-Tuzle-Foto.jpg",
      alt: "Arhivski kolaž starih urbanih pejzaža Tuzle",
      caption: "Arhivski pogledi na grad koji se mijenjao",
      photoCredit: "Turistička zajednica grada Tuzla",
      photoUrl: "https://tztz.ba/ba/historija-tuzle/",
      sourceLabel: "Turistička zajednica Tuzle — Historija Tuzle",
      sourceUrl: "https://tztz.ba/ba/historija-tuzle/"
    },
    {
      eyebrow: "NOVA PRIČA SOLI",
      title: "Panonika: naslijeđe koje je postalo susret",
      paragraphs: [
        "Dio prostora koji je dugo nosio posljedice slijeganja tla dobio je novu namjenu. Prvo Panonsko jezero otvoreno je 18. jula 2003. godine.",
        "Kompleks je postepeno rastao, a slana voda, plaže, Slani slapovi, arheološki park i geološka postavka povezali su odmor s pričom o prirodi i prošlosti.",
        "Panonika je primjer kako grad može pronaći novo značenje u resursu koji ga je istovremeno oblikovao i stavio pred teške izazove."
      ],
      fact: { number: "2003", label: "otvoreno prvo Panonsko slano jezero" },
      image: "https://media.brate.com/images/europa/bosnia-i-hercegowina/tuzla/tuzla-2.jpeg",
      alt: "Panonska slana jezera u Tuzli, snimljena iz zraka",
      caption: "Panonska jezera — savremeni simbol Tuzle",
      photoCredit: "Brate",
      photoUrl: "https://brate.com/europe/bosnia-and-herzegovina/tuzla/",
      sourceLabel: "Grad Tuzla — Panonska jezera",
      sourceUrl: "https://grad.tuzla.ba/turizam/panonska-jezera/"
    },
    {
      eyebrow: "KULTURA SJEĆANJA",
      title: "Kapija — mjesto poštovanja",
      paragraphs: [
        "Tuzlanska Kapija je mjesto okupljanja koje je 25. maja 1995. godine postalo mjesto jednog od najtežih zločina nad civilima tokom rata u Bosni i Hercegovini.",
        "Danas memorijalno obilježje i Memorijalni centar čuvaju imena, dokumente i lične priče. Sjećanje na stradale dio je savremene historije grada i obaveza prema budućim generacijama.",
        "O ovom poglavlju govori se dostojanstveno: kroz činjenice, poštovanje prema žrtvama i čuvanje kulture mira."
      ],
      image: "https://upload.wikimedia.org/wikipedia/commons/0/05/Kapija_2018.jpg",
      alt: "Memorijal Kapija u Tuzli, fotografija iz 2018. godine",
      caption: "Kapija (Gate) u Tuzli — memorijalno obilježje",
      photoCredit: "KalyEV / Wikimedia Commons · CC BY-SA 4.0",
      photoUrl: "https://commons.wikimedia.org/wiki/File:Kapija_2018.jpg",
      photoFit: "contain",
      sourceLabel: "Memorijalni centar Kapija",
      sourceUrl: "https://memorijalnicentarkapija.ba/25-maj-1995/"
    },
    {
      eyebrow: "TUZLA DANAS",
      title: "Grad koji čuva i stvara",
      paragraphs: [
        "Današnja Tuzla nosi mnogo slojeva: industrijsko naslijeđe, kulturne ustanove, parkove, trgove, sportski život i Panonska jezera u samom centru grada.",
        "Njena priča ne staje u jednu razglednicu. Ona se nastavlja u ljudima, školama, umjetnosti, muzici, radu i susretima na ulicama.",
        "Kada upoznamo prošlost, bolje razumijemo zbog čega je Tuzla grad na zrnu soli — i zašto je njena priča vrijedna čuvanja."
      ],
      quote: "Tuzla se mijenja, ali pamti šta je izgradilo.",
      image: "https://drivemagazine.sk/site/assets/files/221375/tuzla.jpg",
      alt: "Zračni pogled na Panonska jezera i gradsko jezgro Tuzle",
      caption: "Panonika i gradsko jezgro iz zraka",
      photoCredit: "Drive Magazine",
      photoUrl: "https://drivemagazine.sk/check-in/wizz-air-bratislava-co-vidiet-tuzla-kisinov-ohrid-pristina/",
      sourceLabel: "Turistička zajednica grada Tuzla — historija i znamenitosti",
      sourceUrl: "https://tztz.ba/ba/historija-tuzle/"
    },
    {
      eyebrow: "KRAJ LISTANJA · POČETAK ISTRAŽIVANJA",
      title: "Nastavi upoznavati Tuzlu",
      paragraphs: [
        "Ova mala digitalna knjiga uvod je u mnogo širu priču. Svaki trg, ulica, zgrada i porodično sjećanje može otvoriti novo poglavlje.",
        "Posjeti Muzej soli, prošetaj starim gradskim jezgrom, zastani na Sonom trgu i upoznaj kulturne ustanove koje čuvaju umjetnost i dokumente ovog kraja.",
        "Historija grada najljepše se čuva kada je istražujemo pažljivo, dijelimo provjerene priče i poštujemo ljude koji su je živjeli."
      ],
      image: "https://tztz.ba/ba/wp-content/uploads/2018/07/Historija-Tuzle-Foto.jpg",
      alt: "Stare razglednice koje prikazuju historijske dijelove Tuzle",
      caption: "Razglednice kao mali prozori u prošlost",
      photoCredit: "Turistička zajednica grada Tuzla",
      photoUrl: "https://tztz.ba/ba/historija-tuzle/",
      sourceLabel: "Izvori: Grad Tuzla · Turistička zajednica Tuzle · Rudnik soli · Univerzitet u Tuzli",
      sourceUrl: "https://grad.tuzla.ba/tuzla/grad-na-zrnu-soli/"
    }
  ];

  const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);

  const pageMarkup = (item, pageIndex) => {
    const pageLabel = String(pageIndex + 1).padStart(2, "0") + " / " + String(pageData.length).padStart(2, "0");
    const paragraphs = item.paragraphs.map((paragraph) => "<p>" + escapeHtml(tx(paragraph)) + "</p>").join("");
    const quote = item.quote ? '<p class="history-book-quote">“' + escapeHtml(tx(item.quote)) + "”</p>" : "";
    const fact = item.fact ? '<div class="history-book-fact"><strong>' + escapeHtml(tx(item.fact.number)) + '</strong><span>' + escapeHtml(tx(item.fact.label)) + "</span></div>" : "";
    const image = item.image
      ? '<figure class="tuzla-history-page-photo"><img class="' + (item.photoFit === "contain" ? "history-book-photo-contain" : "") + '" src="' + escapeHtml(item.image) + '" alt="' + escapeHtml(tx(item.alt)) + '" loading="lazy" decoding="async" referrerpolicy="no-referrer"><figcaption><span>' + escapeHtml(tx(item.caption)) + '</span><a href="' + escapeHtml(item.photoUrl) + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(tx("Izvor fotografije")) + ": " + escapeHtml(tx(item.photoCredit)) + "</a></figcaption></figure>"
      : "";
    const source = item.sourceUrl
      ? '<p class="tuzla-history-page-source">' + escapeHtml(tx("Izvor teksta")) + ': <a href="' + escapeHtml(item.sourceUrl) + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(tx(item.sourceLabel)) + "</a></p>"
      : "";
    return '<div class="tuzla-history-page-content"><div class="tuzla-history-page-number"><span>' + escapeHtml(tx(item.eyebrow)) + '</span><span>' + pageLabel + "</span></div><h3>" + escapeHtml(tx(item.title)) + "</h3>" + paragraphs + quote + fact + image + source + "</div>";
  };

  const isMobile = () => window.matchMedia("(max-width: 760px)").matches;
  let currentPage = 0;
  let isOpen = false;
  let isTurning = false;
  let soundEnabled = true;
  let audioContext = null;
  let swipeStart = null;

  const getAudioContext = () => {
    if (!soundEnabled) return null;
    if (audioContext) return audioContext;
    const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextCtor) return null;
    try {
      audioContext = new AudioContextCtor();
      return audioContext;
    } catch {
      return null;
    }
  };

  const noiseBurst = (ctx, startTime, duration, volume, highpass, lowpass) => {
    const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const high = ctx.createBiquadFilter();
    high.type = "highpass";
    high.frequency.value = highpass;
    const low = ctx.createBiquadFilter();
    low.type = "lowpass";
    low.frequency.value = lowpass;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), startTime + Math.min(.035, duration * .2));
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    source.connect(high);
    high.connect(low);
    low.connect(gain);
    gain.connect(ctx.destination);
    source.start(startTime);
    source.stop(startTime + duration + .02);
  };

  const paperSound = (kind = "turn") => {
    if (!soundEnabled) return;
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    const now = ctx.currentTime;
    if (kind === "close") {
      noiseBurst(ctx, now, .42, .16, 100, 1250);
      noiseBurst(ctx, now + .045, .31, .09, 550, 4200);
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(108, now);
      oscillator.frequency.exponentialRampToValueAtTime(52, now + .19);
      gain.gain.setValueAtTime(.0001, now);
      gain.gain.exponentialRampToValueAtTime(.1, now + .012);
      gain.gain.exponentialRampToValueAtTime(.0001, now + .22);
      oscillator.connect(gain);
      gain.connect(ctx.destination);
      oscillator.start(now);
      oscillator.stop(now + .24);
    } else {
      noiseBurst(ctx, now, .25, .105, 700, 5200);
      noiseBurst(ctx, now + .075, .19, .055, 1100, 6800);
    }
  };

  const render = () => {
    const mobile = isMobile();
    const leftIndex = mobile ? -1 : currentPage;
    const rightIndex = mobile ? currentPage : currentPage + 1;

    leftPage.innerHTML = leftIndex >= 0 && leftIndex < pageData.length ? pageMarkup(pageData[leftIndex], leftIndex) : "";
    rightPage.innerHTML = rightIndex >= 0 && rightIndex < pageData.length ? pageMarkup(pageData[rightIndex], rightIndex) : "";

    leftPage.hidden = mobile || leftIndex < 0 || leftIndex >= pageData.length;
    rightPage.hidden = rightIndex < 0 || rightIndex >= pageData.length;
    pages.classList.toggle("is-single-page", mobile);

    const lastVisible = Math.min(pageData.length, currentPage + (mobile ? 1 : 2));
    pageIndicator.textContent = mobile
      ? tx("Stranica") + " " + (currentPage + 1) + " " + tx("od") + " " + pageData.length
      : tx("Stranice") + " " + (currentPage + 1) + "–" + lastVisible + " " + tx("od") + " " + pageData.length;

    previousButton.disabled = currentPage === 0;
    nextButton.disabled = currentPage >= pageData.length - (mobile ? 1 : 2);
    previousButton.textContent = "← " + tx("Prethodna");
    nextButton.textContent = tx("Sljedeća") + " →";
    closeButton.textContent = tx("Zatvori knjigu");
    soundButton.textContent = soundEnabled ? tx("Zvuk uključen") : tx("Zvuk isključen");
    soundButton.setAttribute("aria-pressed", String(soundEnabled));
    soundButton.classList.toggle("is-sound-on", soundEnabled);
    soundButton.setAttribute("aria-label", soundEnabled ? tx("Isključi zvuk listanja") : tx("Uključi zvuk listanja"));
    previousButton.setAttribute("aria-label", tx("Prethodna stranica"));
    nextButton.setAttribute("aria-label", tx("Sljedeća stranica"));
    closeButton.setAttribute("aria-label", tx("Zatvori knjigu"));
    swipeHint.textContent = mobile
      ? tx("Prevuci prstom ulijevo ili udesno za listanje stranica.")
      : tx("Koristi strelice ili dugmad ispod knjige za listanje.");
  };

  const openBook = () => {
    if (isOpen) return;
    isOpen = true;
    currentPage = 0;
    paperSound("turn");
    cover.classList.add("is-opening");
    coverButton.setAttribute("aria-expanded", "true");
    window.setTimeout(() => {
      cover.hidden = true;
      cover.classList.remove("is-opening");
      book.hidden = false;
      render();
      pages.focus({ preventScroll: true });
    }, window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 330);
  };

  const closeBook = () => {
    if (!isOpen) return;
    paperSound("close");
    isOpen = false;
    book.hidden = true;
    cover.hidden = false;
    coverButton.setAttribute("aria-expanded", "false");
    coverButton.focus({ preventScroll: true });
  };

  const turnPage = (direction) => {
    if (!isOpen || isTurning) return;
    const increment = isMobile() ? 1 : 2;
    const nextIndex = direction === "next" ? currentPage + increment : currentPage - increment;
    if (nextIndex < 0 || nextIndex >= pageData.length) return;

    isTurning = true;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    pages.classList.remove("is-turning-next", "is-turning-prev");
    void pages.offsetWidth;
    pages.classList.add(direction === "next" ? "is-turning-next" : "is-turning-prev");
    paperSound("turn");

    window.setTimeout(() => {
      currentPage = nextIndex;
      render();
      pages.classList.remove("is-turning-next", "is-turning-prev");
      isTurning = false;
    }, reducedMotion ? 0 : 570);
  };

  coverButton.addEventListener("click", openBook);
  previousButton.addEventListener("click", () => turnPage("prev"));
  nextButton.addEventListener("click", () => turnPage("next"));
  closeButton.addEventListener("click", closeBook);
  soundButton.addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    if (soundEnabled) paperSound("turn");
    render();
  });

  pages.addEventListener("keydown", (event) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      turnPage("next");
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      turnPage("prev");
    } else if (event.key === "Escape") {
      event.preventDefault();
      closeBook();
    }
  });

  pages.addEventListener("touchstart", (event) => {
    if (!isOpen || !event.changedTouches.length) return;
    const touch = event.changedTouches[0];
    swipeStart = { x: touch.clientX, y: touch.clientY };
  }, { passive: true });

  pages.addEventListener("touchend", (event) => {
    if (!swipeStart || !event.changedTouches.length) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - swipeStart.x;
    const dy = touch.clientY - swipeStart.y;
    swipeStart = null;
    if (Math.abs(dx) < 42 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
    turnPage(dx < 0 ? "next" : "prev");
  }, { passive: true });

  let resizeTimer = null;
  window.addEventListener("resize", () => {
    if (!isOpen) return;
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      const step = isMobile() ? 1 : 2;
      currentPage = Math.min(currentPage, pageData.length - step);
      if (currentPage < 0) currentPage = 0;
      currentPage -= currentPage % step;
      render();
    }, 100);
  }, { passive: true });

  window.addEventListener("race-language-change", () => {
    if (isOpen) render();
    coverButton.innerHTML = escapeHtml(tx("Otvori knjigu")) + ' <span aria-hidden="true">↗</span>';
  });

  render();
})();