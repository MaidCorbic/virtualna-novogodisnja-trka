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

  const coverImage = cover.querySelector("img");
  if (coverImage) {
    coverImage.addEventListener("error", () => {
      if (coverImage.dataset.bookFallbackAttempted === "true") return;
      coverImage.dataset.bookFallbackAttempted = "true";
      coverImage.src = "https://tztz.ba/ba/wp-content/uploads/2018/07/Historija-Tuzle-Foto.jpg";
      coverImage.alt = "Arhivski prikaz starog gradskog jezgra Tuzle";
    });
  }

  const tx = (value) => window.raceTranslate ? window.raceTranslate(value) : value;
  const pageData = [
    {
      eyebrow: "POČETAK PRIČE",
      title: "Ime koje čuva trag",
      paragraphs: [
        "Historija Tuzle ne počinje jednom građevinom, već prirodnim bogatstvom koje je privlačilo ljude: slanom vodom i naslagama kamene soli.",
        "Grad se kroz historiju pojavljivao pod različitim imenima: Castron de Salenes, Salenes, Ad Salinas, Soli, Memlehatejn, Memleha-i Zir i Tuz. Ti nazivi, u jezicima svojih vremena, čuvaju trag veze Tuzle sa solju.",
        "Ime Tuzla vezuje se za tursku riječ tuz — so. Tako je so postala mnogo više od robe: postala je dio imena, privrede i identiteta grada."
      ],
      quote: "Grad je svoje ime ponio iz onoga što je čuvao ispod zemlje.",
      image: "https://untz.ba/wp-content/uploads/2025/04/ALBUM-STARIH-GRADJANA-TUZLE-drustveni-zivot-i-razonoda-gradjana-pocetkom-XX-vijeka_002-nasl-300x240.jpg",
      alt: "Historijska fotografija Sonog trga u Tuzli s početka 20. stoljeća",
      caption: "Soni trg u Tuzli početkom 20. stoljeća",
      photoCredit: "Arhiva Tuzlanskog kantona / Univerzitet u Tuzli",
      photoUrl: "https://untz.ba/en/dariah-tuzla/historical-photographs-of-tuzla/",
      sourceLabel: "Grad Tuzla — Historija Tuzle",
      sourceUrl: "https://grad.tuzla.ba/tuzla/historija-tuzle/"
    },
    {
      eyebrow: "OSMANSKI PERIOD",
      title: "Soni trg i stari bunar",
      paragraphs: [
        "Za vrijeme osmanske uprave proizvodnja soli postala je organizovanija. Na današnjem Sonom trgu 1476. godine iskopan je soni bunar, a Tuzla je naredne godine proglašena carskim hasom.",
        "Na trgu se slana voda iskuhavala u velikim tavama. Prema historijskom prikazu Grada Tuzle, u jednom periodu bilo ih je i do osamdeset.",
        "Oko bunara, posla i trgovine razvijalo se naselje. Soni trg ostao je jedan od najvažnijih simbola veze između Tuzle i soli."
      ],
      fact: { number: "1476", label: "godina modernizacije sonog bunara na današnjem Sonom trgu" },
      image: "https://tuzlalive.ba/wp-content/uploads/2024/04/Fontana-na-sonom-trgu-2.jpg",
      alt: "Fontana u obliku neolitske posude za iskuhavanje soli na Sonom trgu u Tuzli",
      caption: "Fontana na Sonom trgu, obnovljenom 2004. godine",
      photoCredit: "MPt / TuzlaLIVE.ba",
      photoUrl: "https://tuzlalive.ba/radnici-sik-a-uredjuju-fontanu-na-sonom-trgu-foto/",
      sourceLabel: "TuzlaLIVE — Fontana na Sonom trgu",
      sourceUrl: "https://tuzlalive.ba/radnici-sik-a-uredjuju-fontanu-na-sonom-trgu-foto/"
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
      image: "https://untz.ba/wp-content/uploads/2025/04/panorama-sa-juga-nasl-300x195.jpg",
      alt: "Historijska panoramska razglednica Tuzle snimljene s južne strane početkom 20. stoljeća",
      caption: "Panorama Tuzle s juga, početak 20. stoljeća",
      photoCredit: "Arhiv Tuzlanskog kantona / Univerzitet u Tuzli",
      photoUrl: "https://untz.ba/en/dariah-tuzla/historical-photographs-of-tuzla/",
      sourceLabel: "Univerzitet u Tuzli — Historijske fotografije Tuzle",
      sourceUrl: "https://untz.ba/en/dariah-tuzla/historical-photographs-of-tuzla/"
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
      image: "https://tztz.ba/ba/wp-content/uploads/2024/07/naslovna.jpg",
      alt: "Posjetioci se kupaju u slanoj vodi na Panonskim jezerima u Tuzli",
      caption: "Panonska jezera tokom ljetne sezone",
      photoCredit: "Foto: Maggi / Turistička zajednica grada Tuzla",
      photoUrl: "https://tztz.ba/ba/pogledajte-kako-je-na-panonskim-jezerima-u-tuzli/",
      sourceLabel: "Turistička zajednica Tuzle — Panonska jezera",
      sourceUrl: "https://tztz.ba/ba/pogledajte-kako-je-na-panonskim-jezerima-u-tuzli/"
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
      eyebrow: "STARA ČARŠIJA",
      title: "Ulica, pijaca i gradska svakodnevica",
      paragraphs: [
        "Stare razglednice čaršije bilježe prostor u kojem su se ukrštali trgovina, susreti i svakodnevne gradske obaveze.",
        "Univerzitet u Tuzli ovu fotografiju opisuje kao staru tuzlansku čaršiju na mjestu gdje se Turalibegova ulica susreće s Trgom Kapija.",
        "Sačuvani prizor vrijedan je zato što pokazuje grad iz perspektive njegovih stanovnika — kroz ulice kojima se prolazilo, radnje koje su se otvarale i ljude koji su činili čaršiju."
      ],
      image: "https://untz.ba/wp-content/uploads/2025/04/carsija-nasl-300x192.jpg",
      alt: "Historijska razglednica stare čaršije u Tuzli s prolaznicima i gradskim kućama",
      caption: "Stara čaršija na spoju Turalibegove ulice i Trga Kapija",
      photoCredit: "Arhiv Tuzlanskog kantona / Univerzitet u Tuzli",
      photoUrl: "https://untz.ba/en/dariah-tuzla/historical-photographs-of-tuzla/",
      sourceLabel: "Univerzitet u Tuzli — Historijske fotografije Tuzle",
      sourceUrl: "https://untz.ba/en/dariah-tuzla/historical-photographs-of-tuzla/"
    },
    {
      eyebrow: "GRADSKI TRGOVI",
      title: "Apelov trg: pijaca 1901. godine",
      paragraphs: [
        "Jedna razglednica iz 1901. godine prikazuje petkovnu pijacu na Apelovom trgu, prostoru koji danas poznajemo kao Trg slobode.",
        "Na fotografiji se vidi otvoreni trg, gradske fasade i okupljanje ljudi. Takvi prizori podsjećaju da trgovi nisu samo arhitektonske cjeline nego i mjesta razmjene, susreta i javnog života.",
        "Današnji izgled trga znatno je drugačiji, ali njegova uloga gradskog okupljališta ostaje važan dio identiteta Tuzle."
      ],
      image: "https://untz.ba/wp-content/uploads/2025/04/Apelov-plaz-nasl-300x193.jpg",
      alt: "Historijska razglednica petkovne pijace na Apelovom trgu u Tuzli",
      caption: "Petkovna pijaca na Apelovom trgu, 1901. godina",
      photoCredit: "Arhiva Tuzlanskog kantona / Univerzitet u Tuzli",
      photoUrl: "https://untz.ba/en/dariah-tuzla/historical-photographs-of-tuzla/",
      sourceLabel: "Univerzitet u Tuzli — Historijske fotografije Tuzle",
      sourceUrl: "https://untz.ba/en/dariah-tuzla/historical-photographs-of-tuzla/"
    },
    {
      eyebrow: "ULICE I ARHITEKTURA",
      title: "Binertova ulica, današnja Turalibegova",
      paragraphs: [
        "Na razglednici iz ranog 20. stoljeća prikazana je Binertova ulica, današnja Turalibegova ulica. Univerzitet u Tuzli bilježi oba naziva uz historijsku fotografiju.",
        "Nizovi kuća, spratne fasade i nizovi izloga pokazuju kako je izgledala jedna od gradskih ulica u periodu kada se Tuzla ubrzano mijenjala.",
        "Promjene naziva i izgleda ulica dio su gradske historije: u njima se mogu pratiti različite uprave, stilovi gradnje i način na koji se javni prostor prilagođavao novom vremenu."
      ],
      image: "https://untz.ba/wp-content/uploads/2025/04/binartova-ulica_32767511491_o-nasl-300x193.jpg",
      alt: "Sepija razglednica Binertove ulice, danas Turalibegove ulice, u Tuzli",
      caption: "Binertova ulica, danas Turalibegova, početkom 20. stoljeća",
      photoCredit: "FuturistBiH / Univerzitet u Tuzli",
      photoUrl: "https://untz.ba/en/dariah-tuzla/historical-photographs-of-tuzla/",
      sourceLabel: "Univerzitet u Tuzli — Historijske fotografije Tuzle",
      sourceUrl: "https://untz.ba/en/dariah-tuzla/historical-photographs-of-tuzla/"
    },
    {
      eyebrow: "DOLAZAK U GRAD",
      title: "Željeznička stanica: prvi pogled na Tuzlu",
      paragraphs: [
        "Razglednica željezničke stanice čuva jedan od prizora kroz koje su putnici upoznavali Tuzlu početkom 20. stoljeća.",
        "Univerzitet u Tuzli navodi da su upravo na ovu stanicu vozom dolazile i prve žene liječnice koje su u gradu započinjale svoj profesionalni i društveni život.",
        "Stanica je zato više od saobraćajne građevine na staroj fotografiji: ona je podsjetnik na putovanja, dolaske i veze Tuzle s drugim sredinama."
      ],
      image: "https://untz.ba/wp-content/uploads/2025/04/zeljeznicka-stanica-nasl-300x196.jpg",
      alt: "Historijska razglednica željezničke stanice u Tuzli s početka 20. stoljeća",
      caption: "Tuzlanska željeznička stanica na historijskoj razglednici",
      photoCredit: "Arhiv Tuzlanskog kantona / Univerzitet u Tuzli",
      photoUrl: "https://untz.ba/en/dariah-tuzla/historical-photographs-of-tuzla/",
      sourceLabel: "Univerzitet u Tuzli — Historijske fotografije Tuzle",
      sourceUrl: "https://untz.ba/en/dariah-tuzla/historical-photographs-of-tuzla/"
    },
    {
      eyebrow: "TUZLA DANAS",
      title: "Trg slobode: otvoreni salon grada",
      paragraphs: [
        "Trg slobode je najveći gradski trg u Bosni i Hercegovini. Njegov današnji izgled povezuje prostranu pješačku površinu, fontanu i obnovljenu baroknu zgradu.",
        "Turistička zajednica Tuzle navodi da je barokna građevina vjerna replika objekta podignutog 1900. godine, dok fontanu krase ornamenti inspirisani srednjovjekovnim stećcima.",
        "Trg je uređen za susrete i različite manifestacije. Danju je gradska pozornica, a uvečer se njegov prostor preobražava svjetlom fontane i okolnih ulica."
      ],
      image: "https://tztz.ba/ba/wp-content/uploads/2018/07/trg-slobode.jpg",
      alt: "Fontana na Trgu slobode u Tuzli osvijetljena u večernjim satima",
      caption: "Večernji prizor fontane na Trgu slobode",
      photoCredit: "Turistička zajednica grada Tuzla",
      photoUrl: "https://tztz.ba/ba/ljeto-u-tuzli-lokacije-koje-svaki-turista-treba-posjetiti/",
      sourceLabel: "Turistička zajednica Tuzle — Trg slobode",
      sourceUrl: "https://tztz.ba/ba/ljeto-u-tuzli-lokacije-koje-svaki-turista-treba-posjetiti/"
    },
    {
      eyebrow: "ZELENO LICE GRADA",
      title: "Slana Banja: park, sjećanje i predah",
      paragraphs: [
        "Slana Banja je jedno od prepoznatljivih zelenih područja Tuzle. Parkovske staze, drveće i vidikovci pružaju mirniji ritam nedaleko od gradskog središta.",
        "Prema Turističkoj zajednici grada Tuzle, memorijalni kompleks obuhvata više spomen-obilježja, aleju dugu oko 250 metara i niz staza koje vode kroz prostor sjećanja.",
        "U blizini se nastavlja šetnja prema Centralnom gradskom parku i spomeniku Tvrtku I Kotromaniću. Ovaj dio grada povezuje odmor u prirodi s pažljivim odnosom prema historiji."
      ],
      image: "https://tztz.ba/ba/wp-content/uploads/2018/07/suncano-proljece-vremenska-prognoza-tuzla-slana-banja.jpg",
      alt: "Zelena šetnica kroz park Slana Banja u Tuzli obasjana proljetnim suncem",
      caption: "Šetnica i zelenilo kompleksa Slana Banja",
      photoCredit: "Turistička zajednica grada Tuzla",
      photoUrl: "https://tztz.ba/ba/ljeto-u-tuzli-lokacije-koje-svaki-turista-treba-posjetiti/",
      sourceLabel: "Turistička zajednica Tuzle — Slana Banja i Gradski park",
      sourceUrl: "https://tztz.ba/ba/ljeto-u-tuzli-lokacije-koje-svaki-turista-treba-posjetiti/"
    },
    {
      eyebrow: "KRAJ LISTANJA · POČETAK ISTRAŽIVANJA",
      title: "Nastavi upoznavati Tuzlu",
      paragraphs: [
        "Ova mala digitalna knjiga uvod je u mnogo širu priču. Svaki trg, ulica, zgrada i porodično sjećanje može otvoriti novo poglavlje.",
        "Posjeti Muzej soli, prošetaj starim gradskim jezgrom, zastani na Sonom trgu i upoznaj kulturne ustanove koje čuvaju umjetnost i dokumente ovog kraja.",
        "Historija grada najljepše se čuva kada je istražujemo pažljivo, dijelimo provjerene priče i poštujemo ljude koji su je živjeli."
      ],
      image: "https://untz.ba/wp-content/uploads/2025/04/Bosna-Bosnia-Tuzla-Postcard-Ansichtskarte-Razglednica-nasl-1-300x200.jpg",
      alt: "Historijska razglednica Grand Hotela i ulice u Tuzli s početka 20. stoljeća",
      caption: "Grand Hotel na historijskoj razglednici Tuzle",
      photoCredit: "Arhiv Tuzlanskog kantona / Univerzitet u Tuzli",
      photoUrl: "https://untz.ba/en/dariah-tuzla/historical-photographs-of-tuzla/",
      sourceLabel: "Univerzitet u Tuzli — Historijske fotografije Tuzle",
      sourceUrl: "https://untz.ba/en/dariah-tuzla/historical-photographs-of-tuzla/"
    }
  ];

  const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);

  const pageMarkup = (item, pageIndex) => {
    const paragraphs = item.paragraphs.map((paragraph) => "<p>" + escapeHtml(tx(paragraph)) + "</p>").join("");
    const quote = item.quote ? '<p class="history-book-quote">“' + escapeHtml(tx(item.quote)) + "”</p>" : "";
    const fact = item.fact ? '<div class="history-book-fact"><strong>' + escapeHtml(tx(item.fact.number)) + '</strong><span>' + escapeHtml(tx(item.fact.label)) + "</span></div>" : "";
    const image = item.image
      ? '<figure class="tuzla-history-page-photo"><img class="' + (item.photoFit === "contain" ? "history-book-photo-contain" : "") + '" src="' + escapeHtml(item.image) + '" alt="' + escapeHtml(tx(item.alt)) + '" loading="lazy" decoding="async" referrerpolicy="no-referrer"><figcaption><span>' + escapeHtml(tx(item.caption)) + '</span><a href="' + escapeHtml(item.photoUrl) + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(tx("Izvor fotografije")) + ": " + escapeHtml(tx(item.photoCredit)) + "</a></figcaption></figure>"
      : "";
    const source = item.sourceUrl
      ? '<p class="tuzla-history-page-source">' + escapeHtml(tx("Izvor teksta")) + ': <a href="' + escapeHtml(item.sourceUrl) + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(tx(item.sourceLabel)) + "</a></p>"
      : "";
    return '<div class="tuzla-history-page-content"><div class="tuzla-history-page-number"><span>' + escapeHtml(tx(item.eyebrow)) + '</span></div><h3>' + escapeHtml(tx(item.title)) + '</h3>' + paragraphs + quote + fact + image + source + '<span class="tuzla-history-page-folio" aria-label="' + escapeHtml(tx("Stranica")) + ' ' + String(pageIndex + 1) + ' ' + escapeHtml(tx("od")) + ' ' + String(pageData.length) + '">' + String(pageIndex + 1).padStart(2, "0") + ' / ' + String(pageData.length).padStart(2, "0") + '</span></div>';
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
      noiseBurst(ctx, now, .25, .075, 700, 5200);
      noiseBurst(ctx, now + .075, .19, .035, 1100, 6800);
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

    const fallbackImage = "https://tztz.ba/ba/wp-content/uploads/2018/07/Historija-Tuzle-Foto.jpg";
    pages.querySelectorAll(".tuzla-history-page-photo img").forEach((img) => {
      if (img.dataset.bookFallbackBound === "true") return;
      img.dataset.bookFallbackBound = "true";
      img.addEventListener("error", () => {
        if (img.dataset.bookFallbackAttempted !== "true") {
          img.dataset.bookFallbackAttempted = "true";
          img.src = fallbackImage;
          img.alt = tx("Arhivski prikaz starog gradskog jezgra Tuzle");
          const figure = img.closest("figure");
          const caption = figure?.querySelector("figcaption span");
          const sourceLink = figure?.querySelector("figcaption a");
          if (caption) caption.textContent = tx("Arhivski prikaz starog gradskog jezgra Tuzle");
          if (sourceLink) {
            sourceLink.href = "https://tztz.ba/ba/historija-tuzle/";
            sourceLink.textContent = tx("Izvor fotografije") + ": " + tx("Turistička zajednica grada Tuzla");
          }
        } else {
          const fallback = document.createElement("div");
          fallback.className = "history-book-photo-fallback";
          fallback.setAttribute("role", "img");
          fallback.setAttribute("aria-label", tx("Arhivski prikaz starog gradskog jezgra Tuzle"));
          fallback.textContent = tx("Arhivska fotografija Tuzle nije dostupna u ovom trenutku.");
          img.replaceWith(fallback);
        }
      });
    });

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

    const mobile = isMobile();
    const increment = mobile ? 1 : 2;
    const nextIndex = direction === "next" ? currentPage + increment : currentPage - increment;
    if (nextIndex < 0 || nextIndex >= pageData.length) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isForward = direction === "next";
    const frontMarkup = mobile
      ? rightPage.innerHTML
      : isForward ? rightPage.innerHTML : leftPage.innerHTML;
    const reverseIndex = mobile
      ? nextIndex
      : isForward ? nextIndex : nextIndex + 1;

    if (!frontMarkup || reverseIndex < 0 || reverseIndex >= pageData.length) return;

    const frontSide = mobile
      ? "tuzla-history-book-page-right"
      : isForward ? "tuzla-history-book-page-right" : "tuzla-history-book-page-left";
    const reverseSide = mobile
      ? "tuzla-history-book-page-right"
      : isForward ? "tuzla-history-book-page-left" : "tuzla-history-book-page-right";

    const leaf = document.createElement("div");
    leaf.className = [
      "tuzla-book-turn-leaf",
      isForward ? "is-forward" : "is-backward",
      mobile ? "is-mobile" : "is-spread"
    ].join(" ");

    const makeFace = (markup, side, face) => (
      '<div class="tuzla-book-turn-face is-' + face + '">' +
        '<article class="tuzla-history-book-page ' + side + '">' + markup + "</article>" +
      "</div>"
    );

    leaf.innerHTML =
      makeFace(frontMarkup, frontSide, "front") +
      makeFace(pageMarkup(pageData[reverseIndex], reverseIndex), reverseSide, "back");

    isTurning = true;
    pages.classList.add("is-page-turning");
    pages.appendChild(leaf);

    // Render the next spread underneath the turning leaf. The reverse of
    // the current sheet becomes visible as the leaf travels across the spine.
    currentPage = nextIndex;
    render();
    paperSound("turn");

    let finished = false;
    let fallbackTimer = null;
    const finishTurn = () => {
      if (finished) return;
      finished = true;
      if (fallbackTimer !== null) window.clearTimeout(fallbackTimer);
      leaf.remove();
      pages.classList.remove("is-page-turning");
      isTurning = false;
    };

    leaf.addEventListener("animationend", finishTurn, { once: true });
    fallbackTimer = window.setTimeout(finishTurn, reducedMotion ? 90 : 860);

    if (reducedMotion) {
      leaf.classList.add("is-motion-reduced");
    } else {
      // Force style calculation so the initial sheet state is painted before
      // the animation class is applied.
      void leaf.offsetWidth;
      leaf.classList.add("is-animating");
    }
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