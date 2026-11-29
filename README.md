# Prva virtualna novogodišnja trka u Tuzli

Zvanična informativna stranica prvog izdanja virtualne novogodišnje trke u Tuzli (2026/2027).

**Poruka događaja:** Iz Tuzle, pokret za cijeli svijet.

## Osnovne informacije

- **Registracija:** 1. decembar 2026. – 15. januar 2027.
- **Glavni period aktivnosti:** 15. decembar 2026. – 3. januar 2027. za učesnike prijavljene najkasnije 3. januara.
- **Produženi period:** 4–15. januar 2027. za učesnike koji se prijave od 4. januara.
- **Minimum:** 4 km ukupno, ostvarivo jednom ili sabiranjem više prihvaćenih aktivnosti u odgovarajućem periodu.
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

## Ključni fajlovi

- `index.html` – javna početna stranica i sadržaj događaja.
- `style.css` i `visual-refinement.css` – osnovni izgled i ranije vizuelne dorade.
- `site-polish.css`, `activity-choice.css`, `organizer-premium.css` – ciljane dorade sekcija.
- `footer-winter.css/js` – animirana zimska scena u footeru.
- `footer-brand.css` – raspored i tipografija footera.
- `new-year-progress.css/js` – traka napretka kroz stranicu.
- `holiday-ui.css/js` – kontrola originalne novogodišnje melodije i kursor za uređaje s mišem.
- `script.js` – navigacija, carousel, odbrojavanje i uvodni ekran.
- `i18n.js` – prevodi na bosanski, engleski i njemački.
- `registration.js`, `activity-submit.js`, `participant-status.js` – korisnički tokovi prijave, dostave aktivnosti i provjere statusa.
- `admin.html/js/css` – administratorski panel.
- `medal.html/js/css` i `assets/` – digitalna medalja, diploma i grafički resursi.
- `supabase-client.js` – javni Supabase klijent.
- `supabase/functions/` i `supabase/migrations/` – serverske funkcije i SQL migracije.

## Lokalni pregled

1. Preuzmi ili kloniraj repozitorij.
2. Otvori `index.html` u pregledniku ili pokreni lokalni statički server.
3. Izmjene objavi na GitHub Pages kroz granu `main`.

## Status obrazaca

Prijava učesnika i slanje aktivnosti implementirani su, ali su namjerno isključeni u frontend kodu (`REGISTRATION_ENABLED=false` i `ACTIVITY_SUBMISSIONS_ENABLED=false`). Njihovo aktiviranje zahtijeva zasebnu objavu organizatora nakon završne provjere politike privatnosti, kontakt-podataka i backend konfiguracije. Nemoj ručno mijenjati ove zastavice prije te objave.

Minimalnih 4 km predstavlja zbir prihvaćenih aktivnosti u periodu koji važi za datum registracije. Svaka aktivnost se šalje zasebno, a dokaz mora prikazivati datum i udaljenost.

## Kontakt-forma

Kontakt-forma koristi FormSubmit AJAX endpoint i šalje poruke na adresu `detrix233@gmail.com`. FormSubmit može zahtijevati jednokratnu aktivaciju adrese. Ovaj servis je vanjski pružalac usluge i mora biti naveden u konačnoj politici privatnosti.

## Organizator

Maid Čorbić · Tuzla, Bosna i Hercegovina


## Javna statistika

Zbirni rezultati na početnoj stranici učitavaju se kroz `event-extras.js` iz Supabase RPC funkcija `get_public_event_stats` i `get_public_country_stats`. Prikazuju se samo agregirani podaci o odobrenim učesnicima, kilometrima i državama; lični podaci nisu javno izloženi. Ako Supabase nije dostupan, ostaje početni statički prikaz.
