# Prva virtualna novogodišnja trka u Tuzli

Zvanična informativna stranica prvog izdanja virtualne novogodišnje trke u Tuzli (2026/2027).

**Poruka događaja:** Iz Tuzle, pokret za cijeli svijet.

## Osnovne informacije

- **Registracija:** 1. decembar 2026. – 15. januar 2027.
- **Glavni period aktivnosti:** 15. decembar 2026. – 3. januar 2027. za učesnike prijavljene najkasnije 3. januara.
- **Produženi period:** 4–15. januar 2027. za učesnike koji se prijave u tom periodu.
- **Minimalna udaljenost:** 4 km.
- **Kotizacija:** besplatno.
- **Aktivnosti:** trčanje, hodanje, planinarenje, biciklizam, plivanje i druge prihvatljive aktivnosti uz vjerodostojan dokaz udaljenosti.
- **Učešće maloljetnika:** obavezna prethodna saglasnost roditelja ili zakonskog staratelja za sve učesnike mlađe od 18 godina.

Tačni rokovi, pravila, način dokazivanja aktivnosti i informacije o privatnosti objavljeni su na web-stranici.

## Web-stranica

- [Objavljena stranica](https://maidcorbic.github.io/virtualna-novogodisnja-trka/)
- [GitHub repozitorij](https://github.com/MaidCorbic/virtualna-novogodisnja-trka)

## Tehnologije

Stranica je statički web-projekat izrađen pomoću:

- HTML5
- CSS3
- JavaScript (bez frameworka)
- SVG ilustracija i grafičkih elemenata

Podržani jezici su bosanski, engleski i njemački. Dostupni su svijetli i tamni prikaz, responzivna navigacija, uvodni zimski ekran i kontrolisani carousel fotografija.

## Struktura projekta

```text
.
├── assets/
│   ├── diploma.svg
│   ├── favicon.svg
│   ├── logo.svg
│   ├── medalja.svg
│   ├── panonika-winter-illustration.svg
│   └── tuzla-winter.svg
├── index.html
├── style.css
├── script.js
├── i18n.js
└── README.md
```

## Lokalni pregled

1. Preuzmi ili kloniraj repozitorij.
2. Otvori `index.html` u pregledniku ili pokreni lokalni statički server.
3. Izmjene objavi na GitHub Pages kroz granu `main`.

## Važno o prijavama

Prijavni obrazac i obrazac za slanje rezultata nisu dio trenutne statičke verzije stranice. Njihovi linkovi i kontakt podaci trebaju biti dodani i provjereni prije početka prikupljanja ličnih podataka. Politika privatnosti na stranici mora biti dopunjena stvarnim kontaktom organizatora, odabranim servisima i konačnim informacijama o obradi podataka prije otvaranja prijava.

## Organizator

Maid Čorbić · Tuzla, Bosna i Hercegovina


## Javna statistika

Brojači čitaju `stats.json` i prikazuju samo potvrđene prijave i kilometre nakon provjere rezultata. Ažurirati polja `participants`, `kilometres` i `updated` nakon administrativne provjere. Početne vrijednosti su nula; brojke se ne generišu automatski.

## Kontakt-forma

Kontakt-forma koristi FormSubmit AJAX endpoint i šalje poruke na privremenu adresu `detrix233@gmail.com`. Pri prvom slanju FormSubmit može poslati aktivacijsku poruku; forma neće isporučivati poruke dok adresa ne bude potvrđena. FormSubmit je vanjski pružalac usluge i treba ga navesti u konačnoj politici privatnosti.
